(function () {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const ui = {
    redHpText: document.getElementById("redHpText"),
    blueHpText: document.getElementById("blueHpText"),
    redHpFill: document.getElementById("redHpFill"),
    blueHpFill: document.getElementById("blueHpFill"),
    redSkill: document.getElementById("redSkill"),
    blueSkill: document.getElementById("blueSkill"),
    roundState: document.getElementById("roundState"),
    matchupTitle: document.getElementById("matchupTitle"),
    leftName: document.getElementById("leftName"),
    rightName: document.getElementById("rightName"),
    leftDot: document.getElementById("leftDot"),
    rightDot: document.getElementById("rightDot"),
    leftType: document.getElementById("leftType"),
    rightType: document.getElementById("rightType"),
    pauseButton: document.getElementById("pauseButton"),
    pauseIcon: document.getElementById("pauseIcon"),
    resetButton: document.getElementById("resetButton"),
    randomButton: document.getElementById("randomButton"),
    matchupButton: document.getElementById("matchupButton"),
    dummyButton: document.getElementById("dummyButton"),
    speedSlow: document.getElementById("speedSlow"),
    speedNormal: document.getElementById("speedNormal"),
    speedFast: document.getElementById("speedFast"),
    speedUltra: document.getElementById("speedUltra"),
    resultPanel: document.getElementById("resultPanel"),
    resultKicker: document.getElementById("resultKicker"),
    resultTitle: document.getElementById("resultTitle"),
    resultButton: document.getElementById("resultButton"),
  };

  const WORLD = { width: 720, height: 720 };
  const WORLD_AREA = WORLD.width * WORLD.height;
  const TAU = Math.PI * 2;
  const PERIMETER = (WORLD.width + WORLD.height) * 2;
  const ICE = { highEnd: 2, lowEnd: 3, maxAge: 3 };
  const POISON = { damageEnd: 5.8, maxAge: 7, stackTime: 5, maxStacks: 4, immunityTime: 10 };
  const DOMAIN_MAX_AGE = 10;
  const MAX_TRAILS = 84;
  const MAX_POISON_PATCHES = 82;
  const POISON_PATCH_RADIUS = { min: 52, max: 70 };
  const FROST_AURA_BONUS = 26;
  const FROST_FREEZE_TIME = 0.82;
  const FROST_DAMAGE_INTERVAL = 1;
  const FROST_DAMAGE_PER_TICK = 1;
  const FROST_FIRST_DAMAGE_DELAY = 0;
  const ICE_CONTACT_EXIT_GRACE = 0.12;
  const DOMAIN_DAMAGE_INTERVAL = 1;
  const DOMAIN_FIRST_DAMAGE_DELAY = 0;
  const POISON_LAYER_DAMAGE = [1, 1, 1, 1];
  const POISON_UPGRADE_INTERVAL = 1;
  const THREAT_RADIUS_BONUS = 46;
  const KNIGHT_SPIKE_DAMAGE = 4.5;
  const KNIGHT_BODY_DAMAGE = 4.5;
  const KNIGHT_DAMAGE_REDUCTION = 0.5;
  const SPARK_AURA_DAMAGE = 2;
  const SPARK_TRAIL_DAMAGE = 2;
  const SPARK_TICK_INTERVAL = 0.75;
  const SPARK_AURA_RADIUS_BONUS = 58;
  const SPARK_INVULN_WINDOW = 0.5;
  const LIGHTNING_TRAIL_LIFE = 5.5;
  const SPLIT_BURST_DAMAGE = 4;
  const SPLIT_SMALL_CONTACT_DAMAGE_BONUS = 1;
  const WIND_RADIUS = 268;
  const WIND_BLAST_DAMAGE = 3;
  const WIND_FIELD_LIFE = 2.2;
  const TORNADO_LIFE = 4.2;
  const TRAINING_DUMMY_HP = 500;
  const WALL_ACCEL_MIN_SPEED = 250;
  const WALL_ACCEL_NORMAL_RATIO = 0.45;
  const WALL_PRESSURE_TIME = 3;
  const WALL_PRESSURE_WINDOW = 3;
  const WALL_PRESSURE_HITS = 4;
  const BODY_PHASE_TIME = 1.35;
  const PADDLE_MODES = ["both", "left", "right", "off"];
  const PADDLE_LABELS = { both: "ALL", left: "1", right: "2", off: "OFF" };
  const PADDLE_COLORS = { both: "#effcff", left: "#ff666a", right: "#72dcff", off: "#7d8794" };
  const PADDLE_WIDTH = 172;
  const PADDLE_BASE_Y = WORLD.height - 16;
  const PADDLE_CURVE_HEIGHT = 31;
  const PADDLE_MOVE_SPEED = 420;
  const PADDLE_BOUNCE_SPEED = 330;
  const PADDLE_NORMAL_BIAS = 0.28;
  const PADDLE_TANGENT_INFLUENCE = 0.28;
  const PADDLE_BUMP_TIME = 0.22;
  const PADDLE_BUMP_COOLDOWN = 0.48;
  const PADDLE_BUMP_BOOST = 165;
  const ELASTIC_RESTITUTION = 1.22;
  const VAMPIRE_ATTACH_RADIUS = 58;
  const VAMPIRE_COOLDOWN = 13;
  const VAMPIRE_INVULN_WINDOW = 0.5;
  const TUNNEL_COOLDOWN = 10;
  const WIND_COOLDOWN = 10;

  const ARCHETYPES = {
    cutter: {
      name: "领域球",
      skill: "领域切割",
      color: "#ff343b",
      light: "#ffb6ac",
      rim: "#9b060d",
      hp: 100,
      r: 30,
      speed: 220,
    },
    frost: {
      name: "冰霜球",
      skill: "寒气冰迹",
      color: "#72dcff",
      light: "#effcff",
      rim: "#2f94c5",
      hp: 100,
      r: 31,
      speed: 210,
    },
    vampire: {
      name: "吸血鬼球",
      skill: "附身吸血",
      color: "#d65cff",
      light: "#ffd9ff",
      rim: "#5d197a",
      hp: 100,
      r: 29,
      speed: 166,
    },
    poison: {
      name: "毒球",
      skill: "叠毒污染",
      color: "#78f064",
      light: "#efffe7",
      rim: "#267b23",
      hp: 100,
      r: 30,
      speed: 218,
    },
    spike: {
      name: "骑士球",
      skill: "重甲长刺",
      color: "#f4c75e",
      light: "#fff2c3",
      rim: "#9a6516",
      hp: 100,
      r: 35,
      speed: 190,
    },
    spark: {
      name: "雷暴球",
      skill: "闪电隧穿",
      color: "#ffe45a",
      light: "#fff9cb",
      rim: "#a98016",
      hp: 100,
      r: 29,
      speed: 305,
    },
    storm: {
      name: "风暴球",
      skill: "风场龙卷",
      color: "#8ff7d2",
      light: "#e9fff7",
      rim: "#287a67",
      hp: 100,
      r: 30,
      speed: 214,
    },
    split: {
      name: "分裂球",
      skill: "撞击分裂",
      color: "#ff9a56",
      light: "#ffe0c4",
      rim: "#974214",
      hp: 200,
      r: 34,
      speed: 208,
    },
  };

  const TYPE_KEYS = Object.keys(ARCHETYPES);
  const TRAINING_DUMMY_DEF = {
    name: "训练木桩",
    skill: "受击统计",
    color: "#b5793c",
    light: "#ffe1a8",
    rim: "#5f3217",
    hp: TRAINING_DUMMY_HP,
    r: 44,
    speed: 0,
  };

  let width = 1;
  let height = 1;
  let dpr = 1;
  let lastTime = 0;
  let selectedSpeed = 1;
  let rng = mulberry32(20260627);
  let nextBallId = 1;
  let savedRightType = "frost";
  let arena = { x: 0, y: 0, size: 1, scale: 1 };

  const input = {
    paddleLeft: false,
    paddleRight: false,
  };

  const state = {
    status: "running",
    winner: null,
    paused: false,
    time: 0,
    contactCooldown: 0,
    hitPulse: 0,
    trainingMode: false,
    trainingStats: freshTrainingStats(),
    red: null,
    blue: null,
    balls: [],
    trails: [],
    domains: [],
    poisonPatches: [],
    windFields: [],
    tornadoes: [],
    lightningTrails: [],
    paddle: freshPaddle(),
    arcs: [],
    sparks: [],
    texts: [],
  };

  function mulberry32(seed) {
    return function random() {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function distance(a, b, c, d) {
    return Math.hypot(a - c, b - d);
  }

  function freshTrainingStats() {
    return {
      totalDamage: 0,
      hits: 0,
      lastDamage: 0,
      lastSource: "待命",
      lastTime: 0,
    };
  }

  function freshPaddle() {
    return {
      x: WORLD.width / 2,
      y: PADDLE_BASE_Y,
      width: PADDLE_WIDTH,
      mode: "both",
      bump: 0,
      bumpCooldown: 0,
      pulse: 0,
      vx: 0,
      hits: 0,
    };
  }

  function formatTime(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const mins = String(Math.floor(total / 60)).padStart(2, "0");
    const secs = String(total % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }

  function selectedType(side) {
    const select = side === "left" ? ui.leftType : ui.rightType;
    return ARCHETYPES[select.value] ? select.value : side === "left" ? "cutter" : "frost";
  }

  function resetBattle(randomized) {
    if (randomized) {
      rng = mulberry32((Date.now() ^ Math.floor(Math.random() * 1000000)) >>> 0);
    }

    nextBallId = 1;
    Object.assign(state, {
      status: "running",
      winner: null,
      paused: false,
      time: 0,
      contactCooldown: 0,
      hitPulse: 0,
      trainingStats: freshTrainingStats(),
      balls: [],
      trails: [],
      domains: [],
      poisonPatches: [],
      windFields: [],
      tornadoes: [],
      lightningTrails: [],
      paddle: freshPaddle(),
      arcs: [],
      sparks: [],
      texts: [],
    });

    state.red = makeBall("left", selectedType("left"), randomized);
    state.blue = state.trainingMode ? makeTrainingDummy() : makeBall("right", selectedType("right"), randomized);
    state.balls = [state.red, state.blue];
    pinTrainingDummy();
    ui.resultPanel.hidden = true;
    updateHud();
  }

  function initialSkillCooldown(type) {
    if (type === "vampire") return 3.2 + rng() * 6.1;
    if (type === "spark") return 1.8 + rng() * 6.6;
    if (type === "storm") return 2.2 + rng() * 6.2;
    return 0;
  }

  function makeBall(side, type, randomized, overrides = {}) {
    const def = ARCHETYPES[type];
    const isLeft = side === "left";
    const defaultAngle = isLeft ? Math.PI - 0.78 : -0.58;
    const angle = randomized ? rng() * TAU : defaultAngle;
    const jitter = randomized ? 0.86 + rng() * 0.3 : 1;

    const hp = overrides.hp ?? def.hp;
    const firstCooldown = overrides.initialCooldown ?? initialSkillCooldown(type);
    const spawnX = overrides.x ?? (randomized ? 150 + rng() * 420 : isLeft ? 520 : 195);
    const spawnY = overrides.y ?? (randomized ? 150 + rng() * 420 : isLeft ? 260 : 530);
    const ball = {
      id: nextBallId++,
      side,
      type,
      def,
      x: spawnX,
      y: spawnY,
      prevX: spawnX,
      prevY: spawnY,
      vx: Math.cos(angle) * def.speed * jitter,
      vy: Math.sin(angle) * def.speed * jitter,
      r: def.r,
      hp,
      maxHp: hp,
      frozen: 0,
      freezeMomentum: null,
      stunned: 0,
      invulnerable: 0,
      iceTick: 0,
      iceContactTime: 0,
      iceExitTime: 0,
      iceGraceFreeze: false,
      domainTick: 0,
      domainContactTime: 0,
      bodyPhase: 0,
      damageGlow: 0,
      inHazard: false,
      dotCooldown: 0,
      wallCooldown: type === "cutter" || type === "storm" ? rng() * 0.7 : 0,
      trailTimer: type === "frost" ? rng() * 0.2 : 0,
      chillTick: 0,
      lastTrail: null,
      pendingCut: null,
      leechCooldown: type === "vampire" ? firstCooldown : 0,
      leechTime: 0,
      attachedTo: null,
      leechTicks: 0,
      leechTickTimer: 0,
      retreatTime: 0,
      arcCooldown: type === "spark" ? firstCooldown : 0,
      gustCooldown: type === "storm" ? firstCooldown : 0,
      poisonSelfTimer: 3,
      poisonImmune: 0,
      poisonUpgradeCooldown: 0,
      poisonWallCooldown: type === "poison" ? rng() * 1.15 : 0,
      splitCooldown: 0,
      paddleCooldown: 0,
      poisonStacks: [],
      bodyTouches: new Map(),
      sparkTouches: new Map(),
      spikeContacts: new Map(),
      wallPressure: {
        side: null,
        time: 0,
        hits: [],
      },
      stats: {
        cuts: 0,
        trails: 0,
        poisons: 0,
        drains: 0,
        spikes: 0,
        arcs: 0,
        gusts: 0,
        splits: 0,
      },
    };
    ball.vx = overrides.vx ?? ball.vx;
    ball.vy = overrides.vy ?? ball.vy;
    updateSplitBody(ball);
    return ball;
  }

  function makeTrainingDummy() {
    const x = WORLD.width / 2;
    const y = WORLD.height / 2;
    return {
      id: nextBallId++,
      side: "right",
      type: "dummy",
      def: TRAINING_DUMMY_DEF,
      x,
      y,
      prevX: x,
      prevY: y,
      vx: 0,
      vy: 0,
      r: TRAINING_DUMMY_DEF.r,
      hp: TRAINING_DUMMY_DEF.hp,
      maxHp: TRAINING_DUMMY_DEF.hp,
      frozen: 0,
      freezeMomentum: null,
      stunned: 0,
      invulnerable: 0,
      iceTick: 0,
      iceContactTime: 0,
      iceExitTime: 0,
      iceGraceFreeze: false,
      domainTick: 0,
      domainContactTime: 0,
      bodyPhase: 0,
      damageGlow: 0,
      inHazard: false,
      dotCooldown: 0,
      wallCooldown: 0,
      trailTimer: 0,
      chillTick: 0,
      lastTrail: null,
      pendingCut: null,
      leechCooldown: 0,
      leechTime: 0,
      attachedTo: null,
      leechTicks: 0,
      leechTickTimer: 0,
      retreatTime: 0,
      arcCooldown: 0,
      gustCooldown: 0,
      poisonSelfTimer: 3,
      poisonImmune: 0,
      poisonUpgradeCooldown: 0,
      poisonWallCooldown: 0,
      splitCooldown: 0,
      paddleCooldown: 0,
      poisonStacks: [],
      bodyTouches: new Map(),
      sparkTouches: new Map(),
      spikeContacts: new Map(),
      wallPressure: {
        side: null,
        time: 0,
        hits: [],
      },
      stats: {
        cuts: 0,
        trails: 0,
        poisons: 0,
        drains: 0,
        spikes: 0,
        arcs: 0,
        gusts: 0,
        splits: 0,
      },
    };
  }

  function isTrainingDummy(ball) {
    return ball?.type === "dummy";
  }

  function pinTrainingDummy() {
    if (!state.trainingMode || !isTrainingDummy(state.blue)) return;
    const dummy = state.blue;
    dummy.x = WORLD.width / 2;
    dummy.y = WORLD.height / 2;
    dummy.prevX = dummy.x;
    dummy.prevY = dummy.y;
    dummy.vx = 0;
    dummy.vy = 0;
  }

  function resize() {
    dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    width = Math.max(320, Math.floor(window.innerWidth || 960));
    height = Math.max(420, Math.floor(window.innerHeight || 720));
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const compact = width < 720;
    const topReserve = compact ? 224 : 142;
    const bottomReserve = compact ? 76 : 80;
    const usableW = Math.max(280, width - 28);
    const usableH = Math.max(280, height - topReserve - bottomReserve);
    const side = Math.max(280, Math.min(usableW, usableH));
    arena = {
      x: Math.floor((width - side) / 2),
      y: Math.floor(topReserve + Math.max(0, (usableH - side) / 2)),
      size: side,
      scale: side / WORLD.width,
    };
  }

  function update(dt) {
    const step = dt * selectedSpeed;
    state.time += step;
    state.contactCooldown = Math.max(0, state.contactCooldown - step);
    state.hitPulse = Math.max(0, state.hitPulse - step);
    updatePaddle(step);

    for (const ball of aliveBalls()) {
      tickBallTimers(ball, step);
      applyPoisonDamage(ball, step);
    }

    for (const ball of aliveBalls()) {
      updateVampire(ball, nearestEnemy(ball), step);
      updateSpark(ball, nearestEnemy(ball));
      updateStorm(ball);
    }

    for (const ball of aliveBalls()) leaveFrostTrail(ball, step);
    for (const ball of aliveBalls()) moveBall(ball, step);
    collideAllBalls();
    for (const ball of aliveBalls()) handleWallCollision(ball, step);
    pinTrainingDummy();
    applyFieldHazards(step);
    ageEffects(step);
    pinTrainingDummy();
    checkWinner();
    updateHud();
  }

  function aliveBalls() {
    return state.balls.filter((ball) => ball.hp > 0);
  }

  function sideBalls(side) {
    return aliveBalls().filter((ball) => ball.side === side);
  }

  function nearestEnemy(ball) {
    let nearest = null;
    let best = Infinity;
    for (const enemy of aliveBalls()) {
      if (enemy.side === ball.side) continue;
      const d = distance(ball.x, ball.y, enemy.x, enemy.y);
      if (d < best) {
        best = d;
        nearest = enemy;
      }
    }
    return nearest;
  }

  function tickBallTimers(ball, dt) {
    const wasFrozen = ball.frozen > 0;
    ball.frozen = Math.max(0, ball.frozen - dt);
    ball.stunned = Math.max(0, ball.stunned - dt);
    ball.invulnerable = Math.max(0, ball.invulnerable - dt);
    ball.bodyPhase = Math.max(0, ball.bodyPhase - dt);
    ball.damageGlow = Math.max(0, ball.damageGlow - dt * 2.2);
    ball.dotCooldown = Math.max(0, ball.dotCooldown - dt);
    ball.wallCooldown = Math.max(0, ball.wallCooldown - dt);
    ball.leechCooldown = Math.max(0, ball.leechCooldown - dt);
    ball.leechTime = Math.max(0, ball.leechTime - dt);
    ball.leechTickTimer = Math.max(0, ball.leechTickTimer - dt);
    ball.retreatTime = Math.max(0, ball.retreatTime - dt);
    ball.arcCooldown = Math.max(0, ball.arcCooldown - dt);
    ball.gustCooldown = Math.max(0, ball.gustCooldown - dt);
    ball.poisonWallCooldown = Math.max(0, ball.poisonWallCooldown - dt);
    ball.poisonImmune = Math.max(0, ball.poisonImmune - dt);
    ball.poisonUpgradeCooldown = Math.max(0, ball.poisonUpgradeCooldown - dt);
    ball.splitCooldown = Math.max(0, ball.splitCooldown - dt);
    ball.paddleCooldown = Math.max(0, (ball.paddleCooldown ?? 0) - dt);
    ball.poisonSelfTimer = Math.max(0, ball.poisonSelfTimer - dt);
    ball.inHazard = false;

    if (ball.type === "spark" && ball.arcCooldown > 0 && ball.arcCooldown <= SPARK_INVULN_WINDOW) {
      grantInvulnerability(ball, Math.min(SPARK_INVULN_WINDOW, ball.arcCooldown));
    }

    if (wasFrozen && ball.frozen <= 0) restoreFrozenMomentum(ball);

    for (let index = ball.wallPressure.hits.length - 1; index >= 0; index -= 1) {
      if (state.time - ball.wallPressure.hits[index] > WALL_PRESSURE_WINDOW) ball.wallPressure.hits.splice(index, 1);
    }

    if (ball.type === "poison" && ball.poisonSelfTimer <= 0) {
      ball.poisonSelfTimer += 3;
      dealDamage(ball, 1, "毒蚀");
      addText("-毒蚀", ball.x, ball.y - ball.r - 18, ball.def.color);
    }

    for (let index = ball.poisonStacks.length - 1; index >= 0; index -= 1) {
      ball.poisonStacks[index].age += dt;
      if (ball.poisonStacks[index].age > POISON.stackTime) ball.poisonStacks.splice(index, 1);
    }
  }

  function applyPoisonDamage(ball, dt) {
    const stacks = ball.poisonStacks.length;
    if (stacks === 0) return;
    if (isInvulnerable(ball)) return;
    const rate = poisonDamageRate(stacks);
    ball.inHazard = true;
    dealDamage(ball, rate * dt, "中毒");
    if (ball.dotCooldown <= 0) {
      addText(`毒x${stacks}`, ball.x, ball.y - ball.r - 18, "#a7ff72");
      ball.dotCooldown = 0.62;
    }
  }

  function poisonDamageRate(stacks) {
    let rate = 0;
    for (let index = 0; index < stacks && index < POISON_LAYER_DAMAGE.length; index += 1) {
      rate += POISON_LAYER_DAMAGE[index];
    }
    return rate;
  }

  function updateVampire(ball, target, dt) {
    if (ball.type !== "vampire" || ball.hp <= 0) return;
    if (ball.attachedTo) {
      const host = state.balls.find((candidate) => candidate.id === ball.attachedTo && candidate.hp > 0);
      if (!host) {
        detachVampire(ball, target);
        return;
      }
      const motion = normalize(host.vx, host.vy);
      const side = { x: -motion.y || 1, y: motion.x || 0 };
      ball.x = host.x - motion.x * (host.r * 0.55) + side.x * host.r * 0.22;
      ball.y = host.y - motion.y * (host.r * 0.55) + side.y * host.r * 0.22;
      ball.vx = host.vx * 0.15;
      ball.vy = host.vy * 0.15;
      grantInvulnerability(ball, VAMPIRE_INVULN_WINDOW);
      host.inHazard = true;

      if (ball.leechTickTimer <= 0) {
        ball.leechTickTimer = 0.42;
        ball.leechTicks += 1;
        ball.stats.drains += 1;
        dealDamage(host, 2, "吸血");
        heal(ball, 1);
        addText("吸血", ball.x, ball.y - ball.r - 18, "#f2a4ff");
      }

      if (ball.leechTicks >= 3) detachVampire(ball, host);
      return;
    }

    if (!target || target.hp <= 0) return;
    const dx = target.x - ball.x;
    const dy = target.y - ball.y;
    const dist = Math.max(1, Math.hypot(dx, dy));

    if (ball.retreatTime > 0) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.vx -= nx * 620 * dt;
      ball.vy -= ny * 620 * dt;
      limitBallSpeed(ball, 1.45);
      return;
    }

    if (ball.leechCooldown <= 0 && dist < target.r + VAMPIRE_ATTACH_RADIUS) {
      ball.attachedTo = target.id;
      ball.leechTicks = 0;
      ball.leechTickTimer = 0;
      ball.leechCooldown = VAMPIRE_COOLDOWN;
      grantInvulnerability(ball, VAMPIRE_INVULN_WINDOW);
      addText("附身", target.x, target.y - target.r - 18, "#f2a4ff");
    }
  }

  function detachVampire(ball, host) {
    ball.attachedTo = null;
    ball.leechTicks = 0;
    ball.leechTickTimer = 0;
    ball.retreatTime = 0.9;
    ball.leechCooldown = VAMPIRE_COOLDOWN;
    grantInvulnerability(ball, VAMPIRE_INVULN_WINDOW);
    const motion = host ? normalize(host.vx, host.vy) : normalize(ball.vx, ball.vy);
    const turn = rng() > 0.5 ? 1 : -1;
    const px = -motion.y * turn || 1;
    const py = motion.x * turn || 0;
    ball.vx = px * ball.def.speed * 1.28;
    ball.vy = py * ball.def.speed * 1.28;
    addText("脱离", ball.x, ball.y - ball.r - 18, "#f2a4ff");
  }

  function normalize(x, y) {
    const len = Math.hypot(x, y);
    if (len < 0.001) return { x: 1, y: 0, len: 0 };
    return { x: x / len, y: y / len, len };
  }

  function grantInvulnerability(ball, duration) {
    ball.invulnerable = Math.max(ball.invulnerable ?? 0, duration);
  }

  function isInvulnerable(ball) {
    return (ball.invulnerable ?? 0) > 0;
  }

  function cyclePaddleMode() {
    const paddle = state.paddle || (state.paddle = freshPaddle());
    const current = Math.max(0, PADDLE_MODES.indexOf(paddle.mode));
    paddle.mode = PADDLE_MODES[(current + 1) % PADDLE_MODES.length];
    paddle.pulse = 1;
    addText(PADDLE_LABELS[paddle.mode], paddle.x, paddle.y - PADDLE_CURVE_HEIGHT - 20, paddleColor(paddle));
  }

  function updatePaddle(dt) {
    const paddle = state.paddle || (state.paddle = freshPaddle());
    const direction = (input.paddleRight ? 1 : 0) - (input.paddleLeft ? 1 : 0);
    paddle.vx = direction * PADDLE_MOVE_SPEED;
    paddle.x = clamp(paddle.x + paddle.vx * dt, paddle.width * 0.48, WORLD.width - paddle.width * 0.48);
    paddle.bump = Math.max(0, paddle.bump - dt);
    paddle.bumpCooldown = Math.max(0, paddle.bumpCooldown - dt);
    paddle.pulse = Math.max(0, paddle.pulse - dt * 3.8);
  }

  function triggerPaddleBump() {
    const paddle = state.paddle || (state.paddle = freshPaddle());
    if (paddle.bumpCooldown > 0 || state.status !== "running") return;
    paddle.bump = PADDLE_BUMP_TIME;
    paddle.bumpCooldown = PADDLE_BUMP_COOLDOWN;
    paddle.pulse = 1;
    addText("顶", paddle.x, paddle.y - PADDLE_CURVE_HEIGHT - 24, paddleColor(paddle));
  }

  function paddleAllowsBall(ball) {
    const mode = state.paddle?.mode ?? "both";
    if (mode === "off") return false;
    if (mode === "both") return true;
    return ball.side === mode;
  }

  function paddleColor(paddle = state.paddle) {
    return PADDLE_COLORS[paddle?.mode ?? "both"] || PADDLE_COLORS.both;
  }

  function paddleShape() {
    const paddle = state.paddle || (state.paddle = freshPaddle());
    const bumpRatio = PADDLE_BUMP_TIME > 0 ? paddle.bump / PADDLE_BUMP_TIME : 0;
    return {
      paddle,
      bumpRatio,
      halfWidth: paddle.width * (0.5 + bumpRatio * 0.18),
      curveHeight: PADDLE_CURVE_HEIGHT * (1 + bumpRatio * 0.72),
      lineWidth: 14 + bumpRatio * 12,
    };
  }

  function reflectPaddleVelocity(ball, normal, tangent, bumpRatio, paddle) {
    const incomingSpeed = Math.hypot(ball.vx, ball.vy);
    const targetSpeed = Math.max(incomingSpeed, ball.def.speed * 1.08, PADDLE_BOUNCE_SPEED) + bumpRatio * PADDLE_BUMP_BOOST;
    const incoming = ball.vx * normal.x + ball.vy * normal.y;
    let reflectedX = ball.vx;
    let reflectedY = ball.vy;

    if (incoming < 0) {
      reflectedX -= 2 * incoming * normal.x;
      reflectedY -= 2 * incoming * normal.y;
    } else {
      reflectedX = normal.x * targetSpeed;
      reflectedY = normal.y * targetSpeed;
    }

    const reflected = normalize(reflectedX, reflectedY);
    const bias = PADDLE_NORMAL_BIAS + bumpRatio * 0.18;
    let direction = normalize(reflected.x + normal.x * bias, reflected.y + normal.y * bias);
    if (direction.len < 0.001 || direction.y > -0.08) direction = normal;

    ball.vx = direction.x * targetSpeed + tangent.x * paddle.vx * PADDLE_TANGENT_INFLUENCE;
    ball.vy = direction.y * targetSpeed + tangent.y * paddle.vx * PADDLE_TANGENT_INFLUENCE;

    const minUpward = ball.def.speed * 0.12 + bumpRatio * 70;
    if (ball.vy > -minUpward) {
      const corrected = normalize(ball.vx, -minUpward);
      ball.vx = corrected.x * targetSpeed;
      ball.vy = corrected.y * targetSpeed;
    }
  }

  function applyPaddleBounce(ball) {
    if (!state.paddle || isTrainingDummy(ball) || ball.hp <= 0 || ball.attachedTo) return false;
    if ((ball.paddleCooldown ?? 0) > 0 || !paddleAllowsBall(ball)) return false;

    const { paddle, bumpRatio, halfWidth, curveHeight } = paddleShape();
    const localRaw = (ball.x - paddle.x) / halfWidth;
    if (Math.abs(localRaw) > 1 + ball.r / halfWidth) return false;

    const local = clamp(localRaw, -1, 1);
    const surfaceY = paddle.y - curveHeight * (1 - local * local);
    const bottom = ball.y + ball.r;
    const previousBottom = (ball.prevY ?? ball.y) + ball.r;
    const topLimit = surfaceY - 12 - bumpRatio * 18;
    const bottomLimit = paddle.y + 26;

    if (bottom < topLimit || ball.y - ball.r > bottomLimit) return false;
    if (previousBottom > surfaceY + 16 && ball.vy < 0 && bumpRatio <= 0) return false;

    const slope = (2 * curveHeight * local) / halfWidth;
    const normal = normalize(-slope, -1);
    const tangent = normalize(1, slope);
    reflectPaddleVelocity(ball, normal, tangent, bumpRatio, paddle);
    ball.y = Math.min(ball.y, surfaceY - ball.r - 1);
    ball.paddleCooldown = 0.18 + bumpRatio * 0.06;
    paddle.hits += 1;
    paddle.pulse = 1;
    onWallHit(ball, { x: clamp(ball.x, 0, WORLD.width), y: WORLD.height, side: "bottom", nx: 0, ny: -1 });
    addBurst(ball.x, surfaceY, paddleColor(paddle), 9 + Math.round(bumpRatio * 8));
    if (bumpRatio > 0.2) addText("BOOST", ball.x, ball.y - ball.r - 14, paddleColor(paddle));
    return true;
  }

  function freezeBall(ball, duration) {
    if (isInvulnerable(ball)) return;
    if (ball.frozen <= 0 && !ball.freezeMomentum) {
      ball.freezeMomentum = { vx: ball.vx, vy: ball.vy, speed: Math.hypot(ball.vx, ball.vy) };
    }
    ball.frozen = Math.max(ball.frozen, duration);
  }

  function restoreFrozenMomentum(ball) {
    if (!ball.freezeMomentum) return;
    const stored = normalize(ball.freezeMomentum.vx, ball.freezeMomentum.vy);
    const current = normalize(ball.vx, ball.vy);
    const direction = current.len > 28 ? current : stored;
    const targetSpeed = clamp(
      Math.max(current.len, ball.freezeMomentum.speed, ball.def.speed * 0.82),
      ball.def.speed * 0.68,
      ball.def.speed * (ball.type === "spark" ? 1.35 : 1.18),
    );
    ball.vx = direction.x * targetSpeed;
    ball.vy = direction.y * targetSpeed;
    ball.freezeMomentum = null;
    nudgeVelocity(ball, 0.08);
  }

  function updateSpark(ball, target) {
    if (ball.type !== "spark" || ball.hp <= 0 || ball.arcCooldown > 0) return;
    const origin = { x: ball.x, y: ball.y };
    let dir = normalize(ball.vx, ball.vy);
    if (target && target.hp > 0) {
      const toTarget = normalize(target.x - ball.x, target.y - ball.y);
      dir = normalize(dir.x * 0.35 + toTarget.x * 0.65, dir.y * 0.35 + toTarget.y * 0.65);
    }
    const jump = 340;
    ball.x = clamp(ball.x + dir.x * jump, ball.r, WORLD.width - ball.r);
    ball.y = clamp(ball.y + dir.y * jump, ball.r, WORLD.height - ball.r);
    ball.vx = dir.x * ball.def.speed * 1.24;
    ball.vy = dir.y * ball.def.speed * 1.24;
    ball.arcCooldown = TUNNEL_COOLDOWN;
    grantInvulnerability(ball, SPARK_INVULN_WINDOW);
    ball.stats.arcs += 1;
    state.lightningTrails.push({
      ownerId: ball.id,
      x1: origin.x,
      y1: origin.y,
      x2: ball.x,
      y2: ball.y,
      age: 0,
      life: LIGHTNING_TRAIL_LIFE,
      color: ball.def.color,
      touched: new Map(),
    });
    addText("隧穿", ball.x, ball.y - ball.r - 18, "#fff06d");
  }

  function updateStorm(ball) {
    if (ball.type !== "storm" || ball.hp <= 0 || ball.gustCooldown > 0) return;
    ball.gustCooldown = WIND_COOLDOWN;
    ball.stats.gusts += 1;
    state.windFields.push({
      ownerId: ball.id,
      x: ball.x,
      y: ball.y,
      age: 0,
      life: WIND_FIELD_LIFE,
      radius: WIND_RADIUS,
      color: ball.def.color,
      hitIds: new Set(),
    });
    addText("风场", ball.x, ball.y - ball.r - 18, "#b7ffe9");
  }

  function leaveFrostTrail(ball, dt) {
    if (ball.type !== "frost" || ball.hp <= 0) return;
    ball.trailTimer -= dt;
    if (ball.trailTimer > 0) return;
    ball.trailTimer = 0.18;

    const prev = ball.lastTrail || { x: ball.x, y: ball.y };
    const trail = {
      ownerId: ball.id,
      x: ball.x,
      y: ball.y,
      px: prev.x,
      py: prev.y,
      r: ball.r + 12 + rng() * 4,
      age: 0,
      shards: [],
    };

    state.trails.push(trail);
    ball.stats.trails += 1;
    if (state.trails.length > MAX_TRAILS) state.trails.shift();
    ball.lastTrail = { x: ball.x, y: ball.y };
  }

  function moveBall(ball, dt) {
    if (isTrainingDummy(ball)) {
      ball.prevX = ball.x;
      ball.prevY = ball.y;
      ball.vx = 0;
      ball.vy = 0;
      return;
    }
    if (ball.attachedTo) return;
    ball.prevX = ball.x;
    ball.prevY = ball.y;
    if (ball.frozen > 0 || ball.stunned > 0) {
      addFrostSpark(ball.x, ball.y, ball.stunned > 0 ? "#fff06d" : "#c9f5ff");
      return;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    applyPaddleBounce(ball);
    limitBallSpeed(ball, ball.type === "spark" ? 1.85 : 1.55);
    handleWallCollision(ball, dt);
  }

  function handleWallCollision(ball, dt = 0) {
    if (isTrainingDummy(ball)) return;
    const hits = [];

    if (ball.x - ball.r < 0 || (ball.x - ball.r <= 0.001 && ball.vx < 0)) {
      ball.x = ball.r;
      ball.vx = Math.abs(ball.vx);
      hits.push({ x: 0, y: clamp(ball.y, 0, WORLD.height), side: "left", nx: 1, ny: 0 });
    } else if (ball.x + ball.r > WORLD.width || (WORLD.width - ball.x - ball.r <= 0.001 && ball.vx > 0)) {
      ball.x = WORLD.width - ball.r;
      ball.vx = -Math.abs(ball.vx);
      hits.push({ x: WORLD.width, y: clamp(ball.y, 0, WORLD.height), side: "right", nx: -1, ny: 0 });
    }

    if (ball.y - ball.r < 0 || (ball.y - ball.r <= 0.001 && ball.vy < 0)) {
      ball.y = ball.r;
      ball.vy = Math.abs(ball.vy);
      hits.push({ x: clamp(ball.x, 0, WORLD.width), y: 0, side: "top", nx: 0, ny: 1 });
    } else if (ball.y + ball.r > WORLD.height || (WORLD.height - ball.y - ball.r <= 0.001 && ball.vy > 0)) {
      ball.y = WORLD.height - ball.r;
      ball.vy = -Math.abs(ball.vy);
      hits.push({ x: clamp(ball.x, 0, WORLD.width), y: WORLD.height, side: "bottom", nx: 0, ny: -1 });
    }

    if (hits.length === 0) return;
    applyWallAcceleration(ball, hits);
    recordWallPressure(ball, hits[0], dt);
    nudgeVelocity(ball, 0.05);
    for (const hit of hits) addWallSpark(hit, ball.def.color);
    onWallHit(ball, hits[0]);
  }

  function applyWallAcceleration(ball, hits) {
    for (const hit of hits) {
      const normalSpeed = ball.vx * hit.nx + ball.vy * hit.ny;
      const desired = Math.max(WALL_ACCEL_MIN_SPEED * WALL_ACCEL_NORMAL_RATIO, ball.def.speed * 0.72);
      if (normalSpeed >= desired) continue;
      const boost = desired - normalSpeed;
      ball.vx += hit.nx * boost;
      ball.vy += hit.ny * boost;
    }

    const speed = Math.hypot(ball.vx, ball.vy);
    const target = Math.max(speed, WALL_ACCEL_MIN_SPEED, ball.def.speed * 0.95);
    if (speed > 0.001 && speed < target) {
      ball.vx = (ball.vx / speed) * target;
      ball.vy = (ball.vy / speed) * target;
    }
    limitBallSpeed(ball, ball.type === "spark" ? 1.9 : 1.6);
  }

  function recordWallPressure(ball, hit, dt) {
    if (ball.wallPressure.side === hit.side) {
      ball.wallPressure.time += dt;
    } else {
      ball.wallPressure.side = hit.side;
      ball.wallPressure.time = dt;
    }

    ball.wallPressure.hits.push(state.time);
    while (ball.wallPressure.hits.length > 0 && state.time - ball.wallPressure.hits[0] > WALL_PRESSURE_WINDOW) {
      ball.wallPressure.hits.shift();
    }

    if (ball.wallPressure.time >= WALL_PRESSURE_TIME || ball.wallPressure.hits.length >= WALL_PRESSURE_HITS) {
      activateBodyPhase(ball);
      ball.wallPressure.time = 0;
      ball.wallPressure.hits = [];
    }
  }

  function activateBodyPhase(ball) {
    if (ball.bodyPhase > 0) return;
    ball.bodyPhase = BODY_PHASE_TIME;
    addText("虚化", ball.x, ball.y - ball.r - 18, "#d7fbff");
  }

  function isBodyPhaseImmune(ball) {
    return ball.bodyPhase > 0 || ball.type === "vampire";
  }

  function onWallHit(ball, point) {
    if (ball.type === "cutter" && ball.wallCooldown <= 0) {
      recordCutWallHit(ball, point);
      ball.wallCooldown = 0.28;
    }

    if (ball.type === "poison" && ball.poisonWallCooldown <= 0) {
      addPoisonPatch(ball, point);
      ball.poisonWallCooldown = 0.5;
    }

    if (ball.type === "storm" && ball.wallCooldown <= 0) {
      addTornado(ball, point);
      ball.wallCooldown = 0.65;
    }
  }

  function nudgeVelocity(ball, amount) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed < 1) return;
    const angle = Math.atan2(ball.vy, ball.vx) + (rng() - 0.5) * amount;
    ball.vx = Math.cos(angle) * speed;
    ball.vy = Math.sin(angle) * speed;
  }

  function limitBallSpeed(ball, multiplier) {
    const speed = Math.hypot(ball.vx, ball.vy);
    const max = ball.def.speed * multiplier;
    if (speed <= max || speed < 1) return;
    ball.vx = (ball.vx / speed) * max;
    ball.vy = (ball.vy / speed) * max;
  }

  function effectiveRadius(ball) {
    if (ball.type === "spike") return ball.r + THREAT_RADIUS_BONUS;
    if (ball.type === "spark") return ball.r + SPARK_AURA_RADIUS_BONUS;
    return ball.r;
  }

  function recordCutWallHit(ball, point) {
    if (!ball.pendingCut) {
      ball.pendingCut = { ...point };
      return;
    }

    if (ball.pendingCut.side === point.side || distance(ball.pendingCut.x, ball.pendingCut.y, point.x, point.y) < 56) {
      ball.pendingCut = { ...point };
      return;
    }

    const cut = makeCut(ball.pendingCut, point);
    if (!cut) {
      ball.pendingCut = { ...point };
      return;
    }

    ball.pendingCut = null;
    ball.stats.cuts += 1;
    state.hitPulse = 0.16;
    state.domains.unshift({
      ...cut,
      ownerId: ball.id,
      ownerSide: ball.side,
      color: ball.def.color,
      age: 0,
      maxAge: DOMAIN_MAX_AGE,
    });
    const owned = state.domains.filter((domain) => domain.ownerId === ball.id);
    if (owned.length > 2) {
      const remove = owned[owned.length - 1];
      state.domains.splice(state.domains.indexOf(remove), 1);
    }
    addSlashSparks(cut.p1, cut.p2, ball.def.color);
    addText("CUT", (cut.p1.x + cut.p2.x) / 2, (cut.p1.y + cut.p2.y) / 2, ball.def.color);
  }

  function makeCut(p1, p2) {
    const pathA = clockwisePath(p1, p2);
    const pathB = clockwisePath(p2, p1);
    if (pathA.length < 3 || pathB.length < 3) return null;

    const areaA = polygonArea(pathA);
    const areaB = polygonArea(pathB);
    const polygon = areaA <= areaB ? pathA : pathB;
    const area = Math.min(areaA, areaB);
    if (area < WORLD_AREA * 0.08 || area > WORLD_AREA * 0.52) return null;

    return {
      p1: { x: p1.x, y: p1.y },
      p2: { x: p2.x, y: p2.y },
      polygon,
      area,
    };
  }

  function clockwisePath(start, end) {
    const startS = perimeterPosition(start);
    let endS = perimeterPosition(end);
    if (endS <= startS) endS += PERIMETER;

    const corners = [
      { s: 0, x: 0, y: 0 },
      { s: WORLD.width, x: WORLD.width, y: 0 },
      { s: WORLD.width + WORLD.height, x: WORLD.width, y: WORLD.height },
      { s: WORLD.width * 2 + WORLD.height, x: 0, y: WORLD.height },
      { s: PERIMETER, x: 0, y: 0 },
    ];

    const points = [{ x: start.x, y: start.y }];
    const between = [];
    for (const corner of corners) {
      for (const offset of [0, PERIMETER]) {
        const s = corner.s + offset;
        if (s > startS + 0.001 && s < endS - 0.001) between.push({ s, x: corner.x, y: corner.y });
      }
    }

    between.sort((a, b) => a.s - b.s);
    for (const point of between) points.push({ x: point.x, y: point.y });
    points.push({ x: end.x, y: end.y });
    return points;
  }

  function perimeterPosition(point) {
    if (point.side === "top") return clamp(point.x, 0, WORLD.width);
    if (point.side === "right") return WORLD.width + clamp(point.y, 0, WORLD.height);
    if (point.side === "bottom") return WORLD.width + WORLD.height + (WORLD.width - clamp(point.x, 0, WORLD.width));
    return WORLD.width * 2 + WORLD.height + (WORLD.height - clamp(point.y, 0, WORLD.height));
  }

  function polygonArea(points) {
    let sum = 0;
    for (let index = 0; index < points.length; index += 1) {
      const current = points[index];
      const next = points[(index + 1) % points.length];
      sum += current.x * next.y - next.x * current.y;
    }
    return Math.abs(sum) / 2;
  }

  function pointInPolygon(point, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
      const a = polygon[i];
      const b = polygon[j];
      const crosses = a.y > point.y !== b.y > point.y;
      if (!crosses) continue;
      const x = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
      if (point.x < x) inside = !inside;
    }
    return inside;
  }

  function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 0.001) return distance(px, py, x1, y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return distance(px, py, x1 + dx * t, y1 + dy * t);
  }

  function pointToCircleDistance(px, py, cx, cy, radius) {
    return Math.max(0, distance(px, py, cx, cy) - radius);
  }

  function segmentToSegmentDistance(a1, a2, b1, b2) {
    if (segmentsIntersect(a1, a2, b1, b2)) return 0;
    return Math.min(
      pointToSegmentDistance(a1.x, a1.y, b1.x, b1.y, b2.x, b2.y),
      pointToSegmentDistance(a2.x, a2.y, b1.x, b1.y, b2.x, b2.y),
      pointToSegmentDistance(b1.x, b1.y, a1.x, a1.y, a2.x, a2.y),
      pointToSegmentDistance(b2.x, b2.y, a1.x, a1.y, a2.x, a2.y),
    );
  }

  function segmentsIntersect(a1, a2, b1, b2) {
    const d1 = cross(a1, a2, b1);
    const d2 = cross(a1, a2, b2);
    const d3 = cross(b1, b2, a1);
    const d4 = cross(b1, b2, a2);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
      return true;
    }
    return onSegment(a1, a2, b1, d1) || onSegment(a1, a2, b2, d2) || onSegment(b1, b2, a1, d3) || onSegment(b1, b2, a2, d4);
  }

  function cross(a, b, p) {
    return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
  }

  function onSegment(a, b, p, area) {
    if (Math.abs(area) > 0.001) return false;
    return p.x >= Math.min(a.x, b.x) - 0.001 && p.x <= Math.max(a.x, b.x) + 0.001 && p.y >= Math.min(a.y, b.y) - 0.001 && p.y <= Math.max(a.y, b.y) + 0.001;
  }

  function pointToPolygonEdges(point, polygon) {
    let best = Infinity;
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index];
      const b = polygon[(index + 1) % polygon.length];
      best = Math.min(best, pointToSegmentDistance(point.x, point.y, a.x, a.y, b.x, b.y));
    }
    return best;
  }

  function tornadoPolygon(tornado) {
    const length = 142;
    const width = 78;
    const center = { x: tornado.x, y: tornado.y };
    const tip = center;
    const baseCenter = {
      x: center.x + tornado.inward.x * length,
      y: center.y + tornado.inward.y * length,
    };
    const tangent = tornado.horizontalWall ? { x: 1, y: 0 } : { x: 0, y: 1 };
    return [
      {
        x: baseCenter.x + tangent.x * width * 0.5,
        y: baseCenter.y + tangent.y * width * 0.5,
      },
      {
        x: baseCenter.x - tangent.x * width * 0.5,
        y: baseCenter.y - tangent.y * width * 0.5,
      },
      tip,
    ];
  }

  function addPoisonPatch(ball, point) {
    const radius = POISON_PATCH_RADIUS.min + rng() * (POISON_PATCH_RADIUS.max - POISON_PATCH_RADIUS.min);
    const patch = {
      ownerId: ball.id,
      x: point.x,
      y: point.y,
      side: point.side,
      r: radius,
      age: 0,
      maxAge: POISON.maxAge,
      color: ball.def.color,
      touched: new Map(),
      splats: [],
    };

    for (const oldPatch of state.poisonPatches) {
      if (oldPatch.ownerId !== ball.id || oldPatch.side !== point.side) continue;
      if (distance(oldPatch.x, oldPatch.y, point.x, point.y) > oldPatch.r + patch.r * 0.72) continue;
      oldPatch.age = 0;
      oldPatch.r = Math.min(84, Math.max(oldPatch.r, patch.r * 1.05));
      oldPatch.touched.clear();
    }

    for (let index = 0; index < 7; index += 1) {
      patch.splats.push({
        dx: (rng() - 0.5) * radius * 1.45,
        dy: (rng() - 0.5) * radius * 1.45,
        r: 7 + rng() * 13,
      });
    }

    state.poisonPatches.push(patch);
    if (state.poisonPatches.length > MAX_POISON_PATCHES) state.poisonPatches.shift();
  }

  function addTornado(ball, point) {
    const horizontalWall = point.side === "top" || point.side === "bottom";
    const parallelSpeed = horizontalWall ? ball.vx : ball.vy;
    const direction = parallelSpeed >= 0 ? 1 : -1;
    const inward = {
      x: point.side === "left" ? 1 : point.side === "right" ? -1 : 0,
      y: point.side === "top" ? 1 : point.side === "bottom" ? -1 : 0,
    };
    state.tornadoes.push({
      ownerId: ball.id,
      x: point.x,
      y: point.y,
      side: point.side,
      horizontalWall,
      direction,
      inward,
      age: 0,
      life: TORNADO_LIFE,
      color: ball.def.color,
      touched: new Map(),
      hitIds: new Set(),
    });
    addText("龙卷", point.x, point.y, "#b7ffe9");
  }

  function collideAllBalls() {
    const balls = aliveBalls();
    for (let i = 0; i < balls.length; i += 1) {
      for (let j = i + 1; j < balls.length; j += 1) {
        if (balls[i].side === balls[j].side) continue;
        collidePair(balls[i], balls[j]);
      }
    }
  }

  function collidePair(left, right) {
    if (left.attachedTo === right.id || right.attachedTo === left.id) return;
    if (isBodyPhaseImmune(left) || isBodyPhaseImmune(right)) return;
    const dx = right.x - left.x;
    const dy = right.y - left.y;
    const dist = Math.hypot(dx, dy);
    const minDist = left.r + right.r;
    if (dist <= 0.001 || dist >= minDist) return;

    const nx = dx / dist;
    const ny = dy / dist;
    const overlap = minDist - dist;
    const leftMass = ballMass(left);
    const rightMass = ballMass(right);
    const totalMass = leftMass + rightMass;
    left.x -= nx * overlap * (rightMass / totalMass);
    left.y -= ny * overlap * (rightMass / totalMass);
    right.x += nx * overlap * (leftMass / totalMass);
    right.y += ny * overlap * (leftMass / totalMass);

    const relative = (right.vx - left.vx) * nx + (right.vy - left.vy) * ny;
    if (relative < 0) {
      const impulse = -relative * ELASTIC_RESTITUTION;
      left.vx -= nx * impulse * (rightMass / totalMass);
      left.vy -= ny * impulse * (rightMass / totalMass);
      right.vx += nx * impulse * (leftMass / totalMass);
      right.vy += ny * impulse * (leftMass / totalMass);
    }

    restoreCollisionSpeed(left, -nx, -ny);
    restoreCollisionSpeed(right, nx, ny);

    if (state.contactCooldown > 0) return;
    const leftDamage = contactDamageTo(left, right);
    const rightDamage = contactDamageTo(right, left);
    dealDamage(left, leftDamage, `${right.def.name}撞击`);
    dealDamage(right, rightDamage, `${left.def.name}撞击`);
    applyContactEffects(left, right);
    applyContactEffects(right, left);
    handleSplitOnHit(left, right, -nx, -ny);
    handleSplitOnHit(right, left, nx, ny);
    state.contactCooldown = 0.35;
    if (leftDamage > 0) addText(`-${Math.ceil(leftDamage)}`, left.x, left.y - left.r - 12, left.def.color);
    if (rightDamage > 0) addText(`-${Math.ceil(rightDamage)}`, right.x, right.y - right.r - 12, right.def.color);
    addBurst((left.x + right.x) / 2, (left.y + right.y) / 2, "#ffffff", 16);
  }

  function restoreCollisionSpeed(ball, nx, ny) {
    const speed = Math.hypot(ball.vx, ball.vy);
    const minSpeed = ball.def.speed * 0.62;
    if (speed >= minSpeed) return;
    const current = normalize(ball.vx, ball.vy);
    const useNormal = current.len < 18 || current.x * nx + current.y * ny < 0.2;
    const dx = useNormal ? nx : current.x;
    const dy = useNormal ? ny : current.y;
    ball.vx = dx * minSpeed;
    ball.vy = dy * minSpeed;
  }

  function contactDamageTo(target, attacker) {
    if (isTrainingDummy(attacker)) return 0;
    if (!canTakeCollisionDamage(target)) return 0;
    if (attacker.type === "spark") return 0;
    if (hadSpikeContact(target, attacker)) return 0;
    let damage = 2.0;
    if (attacker.type === "spike") damage = Math.max(damage, KNIGHT_BODY_DAMAGE);
    if (attacker.type === "split" && splitTier(attacker) <= 2) damage += SPLIT_SMALL_CONTACT_DAMAGE_BONUS;
    if (target.type === "spike") damage = Math.max(1.2, damage - 0.7);
    return damage;
  }

  function hadSpikeContact(target, attacker) {
    return attacker.type === "spike" && attacker.spikeContacts?.get(target.id) === true;
  }

  function canTakeCollisionDamage(ball) {
    return (ball.frozen ?? 0) <= 0 && !isInvulnerable(ball);
  }

  function ballMass(ball) {
    if (isTrainingDummy(ball)) return 9999;
    if (ball.type === "spike") return 3.2;
    if (ball.type === "cutter" || ball.type === "frost") return 2.1;
    if (ball.type === "split") {
      const tier = splitTier(ball);
      if (tier >= 4) return 2.1;
      if (tier === 3) return 1.25;
      return 0.65;
    }
    if (ball.type === "storm" || ball.type === "poison") return 0.65;
    return 1.2;
  }

  function applyContactEffects(attacker, target) {
    if (isInvulnerable(target)) return;
    if (attacker.type === "poison") applyPoison(target, 1, attacker);
    if (attacker.type === "spike") attacker.stats.spikes += 1;
  }

  function handleSplitOnHit(ball, target, nx, ny) {
    if (ball.type !== "split" || ball.hp <= 20 || ball.splitCooldown > 0 || target.hp <= 0 || isInvulnerable(target)) return;
    splitBallAgainstTarget(ball, target, nx, ny);
  }

  function splitBallAgainstTarget(ball, target, nx, ny) {
    const half = Math.floor(ball.hp / 2);
    if (half <= 0) return;
    ball.hp = half;
    ball.maxHp = Math.max(half, ball.maxHp / 2);
    ball.splitCooldown = 1.2;
    updateSplitBody(ball);
    const tangent = { x: -ny, y: nx };
    const clone = makeBall(ball.side, "split", true, {
      hp: half,
      x: clamp(ball.x + tangent.x * (ball.r + 12), ball.r, WORLD.width - ball.r),
      y: clamp(ball.y + tangent.y * (ball.r + 12), ball.r, WORLD.height - ball.r),
      vx: ball.vx * 0.82 + tangent.x * 115,
      vy: ball.vy * 0.82 + tangent.y * 115,
    });
    clone.maxHp = half;
    clone.splitCooldown = 1.2;
    updateSplitBody(clone);
    ball.vx = ball.vx * 0.82 - tangent.x * 115;
    ball.vy = ball.vy * 0.82 - tangent.y * 115;
    state.balls.push(clone);
    ball.stats.splits += 1;
    dealDamage(target, SPLIT_BURST_DAMAGE, "分裂爆裂");
    addText("分裂", ball.x, ball.y - ball.r - 18, ball.def.color);
    addText("-爆裂", target.x, target.y - target.r - 18, ball.def.color);
    addBurst(target.x, target.y, ball.def.color, 14);
  }

  function updateSplitBody(ball) {
    if (ball.type !== "split") return;
    const tier = splitTier(ball);
    ball.r = 13 + tier * 4;
  }

  function splitTier(ball) {
    return clamp(Math.ceil(Math.max(1, ball.hp) / 20), 1, 5);
  }

  function refreshPoisonStacks(target) {
    for (const stack of target.poisonStacks) {
      stack.age = 0;
    }
  }

  function applyPoison(target, stacks, source) {
    if (target.hp <= 0 || source.hp <= 0 || target.poisonImmune > 0 || isInvulnerable(target)) return false;
    if (target.poisonUpgradeCooldown > 0) return false;
    if (target.poisonStacks.length >= POISON.maxStacks) return false;
    refreshPoisonStacks(target);
    let added = 0;
    for (let index = 0; index < Math.min(stacks, 1); index += 1) {
      if (target.poisonStacks.length >= POISON.maxStacks) break;
      target.poisonStacks.push({ age: 0, sourceId: source.id });
      added += 1;
    }
    if (target.poisonStacks.length >= POISON.maxStacks) {
      target.poisonImmune = POISON.immunityTime;
    }
    if (added <= 0) return false;
    target.poisonUpgradeCooldown = POISON_UPGRADE_INTERVAL;
    source.stats.poisons += added;
    target.inHazard = true;
    target.damageGlow = 1;
    return true;
  }

  function applyFieldHazards(dt) {
    for (const ball of aliveBalls()) {
      if (isInvulnerable(ball)) continue;
      applyIceHazards(ball, dt);
      applyDomainHazards(ball, dt);
      applyPoisonPatchHazards(ball);
      applyPoisonBodyHazards(ball);
      applySpikeHazards(ball, dt);
      applySparkAuraHazards(ball, dt);
      applyLightningHazards(ball, dt);
      applyWindHazards(ball, dt);
      applyTornadoHazards(ball);
      applySplitContactHazards(ball);
    }
  }

  function tickHazardDamage(ball, contactKey, tickKey, dt, damage, interval, delay, sourceLabel) {
    ball[contactKey] += dt;
    let nextTick = ball[tickKey] > 0 ? ball[tickKey] : delay;
    let triggered = false;
    let guard = 0;
    while (ball[contactKey] + 0.000001 >= nextTick && guard < 6) {
      dealDamage(ball, damage, sourceLabel);
      nextTick += interval;
      triggered = true;
      guard += 1;
    }
    ball[tickKey] = nextTick;
    return triggered;
  }

  function applyIceHazards(ball, dt) {
    let freezeHit = false;
    let coldHit = false;

    for (const frost of aliveBalls()) {
      if (frost.id === ball.id || frost.type !== "frost") continue;
      if (distance(ball.x, ball.y, frost.x, frost.y) <= ball.r + frost.r + FROST_AURA_BONUS) {
        freezeHit = true;
        coldHit = true;
        break;
      }
    }

    for (const trail of state.trails) {
      if (trail.ownerId === ball.id || trail.age > ICE.lowEnd) continue;
      if (pointToSegmentDistance(ball.x, ball.y, trail.px, trail.py, trail.x, trail.y) > ball.r + trail.r) continue;
      coldHit = true;
      if (trail.age <= ICE.highEnd) freezeHit = true;
      if (freezeHit) break;
    }

    if (!freezeHit && !coldHit) {
      ball.iceExitTime += dt;
      if (ball.iceContactTime > 0 && ball.iceExitTime < ICE_CONTACT_EXIT_GRACE) {
        const graceFreeze = ball.iceGraceFreeze === true;
        ball.inHazard = true;
        tickHazardDamage(
          ball,
          "iceContactTime",
          "iceTick",
          dt,
          FROST_DAMAGE_PER_TICK,
          FROST_DAMAGE_INTERVAL,
          FROST_FIRST_DAMAGE_DELAY,
          graceFreeze ? "高级冰迹" : "低级冰迹",
        );
        return;
      }
      if (ball.iceExitTime >= ICE_CONTACT_EXIT_GRACE) {
        ball.iceContactTime = 0;
        ball.iceTick = 0;
        ball.iceGraceFreeze = false;
      }
      return;
    }
    ball.iceExitTime = 0;
    ball.iceGraceFreeze = freezeHit;
    ball.inHazard = true;
    tickHazardDamage(
      ball,
      "iceContactTime",
      "iceTick",
      dt,
      FROST_DAMAGE_PER_TICK,
      FROST_DAMAGE_INTERVAL,
      FROST_FIRST_DAMAGE_DELAY,
      freezeHit ? "高级冰迹" : "低级冰迹",
    );
    if (freezeHit) freezeBall(ball, FROST_FREEZE_TIME);
    if (ball.dotCooldown <= 0) {
      addText(freezeHit ? "冻结" : "-ICE", ball.x, ball.y - ball.r - 16, "#9eeeff");
      ball.dotCooldown = freezeHit ? 1.35 : 1.1;
    }
  }

  function applyDomainHazards(ball, dt) {
    let hit = false;
    for (const domain of state.domains) {
      if (domain.ownerId === ball.id || !pointInPolygon(ball, domain.polygon)) continue;
      hit = true;
      ball.inHazard = true;
      tickHazardDamage(ball, "domainContactTime", "domainTick", dt, 1, DOMAIN_DAMAGE_INTERVAL, DOMAIN_FIRST_DAMAGE_DELAY, "领域");
      if (ball.dotCooldown <= 0) {
        addText("-ZONE", ball.x, ball.y - ball.r - 16, domain.color);
        ball.dotCooldown = 1;
      }
    }
    if (!hit) {
      ball.domainContactTime = 0;
      ball.domainTick = 0;
    }
  }

  function applyPoisonPatchHazards(ball) {
    for (const patch of state.poisonPatches) {
      if (patch.ownerId === ball.id || patch.age > POISON.damageEnd) continue;
      if (distance(ball.x, ball.y, patch.x, patch.y) > ball.r + patch.r) continue;
      const lastTouch = patch.touched.get(ball.id) ?? -10;
      if (patch.age - lastTouch < 0.92) continue;
      patch.touched.set(ball.id, patch.age);
      const owner = state.balls.find((candidate) => candidate.id === patch.ownerId) || state.red;
      if (applyPoison(ball, 1, owner)) addText("中毒", ball.x, ball.y - ball.r - 16, patch.color);
    }
  }

  function applyPoisonBodyHazards(ball) {
    for (const poison of aliveBalls()) {
      if (poison.id === ball.id || poison.side === ball.side || poison.type !== "poison") continue;
      if (distance(ball.x, ball.y, poison.x, poison.y) > ball.r + poison.r + 6) continue;
      const lastTouch = poison.bodyTouches.get(ball.id) ?? -10;
      if (state.time - lastTouch < 0.85) continue;
      poison.bodyTouches.set(ball.id, state.time);
      if (applyPoison(ball, 1, poison)) addText("沾毒", ball.x, ball.y - ball.r - 16, poison.def.color);
    }
  }

  function applySpikeHazards(ball, dt) {
    for (const knight of aliveBalls()) {
      if (knight.id === ball.id || knight.side === ball.side || knight.type !== "spike") continue;
      const currentOuter = pointToCircleDistance(ball.x, ball.y, knight.x, knight.y, effectiveRadius(knight));
      const sweptOuter = Math.max(
        0,
        pointToSegmentDistance(knight.x, knight.y, ball.prevX, ball.prevY, ball.x, ball.y) - effectiveRadius(knight),
      );
      const nearestOuter = Math.min(currentOuter, sweptOuter);
      if (nearestOuter > ball.r + 4) continue;
      const bodyOverlap = distance(ball.x, ball.y, knight.x, knight.y) <= ball.r + knight.r;
      if (bodyOverlap && !isBodyPhaseImmune(ball)) continue;
      ball.inHazard = true;
      const wasTouching = knight.spikeContacts.get(ball.id) === true;
      if (!wasTouching) {
        knight.spikeContacts.set(ball.id, true);
        knight.stats.spikes += 1;
        dealDamage(ball, KNIGHT_SPIKE_DAMAGE, "骑士长刺");
        addText("-长刺", ball.x, ball.y - ball.r - 16, knight.def.color);
      }
      continue;
    }

    for (const knight of aliveBalls()) {
      if (knight.side === ball.side || knight.type !== "spike") continue;
      const dist = distance(ball.x, ball.y, knight.x, knight.y);
      if (dist > ball.r + effectiveRadius(knight) + 12) knight.spikeContacts.delete(ball.id);
    }
  }

  function applySparkAuraHazards(ball, dt) {
    for (const spark of aliveBalls()) {
      if (spark.id === ball.id || spark.side === ball.side || spark.type !== "spark") continue;
      const swept = segmentToSegmentDistance(
        { x: ball.prevX, y: ball.prevY },
        { x: ball.x, y: ball.y },
        { x: spark.prevX, y: spark.prevY },
        { x: spark.x, y: spark.y },
      );
      const current = distance(ball.x, ball.y, spark.x, spark.y);
      if (current > ball.r + effectiveRadius(spark) && swept > ball.r + effectiveRadius(spark)) continue;
      ball.inHazard = true;
      const lastTouch = spark.sparkTouches.get(ball.id) ?? -10;
      if (state.time - lastTouch >= SPARK_TICK_INTERVAL) {
        spark.sparkTouches.set(ball.id, state.time);
        dealDamage(ball, SPARK_AURA_DAMAGE, "雷圈");
        addText("雷圈", ball.x, ball.y - ball.r - 16, spark.def.color);
      }
    }
  }

  function applyLightningHazards(ball, dt) {
    for (const trail of state.lightningTrails) {
      if (trail.ownerId === ball.id) continue;
      const ballPathDistance = pointToSegmentDistance(ball.x, ball.y, trail.x1, trail.y1, trail.x2, trail.y2);
      const sweptDistance = segmentToSegmentDistance(
        { x: ball.prevX, y: ball.prevY },
        { x: ball.x, y: ball.y },
        { x: trail.x1, y: trail.y1 },
        { x: trail.x2, y: trail.y2 },
      );
      if (ballPathDistance > ball.r + 30 && sweptDistance > ball.r + 30) continue;
      ball.inHazard = true;
      const lastTouch = trail.touched.get(ball.id) ?? -10;
      if (state.time - lastTouch < SPARK_TICK_INTERVAL) continue;
      trail.touched.set(ball.id, state.time);
      dealDamage(ball, SPARK_TRAIL_DAMAGE, "雷击");
      if (ball.dotCooldown <= 0) {
        addText("雷击", ball.x, ball.y - ball.r - 16, trail.color);
        ball.dotCooldown = 0.45;
      }
    }
  }

  function applyWindHazards(ball, dt) {
    for (const wind of state.windFields) {
      if (wind.ownerId === ball.id) continue;
      const dx = ball.x - wind.x;
      const dy = ball.y - wind.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      if (dist > wind.radius + ball.r) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const force = 820 * (1 - dist / (wind.radius + ball.r));
      ball.vx += nx * force * dt;
      ball.vy += ny * force * dt;
      limitBallSpeed(ball, ball.type === "spark" ? 1.85 : 1.62);
      if (!wind.hitIds.has(ball.id)) {
        wind.hitIds.add(ball.id);
        dealDamage(ball, WIND_BLAST_DAMAGE, "飓风");
        addText("-飓风", ball.x, ball.y - ball.r - 16, wind.color);
      }
      ball.inHazard = true;
    }
  }

  function applyTornadoHazards(ball) {
    for (const tornado of state.tornadoes) {
      if (tornado.ownerId === ball.id) continue;
      const polygon = tornadoPolygon(tornado);
      if (!pointInPolygon(ball, polygon) && pointToPolygonEdges(ball, polygon) > ball.r) continue;
      const lastTouch = tornado.touched.get(ball.id) ?? -10;
      if (tornado.age - lastTouch < 0.8) continue;
      tornado.touched.set(ball.id, tornado.age);
      ball.inHazard = true;
      dealDamage(ball, 2, "龙卷");
      addText("-龙卷", ball.x, ball.y - ball.r - 16, tornado.color);
    }
  }

  function applySplitContactHazards(ball) {
    if (ball.type !== "split" || ball.hp <= 20 || ball.splitCooldown > 0) return;
    for (const target of aliveBalls()) {
      if (target.side === ball.side || target.hp <= 0) continue;
      if (isInvulnerable(target)) continue;
      const swept = segmentToSegmentDistance(
        { x: ball.prevX, y: ball.prevY },
        { x: ball.x, y: ball.y },
        { x: target.prevX, y: target.prevY },
        { x: target.x, y: target.y },
      );
      const current = distance(ball.x, ball.y, target.x, target.y);
      const reach = ball.r + target.r + 3;
      if (current > reach && swept > reach) continue;
      const dir = normalize(target.x - ball.x, target.y - ball.y);
      splitBallAgainstTarget(ball, target, -dir.x, -dir.y);
      return;
    }
  }

  function dealDamage(ball, amount, sourceLabel = "伤害") {
    if (state.status !== "running" || amount <= 0) return;
    if (isInvulnerable(ball)) return;
    amount = applyDomainGuard(ball, amount);
    amount = applyKnightArmor(ball, amount);
    if (amount <= 0) return;
    if (ball.type === "split") amount *= splitDamageMultiplier(ball);
    const actual = Math.min(amount, ball.hp);
    ball.hp = clamp(ball.hp - amount, 0, ball.maxHp);
    ball.damageGlow = 1;
    updateSplitBody(ball);
    recordTrainingDamage(ball, actual, sourceLabel);
  }

  function recordTrainingDamage(ball, amount, sourceLabel) {
    if (!isTrainingDummy(ball) || amount <= 0) return;
    const stats = state.trainingStats;
    stats.totalDamage += amount;
    stats.hits += 1;
    stats.lastDamage = amount;
    stats.lastSource = sourceLabel;
    stats.lastTime = state.time;
  }

  function applyDomainGuard(ball, amount) {
    if (!isCutterInsideOwnDomain(ball)) return amount;
    return Math.min(amount, Math.max(0.5, amount - 1));
  }

  function applyKnightArmor(ball, amount) {
    if (ball.type !== "spike") return amount;
    return Math.max(0, amount - KNIGHT_DAMAGE_REDUCTION);
  }

  function isCutterInsideOwnDomain(ball) {
    return ball.type === "cutter" && state.domains.some((domain) => domain.ownerId === ball.id && pointInPolygon(ball, domain.polygon));
  }

  function splitDamageMultiplier(_ball) {
    return 1;
  }

  function heal(ball, amount) {
    if (amount <= 0) return;
    ball.hp = clamp(ball.hp + amount, 0, ball.maxHp);
  }

  function ageEffects(dt) {
    for (let index = state.trails.length - 1; index >= 0; index -= 1) {
      state.trails[index].age += dt;
      if (state.trails[index].age > ICE.maxAge) state.trails.splice(index, 1);
    }

    for (let index = state.domains.length - 1; index >= 0; index -= 1) {
      state.domains[index].age += dt;
      if (state.domains[index].age > state.domains[index].maxAge) state.domains.splice(index, 1);
    }

    for (let index = state.poisonPatches.length - 1; index >= 0; index -= 1) {
      state.poisonPatches[index].age += dt;
      if (state.poisonPatches[index].age > POISON.maxAge) state.poisonPatches.splice(index, 1);
    }

    for (let index = state.windFields.length - 1; index >= 0; index -= 1) {
      state.windFields[index].age += dt;
      if (state.windFields[index].age > state.windFields[index].life) state.windFields.splice(index, 1);
    }

    for (let index = state.tornadoes.length - 1; index >= 0; index -= 1) {
      const tornado = state.tornadoes[index];
      tornado.age += dt;
      const speed = 142;
      if (tornado.horizontalWall) tornado.x += tornado.direction * speed * dt;
      else tornado.y += tornado.direction * speed * dt;
      const out =
        tornado.x < -24 ||
        tornado.x > WORLD.width + 24 ||
        tornado.y < -24 ||
        tornado.y > WORLD.height + 24 ||
        tornado.age > tornado.life;
      if (out) state.tornadoes.splice(index, 1);
    }

    for (let index = state.lightningTrails.length - 1; index >= 0; index -= 1) {
      state.lightningTrails[index].age += dt;
      if (state.lightningTrails[index].age > state.lightningTrails[index].life) state.lightningTrails.splice(index, 1);
    }

    for (let index = state.arcs.length - 1; index >= 0; index -= 1) {
      state.arcs[index].age += dt;
      if (state.arcs[index].age > state.arcs[index].life) state.arcs.splice(index, 1);
    }

    for (let index = state.sparks.length - 1; index >= 0; index -= 1) {
      const spark = state.sparks[index];
      spark.age += dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      if (spark.age > spark.life) state.sparks.splice(index, 1);
    }

    for (let index = state.texts.length - 1; index >= 0; index -= 1) {
      const text = state.texts[index];
      text.age += dt;
      text.y -= 28 * dt;
      if (text.age > text.life) state.texts.splice(index, 1);
    }
  }

  function checkWinner() {
    if (state.status !== "running") return;
    const leftDead = sideBalls("left").length === 0;
    const rightDead = sideBalls("right").length === 0;
    if (!leftDead && !rightDead) return;

    state.status = "ended";
    state.winner = leftDead && rightDead ? "draw" : leftDead ? "right" : "left";
    ui.resultPanel.hidden = false;
    ui.resultKicker.textContent = state.winner === "draw" ? "同归于尽" : "胜负已分";
    ui.resultTitle.textContent =
      state.winner === "left" ? `${state.red.def.name}胜` : state.winner === "right" ? `${state.blue.def.name}胜` : "平局";
  }

  function addWallSpark(point, color) {
    addBurst(point.x, point.y, color, 10);
  }

  function addSlashSparks(p1, p2, color) {
    const count = 28;
    for (let index = 0; index < count; index += 1) {
      const t = index / Math.max(1, count - 1);
      addBurst(p1.x + (p2.x - p1.x) * t, p1.y + (p2.y - p1.y) * t, color, 1);
    }
  }

  function addBurst(x, y, color, count) {
    for (let index = 0; index < count; index += 1) {
      const angle = rng() * TAU;
      const speed = 60 + rng() * 230;
      state.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: 2 + rng() * 4,
        age: 0,
        life: 0.25 + rng() * 0.35,
        color,
      });
    }
  }

  function addFrostSpark(x, y, color) {
    if (rng() > 0.28) return;
    state.sparks.push({
      x: x + (rng() - 0.5) * 34,
      y: y + (rng() - 0.5) * 34,
      vx: (rng() - 0.5) * 35,
      vy: -20 - rng() * 55,
      r: 1.8 + rng() * 2.6,
      age: 0,
      life: 0.28 + rng() * 0.32,
      color,
    });
  }

  function addText(value, x, y, color) {
    state.texts.push({ value, x, y, color, age: 0, life: 0.76 });
  }

  function updateHud() {
    const leftHealth = sideHealth("left");
    const rightHealth = sideHealth("right");
    const leftHp = Math.ceil(leftHealth.hp);
    const rightHp = Math.ceil(rightHealth.hp);
    ui.redHpText.textContent = String(leftHp);
    ui.blueHpText.textContent = String(rightHp);
    ui.redHpFill.style.width = `${clamp((leftHealth.hp / leftHealth.maxHp) * 100, 0, 100)}%`;
    ui.blueHpFill.style.width = `${clamp((rightHealth.hp / rightHealth.maxHp) * 100, 0, 100)}%`;
    ui.redHpFill.style.background = healthGradient(state.red);
    ui.blueHpFill.style.background = healthGradient(state.blue);
    ui.leftDot.style.background = state.red.def.color;
    ui.rightDot.style.background = state.blue.def.color;
    ui.leftName.textContent = state.red.def.name;
    ui.rightName.textContent = state.blue.def.name;
    ui.redSkill.textContent = skillText(state.red);
    ui.blueSkill.textContent = skillText(state.blue);
    ui.matchupTitle.innerHTML = `${state.red.def.name} <span>VS</span> ${state.blue.def.name}`;
    if (state.trainingMode) ui.rightType.value = "dummy";
    ui.rightType.disabled = state.trainingMode;
    ui.dummyButton.classList.toggle("is-active", state.trainingMode);
    ui.dummyButton.setAttribute("aria-pressed", state.trainingMode ? "true" : "false");
    ui.pauseIcon.textContent = state.paused ? "▶" : "⏸";
    ui.pauseButton.setAttribute("aria-label", state.paused ? "继续" : "暂停");

    if (state.status === "ended") {
      ui.roundState.textContent =
        state.winner === "left" ? "LEFT WINS" : state.winner === "right" ? "RIGHT WINS" : "DRAW";
    } else if (state.paused) {
      ui.roundState.textContent = "PAUSED";
    } else {
      ui.roundState.textContent = formatTime(state.time);
    }
  }

  function healthGradient(ball) {
    if (isTrainingDummy(ball)) return "linear-gradient(90deg, #5f3217, #b5793c, #ffe1a8)";
    return `linear-gradient(90deg, ${ball.def.rim}, ${ball.def.color}, ${ball.def.light})`;
  }

  function sideHealth(side) {
    const balls = state.balls.filter((ball) => ball.side === side);
    return {
      hp: balls.reduce((total, ball) => total + Math.max(0, ball.hp), 0),
      maxHp: Math.max(1, balls.reduce((total, ball) => total + ball.maxHp, 0)),
    };
  }

  function skillText(ball) {
    if (isTrainingDummy(ball)) {
      const stats = state.trainingStats;
      const damage = stats.totalDamage.toFixed(1);
      const last = stats.hits > 0 ? `${stats.lastSource} ${stats.lastDamage.toFixed(2)}` : "待命";
      return `总伤 ${damage} / ${stats.hits}击 / 最近 ${last}`;
    }
    const poison = statusText(ball);
    if (ball.type === "cutter") {
      const active = state.domains.filter((domain) => domain.ownerId === ball.id).length;
      return `领域 ${active} / 开启 ${ball.stats.cuts}${poison}`;
    }
    if (ball.type === "frost") return `寒气 ${state.trails.filter((trail) => trail.ownerId === ball.id).length}${poison}`;
    if (ball.type === "vampire") {
      const mode = ball.attachedTo ? `附身 ${ball.leechTicks}/3` : ball.retreatTime > 0 ? "脱离" : `CD ${Math.ceil(ball.leechCooldown)}`;
      return `附身 ${mode}${poison}`;
    }
    if (ball.type === "poison") return `毒 ${ball.stats.poisons} / 层 ${ball.poisonStacks.length}`;
    if (ball.type === "spike") return `骑士长刺 ${ball.stats.spikes}${poison}`;
    if (ball.type === "spark") return `隧穿 ${ball.stats.arcs} / CD ${ball.arcCooldown.toFixed(1)}${poison}`;
    if (ball.type === "storm") return `风场 ${ball.stats.gusts} / CD ${ball.gustCooldown.toFixed(1)}${poison}`;
    const count = sideBalls(ball.side).filter((candidate) => candidate.type === "split").length;
    return `分裂 ${ball.stats.splits} / 个体 ${count}${poison}`;
  }

  function statusText(ball) {
    const poison = ball.poisonStacks.length ? ` / 中毒x${ball.poisonStacks.length}` : "";
    const immune = ball.poisonImmune > 0 ? ` / 免毒 ${Math.ceil(ball.poisonImmune)}` : "";
    const invulnerable = isInvulnerable(ball) ? ` / 无敌 ${ball.invulnerable.toFixed(1)}` : "";
    return `${poison}${immune}${invulnerable}`;
  }

  function setSpeed(speed) {
    selectedSpeed = speed;
    for (const button of [ui.speedSlow, ui.speedNormal, ui.speedFast, ui.speedUltra]) {
      button.classList.toggle("is-active", Number(button.dataset.speed) === speed);
    }
  }

  function randomizeMatchup() {
    ui.leftType.value = TYPE_KEYS[Math.floor(rng() * TYPE_KEYS.length)];
    if (state.trainingMode) {
      resetBattle(true);
      return;
    }
    do {
      ui.rightType.value = TYPE_KEYS[Math.floor(rng() * TYPE_KEYS.length)];
    } while (ui.rightType.value === ui.leftType.value && TYPE_KEYS.length > 1);
    resetBattle(true);
  }

  function toggleTrainingMode() {
    if (!state.trainingMode && ARCHETYPES[ui.rightType.value]) savedRightType = ui.rightType.value;
    state.trainingMode = !state.trainingMode;
    if (!state.trainingMode) ui.rightType.value = ARCHETYPES[savedRightType] ? savedRightType : "frost";
    resetBattle(false);
  }

  function render() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#050607";
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(arena.x, arena.y);
    ctx.scale(arena.scale, arena.scale);
    drawWorld();
    ctx.restore();
  }

  function drawWorld() {
    ctx.save();
    ctx.fillStyle = "#030405";
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);

    drawArenaFloor();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, WORLD.width, WORLD.height);
    ctx.clip();
    drawDomains();
    drawPoisonPatches();
    drawWindFields();
    drawTornadoes();
    drawLightningTrails();
    drawIceTrails();
    drawPendingCuts();
    drawPlayerPaddle();
    drawAuras();
    drawSparks();
    for (const ball of aliveBalls()) drawBall(ball);
    drawFloatingTexts();
    ctx.restore();
    drawArenaFrame();
    ctx.restore();
  }

  function drawArenaFloor() {
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
    ctx.lineWidth = 1;
    for (let x = 60; x < WORLD.width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD.height);
      ctx.stroke();
    }
    for (let y = 60; y < WORLD.height; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD.width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawDomains() {
    for (let index = state.domains.length - 1; index >= 0; index -= 1) {
      const domain = state.domains[index];
      const fade = clamp(1 - domain.age / domain.maxAge, 0, 1);
      const pulse = 0.72 + Math.sin((domain.age + index) * 10) * 0.06;

      ctx.save();
      ctx.globalAlpha = fade * 0.23 * pulse;
      ctx.fillStyle = domain.color;
      pathPolygon(domain.polygon);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = fade * 0.82;
      ctx.strokeStyle = domain.color;
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.shadowColor = domain.color;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(domain.p1.x, domain.p1.y);
      ctx.lineTo(domain.p2.x, domain.p2.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  function pathPolygon(points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) ctx.lineTo(points[index].x, points[index].y);
    ctx.closePath();
  }

  function drawPoisonPatches() {
    for (const patch of state.poisonPatches) {
      const fade = clamp(1 - patch.age / patch.maxAge, 0, 1);
      ctx.save();
      ctx.globalAlpha = fade * 0.54;
      ctx.fillStyle = patch.color;
      ctx.shadowColor = patch.color;
      ctx.shadowBlur = 16;
      for (const splat of patch.splats) {
        ctx.beginPath();
        ctx.arc(patch.x + splat.dx, patch.y + splat.dy, splat.r, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawWindFields() {
    for (const wind of state.windFields) {
      const t = clamp(wind.age / wind.life, 0, 1);
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.32;
      ctx.strokeStyle = wind.color;
      ctx.lineWidth = 7;
      ctx.shadowColor = wind.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(wind.x, wind.y, wind.radius * (0.68 + t * 0.32), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawTornadoes() {
    for (const tornado of state.tornadoes) {
      const fade = 1 - tornado.age / tornado.life;
      const polygon = tornadoPolygon(tornado);
      ctx.save();
      ctx.globalAlpha = clamp(fade, 0, 1) * 0.6;
      ctx.fillStyle = tornado.color;
      ctx.strokeStyle = tornado.color;
      ctx.lineWidth = 4;
      ctx.shadowColor = tornado.color;
      ctx.shadowBlur = 16;
      pathPolygon(polygon);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawLightningTrails() {
    for (const trail of state.lightningTrails) {
      const fade = 1 - trail.age / trail.life;
      ctx.save();
      ctx.globalAlpha = clamp(fade, 0, 1);
      ctx.strokeStyle = trail.color;
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.shadowColor = trail.color;
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(trail.x1, trail.y1);
      const midX = (trail.x1 + trail.x2) / 2 + Math.sin(trail.age * 55) * 30;
      const midY = (trail.y1 + trail.y2) / 2 + Math.cos(trail.age * 43) * 30;
      ctx.lineTo(midX, midY);
      ctx.lineTo(trail.x2, trail.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawIceTrails() {
    for (const trail of state.trails) {
      let alpha;
      let color;
      if (trail.age <= ICE.highEnd) {
        alpha = 0.76;
        color = "#c4f4ff";
      } else if (trail.age <= ICE.lowEnd) {
        alpha = 0.44;
        color = "#72dcff";
      } else {
        const fadeWindow = Math.max(0.001, ICE.maxAge - ICE.lowEnd);
        alpha = 0.28 * (1 - (trail.age - ICE.lowEnd) / fadeWindow);
        color = "#d7fbff";
      }

      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.strokeStyle = color;
      ctx.lineWidth = trail.r * 1.85;
      ctx.lineCap = "round";
      ctx.shadowColor = "#72dcff";
      ctx.shadowBlur = trail.age <= ICE.highEnd ? 22 : 9;
      ctx.beginPath();
      ctx.moveTo(trail.px, trail.py);
      ctx.lineTo(trail.x, trail.y);
      ctx.stroke();

      ctx.globalAlpha *= 0.58;
      ctx.fillStyle = "#ffffff";
      for (const shard of trail.shards) {
        ctx.save();
        ctx.translate(trail.x + shard.dx, trail.y + shard.dy);
        ctx.rotate(shard.angle + trail.age * 0.8);
        ctx.beginPath();
        ctx.moveTo(0, -shard.size);
        ctx.lineTo(shard.size * 0.45, shard.size * 0.55);
        ctx.lineTo(-shard.size * 0.45, shard.size * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  function drawPendingCuts() {
    for (const ball of aliveBalls()) {
      if (ball.type !== "cutter" || !ball.pendingCut) continue;
      const point = ball.pendingCut;
      ctx.save();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = ball.def.color;
      ctx.shadowColor = ball.def.color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 9, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPlayerPaddle() {
    if (!state.paddle) return;
    const { paddle, bumpRatio, halfWidth, curveHeight, lineWidth } = paddleShape();
    const color = paddleColor(paddle);
    const pulse = Math.max(paddle.pulse, bumpRatio);
    const inactive = paddle.mode === "off";

    ctx.save();
    ctx.globalAlpha = inactive ? 0.09 + pulse * 0.08 : 0.18 + pulse * 0.12;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth + 16;
    ctx.lineCap = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 18 + pulse * 18;
    ctx.beginPath();
    ctx.moveTo(paddle.x - halfWidth, paddle.y);
    ctx.quadraticCurveTo(paddle.x, paddle.y - curveHeight, paddle.x + halfWidth, paddle.y);
    ctx.stroke();

    ctx.globalAlpha = inactive ? 0.42 : 0.94;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.shadowBlur = 20 + pulse * 20;
    ctx.beginPath();
    ctx.moveTo(paddle.x - halfWidth, paddle.y);
    ctx.quadraticCurveTo(paddle.x, paddle.y - curveHeight, paddle.x + halfWidth, paddle.y);
    ctx.stroke();

    ctx.globalAlpha = inactive ? 0.56 : 0.82;
    ctx.fillStyle = "#061014";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    ctx.lineWidth = 4;
    ctx.shadowBlur = 0;
    ctx.font = "900 20px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const label = PADDLE_LABELS[paddle.mode] || "ALL";
    const labelY = paddle.y - curveHeight * 0.62;
    ctx.strokeText(label, paddle.x, labelY);
    ctx.fillText(label, paddle.x, labelY);
    ctx.restore();
  }

  function drawAuras() {
    for (const ball of aliveBalls()) {
      if (ball.type === "vampire") drawVampireAura(ball);
      if (ball.type === "spike") drawThreatAura(ball, ball.def.color, 0.11);
      if (ball.type === "spark") drawThreatAura(ball, ball.def.color, 0.15);
      if (isInvulnerable(ball)) drawStatusRing(ball, "#ffffff", 15);
      if (ball.poisonStacks.length > 0) drawStatusRing(ball, "#91ff68", 10 + ball.poisonStacks.length * 2);
    }
  }

  function drawVampireAura(ball) {
    const active = Boolean(ball.attachedTo);
    ctx.save();
    ctx.globalAlpha = active ? 0.28 : 0.11;
    ctx.strokeStyle = ball.def.color;
    ctx.lineWidth = active ? 5 : 3;
    ctx.shadowColor = ball.def.color;
    ctx.shadowBlur = active ? 22 : 10;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, active ? 52 : VAMPIRE_ATTACH_RADIUS + ball.r, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawStatusRing(ball, color, extra) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r + extra, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawThreatAura(ball, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 8]);
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, effectiveRadius(ball), 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawArcs() {
    for (const arc of state.arcs) {
      const fade = 1 - arc.age / arc.life;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = arc.color;
      ctx.lineWidth = 5;
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(arc.x1, arc.y1);
      const midX = (arc.x1 + arc.x2) / 2 + Math.sin(arc.age * 80) * 28;
      const midY = (arc.y1 + arc.y2) / 2 + Math.cos(arc.age * 70) * 28;
      ctx.lineTo(midX, midY);
      ctx.lineTo(arc.x2, arc.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawSparks() {
    for (const spark of state.sparks) {
      const fade = 1 - spark.age / spark.life;
      ctx.save();
      ctx.globalAlpha = clamp(fade, 0, 1);
      ctx.fillStyle = spark.color;
      ctx.shadowColor = spark.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.r, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBall(ball) {
    if (isTrainingDummy(ball)) {
      drawTrainingDummy(ball);
      return;
    }

    const core = ball.def.color;
    const rim = ball.def.rim;
    const light = ball.def.light;

    ctx.save();
    ctx.shadowColor = core;
    ctx.shadowBlur = 20 + ball.damageGlow * 14;
    const gradient = ctx.createRadialGradient(
      ball.x - ball.r * 0.35,
      ball.y - ball.r * 0.4,
      ball.r * 0.2,
      ball.x,
      ball.y,
      ball.r,
    );
    gradient.addColorStop(0, light);
    gradient.addColorStop(0.38, core);
    gradient.addColorStop(1, rim);

    if (ball.type === "spike") drawSpikes(ball);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.58)";
    ctx.stroke();

    if (ball.inHazard || ball.frozen > 0 || ball.stunned > 0) {
      ctx.globalAlpha = ball.frozen > 0 || ball.stunned > 0 ? 0.85 : 0.45;
      ctx.strokeStyle = ball.stunned > 0 ? "#fff06d" : ball.frozen > 0 ? "#d9fbff" : core;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r + 7 + Math.sin(state.time * 18) * 2, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
    ctx.lineWidth = 5;
    ctx.font = "900 25px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const label = String(Math.ceil(ball.hp));
    ctx.strokeText(label, ball.x, ball.y + 1);
    ctx.fillText(label, ball.x, ball.y + 1);
    ctx.restore();
  }

  function drawTrainingDummy(ball) {
    ctx.save();
    ctx.shadowColor = "#d79b56";
    ctx.shadowBlur = 20 + ball.damageGlow * 18;

    ctx.fillStyle = "rgba(0, 0, 0, 0.38)";
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + ball.r * 0.9, ball.r * 1.05, ball.r * 0.3, 0, 0, TAU);
    ctx.fill();

    ctx.fillStyle = "#7a471f";
    ctx.strokeStyle = "#ffd79b";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - ball.r * 0.38, ball.r * 0.62, Math.PI, 0);
    ctx.lineTo(ball.x + ball.r * 0.62, ball.y + ball.r * 0.58);
    ctx.arc(ball.x, ball.y + ball.r * 0.58, ball.r * 0.62, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 224, 163, 0.48)";
    ctx.lineWidth = 3;
    for (const offset of [-0.28, 0.1, 0.48]) {
      ctx.beginPath();
      ctx.moveTo(ball.x - ball.r * 0.46, ball.y + ball.r * offset);
      ctx.lineTo(ball.x + ball.r * 0.46, ball.y + ball.r * offset);
      ctx.stroke();
    }

    if (ball.inHazard || ball.damageGlow > 0) {
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = "#ffe1a8";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r + 9 + Math.sin(state.time * 18) * 2, 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
    ctx.lineWidth = 5;
    ctx.font = "900 24px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeText(String(Math.ceil(ball.hp)), ball.x, ball.y + 4);
    ctx.fillText(String(Math.ceil(ball.hp)), ball.x, ball.y + 4);

    ctx.font = "900 15px Inter, system-ui, sans-serif";
    ctx.strokeText("木桩", ball.x, ball.y - ball.r - 18);
    ctx.fillText("木桩", ball.x, ball.y - ball.r - 18);
    ctx.restore();
  }

  function drawSpikes(ball) {
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(state.time * 0.9);
    ctx.fillStyle = ball.def.light;
    ctx.shadowColor = ball.def.color;
    ctx.shadowBlur = 12;
    for (let index = 0; index < 16; index += 1) {
      const angle = (index / 16) * TAU;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(ball.r - 1, -5);
      ctx.lineTo(ball.r + THREAT_RADIUS_BONUS - 8, 0);
      ctx.lineTo(ball.r - 1, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawFloatingTexts() {
    ctx.save();
    ctx.font = "900 17px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const text of state.texts) {
      const fade = 1 - text.age / text.life;
      ctx.globalAlpha = clamp(fade, 0, 1);
      ctx.fillStyle = text.color;
      ctx.strokeStyle = "rgba(0, 0, 0, 0.72)";
      ctx.lineWidth = 5;
      ctx.strokeText(text.value, text.x, text.y);
      ctx.fillText(text.value, text.x, text.y);
    }
    ctx.restore();
  }

  function drawArenaFrame() {
    ctx.save();
    ctx.lineWidth = 8;
    ctx.strokeStyle = state.hitPulse > 0 ? "#ff666a" : "rgba(238, 245, 255, 0.68)";
    ctx.shadowColor = state.hitPulse > 0 ? "#ff343b" : "rgba(114, 220, 255, 0.5)";
    ctx.shadowBlur = state.hitPulse > 0 ? 20 : 8;
    ctx.strokeRect(0, 0, WORLD.width, WORLD.height);

    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(114, 220, 255, 0.46)";
    ctx.shadowColor = "#72dcff";
    ctx.shadowBlur = 14;
    ctx.setLineDash([34, 18]);
    ctx.lineDashOffset = -state.time * 54;
    ctx.strokeRect(5, 5, WORLD.width - 10, WORLD.height - 10);
    ctx.setLineDash([]);

    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.85)";
    ctx.strokeRect(8, 8, WORLD.width - 16, WORLD.height - 16);
    ctx.restore();
  }

  function loop(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.034, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    if (!state.paused && state.status === "running") update(dt);
    render();
    requestAnimationFrame(loop);
  }

  ui.pauseButton.addEventListener("click", () => {
    if (state.status !== "running") return;
    state.paused = !state.paused;
    updateHud();
  });

  ui.resetButton.addEventListener("click", () => resetBattle(false));
  ui.randomButton.addEventListener("click", () => resetBattle(true));
  ui.matchupButton.addEventListener("click", randomizeMatchup);
  ui.dummyButton.addEventListener("click", toggleTrainingMode);
  ui.resultButton.addEventListener("click", () => resetBattle(true));
  ui.leftType.addEventListener("change", () => resetBattle(false));
  ui.rightType.addEventListener("change", () => {
    if (ui.rightType.value === "dummy") {
      if (!state.trainingMode) toggleTrainingMode();
      else resetBattle(false);
      return;
    }
    if (state.trainingMode) {
      savedRightType = ARCHETYPES[ui.rightType.value] ? ui.rightType.value : savedRightType;
      toggleTrainingMode();
      return;
    }
    resetBattle(false);
  });

  for (const button of [ui.speedSlow, ui.speedNormal, ui.speedFast, ui.speedUltra]) {
    button.addEventListener("click", () => setSpeed(Number(button.dataset.speed)));
  }

  window.addEventListener("keydown", (event) => {
    if (event.code === "ArrowLeft") {
      event.preventDefault();
      input.paddleLeft = true;
      return;
    }
    if (event.code === "ArrowRight") {
      event.preventDefault();
      input.paddleRight = true;
      return;
    }
    if (event.code === "ArrowUp") {
      event.preventDefault();
      if (!event.repeat) triggerPaddleBump();
      return;
    }
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) cyclePaddleMode();
      return;
    }
    if (event.code === "KeyP") {
      event.preventDefault();
      if (state.status === "running") state.paused = !state.paused;
      updateHud();
      return;
    }
    if (event.code === "KeyR") {
      event.preventDefault();
      resetBattle(true);
      return;
    }
    if (event.code === "KeyM") {
      event.preventDefault();
      randomizeMatchup();
    }
  });

  window.addEventListener("keyup", (event) => {
    if (event.code === "ArrowLeft") {
      event.preventDefault();
      input.paddleLeft = false;
    }
    if (event.code === "ArrowRight") {
      event.preventDefault();
      input.paddleRight = false;
    }
  });

  window.addEventListener("resize", resize);
  resize();
  resetBattle(false);
  requestAnimationFrame(loop);
})();
