import { readFileSync } from "node:fs";
import vm from "node:vm";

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

  contains(name) {
    return this.values.has(name);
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

  trigger(type, event = {}) {
    const handler = this.listeners.get(type);
    if (handler) handler(event);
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
    "quadraticCurveTo",
  ];
  const context = {};
  for (const method of methods) context[method] = () => {};
  context.createRadialGradient = () => ({ addColorStop() {} });
  return context;
}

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

const canvas = elements.get("gameCanvas");
canvas.getContext = () => createContext();

const windowListeners = new Map();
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
    addEventListener(type, handler) {
      windowListeners.set(type, handler);
    },
  },
};

const source = readFileSync(new URL("./src/game.js", import.meta.url), "utf8");
const htmlSource = readFileSync(new URL("./index.html", import.meta.url), "utf8");

for (const [needle, message] of [
  ["const ICE = { highEnd: 2, lowEnd: 3, maxAge: 3 }", "Frost trail should last 2s high + 1s low"],
  ["const POISON = { damageEnd: 5.8, maxAge: 7, stackTime: 5, maxStacks: 4, immunityTime: 10 }", "Poison should cap at 4 stacks with a 10s immunity window and 5s stack duration"],
  ["const DOMAIN_MAX_AGE = 10", "Domain zones should last 10 seconds"],
  ["const FROST_DAMAGE_INTERVAL = 1", "Frost range damage should tick at most once per second"],
  ["const FROST_DAMAGE_PER_TICK = 1", "Frost trail damage should be dialed back to 1 per tick"],
  ["const POISON_LAYER_DAMAGE = [1, 1, 1, 1]", "Poison stack damage should use 1 damage per second for each layer"],
  ["const POISON_UPGRADE_INTERVAL = 1", "Poison stack upgrades should be throttled to once per second"],
  ["const ICE_CONTACT_EXIT_GRACE = 0.12", "Frost contact should not reset from one-frame trail segmentation gaps"],
  ["const FROST_FIRST_DAMAGE_DELAY = 0", "Frost trail should deal damage immediately on contact"],
  ["const DOMAIN_FIRST_DAMAGE_DELAY = 0", "Domain hazards should deal first damage immediately on contact"],
  ["const KNIGHT_DAMAGE_REDUCTION = 0.5", "Knight should reduce all incoming damage by 0.5"],
  ["const VAMPIRE_COOLDOWN = 13", "Vampire attach cooldown should be increased to 13 seconds"],
  ["const VAMPIRE_INVULN_WINDOW = 0.5", "Vampire should gain a 0.5s invulnerability window around leeching"],
  ["const SPARK_INVULN_WINDOW = 0.5", "Spark should gain a 0.5s invulnerability window around tunneling"],
  ["const LIGHTNING_TRAIL_LIFE = 5.5", "Spark lightning trail should last 5.5 seconds"],
  ["invulnerable", "Balls should track invulnerability windows"],
  ["poisonImmune", "Poison targets should track immunity after reaching 4 stacks"],
  ["iceTick", "Balls should track frost damage tick timing"],
  ["domainTick", "Balls should track domain damage tick timing"],
  ["tickHazardDamage", "Hazards should share delayed first-hit tick logic"],
  ["applyDomainGuard", "Cutter should have incoming damage reduction while centered inside its own domain"],
  ["freezeMomentum", "Frozen balls should keep momentum to restore when thawed"],
  ["const POISON_PATCH_RADIUS", "Poison wall patches should use an expanded tunable radius"],
  ["refreshPoisonStacks", "Fresh poison should refresh existing poison stack duration"],
  ["applyPoisonBodyHazards", "Poison body contact should affect no-mass balls too"],
  ["const KNIGHT_SPIKE_DAMAGE = 4.5;", "Knight spike damage should be reduced to 4.5"],
  ["const KNIGHT_BODY_DAMAGE = 4.5;", "Knight body collision damage should be reduced to 4.5"],
  ["const WIND_BLAST_DAMAGE = 3", "Storm gust should deal 3 damage"],
  ["const WIND_FIELD_LIFE = 2.2;", "Storm wind field duration should be shortened a little"],
  ["const TORNADO_LIFE = 4.2;", "Storm tornado duration should be shortened a little"],
  ["initialSkillCooldown", "First skill casts should be staggered with randomized cooldowns"],
  ["const WALL_ACCEL_MIN_SPEED", "Arena frame should work as an acceleration board"],
  ["recordWallPressure", "Repeated wall pressure should trigger phasing"],
  ["isBodyPhaseImmune", "Phasing balls should ignore body collision volume"],
  ["pointToCircleDistance", "Knight spikes should use wider geometric reach for fast/no-mass balls"],
  ["const ELASTIC_RESTITUTION", "Ball collisions should be tuned as elastic bounces"],
  ["canTakeCollisionDamage", "Frozen balls should ignore body collision damage while frozen"],
  ["function splitDamageMultiplier", "Split balls should use an explicit neutral damage multiplier"],
  ["const SPARK_TICK_INTERVAL = 0.75", "Spark aura and trail damage should tick every 0.75s"],
  ["const SPARK_AURA_RADIUS_BONUS = 58", "Spark aura radius should be increased"],
  ["const LIGHTNING_TRAIL_LIFE = 5.5", "Spark lightning trail should last 5.5 seconds"],
  ["sparkTouches", "Spark aura should track repeated range damage per target"],
  ["spikeContacts", "Knight spikes should deal one damage segment per contact"],
  ["segmentToSegmentDistance", "Fast pass-by range checks should use swept segment distance"],
  ["applySplitContactHazards", "Split balls should trigger splitting against no-mass enemies"],
  ["const SPLIT_BURST_DAMAGE = 4", "Split burst should deal 4 damage after the +1 balance buff"],
  ["const SPLIT_SMALL_CONTACT_DAMAGE_BONUS = 1", "Small split balls should gain +1 outgoing body collision damage"],
  ['const PADDLE_MODES = ["both", "left", "right", "off"]', "Player bumper should support both/left/right/off target modes"],
  ["function cyclePaddleMode", "Space should cycle the player bumper target mode"],
  ["function updatePaddle", "Player bumper should move from keyboard input"],
  ["function triggerPaddleBump", "ArrowUp should trigger a short bumper punch"],
  ["function applyPaddleBounce", "Player bumper should add a curved bounce before bottom-wall collision"],
]) {
  if (!source.includes(needle)) throw new Error(message);
}

if (source.includes("penaltySteps")) {
  throw new Error("Split balls should no longer take extra damage when they are small");
}

if (htmlSource.includes("1.35x")) {
  throw new Error("Spectator speed should remove the old 1.35x option");
}

if (!htmlSource.includes("1.5x") || !htmlSource.includes("2x")) {
  throw new Error("Spectator speed should include 1.5x and 2x options");
}

if (!htmlSource.includes('id="dummyButton"')) {
  throw new Error("Training dummy mode should expose a dummy toggle button");
}

const instrumentedSource = source.replace(
  '  window.addEventListener("resize", resize);',
  '  window.__orbDuelDebug = { state, tickBallTimers, updateVampire, updateSpark, applyIceHazards, applyDomainHazards, ageEffects, dealDamage, applyPoison, applyPoisonDamage, contactDamageTo, cyclePaddleMode, updatePaddle, triggerPaddleBump, applyPaddleBounce };\n  window.addEventListener("resize", resize);',
);

if (instrumentedSource === source) {
  throw new Error("Unable to expose debug hooks for frost timing regression tests");
}

vm.runInNewContext(instrumentedSource, sandbox, { filename: "game.js" });
const debug = sandbox.window.__orbDuelDebug;
const paddleKeydown = windowListeners.get("keydown");
const paddleKeyup = windowListeners.get("keyup");

if (!debug.state.paddle || debug.state.paddle.mode !== "both") {
  throw new Error(`Player bumper should start in both mode: ${JSON.stringify(debug.state.paddle)}`);
}

paddleKeydown({ code: "Space", preventDefault() {} });
if (debug.state.paddle.mode !== "left" || debug.state.paused) {
  throw new Error(`Space should cycle bumper to left mode without pausing: mode=${debug.state.paddle.mode}, paused=${debug.state.paused}`);
}

paddleKeydown({ code: "Space", preventDefault() {} });
if (debug.state.paddle.mode !== "right") {
  throw new Error(`Space should cycle bumper to right mode: ${debug.state.paddle.mode}`);
}

paddleKeydown({ code: "Space", preventDefault() {} });
if (debug.state.paddle.mode !== "off") {
  throw new Error(`Space should cycle bumper to off mode: ${debug.state.paddle.mode}`);
}

paddleKeydown({ code: "Space", preventDefault() {} });
if (debug.state.paddle.mode !== "both") {
  throw new Error(`Space should cycle bumper from off back to both mode: ${debug.state.paddle.mode}`);
}

const paddleStartX = debug.state.paddle.x;
paddleKeydown({ code: "ArrowRight", preventDefault() {} });
debug.updatePaddle(0.2);
paddleKeyup({ code: "ArrowRight", preventDefault() {} });
if (debug.state.paddle.x <= paddleStartX) {
  throw new Error(`ArrowRight should move the bumper right: ${paddleStartX} -> ${debug.state.paddle.x}`);
}

debug.state.paddle.mode = "right";
debug.state.paddle.x = 360;
debug.state.paddle.vx = 0;
const leftBumperTarget = {
  id: 51,
  side: "left",
  type: "cutter",
  def: { speed: 220, color: "#fff" },
  x: 360,
  y: 680,
  prevX: 360,
  prevY: 648,
  vx: 0,
  vy: 260,
  r: 24,
  hp: 10,
  wallPressure: { side: null, time: 0, hits: [] },
};
debug.applyPaddleBounce(leftBumperTarget);
if (leftBumperTarget.vy !== 260) {
  throw new Error(`Bumper right-only mode should ignore left ball, vy=${leftBumperTarget.vy}`);
}

const rightBumperTarget = { ...leftBumperTarget, side: "right", paddleCooldown: 0, vy: 260 };
debug.applyPaddleBounce(rightBumperTarget);
if (rightBumperTarget.vy >= 0 || debug.state.paddle.hits < 1) {
  throw new Error(`Bumper should bounce an allowed ball upward, vy=${rightBumperTarget.vy}, hits=${debug.state.paddle.hits}`);
}

if (Math.abs(rightBumperTarget.vx) > 70) {
  throw new Error(`Bumper center hit should stay close to vertical, vx=${rightBumperTarget.vx}`);
}

const rightFlankTarget = { ...leftBumperTarget, side: "right", x: 430, y: 670, prevX: 430, prevY: 638, paddleCooldown: 0, vx: 0, vy: 260 };
debug.applyPaddleBounce(rightFlankTarget);
if (rightFlankTarget.vx > -140 || rightFlankTarget.vy >= 0) {
  throw new Error(`Bumper right flank should reflect along the curved normal toward upper-left, vx=${rightFlankTarget.vx}, vy=${rightFlankTarget.vy}`);
}

const leftFlankTarget = { ...leftBumperTarget, side: "right", x: 290, y: 670, prevX: 290, prevY: 638, paddleCooldown: 0, vx: 0, vy: 260 };
debug.applyPaddleBounce(leftFlankTarget);
if (leftFlankTarget.vx < 140 || leftFlankTarget.vy >= 0) {
  throw new Error(`Bumper left flank should reflect along the curved normal toward upper-right, vx=${leftFlankTarget.vx}, vy=${leftFlankTarget.vy}`);
}

debug.state.paddle.mode = "off";
const offModeTarget = { ...leftBumperTarget, side: "right", paddleCooldown: 0, vy: 260 };
debug.applyPaddleBounce(offModeTarget);
if (offModeTarget.vy !== 260) {
  throw new Error(`Bumper off mode should ignore every ball, vy=${offModeTarget.vy}`);
}

const normalBounceSpeed = Math.abs(rightBumperTarget.vy);
debug.state.paddle.mode = "right";
debug.state.paddle.bump = 0;
debug.triggerPaddleBump();
const bumpedTarget = { ...leftBumperTarget, side: "right", paddleCooldown: 0, vy: 260 };
debug.applyPaddleBounce(bumpedTarget);
if (Math.abs(bumpedTarget.vy) <= normalBounceSpeed) {
  throw new Error(`Bumper punch should add extra upward speed: normal=${normalBounceSpeed}, bumped=${Math.abs(bumpedTarget.vy)}`);
}

debug.state.paddle.mode = "both";
debug.state.paddle.bump = 0;
debug.state.paddle.x = 360;
const cutterPaddleTarget = {
  ...leftBumperTarget,
  id: 52,
  side: "left",
  type: "cutter",
  def: { name: "领域球", speed: 220, color: "#ff343b" },
  stats: { cuts: 0 },
  pendingCut: null,
  wallCooldown: 0,
  paddleCooldown: 0,
  vy: 280,
};
debug.applyPaddleBounce(cutterPaddleTarget);
if (cutterPaddleTarget.pendingCut?.side !== "bottom" || cutterPaddleTarget.wallCooldown <= 0) {
  throw new Error(
    `Bumper bounce should still count as a bottom wall hit for wall-triggered skills: pending=${JSON.stringify(cutterPaddleTarget.pendingCut)}, cooldown=${cutterPaddleTarget.wallCooldown}`,
  );
}

function makeFrostVictim() {
  const victim = debug.state.red;
  Object.assign(victim, {
    id: 101,
    type: "cutter",
    hp: 10,
    maxHp: 10,
    x: 120,
    y: 120,
    px: 120,
    py: 120,
    vx: 0,
    vy: 0,
    r: 20,
    frozen: 0,
    freezeMomentum: null,
    invulnerable: 0,
    iceContactTime: 0,
    iceExitTime: 0,
    iceGraceFreeze: false,
    iceTick: 0,
    domainContactTime: 0,
    domainTick: 0,
    dotCooldown: 0,
    poisonStacks: [],
    poisonImmune: 0,
    poisonUpgradeCooldown: 0,
  });
  debug.state.balls = [victim];
  debug.state.trails = [];
  debug.state.domains = [];
  debug.state.texts = [];
  return victim;
}

const frostTimingVictim = makeFrostVictim();
debug.state.trails.push({ ownerId: 999, age: 0, x: 120, y: 120, px: 120, py: 120, r: 36, shards: [] });
for (let frame = 0; frame < 91; frame += 1) {
  debug.tickBallTimers(frostTimingVictim, 0.034);
  debug.applyIceHazards(frostTimingVictim, 0.034);
  debug.ageEffects(0.034);
}

if (frostTimingVictim.hp > 6.01) {
  throw new Error(`Frost trail should tick at about 0s, 1s, 2s, and 3s; victim HP was ${frostTimingVictim.hp}`);
}

const frostSegmentVictim = makeFrostVictim();
debug.state.trails.push({ ownerId: 999, age: 0, x: 220, y: 120, px: 20, py: 120, r: 18, shards: [] });
debug.applyIceHazards(frostSegmentVictim, 0.5);

if (frostSegmentVictim.hp >= 10) {
  throw new Error("Frost trail hazards should cover the full rendered segment, not just the endpoint");
}

const frostSegmentedBandVictim = makeFrostVictim();
for (let frame = 0; frame < 91; frame += 1) {
  debug.tickBallTimers(frostSegmentedBandVictim, 0.034);
  debug.state.trails =
    frame % 6 === 5
      ? []
      : [{ ownerId: 999, age: 0, x: 120, y: 120, px: 80, py: 120, r: 36, shards: [] }];
  debug.applyIceHazards(frostSegmentedBandVictim, 0.034);
}

if (frostSegmentedBandVictim.hp > 6.01) {
  throw new Error(
    `Frost contact should survive tiny segmented-trail gaps and still tick near 0s, 1s, 2s, and 3s; HP was ${frostSegmentedBandVictim.hp}`,
  );
}

const domainInstantVictim = makeFrostVictim();
debug.state.domains.push({
  ownerId: 999,
  ownerSide: "right",
  color: "#ff343b",
  age: 0,
  maxAge: 10,
  polygon: [
    { x: 40, y: 40 },
    { x: 220, y: 40 },
    { x: 220, y: 220 },
    { x: 40, y: 220 },
  ],
});
debug.tickBallTimers(domainInstantVictim, 0.034);
debug.applyDomainHazards(domainInstantVictim, 0.034);

if (domainInstantVictim.hp > 9.01) {
  throw new Error(`Domain hazards should tick immediately on entry; victim HP was ${domainInstantVictim.hp}`);
}

const domainTimingVictim = makeFrostVictim();
debug.state.domains.push({
  ownerId: 999,
  ownerSide: "right",
  color: "#ff343b",
  age: 0,
  maxAge: 10,
  polygon: [
    { x: 40, y: 40 },
    { x: 220, y: 40 },
    { x: 220, y: 220 },
    { x: 40, y: 220 },
  ],
});

for (let frame = 0; frame < 74; frame += 1) {
  debug.tickBallTimers(domainTimingVictim, 0.034);
  debug.applyDomainHazards(domainTimingVictim, 0.034);
  debug.ageEffects(0.034);
}

if (domainTimingVictim.hp > 7) {
  throw new Error(`Domain hazards should tick at about 0s, 1s, and 2s; victim HP was ${domainTimingVictim.hp}`);
}

const guardedCutter = makeFrostVictim();
debug.state.domains.push({
  ownerId: guardedCutter.id,
  ownerSide: guardedCutter.side,
  color: "#ff343b",
  age: 0,
  maxAge: 10,
  polygon: [
    { x: 40, y: 40 },
    { x: 220, y: 40 },
    { x: 220, y: 220 },
    { x: 40, y: 220 },
  ],
});
debug.dealDamage(guardedCutter, 3);

if (guardedCutter.hp !== 8) {
  throw new Error(`Cutter should reduce incoming damage by 1 while its center is inside its own domain; HP was ${guardedCutter.hp}`);
}

guardedCutter.hp = 10;
debug.dealDamage(guardedCutter, 1);

if (guardedCutter.hp !== 9.5) {
  throw new Error(`Cutter should still take 0.5 damage from 1-point hits inside its own domain; HP was ${guardedCutter.hp}`);
}

guardedCutter.hp = 10;
debug.dealDamage(guardedCutter, 0.05);

if (Math.abs(guardedCutter.hp - 9.95) > 0.000001) {
  throw new Error(`Cutter domain guard must not amplify tiny DOT damage; HP was ${guardedCutter.hp}`);
}

const guardedKnight = makeFrostVictim();
Object.assign(guardedKnight, { type: "spike", hp: 10, maxHp: 10 });
debug.dealDamage(guardedKnight, 3);

if (guardedKnight.hp !== 7.5) {
  throw new Error(`Knight should reduce incoming damage by 0.5; HP was ${guardedKnight.hp}`);
}

const invulnerableTarget = makeFrostVictim();
Object.assign(invulnerableTarget, { hp: 10, maxHp: 10, invulnerable: 0.5, poisonStacks: [] });
debug.dealDamage(invulnerableTarget, 5);

if (invulnerableTarget.hp !== 10) {
  throw new Error(`Invulnerable balls should ignore incoming damage; HP was ${invulnerableTarget.hp}`);
}

const poisonSource = debug.state.blue;
const poisonTarget = debug.state.red;
Object.assign(poisonSource, {
  id: 301,
  type: "poison",
  hp: 100,
  stats: { poisons: 0 },
});
Object.assign(poisonTarget, {
  id: 302,
  type: "cutter",
  hp: 20,
  maxHp: 20,
  poisonStacks: [],
  poisonImmune: 0,
  poisonUpgradeCooldown: 0,
  invulnerable: 0,
  damageGlow: 0,
  inHazard: false,
  dotCooldown: 0,
});
debug.applyPoison(poisonTarget, 1, poisonSource);

if (poisonTarget.poisonStacks.length !== 1 || poisonTarget.poisonUpgradeCooldown < 0.99) {
  throw new Error(
    `Poison should add the first stack and start a 1s upgrade cooldown: stacks=${poisonTarget.poisonStacks.length}, cooldown=${poisonTarget.poisonUpgradeCooldown}`,
  );
}

debug.tickBallTimers(poisonTarget, 0.5);
debug.applyPoison(poisonTarget, 1, poisonSource);
if (poisonTarget.poisonStacks.length !== 1 || poisonTarget.poisonStacks[0].age < 0.49) {
  throw new Error(
    `Poison should not upgrade or refresh during the 1s upgrade lockout: stacks=${poisonTarget.poisonStacks.length}, age=${poisonTarget.poisonStacks[0]?.age}`,
  );
}

debug.tickBallTimers(poisonTarget, 0.51);
debug.applyPoison(poisonTarget, 1, poisonSource);
debug.tickBallTimers(poisonTarget, 1.01);
debug.applyPoison(poisonTarget, 1, poisonSource);
debug.tickBallTimers(poisonTarget, 1.01);
debug.applyPoison(poisonTarget, 1, poisonSource);

if (poisonTarget.poisonStacks.length !== 4 || poisonTarget.poisonImmune < 9.9) {
  throw new Error(`Poison should cap at 4 stacks and grant 10s immunity: stacks=${poisonTarget.poisonStacks.length}, immune=${poisonTarget.poisonImmune}`);
}

debug.applyPoison(poisonTarget, 1, poisonSource);
if (poisonTarget.poisonStacks.length !== 4) {
  throw new Error(`Poison immunity should ignore new poison applications: stacks=${poisonTarget.poisonStacks.length}`);
}

const poisonedHp = poisonTarget.hp;
debug.applyPoisonDamage(poisonTarget, 1);
if (poisonTarget.hp > poisonedHp - 2.9) {
  throw new Error(`Poison immunity should not stop existing poison damage: before=${poisonedHp}, after=${poisonTarget.hp}`);
}

for (const [stacks, expectedDamage] of [
  [1, 1],
  [2, 2],
  [3, 3],
  [4, 4],
]) {
  poisonTarget.hp = 20;
  poisonTarget.poisonStacks = Array.from({ length: stacks }, () => ({ age: 0, sourceId: poisonSource.id }));
  debug.applyPoisonDamage(poisonTarget, 1);
  const actualDamage = 20 - poisonTarget.hp;
  if (Math.abs(actualDamage - expectedDamage) > 0.000001) {
    throw new Error(`Poison ${stacks} stack damage should be ${expectedDamage}, got ${actualDamage}`);
  }
}

poisonTarget.poisonStacks = [{ age: 4.95, sourceId: poisonSource.id }];
debug.tickBallTimers(poisonTarget, 0.1);
if (poisonTarget.poisonStacks.length !== 0) {
  throw new Error(`Poison stacks should expire after 5 seconds; stacks=${poisonTarget.poisonStacks.length}`);
}

const knightContactTarget = { id: 401, type: "cutter" };
const knightAttacker = { id: 402, type: "spike", spikeContacts: new Map([[401, true]]) };
if (debug.contactDamageTo(knightContactTarget, knightAttacker) !== 0) {
  throw new Error("Knight body collision should not deal damage after the same target already touched spikes");
}

const sparkAttacker = { id: 501, type: "spark" };
const sparkTarget = { id: 502, type: "cutter" };
if (debug.contactDamageTo(sparkTarget, sparkAttacker) !== 0) {
  throw new Error("Spark body collision should not damage other balls");
}
if (debug.contactDamageTo(sparkAttacker, sparkTarget) <= 0) {
  throw new Error("Spark should still receive incoming body collision damage");
}

const frozenTarget = { id: 601, type: "cutter", frozen: 1 };
const bodyAttacker = { id: 602, type: "split" };
if (debug.contactDamageTo(frozenTarget, bodyAttacker) !== 0) {
  throw new Error("Frozen balls should ignore incoming body collision damage");
}

const invulnerableCollisionTarget = { id: 604, type: "cutter", frozen: 0, invulnerable: 0.2 };
if (debug.contactDamageTo(invulnerableCollisionTarget, bodyAttacker) !== 0) {
  throw new Error("Invulnerable balls should ignore incoming body collision damage");
}

const smallSplitAttacker = { id: 701, type: "split", hp: 20 };
const tinySplitAttacker = { id: 702, type: "split", hp: 1 };
const midSplitAttacker = { id: 703, type: "split", hp: 41 };
const normalTarget = { id: 704, type: "cutter" };

if (debug.contactDamageTo(normalTarget, smallSplitAttacker) !== 3) {
  throw new Error(`Small split collision should deal 3 damage, got ${debug.contactDamageTo(normalTarget, smallSplitAttacker)}`);
}

if (debug.contactDamageTo(normalTarget, tinySplitAttacker) !== 3) {
  throw new Error(`Tiny split collision should deal 3 damage, got ${debug.contactDamageTo(normalTarget, tinySplitAttacker)}`);
}

if (debug.contactDamageTo(normalTarget, midSplitAttacker) !== 2) {
  throw new Error(`Mid split collision should stay at 2 damage, got ${debug.contactDamageTo(normalTarget, midSplitAttacker)}`);
}

const vampireBall = debug.state.red;
const vampireHost = debug.state.blue;
Object.assign(vampireBall, {
  id: 801,
  side: "left",
  type: "vampire",
  hp: 20,
  maxHp: 20,
  x: 100,
  y: 100,
  vx: 0,
  vy: 0,
  leechCooldown: 0,
  leechTicks: 0,
  leechTickTimer: 0,
  attachedTo: null,
  retreatTime: 0,
  invulnerable: 0,
  stats: { drains: 0 },
});
Object.assign(vampireHost, {
  id: 802,
  side: "right",
  type: "cutter",
  hp: 30,
  maxHp: 30,
  x: 120,
  y: 100,
  vx: 100,
  vy: 0,
  r: 20,
});
debug.state.balls = [vampireBall, vampireHost];
debug.updateVampire(vampireBall, vampireHost, 0.016);

if (vampireBall.attachedTo !== vampireHost.id || vampireBall.leechCooldown !== 13 || vampireBall.invulnerable < 0.49) {
  throw new Error(
    `Vampire should attach with 13s cooldown and invulnerability: attached=${vampireBall.attachedTo}, cd=${vampireBall.leechCooldown}, inv=${vampireBall.invulnerable}`,
  );
}

debug.dealDamage(vampireBall, 5);
if (vampireBall.hp !== 20) {
  throw new Error(`Attached vampire should ignore damage during invulnerability; HP was ${vampireBall.hp}`);
}

vampireBall.leechTicks = 2;
vampireBall.leechTickTimer = 0;
debug.updateVampire(vampireBall, vampireHost, 0.016);
if (vampireBall.attachedTo !== null || vampireBall.invulnerable < 0.49 || vampireBall.retreatTime <= 0) {
  throw new Error(
    `Vampire should detach with a post-leech invulnerability window: attached=${vampireBall.attachedTo}, inv=${vampireBall.invulnerable}, retreat=${vampireBall.retreatTime}`,
  );
}

const sparkBall = debug.state.red;
const sparkEnemy = debug.state.blue;
Object.assign(sparkBall, {
  id: 901,
  side: "left",
  type: "spark",
  hp: 20,
  maxHp: 20,
  x: 100,
  y: 100,
  vx: 120,
  vy: 0,
  arcCooldown: 0,
  invulnerable: 0,
  stats: { arcs: 0 },
});
Object.assign(sparkEnemy, {
  id: 902,
  side: "right",
  type: "cutter",
  hp: 20,
  maxHp: 20,
  x: 260,
  y: 100,
  vx: 0,
  vy: 0,
});
debug.state.balls = [sparkBall, sparkEnemy];
debug.state.lightningTrails = [];
debug.updateSpark(sparkBall, sparkEnemy);

if (sparkBall.invulnerable < 0.49 || debug.state.lightningTrails[0]?.life !== 5.5) {
  throw new Error(
    `Spark should tunnel with invulnerability and 5.5s trail life: inv=${sparkBall.invulnerable}, life=${debug.state.lightningTrails[0]?.life}`,
  );
}

elements.get("leftType").value = "frost";
elements.get("dummyButton").trigger("click");

if (!elements.get("matchupTitle").innerHTML.includes("训练木桩")) {
  throw new Error(`Training dummy title should show the dummy target: ${elements.get("matchupTitle").innerHTML}`);
}

if (!elements.get("blueSkill").textContent.includes("总伤")) {
  throw new Error(`Training dummy HUD should show damage telemetry: ${elements.get("blueSkill").textContent}`);
}

const dummyTarget = debug.state.blue;
Object.assign(dummyTarget, {
  hp: 100,
  maxHp: 100,
  x: 120,
  y: 120,
  prevX: 120,
  prevY: 120,
  iceContactTime: 0,
  iceExitTime: 0,
  iceGraceFreeze: false,
  iceTick: 0,
  dotCooldown: 0,
});
debug.state.trails = [{ ownerId: 999, age: 0, x: 120, y: 120, px: 120, py: 120, r: 36, shards: [] }];
debug.state.trainingStats.totalDamage = 0;
debug.state.trainingStats.hits = 0;

for (let frame = 0; frame < 74; frame += 1) {
  debug.tickBallTimers(dummyTarget, 0.034);
  debug.applyIceHazards(dummyTarget, 0.034);
  debug.ageEffects(0.034);
}

if (debug.state.trainingStats.hits < 3 || debug.state.trainingStats.totalDamage < 1.44) {
  throw new Error(
    `Training dummy should record repeated frost trail ticks; hits=${debug.state.trainingStats.hits}, total=${debug.state.trainingStats.totalDamage}`,
  );
}

elements.get("dummyButton").trigger("click");
elements.get("leftType").value = "cutter";
elements.get("rightType").value = "frost";
elements.get("resetButton").trigger("click");

if (!elements.get("matchupTitle").innerHTML.includes("领域球")) {
  throw new Error(`Default cutter title should be renamed to 领域球: ${elements.get("matchupTitle").innerHTML}`);
}

for (const [left, right, leftNeedle, rightNeedle] of [
  ["frost", "spark", "寒气", "隧穿"],
  ["storm", "split", "风场", "分裂"],
]) {
  elements.get("leftType").value = left;
  elements.get("rightType").value = right;
  elements.get("resetButton").trigger("click");
  const title = elements.get("matchupTitle").textContent || elements.get("matchupTitle").innerHTML;
  const leftSkill = elements.get("redSkill").textContent;
  const rightSkill = elements.get("blueSkill").textContent;

  if (!leftSkill.includes(leftNeedle)) {
    throw new Error(`${left} skill HUD missing ${leftNeedle}: ${leftSkill}`);
  }

  if (!rightSkill.includes(rightNeedle)) {
    throw new Error(`${right} skill HUD missing ${rightNeedle}: ${rightSkill} (${title})`);
  }

  if (left === "storm" && Number(elements.get("redHpText").textContent) !== 100) {
    throw new Error(`Storm ball should use unified 100 HP: ${elements.get("redHpText").textContent}`);
  }
}

elements.get("leftType").value = "spark";
elements.get("rightType").value = "storm";
elements.get("resetButton").trigger("click");
const sparkInitialSkill = elements.get("redSkill").textContent;
const stormInitialSkill = elements.get("blueSkill").textContent;
const sparkInitialCooldown = Number(sparkInitialSkill.match(/CD ([0-9.]+)/)?.[1]);
const stormInitialCooldown = Number(stormInitialSkill.match(/CD ([0-9.]+)/)?.[1]);

if (!(sparkInitialCooldown > 0 && sparkInitialCooldown < 9.6)) {
  throw new Error(`Spark first tunnel cooldown should be staggered below full cooldown: ${sparkInitialSkill}`);
}

if (!(stormInitialCooldown > 0 && stormInitialCooldown < 9.6)) {
  throw new Error(`Storm first gust cooldown should be staggered below full cooldown: ${stormInitialSkill}`);
}

elements.get("leftType").value = "split";
elements.get("rightType").value = "spike";
elements.get("resetButton").trigger("click");
const splitTitle = elements.get("matchupTitle").textContent || elements.get("matchupTitle").innerHTML;
const splitHp = Number(elements.get("redHpText").textContent);
const knightHp = Number(elements.get("blueHpText").textContent);
const knightSkill = elements.get("blueSkill").textContent;

if (!splitTitle.includes("分裂球") || !splitTitle.includes("骑士球")) {
  throw new Error(`Split/Knight matchup title did not update: ${splitTitle}`);
}

if (splitHp !== 200) {
  throw new Error(`Split ball should start at 200 HP: ${splitHp}`);
}

if (knightHp !== 100) {
  throw new Error(`Knight ball should use unified 100 HP: ${knightHp}`);
}

if (!knightSkill.includes("骑士")) {
  throw new Error(`Knight skill HUD missing renamed identity: ${knightSkill}`);
}

elements.get("leftType").value = "vampire";
elements.get("rightType").value = "storm";
elements.get("resetButton").trigger("click");
const vampireSkillAtStart = elements.get("redSkill").textContent;
const vampireInitialCooldown = Number(vampireSkillAtStart.match(/CD ([0-9]+)/)?.[1]);

if (!(vampireInitialCooldown > 0 && vampireInitialCooldown <= 13)) {
  throw new Error(`Vampire should begin with a staggered attach cooldown: ${vampireSkillAtStart}`);
}

elements.get("leftType").value = "vampire";
elements.get("rightType").value = "poison";
elements.get("resetButton").trigger("click");

for (let frame = 0; frame < 420; frame += 1) {
  const callback = rafCallback;
  if (!callback) throw new Error("requestAnimationFrame callback was not scheduled");
  rafCallback = null;
  callback(frame * 16.67);
}

elements.get("speedFast").trigger("click");
elements.get("pauseButton").trigger("click");
elements.get("pauseButton").trigger("click");

for (let frame = 420; frame < 820; frame += 1) {
  const callback = rafCallback;
  if (!callback) throw new Error("requestAnimationFrame callback was not scheduled");
  rafCallback = null;
  callback(frame * 16.67);
}

const keydown = windowListeners.get("keydown");
keydown({ code: "KeyR", preventDefault() {} });

for (let frame = 820; frame < 940; frame += 1) {
  const callback = rafCallback;
  if (!callback) throw new Error("requestAnimationFrame callback was not scheduled");
  rafCallback = null;
  callback(frame * 16.67);
}

const redHp = Number(elements.get("redHpText").textContent);
const blueHp = Number(elements.get("blueHpText").textContent);
const roundState = elements.get("roundState").textContent;

if (!Number.isFinite(redHp) || redHp < 0 || redHp > 120) {
  throw new Error(`Invalid red HP HUD value: ${elements.get("redHpText").textContent}`);
}

if (!Number.isFinite(blueHp) || blueHp < 0 || blueHp > 120) {
  throw new Error(`Invalid blue HP HUD value: ${elements.get("blueHpText").textContent}`);
}

if (!roundState) {
  throw new Error("Round state HUD is empty");
}

const redSkill = elements.get("redSkill").textContent;
const blueSkill = elements.get("blueSkill").textContent;
const matchupTitle = elements.get("matchupTitle").textContent || elements.get("matchupTitle").innerHTML;

if (!matchupTitle.includes("吸血鬼球") || !matchupTitle.includes("毒球")) {
  throw new Error(`Matchup title did not update for selected archetypes: ${matchupTitle}`);
}

if (!redSkill.includes("附身") && !redSkill.includes("吸血")) {
  throw new Error(`Vampire skill HUD missing: ${redSkill}`);
}

if (!blueSkill.includes("毒")) {
  throw new Error(`Poison skill HUD missing: ${blueSkill}`);
}

console.log(`smoke ok: red=${redHp}, blue=${blueHp}, state=${roundState}, ${redSkill}, ${blueSkill}`);
