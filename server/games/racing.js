// ============================================================================
// CYBER RACERS: NEON CIRCUIT - 2D Multiplayer Racing with Drift, Nitro & Bot
// ============================================================================

export const TRACK_WIDTH = 800;
export const TRACK_HEIGHT = 500;
export const TOTAL_LAPS = 3;

// Race Track Center Waypoints (Circuit Loop)
export const WAYPOINTS = [
  { x: 400, y: 70 },  // Top straight
  { x: 620, y: 75 },  // Turn 1 entry
  { x: 720, y: 150 }, // Turn 1 apex
  { x: 720, y: 350 }, // Turn 2 apex
  { x: 620, y: 425 }, // Turn 2 exit
  { x: 400, y: 430 }, // Bottom straight
  { x: 260, y: 425 }, // Turn 3 entry
  { x: 140, y: 360 }, // Turn 3 apex
  { x: 180, y: 250 }, // Chicane middle
  { x: 100, y: 160 }, // Turn 4 apex
  { x: 200, y: 75 }   // Final turn back to finish line
];

// Checkpoint gates across the track
export const CHECKPOINTS = [
  { x1: 400, y1: 20, x2: 400, y2: 120 }, // Finish / Start Line (Index 0)
  { x1: 650, y1: 50, x2: 740, y2: 140 }, // CP 1
  { x1: 650, y1: 450, x2: 740, y2: 360 }, // CP 2
  { x1: 400, y1: 380, x2: 400, y2: 480 }, // CP 3
  { x1: 180, y1: 200, x2: 180, y2: 300 }, // CP 4
  { x1: 150, y1: 40, x2: 240, y2: 110 }   // CP 5
];

// Speed Boost Turbo Pads on track
export const BOOST_PADS = [
  { x: 450, y: 55, w: 50, h: 30 },
  { x: 450, y: 415, w: 50, h: 30 }
];

export class RacingGame {
  constructor(roomCode, p1Id, p2Id, isBot = false) {
    this.roomCode = roomCode;
    this.players = { 1: p1Id, 2: p2Id };
    this.isBot = isBot;

    this.racers = {
      1: {
        id: p1Id,
        x: 370,
        y: 60,
        angle: 0, // facing East / right
        speed: 0,
        maxSpeed: 7.2,
        nitro: 100,
        isNitro: false,
        lap: 1,
        checkpoint: 0,
        inputs: { gas: false, brake: false, left: false, right: false, nitro: false },
        lapTimes: [],
        lastLapTime: Date.now()
      },
      2: {
        id: p2Id,
        x: 370,
        y: 85,
        angle: 0,
        speed: 0,
        maxSpeed: 7.2,
        nitro: 100,
        isNitro: false,
        lap: 1,
        checkpoint: 0,
        inputs: { gas: false, brake: false, left: false, right: false, nitro: false },
        lapTimes: [],
        lastLapTime: Date.now(),
        botTargetWp: 1
      }
    };

    this.winner = null;
    this.totalLaps = TOTAL_LAPS;
    this.startTime = Date.now();
  }

  handleInput(playerNum, inputs) {
    if (this.racers[playerNum]) {
      this.racers[playerNum].inputs = { ...this.racers[playerNum].inputs, ...inputs };
    }
  }

  // Ticked 30 times per second
  tick() {
    if (this.winner) return;
    const now = Date.now();

    // 1. Bot Driving AI
    if (this.isBot) {
      this.updateBotRacer();
    }

    // 2. Physics update for each racer
    for (const num of [1, 2]) {
      const racer = this.racers[num];
      const { gas, brake, left, right, nitro } = racer.inputs;

      // Handle Nitro Boost
      racer.isNitro = Boolean(nitro && racer.nitro > 0 && gas);
      if (racer.isNitro) {
        racer.nitro = Math.max(0, racer.nitro - 0.7);
      } else {
        racer.nitro = Math.min(100, racer.nitro + 0.15); // Recharge over time
      }

      // Check Boost Pads
      for (const pad of BOOST_PADS) {
        if (
          racer.x >= pad.x &&
          racer.x <= pad.x + pad.w &&
          racer.y >= pad.y &&
          racer.y <= pad.y + pad.h
        ) {
          racer.speed = Math.min(racer.speed + 1.2, 10.5);
        }
      }

      // Acceleration and Braking
      const currentMax = racer.isNitro ? 10.2 : racer.maxSpeed;
      if (gas) {
        racer.speed = Math.min(currentMax, racer.speed + (racer.isNitro ? 0.28 : 0.16));
      } else if (brake) {
        racer.speed = Math.max(-2.5, racer.speed - 0.28);
      } else {
        // Natural track friction
        racer.speed *= 0.97;
        if (Math.abs(racer.speed) < 0.05) racer.speed = 0;
      }

      // Steering (Turn radius depends on speed)
      if (Math.abs(racer.speed) > 0.2) {
        const turnSpeed = 0.055 * (racer.speed > 0 ? 1 : -1);
        if (left) racer.angle -= turnSpeed;
        if (right) racer.angle += turnSpeed;
      }

      // Off-road friction penalty
      if (this.isOffRoad(racer.x, racer.y)) {
        racer.speed *= 0.88;
      }

      // Move racer
      racer.x += Math.cos(racer.angle) * racer.speed;
      racer.y += Math.sin(racer.angle) * racer.speed;

      // Keep within canvas bounds
      racer.x = Math.max(15, Math.min(TRACK_WIDTH - 15, racer.x));
      racer.y = Math.max(15, Math.min(TRACK_HEIGHT - 15, racer.y));

      // Check Checkpoints & Laps
      this.checkRacerCheckpoints(racer, num, now);
    }
  }

  isOffRoad(x, y) {
    // Check distance to closest track waypoint segment
    let minDist = Infinity;
    for (const wp of WAYPOINTS) {
      const d = Math.hypot(x - wp.x, y - wp.y);
      if (d < minDist) minDist = d;
    }
    // Track width is ~65px from waypoint center
    return minDist > 75;
  }

  checkRacerCheckpoints(racer, num, now) {
    const nextCpIndex = (racer.checkpoint + 1) % CHECKPOINTS.length;
    const gate = CHECKPOINTS[nextCpIndex];

    // Distance to gate center
    const gateMidX = (gate.x1 + gate.x2) / 2;
    const gateMidY = (gate.y1 + gate.y2) / 2;
    const distToGate = Math.hypot(racer.x - gateMidX, racer.y - gateMidY);

    if (distToGate < 65) {
      racer.checkpoint = nextCpIndex;

      // If passed start/finish line (CP 0)
      if (nextCpIndex === 0) {
        const lapTime = (now - racer.lastLapTime) / 1000;
        racer.lapTimes.push(lapTime);
        racer.lastLapTime = now;
        racer.lap++;

        if (racer.lap > TOTAL_LAPS) {
          racer.lap = TOTAL_LAPS;
          this.winner = num;
        }
      }
    }
  }

  // Intelligent Waypoint-Following AI Racer Bot
  updateBotRacer() {
    const bot = this.racers[2];
    const targetWp = WAYPOINTS[bot.botTargetWp];

    // Distance to current target waypoint
    const dist = Math.hypot(targetWp.x - bot.x, targetWp.y - bot.y);
    if (dist < 70) {
      bot.botTargetWp = (bot.botTargetWp + 1) % WAYPOINTS.length;
    }

    // Desired angle toward target waypoint
    const targetAngle = Math.atan2(targetWp.y - bot.y, targetWp.x - bot.x);
    let diff = targetAngle - bot.angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // Normalize to [-PI, PI]

    // Steer towards target
    bot.inputs.left = diff < -0.1;
    bot.inputs.right = diff > 0.1;

    // Throttle control (Slow down slightly on sharp corners)
    const isSharpCorner = Math.abs(diff) > 0.7;
    bot.inputs.gas = !isSharpCorner || bot.speed < 4.5;
    bot.inputs.brake = isSharpCorner && bot.speed > 6.0;

    // Nitro on straightaways
    bot.inputs.nitro = Math.abs(diff) < 0.2 && dist > 120 && bot.nitro > 40;
  }

  getState() {
    return {
      roomCode: this.roomCode,
      racers: {
        1: {
          x: Math.round(this.racers[1].x),
          y: Math.round(this.racers[1].y),
          angle: Number(this.racers[1].angle.toFixed(2)),
          speed: Math.round(Math.abs(this.racers[1].speed) * 24), // km/h
          nitro: Math.round(this.racers[1].nitro),
          isNitro: this.racers[1].isNitro,
          lap: this.racers[1].lap,
          checkpoint: this.racers[1].checkpoint
        },
        2: {
          x: Math.round(this.racers[2].x),
          y: Math.round(this.racers[2].y),
          angle: Number(this.racers[2].angle.toFixed(2)),
          speed: Math.round(Math.abs(this.racers[2].speed) * 24),
          nitro: Math.round(this.racers[2].nitro),
          isNitro: this.racers[2].isNitro,
          lap: this.racers[2].lap,
          checkpoint: this.racers[2].checkpoint
        }
      },
      winner: this.winner,
      isBot: this.isBot,
      totalLaps: TOTAL_LAPS,
      boostPads: BOOST_PADS
    };
  }
}

