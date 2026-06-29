import { readFileSync } from "node:fs";
import vm from "node:vm";

const TYPES = [
  ["cutter", "领域球"],
  ["frost", "冰霜球"],
  ["vampire", "吸血鬼球"],
  ["poison", "毒球"],
  ["spike", "骑士球"],
  ["spark", "雷暴球"],
  ["storm", "风暴球"],
  ["split", "分裂球"],
];

const TYPE_NAME = new Map(TYPES);
const MATCHES_PER_PAIR = 10;
const MAX_GAME_TIME = 90;
const STEP = 1 / 30;
const ELO_BASE = 1000;
const ELO_K = 24;

class MockClassList {
  constructor() {
    this.values = new Set();
  }

  add(name) {
    this.values.add(name);
  }

  remove(name) {
    this.values.delete(name);
  }

  toggle(name, force) {
    const next = force === undefined ? !this.values.has(name) : Boolean(force);
    if (next) this.add(name);
    else this.remove(name);
  }
}

class MockElement {
  constructor(id) {
    this.id = id;
    this.classList = new MockClassList();
    this.listeners = new Map();
    this.style = {};
    this.dataset = {};
    this.value = "";
    this.textContent = "";
    this.innerHTML = "";
    this.hidden = false;
    this.attributes = new Map();
  }

  addEventListener(type, handler) {
    this.listeners.set(type, handler);
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }
}

function createContext() {
  const methods = [
    "arc",
    "beginPath",
    "clearRect",
    "clip",
    "closePath",
    "ellipse",
    "fill",
    "fillRect",
    "fillText",
    "lineTo",
    "moveTo",
    "rect",
    "restore",
    "rotate",
    "save",
    "scale",
    "setLineDash",
    "setTransform",
    "stroke",
    "strokeRect",
    "strokeText",
    "translate",
  ];
  const context = {};
  for (const method of methods) context[method] = () => {};
  context.createRadialGradient = () => ({ addColorStop() {} });
  return context;
}

function createGameRuntime() {
  const ids = [
    "gameCanvas",
    "redHpText",
    "blueHpText",
    "redHpFill",
    "blueHpFill",
    "redSkill",
    "blueSkill",
    "roundState",
    "matchupTitle",
    "leftName",
    "rightName",
    "leftDot",
    "rightDot",
    "leftType",
    "rightType",
    "pauseButton",
    "pauseIcon",
    "resetButton",
    "randomButton",
    "matchupButton",
    "dummyButton",
    "speedSlow",
    "speedNormal",
    "speedFast",
    "speedUltra",
    "resultPanel",
    "resultKicker",
    "resultTitle",
    "resultButton",
  ];
  const elements = new Map(ids.map((id) => [id, new MockElement(id)]));
  elements.get("speedSlow").dataset.speed = "0.75";
  elements.get("speedNormal").dataset.speed = "1";
  elements.get("speedFast").dataset.speed = "1.5";
  elements.get("speedUltra").dataset.speed = "2";
  elements.get("leftType").value = "cutter";
  elements.get("rightType").value = "frost";
  elements.get("gameCanvas").getContext = () => createContext();

  let rafCallback = null;
  const sandbox = {
    console,
    Date,
    Math,
    requestAnimationFrame(callback) {
      rafCallback = callback;
    },
    document: {
      getElementById(id) {
        return elements.get(id);
      },
    },
    window: {
      innerWidth: 1024,
      innerHeight: 760,
      devicePixelRatio: 1,
      addEventListener() {},
    },
  };

  let source = readFileSync(new URL("./src/game.js", import.meta.url), "utf8");
  source = source.replace(
    "      rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 1000000)) >>> 0);",
    "      rng = mulberry32((window.__forcedSeed ?? (Date.now() ^ Math.floor(Math.random() * 1000000))) >>> 0);\n      window.__forcedSeed = undefined;",
  );
  source = source.replace(
    '  window.addEventListener("resize", resize);',
    '  window.__orbDuelTournament = { state, resetBattle, update, setForcedSeed(seed) { window.__forcedSeed = seed >>> 0; } };\n  window.addEventListener("resize", resize);',
  );

  vm.runInNewContext(source, sandbox, { filename: "game.js" });
  if (!rafCallback) throw new Error("Game loop did not schedule requestAnimationFrame");
  return { elements, debug: sandbox.window.__orbDuelTournament };
}

function hashSeed(...parts) {
  let value = 2166136261;
  for (const part of parts.join("|")) {
    value ^= part.charCodeAt(0);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
}

function sideHp(state, side) {
  return state.balls
    .filter((ball) => ball.side === side && ball.hp > 0)
    .reduce((total, ball) => total + ball.hp, 0);
}

function runGame(runtime, leftType, rightType, seed) {
  runtime.elements.get("leftType").value = leftType;
  runtime.elements.get("rightType").value = rightType;
  runtime.debug.setForcedSeed(seed);
  runtime.debug.resetBattle(true);

  const maxFrames = Math.ceil(MAX_GAME_TIME / STEP);
  for (let frame = 0; frame < maxFrames && runtime.debug.state.status === "running"; frame += 1) {
    runtime.debug.update(STEP);
  }

  const state = runtime.debug.state;
  const leftHp = sideHp(state, "left");
  const rightHp = sideHp(state, "right");
  let winner = state.winner;
  let timedOut = false;

  if (state.status === "running") {
    timedOut = true;
    if (Math.abs(leftHp - rightHp) < 0.5) winner = "draw";
    else winner = leftHp > rightHp ? "left" : "right";
  }

  return {
    leftType,
    rightType,
    winner,
    winnerType: winner === "left" ? leftType : winner === "right" ? rightType : "draw",
    time: state.time,
    leftHp,
    rightHp,
    timedOut,
  };
}

function shuffled(items, seed) {
  const result = [...items];
  let x = seed >>> 0;
  for (let index = result.length - 1; index > 0; index -= 1) {
    x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
    const swap = x % (index + 1);
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function updateElo(ratings, game) {
  if (game.winnerType === "draw") return;
  const a = game.leftType;
  const b = game.rightType;
  const ra = ratings.get(a);
  const rb = ratings.get(b);
  const expectedA = 1 / (1 + 10 ** ((rb - ra) / 400));
  const scoreA = game.winner === "left" ? 1 : game.winner === "right" ? 0 : 0.5;
  ratings.set(a, ra + ELO_K * (scoreA - expectedA));
  ratings.set(b, rb + ELO_K * ((1 - scoreA) - (1 - expectedA)));
}

function summarize(results) {
  const stats = new Map(TYPES.map(([type]) => [type, { wins: 0, losses: 0, draws: 0, games: 0 }]));
  for (const game of results) {
    const left = stats.get(game.leftType);
    const right = stats.get(game.rightType);
    left.games += 1;
    right.games += 1;
    if (game.winner === "draw") {
      left.draws += 1;
      right.draws += 1;
    } else if (game.winner === "left") {
      left.wins += 1;
      right.losses += 1;
    } else {
      right.wins += 1;
      left.losses += 1;
    }
  }

  const ratings = new Map(TYPES.map(([type]) => [type, ELO_BASE]));
  for (const game of shuffled(results, 20260629)) updateElo(ratings, game);

  return TYPES.map(([type, name]) => {
    const stat = stats.get(type);
    const score = stat.wins + stat.draws * 0.5;
    return {
      type,
      name,
      elo: Math.round(ratings.get(type)),
      wins: stat.wins,
      draws: stat.draws,
      losses: stat.losses,
      games: stat.games,
      winRate: score / stat.games,
    };
  }).sort((a, b) => b.elo - a.elo);
}

function formatTable(summary, totalGames, timedOutGames) {
  const lines = [
    `总对局：${totalGames}；每组不同球种 10 局，左右位置各 5 局；单局上限 ${MAX_GAME_TIME}s，超时按剩余总血量判定；简化 Elo 初始 ${ELO_BASE}，K=${ELO_K}。`,
    "",
    "| 排名 | 球种 | Elo | 战绩 | 得分率 |",
    "| ---: | --- | ---: | ---: | ---: |",
  ];
  summary.forEach((row, index) => {
    const record = `${row.wins}-${row.draws}-${row.losses}`;
    lines.push(`| ${index + 1} | ${row.name} | ${row.elo} | ${record} | ${(row.winRate * 100).toFixed(1)}% |`);
  });
  if (timedOutGames > 0) lines.push("", `注：${timedOutGames} 局触发时间上限，按剩余总血量判定胜负。`);
  return lines.join("\n");
}

function runTournament() {
  const runtime = createGameRuntime();
  const results = [];

  for (let i = 0; i < TYPES.length; i += 1) {
    for (let j = i + 1; j < TYPES.length; j += 1) {
      const [a] = TYPES[i];
      const [b] = TYPES[j];
      for (let game = 0; game < MATCHES_PER_PAIR; game += 1) {
        const flipped = game % 2 === 1;
        const left = flipped ? b : a;
        const right = flipped ? a : b;
        const seed = hashSeed(left, right, game, "orb-duel-tournament-v1");
        results.push(runGame(runtime, left, right, seed));
      }
    }
  }

  const summary = summarize(results);
  const timedOutGames = results.filter((game) => game.timedOut).length;
  console.log(formatTable(summary, results.length, timedOutGames));
}

runTournament();
