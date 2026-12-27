// ============================================================================
// NEXUS ROCKET LEAGUE: CYBERBALL ARENA - Server-Authoritative 3D Physics Engine
// Supports 1v1, 2v2, 3v3, 4v4 (up to 8 players), 5 skills, overtime, smart AI
// ============================================================================

export const RL_ARENA = {
  halfLength: 52,   // Z axis: -52 (blue goal) to +52 (orange goal)
  halfWidth: 34,    // X axis: -34 to +34
  height: 22,       // Ceiling Y
  goalHalfWidth: 10.5,
  goalHeight: 7.5,
  goalDepth: 6,
  ballRadius: 2.35,
  carRadius: 2.1,
  carHeight: 1.35
};

export function getScaledArena(playerCount = 2) {
  if (playerCount <= 2) {
    return { ...RL_ARENA };
  }
  if (playerCount <= 4) {
    return { ...RL_ARENA, halfLength: 64, halfWidth: 42, height: 24, goalHalfWidth: 13.0, goalHeight: 8.0, goalDepth: 6.5 };
  }
  if (playerCount <= 6) {
    return { ...RL_ARENA, halfLength: 74, halfWidth: 48, height: 26, goalHalfWidth: 15.5, goalHeight: 8.5, goalDepth: 7.0 };
  }
  return { ...RL_ARENA, halfLength: 84, halfWidth: 54, height: 28, goalHalfWidth: 18.0, goalHeight: 9.0, goalDepth: 7.5 };
}

const SKILL_CONFIG = {
  nitro: { cooldown: 7, duration: 2.0, energyCost: 25 },
  magnet: { cooldown: 10, duration: 2.8, energyCost: 30 },
  powerShot: { cooldown: 8, duration: 2.2, energyCost: 25 },
  airDash: { cooldown: 6, duration: 0.3, energyCost: 20 },
  shield: { cooldown: 12, duration: 3.0, energyCost: 35 }
};

const CAR_PALETTE_BLUE = ['#00e5ff', '#38bdf8', '#0ea5e9', '#67e8f9'];
const CAR_PALETTE_ORANGE = ['#ff6a00', '#ff3b7f', '#fb923c', '#facc15'];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class RocketLeagueGame {
  constructor(roomCode, players, options = {}) {
    this.roomCode = roomCode;
    this.gameType = 'rocket_league';
    this.arenaId = options.arenaId || 'cyber_stadium';
    this.arena = getScaledArena(players.length);
    this.duration = Math.max(60, Math.min(1800, Number(options.duration) || 300));
    this.timeRemaining = this.duration;
    this.overtime = false;
    this.startedAt = Date.now();
    this.finished = false;
    this.winningTeam = null;
    this.isDraw = false;

    this.score = { blue: 0, orange: 0 };
    this.phase = 'kickoff'; // 'kickoff', 'playing', 'goal', 'ended'
    this.phaseTimer = 3.0;
    this.lastGoal = null;
    this.lastTouchTeam = null;
    this.lastTouchPlayerId = null;
    this.assistCandidate = { blue: null, orange: null };

    this.cars = {};
    this.playerOrder = [];
    this.inputs = {};

    let blueIdx = 0;
    let orangeIdx = 0;
    for (const p of players) {
      const team = p.team || (blueIdx <= orangeIdx ? 'blue' : 'orange');
      const teamIndex = team === 'blue' ? blueIdx++ : orangeIdx++;
      const color = p.loadout?.carConfig?.bodyColor || p.loadout?.carColor || (team === 'blue'
        ? CAR_PALETTE_BLUE[teamIndex % CAR_PALETTE_BLUE.length]
        : CAR_PALETTE_ORANGE[teamIndex % CAR_PALETTE_ORANGE.length]);
      const modelId = p.loadout?.carModelId || 'cyber_blue_car';
      const carConfig = p.loadout?.carConfig || null;

      this.playerOrder.push(p.id);
      this.cars[p.id] = {
        id: p.id,
        username: p.username || 'Driver',
        avatar: p.avatar || 'cyber-ninja',
        team,
        teamIndex,
        color,
        modelId,
        carConfig,
        isBot: Boolean(p.isBot),
        difficulty: p.difficulty || 'medium',
        x: 0, y: 0.7, z: 0,
        vx: 0, vy: 0, vz: 0,
        yaw: team === 'blue' ? 0 : Math.PI,
        pitch: 0,
        roll: 0,
        steerSmooth: 0,
        onGround: true,
        jumpsLeft: 2,
        boost: 100,
        energy: 100,
        speed: 0,
        drifting: false,
        activeSkills: {},   // skill -> remaining duration
        cooldowns: { nitro: 0, magnet: 0, powerShot: 0, airDash: 0, shield: 0 },
        goals: 0,
        assists: 0,
        saves: 0,
        touches: 0,
        shots: 0
      };
      this.inputs[p.id] = {
        forward: false, backward: false, left: false, right: false,
        jump: false, boost: false, drift: false, steer: 0, throttle: 0
      };
    }

    // Boost pad positions scaled to arena dimensions
    const padX = Math.round(this.arena.halfWidth * 0.6);
    const padZ = Math.round(this.arena.halfLength * 0.5);
    const sideX = Math.round(this.arena.halfWidth * 0.78);
    const goalPadZ = Math.round(this.arena.halfLength * 0.72);
    this.boostPads = [
      { id: 'pad_0', x: -padX, z: -padZ, active: true, timer: 0, big: true },
      { id: 'pad_1', x: padX, z: -padZ, active: true, timer: 0, big: true },
      { id: 'pad_2', x: -padX, z: padZ, active: true, timer: 0, big: true },
      { id: 'pad_3', x: padX, z: padZ, active: true, timer: 0, big: true },
      { id: 'pad_4', x: -sideX, z: 0, active: true, timer: 0, big: true },
      { id: 'pad_5', x: sideX, z: 0, active: true, timer: 0, big: true },
      { id: 'pad_6', x: 0, z: -goalPadZ, active: true, timer: 0, big: false },
      { id: 'pad_7', x: 0, z: goalPadZ, active: true, timer: 0, big: false }
    ];

    this.ball = {
      x: 0, y: 6, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0
    };

    this.events = []; // Transient events sent in snapshot (goal, save, touch, skill)
    this.resetKickoff(true);
  }

  resetKickoff(resetTimer = false) {
    this.ball.x = 0;
    this.ball.y = RL_ARENA.ballRadius + 2.5;
    this.ball.z = 0;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.vz = 0;

    const blueCars = Object.values(this.cars).filter(c => c.team === 'blue');
    const orangeCars = Object.values(this.cars).filter(c => c.team === 'orange');

    const placeTeam = (list, dir) => {
      const zBase = this.arena.halfLength * 0.54;
      list.forEach((car, i) => {
        const lane = i - (list.length - 1) / 2;
        car.x = lane * 8.5;
        car.z = dir * (zBase + (i % 2) * 8);
        car.y = 0.7;
        car.vx = 0; car.vy = 0; car.vz = 0;
        car.yaw = dir < 0 ? 0 : Math.PI; // face center (+Z for blue at -Z, -Z for orange at +Z)
        car.pitch = 0;
        car.roll = 0;
        car.steerSmooth = 0;
        car.onGround = true;
        car.jumpsLeft = 2;
        car.boost = 65;
        car.energy = Math.min(100, car.energy + 35);
      });
    };

    placeTeam(blueCars, -1);
    placeTeam(orangeCars, 1);

    this.phase = 'kickoff';
    this.phaseTimer = resetTimer ? 3.0 : 2.6;
  }

  handleInput(playerId, input) {
    if (!this.cars[playerId] || !input) return;
    const prev = this.inputs[playerId];
    const nextJump = Boolean(input.jump);
    this.inputs[playerId] = {
      forward: Boolean(input.forward),
      backward: Boolean(input.backward),
      left: Boolean(input.left),
      right: Boolean(input.right),
      boost: Boolean(input.boost),
      drift: Boolean(input.drift),
      jump: nextJump,
      steer: clamp(Number(input.steer) || 0, -1, 1),
      throttle: clamp(Number(input.throttle) || 0, -1, 1),
      jumpPressed: nextJump && !prev.jump
    };
  }

  activateSkill(playerId, skill) {
    const car = this.cars[playerId];
    const cfg = SKILL_CONFIG[skill];
    if (!car || !cfg || this.phase !== 'playing') return { success: false };
    if ((car.cooldowns[skill] || 0) > 0) return { success: false, error: 'Cooldown' };
    if (car.energy < cfg.energyCost) return { success: false, error: 'Low energy' };

    car.energy -= cfg.energyCost;
    car.cooldowns[skill] = cfg.cooldown;
    car.activeSkills[skill] = cfg.duration;

    if (skill === 'nitro') {
      car.boost = Math.min(100, car.boost + 30);
      const fwdX = Math.sin(car.yaw);
      const fwdZ = Math.cos(car.yaw);
      car.vx += fwdX * 18;
      car.vz += fwdZ * 18;
    } else if (skill === 'airDash') {
      const fwdX = Math.sin(car.yaw);
      const fwdZ = Math.cos(car.yaw);
      car.vx += fwdX * 26;
      car.vz += fwdZ * 26;
      if (car.onGround) car.vy = Math.max(car.vy, 9);
      car.onGround = false;
    }

    this.events.push({ type: 'skill', playerId, skill, ts: Date.now() });
    return { success: true };
  }

  respawnCar(playerId) {
    const car = this.cars[playerId];
    if (!car) return;
    car.x = (Math.random() - 0.5) * (this.arena.halfWidth * 0.5);
    car.y = 1.5;
    car.z = car.team === 'blue' ? -(this.arena.halfLength * 0.72) : (this.arena.halfLength * 0.72);
    car.vx = 0; car.vy = 0; car.vz = 0;
    car.yaw = car.team === 'blue' ? 0 : Math.PI;
    car.onGround = true;
    car.jumpsLeft = 2;
  }

  tick(dt = 1 / 30) {
    if (this.finished) return;
    this.events = [];

    // Update phase timers
    if (this.phase === 'kickoff') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'playing';
        this.phaseTimer = 0;
      }
      // Allow bots & cars to stay positioned, only boost pads update
      this.updateBoostPads(dt);
      return;
    }

    if (this.phase === 'goal') {
      this.phaseTimer -= dt;
      this.updateBall(dt); // Let ball bounce inside net
      if (this.phaseTimer <= 0) {
        if (this.overtime) {
          this.endMatch(this.lastGoal?.team || null);
          return;
        }
        this.resetKickoff(false);
      }
      return;
    }

    // Match clock
    if (!this.overtime) {
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        if (this.score.blue === this.score.orange) {
          this.overtime = true;
          this.events.push({ type: 'overtime', ts: Date.now() });
        } else {
          this.endMatch(this.score.blue > this.score.orange ? 'blue' : 'orange');
          return;
        }
      }
    } else {
      this.timeRemaining += dt; // Count up during overtime
    }

    this.updateBoostPads(dt);

    // Update AI bots and all cars
    for (const id of this.playerOrder) {
      const car = this.cars[id];
      if (car.isBot) this.updateBotAI(car, dt);
      this.updateCarPhysics(car, dt);
    }

    // Car-to-car collisions
    this.resolveCarCollisions();

    // Ball physics + wall/goal/car collisions
    this.updateBall(dt);
    this.resolveBallCarCollisions();
    this.checkGoal();
  }

  updateBoostPads(dt) {
    for (const pad of this.boostPads) {
      if (!pad.active) {
        pad.timer -= dt;
        if (pad.timer <= 0) pad.active = true;
      }
    }
  }

  updateBotAI(car, dt) {
    const skillFactor = car.difficulty === 'easy' ? 0.55 : (car.difficulty === 'hard' || car.difficulty === 'master' ? 1.0 : 0.8);
    const enemyGoalZ = car.team === 'blue' ? this.arena.halfLength : -this.arena.halfLength;
    const ownGoalZ = -enemyGoalZ;

    // Predict ball slightly ahead
    const predX = clamp(this.ball.x + this.ball.vx * 0.35, -this.arena.halfWidth + 3, this.arena.halfWidth - 3);
    const predZ = clamp(this.ball.z + this.ball.vz * 0.35, -this.arena.halfLength + 3, this.arena.halfLength - 3);

    // Check if closest teammate should defend or attack
    const teammates = Object.values(this.cars).filter(c => c.team === car.team);
    const myDistBall = Math.hypot(predX - car.x, predZ - car.z);
    const closerMates = teammates.filter(t => t.id !== car.id && Math.hypot(predX - t.x, predZ - t.z) < myDistBall - 4).length;

    let targetX = predX;
    let targetZ = predZ;

    if (closerMates >= 1 && Math.abs(this.ball.z - ownGoalZ) < 60) {
      // Tactical defend/support position between ball and own goal
      targetX = predX * 0.55;
      targetZ = predZ + Math.sign(ownGoalZ) * 14;
    } else {
      // Line up behind ball toward enemy goal
      const toGoalX = 0 - predX;
      const toGoalZ = enemyGoalZ - predZ;
      const len = Math.hypot(toGoalX, toGoalZ) || 1;
      const backOffset = myDistBall > 14 ? 5.2 : 0;
      targetX = predX - (toGoalX / len) * backOffset;
      targetZ = predZ - (toGoalZ / len) * backOffset;
    }

    const dx = targetX - car.x;
    const dz = targetZ - car.z;
    const desiredYaw = Math.atan2(dx, dz);
    const diff = normalizeAngle(desiredYaw - car.yaw);

    const distToBall = Math.hypot(this.ball.x - car.x, this.ball.z - car.z);
    const shouldJump = distToBall < 7.5 && this.ball.y > 3.2 && this.ball.y < 8.5 && car.onGround && Math.random() < 0.08 * skillFactor;

    this.inputs[car.id] = {
      forward: Math.abs(diff) < 1.9,
      backward: Math.abs(diff) >= 1.9,
      left: diff > 0.14,
      right: diff < -0.14,
      boost: distToBall > 15 && Math.abs(diff) < 0.35 && car.boost > 20 && Math.random() < skillFactor,
      drift: Math.abs(diff) > 1.2 && car.speed > 14,
      jump: shouldJump,
      jumpPressed: shouldJump,
      steer: 0,
      throttle: 0
    };

    // Strategic AI skills
    if (distToBall < 8 && Math.abs(diff) < 0.5 && car.energy >= 25 && car.cooldowns.powerShot <= 0 && Math.random() < 0.05 * skillFactor) {
      this.activateSkill(car.id, 'powerShot');
    } else if (distToBall < 12 && car.energy >= 30 && car.cooldowns.magnet <= 0 && Math.random() < 0.02 * skillFactor) {
      this.activateSkill(car.id, 'magnet');
    } else if (distToBall > 22 && car.energy >= 25 && car.cooldowns.nitro <= 0 && Math.random() < 0.015 * skillFactor) {
      this.activateSkill(car.id, 'nitro');
    }
  }

  updateCarPhysics(car, dt) {
    const inp = this.inputs[car.id];

    // Tick cooldowns & active skills
    for (const key of Object.keys(car.cooldowns)) {
      if (car.cooldowns[key] > 0) car.cooldowns[key] = Math.max(0, car.cooldowns[key] - dt);
    }
    for (const key of Object.keys(car.activeSkills)) {
      car.activeSkills[key] -= dt;
      if (car.activeSkills[key] <= 0) delete car.activeSkills[key];
    }

    // Regenerate energy & slight passive boost
    car.energy = Math.min(100, car.energy + dt * 6.5);
    car.boost = Math.min(100, car.boost + dt * 3.5);

    const throttle = inp.throttle !== 0 ? inp.throttle : (inp.forward ? 1 : 0) - (inp.backward ? 1 : 0);
    const rawSteer = inp.steer !== 0 ? -inp.steer : (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
    car.steerSmooth += (rawSteer - car.steerSmooth) * Math.min(1, dt * 12);
    const steer = car.steerSmooth;
    car.drifting = Boolean(inp.drift && car.onGround);

    const fwdX = Math.sin(car.yaw);
    const fwdZ = Math.cos(car.yaw);
    const rightX = Math.cos(car.yaw);
    const rightZ = -Math.sin(car.yaw);

    // Smooth speed-sensitive steering
    const speedMag = Math.hypot(car.vx, car.vz);
    const turnRate = (car.drifting ? 3.5 : 2.55) * (car.onGround ? clamp(speedMag / 7 + 0.4, 0.4, 1.0) : 0.8);
    const revSign = throttle < 0 && (car.vx * fwdX + car.vz * fwdZ) < -1 ? -1 : 1;
    car.yaw = normalizeAngle(car.yaw + steer * turnRate * revSign * dt);
    car.roll = clamp(-steer * Math.min(1, speedMag / 18) * (car.drifting ? 0.16 : 0.08), -0.2, 0.2);

    // Acceleration & Boost
    const isNitro = Boolean(car.activeSkills.nitro);
    const isBoosting = (inp.boost && car.boost > 1) || isNitro;
    if (inp.boost && car.boost > 0 && !isNitro) {
      car.boost = Math.max(0, car.boost - dt * 34);
    }

    const accel = (isBoosting ? 58 : 34) * (isNitro ? 1.35 : 1);
    const maxSpeed = isNitro ? 46 : (isBoosting ? 38 : 27);

    if (car.onGround || isBoosting) {
      const fDir = isBoosting && throttle === 0 ? 1 : throttle;
      car.vx += fwdX * fDir * accel * dt;
      car.vz += fwdZ * fDir * accel * dt;
    } else if (throttle !== 0) {
      // Air control nudge
      car.vx += fwdX * throttle * 8 * dt;
      car.vz += fwdZ * throttle * 8 * dt;
    }

    // Lateral friction (grip vs drift)
    if (car.onGround) {
      const forwardVel = car.vx * fwdX + car.vz * fwdZ;
      const sideVel = car.vx * rightX + car.vz * rightZ;
      const grip = car.drifting ? 0.92 : 0.72;
      const newSide = sideVel * grip;
      const newFwd = forwardVel * (throttle === 0 && !isBoosting ? 0.94 : 0.985);
      car.vx = fwdX * newFwd + rightX * newSide;
      car.vz = fwdZ * newFwd + rightZ * newSide;
    } else {
      car.vx *= 0.992;
      car.vz *= 0.992;
    }

    // Clamp max horizontal speed (server-authoritative anti-cheat)
    const hSpeed = Math.hypot(car.vx, car.vz);
    if (hSpeed > maxSpeed) {
      car.vx = (car.vx / hSpeed) * maxSpeed;
      car.vz = (car.vz / hSpeed) * maxSpeed;
    }

    // Jump & Double Jump
    if (inp.jumpPressed && car.jumpsLeft > 0) {
      if (car.onGround) {
        car.vy = 14.5;
        car.onGround = false;
        car.jumpsLeft = 1;
      } else {
        car.vy = 12.5;
        car.vx += fwdX * 9;
        car.vz += fwdZ * 9;
        car.jumpsLeft = 0;
      }
      inp.jumpPressed = false;
    }

    // Gravity
    car.vy -= 31 * dt;

    // Integrate position
    car.x += car.vx * dt;
    car.y += car.vy * dt;
    car.z += car.vz * dt;

    // Ground & ceiling clamp
    if (car.y <= 0.7) {
      car.y = 0.7;
      car.vy = 0;
      car.onGround = true;
      car.jumpsLeft = 2;
    } else if (car.y > this.arena.height - 1.5) {
      car.y = this.arena.height - 1.5;
      car.vy = Math.min(0, -car.vy * 0.4);
    }

    // Arena walls (cars can enter goal mouth slightly)
    const maxX = this.arena.halfWidth - this.arena.carRadius;
    if (car.x < -maxX) { car.x = -maxX; car.vx = Math.abs(car.vx) * 0.4; }
    if (car.x > maxX) { car.x = maxX; car.vx = -Math.abs(car.vx) * 0.4; }

    const inGoalX = Math.abs(car.x) < this.arena.goalHalfWidth - 1;
    const maxZ = inGoalX ? this.arena.halfLength + this.arena.goalDepth - 2 : this.arena.halfLength - this.arena.carRadius;
    if (car.z < -maxZ) { car.z = -maxZ; car.vz = Math.abs(car.vz) * 0.4; }
    if (car.z > maxZ) { car.z = maxZ; car.vz = -Math.abs(car.vz) * 0.4; }

    // Safety respawn if out of bounds
    if (Math.abs(car.x) > this.arena.halfWidth + 10 || Math.abs(car.z) > this.arena.halfLength + 12 || car.y < -5) {
      this.respawnCar(car.id);
    }

    // Magnetic Strike skill pulls ball slightly toward car
    if (car.activeSkills.magnet) {
      const bx = car.x - this.ball.x;
      const by = (car.y + 1.5) - this.ball.y;
      const bz = car.z - this.ball.z;
      const dist = Math.hypot(bx, by, bz);
      if (dist > 0.1 && dist < 14) {
        const pull = 30 * (1 - dist / 14) * dt;
        this.ball.vx += (bx / dist) * pull;
        this.ball.vy += (by / dist) * pull * 0.5;
        this.ball.vz += (bz / dist) * pull;
      }
    }

    // Check boost pads
    for (const pad of this.boostPads) {
      if (!pad.active) continue;
      if (Math.hypot(car.x - pad.x, car.z - pad.z) < 3.2 && car.y < 3) {
        car.boost = Math.min(100, car.boost + (pad.big ? 50 : 25));
        car.energy = Math.min(100, car.energy + (pad.big ? 15 : 8));
        pad.active = false;
        pad.timer = pad.big ? 9 : 5;
      }
    }

    car.pitch = clamp(-car.vy * 0.035, -0.5, 0.5);
    car.speed = Math.round(Math.hypot(car.vx, car.vz) * 3.2);
  }

  resolveCarCollisions() {
    const ids = this.playerOrder;
    const minDist = RL_ARENA.carRadius * 1.9;
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        const a = this.cars[ids[i]];
        const b = this.cars[ids[j]];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 0.01 && dist < minDist) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = (minDist - dist) * 0.5;
          const aShield = Boolean(a.activeSkills.shield);
          const bShield = Boolean(b.activeSkills.shield);

          if (!aShield) { a.x -= nx * overlap; a.z -= nz * overlap; }
          if (!bShield) { b.x += nx * overlap; b.z += nz * overlap; }

          const rvx = b.vx - a.vx;
          const rvz = b.vz - a.vz;
          const velAlong = rvx * nx + rvz * nz;
          if (velAlong < 0) {
            const impulse = -velAlong * 0.85;
            if (!aShield) { a.vx -= nx * impulse; a.vz -= nz * impulse; }
            if (!bShield) { b.vx += nx * impulse; b.vz += nz * impulse; }
          }
        }
      }
    }
  }

  updateBall(dt) {
    const b = this.ball;
    b.vy -= 21 * dt; // Gravity slightly floatier than real life for fun aerials
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;

    // Spin visually
    b.rx += (b.vz / RL_ARENA.ballRadius) * dt;
    b.rz -= (b.vx / RL_ARENA.ballRadius) * dt;

    // Air drag
    b.vx *= 0.996;
    b.vz *= 0.996;

    // Clamp ball max speed
    const bSpeed = Math.hypot(b.vx, b.vy, b.vz);
    if (bSpeed > 66) {
      const s = 66 / bSpeed;
      b.vx *= s; b.vy *= s; b.vz *= s;
    }

    // Floor bounce
    if (b.y < RL_ARENA.ballRadius) {
      b.y = RL_ARENA.ballRadius;
      b.vy = Math.abs(b.vy) > 2.2 ? -b.vy * 0.72 : 0;
      b.vx *= 0.985;
      b.vz *= 0.985;
    }
    // Ceiling bounce
    if (b.y > this.arena.height - this.arena.ballRadius) {
      b.y = this.arena.height - this.arena.ballRadius;
      b.vy = -Math.abs(b.vy) * 0.72;
    }

    // Side walls
    const maxX = this.arena.halfWidth - this.arena.ballRadius;
    if (b.x < -maxX) { b.x = -maxX; b.vx = Math.abs(b.vx) * 0.82; }
    if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx) * 0.82; }

    // Back walls (except inside goal opening)
    const inGoalMouth = Math.abs(b.x) < this.arena.goalHalfWidth - this.arena.ballRadius * 0.2 && b.y < this.arena.goalHeight;
    if (!inGoalMouth) {
      const maxZ = this.arena.halfLength - this.arena.ballRadius;
      if (b.z < -maxZ) { b.z = -maxZ; b.vz = Math.abs(b.vz) * 0.82; }
      if (b.z > maxZ) { b.z = maxZ; b.vz = -Math.abs(b.vz) * 0.82; }
    } else {
      // Goal back net clamp
      const backZ = this.arena.halfLength + this.arena.goalDepth - this.arena.ballRadius;
      if (b.z < -backZ) { b.z = -backZ; b.vz = Math.abs(b.vz) * 0.35; }
      if (b.z > backZ) { b.z = backZ; b.vz = -Math.abs(b.vz) * 0.35; }
    }
  }

  resolveBallCarCollisions() {
    const b = this.ball;
    const minDist = RL_ARENA.ballRadius + RL_ARENA.carRadius;

    for (const id of this.playerOrder) {
      const car = this.cars[id];
      const dx = b.x - car.x;
      const dy = b.y - (car.y + 0.6);
      const dz = b.z - car.z;
      const dist = Math.hypot(dx, dy, dz);

      if (dist > 0.01 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const nz = dz / dist;

        // Push ball out
        b.x = car.x + nx * minDist;
        b.y = (car.y + 0.6) + ny * minDist;
        b.z = car.z + nz * minDist;

        const powerMult = car.activeSkills.powerShot ? 1.85 : 1.0;
        const carSpeed = Math.hypot(car.vx, car.vz);
        const kick = Math.max(15, carSpeed * 1.35 + 12) * powerMult;

        // Detect save: opposing team had ball heading toward this car's goal
        const ownGoalZ = car.team === 'blue' ? -this.arena.halfLength : this.arena.halfLength;
        const headingToOwnGoal = (ownGoalZ < 0 && b.vz < -8 && b.z < -22) || (ownGoalZ > 0 && b.vz > 8 && b.z > 22);
        if (headingToOwnGoal && this.lastTouchTeam && this.lastTouchTeam !== car.team) {
          car.saves += 1;
          this.events.push({ type: 'save', playerId: car.id, username: car.username, ts: Date.now() });
        }

        b.vx = nx * kick + car.vx * 0.55;
        b.vy = Math.max(b.vy * 0.4, (ny * 0.6 + 0.32) * kick * 0.55);
        b.vz = nz * kick + car.vz * 0.55;

        // Assist tracking
        if (this.lastTouchPlayerId && this.lastTouchPlayerId !== car.id && this.lastTouchTeam === car.team) {
          this.assistCandidate[car.team] = this.lastTouchPlayerId;
        }
        this.lastTouchTeam = car.team;
        this.lastTouchPlayerId = car.id;
        car.touches += 1;
        this.events.push({ type: 'touch', playerId: car.id, power: Boolean(car.activeSkills.powerShot), ts: Date.now() });
      }
    }
  }

  checkGoal() {
    const b = this.ball;
    const inGoalX = Math.abs(b.x) < this.arena.goalHalfWidth && b.y < this.arena.goalHeight + this.arena.ballRadius * 0.3;
    if (!inGoalX) return;

    let scoringTeam = null;
    if (b.z > this.arena.halfLength + this.arena.ballRadius * 0.4) scoringTeam = 'blue';
    else if (b.z < -this.arena.halfLength - this.arena.ballRadius * 0.4) scoringTeam = 'orange';

    if (!scoringTeam) return;

    this.score[scoringTeam] += 1;
    const scorer = this.cars[this.lastTouchPlayerId];
    if (scorer && scorer.team === scoringTeam) {
      scorer.goals += 1;
    }
    const assisterId = this.assistCandidate[scoringTeam];
    if (assisterId && assisterId !== scorer?.id && this.cars[assisterId]) {
      this.cars[assisterId].assists += 1;
    }
    this.assistCandidate = { blue: null, orange: null };

    this.lastGoal = {
      team: scoringTeam,
      scorerName: scorer?.username || `${scoringTeam.toUpperCase()} TEAM`,
      scorerId: scorer?.id || null,
      overtime: this.overtime
    };
    this.phase = 'goal';
    this.phaseTimer = 2.6;
    this.events.push({ type: 'goal', ...this.lastGoal, score: { ...this.score }, ts: Date.now() });
  }

  endMatch(winningTeam) {
    this.finished = true;
    this.phase = 'ended';
    this.winningTeam = winningTeam;
    this.isDraw = !winningTeam;
  }

  getMvpId() {
    let best = null;
    let bestScore = -1;
    for (const c of Object.values(this.cars)) {
      const s = c.goals * 100 + c.assists * 50 + c.saves * 60 + c.touches * 2;
      if (s > bestScore) { bestScore = s; best = c.id; }
    }
    return best;
  }

  getResults() {
    const durationSec = Math.max(1, (Date.now() - this.startedAt) / 1000);
    const mvpId = this.getMvpId();
    return {
      gameType: 'rocket_league',
      winningTeam: this.winningTeam,
      isDraw: this.isDraw,
      score: { ...this.score },
      durationSec,
      mvpId,
      players: Object.values(this.cars).map(c => ({
        id: c.id,
        username: c.username,
        avatar: c.avatar,
        team: c.team,
        goals: c.goals,
        assists: c.assists,
        saves: c.saves,
        touches: c.touches,
        isMvp: c.id === mvpId
      }))
    };
  }

  getState() {
    return {
      roomCode: this.roomCode,
      arenaId: this.arenaId,
      arena: this.arena,
      phase: this.phase,
      phaseTimer: Math.max(0, Number(this.phaseTimer.toFixed(1))),
      timeRemaining: Math.max(0, Number(this.timeRemaining.toFixed(1))),
      overtime: this.overtime,
      score: this.score,
      lastGoal: this.lastGoal,
      ball: {
        x: Number(this.ball.x.toFixed(2)),
        y: Number(this.ball.y.toFixed(2)),
        z: Number(this.ball.z.toFixed(2)),
        vx: Number(this.ball.vx.toFixed(1)),
        vy: Number(this.ball.vy.toFixed(1)),
        vz: Number(this.ball.vz.toFixed(1)),
        rx: Number(this.ball.rx.toFixed(2)),
        rz: Number(this.ball.rz.toFixed(2))
      },
      cars: this.playerOrder.map(id => {
        const c = this.cars[id];
        return {
          id: c.id,
          username: c.username,
          avatar: c.avatar,
          team: c.team,
          color: c.color,
          modelId: c.modelId || 'cyber_blue_car',
          carConfig: c.carConfig || null,
          isBot: c.isBot,
          x: Number(c.x.toFixed(2)),
          y: Number(c.y.toFixed(2)),
          z: Number(c.z.toFixed(2)),
          yaw: Number(c.yaw.toFixed(3)),
          pitch: Number(c.pitch.toFixed(2)),
          roll: Number((c.roll || 0).toFixed(3)),
          boost: Math.round(c.boost),
          energy: Math.round(c.energy),
          speed: c.speed,
          drifting: c.drifting,
          activeSkills: Object.keys(c.activeSkills),
          cooldowns: {
            nitro: Number(c.cooldowns.nitro.toFixed(1)),
            magnet: Number(c.cooldowns.magnet.toFixed(1)),
            powerShot: Number(c.cooldowns.powerShot.toFixed(1)),
            airDash: Number(c.cooldowns.airDash.toFixed(1)),
            shield: Number(c.cooldowns.shield.toFixed(1))
          },
          goals: c.goals,
          assists: c.assists,
          saves: c.saves
        };
      }),
      boostPads: this.boostPads.map(p => ({ id: p.id, x: p.x, z: p.z, active: p.active, big: p.big })),
      events: this.events
    };
  }
}
