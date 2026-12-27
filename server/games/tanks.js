// ============================================================================
// NEON TANKS BATTLE ARENA - 2D Twin-Stick Physics, Wall Sliding & AI
// ============================================================================

export const ARENA_WIDTH = 800;
export const ARENA_HEIGHT = 500;
export const TANK_RADIUS = 18;
export const BULLET_SPEED = 9.5;
export const BULLET_MAX_BOUNCES = 2;
export const MAX_KILLS = 3;
export const TANK_SPEED = 4.8;

export const OBSTACLES = [
  { x: 160, y: 100, w: 30, h: 120 },
  { x: 610, y: 100, w: 30, h: 120 },
  { x: 160, y: 280, w: 30, h: 120 },
  { x: 610, y: 280, w: 30, h: 120 },
  { x: 340, y: 210, w: 120, h: 80 }
];

export class TanksGame {
  constructor(roomCode, p1Id, p2Id, isBot = false) {
    this.roomCode = roomCode;
    this.players = { 1: p1Id, 2: p2Id };
    this.isBot = isBot;

    this.tanks = {
      1: {
        id: p1Id,
        x: 100,
        y: 250,
        angle: 0,
        turretAngle: 0,
        speed: TANK_SPEED,
        health: 100,
        kills: 0,
        shield: 0,
        lastFireTime: 0,
        inputs: { up: false, down: false, left: false, right: false }
      },
      2: {
        id: p2Id,
        x: 700,
        y: 250,
        angle: Math.PI,
        turretAngle: Math.PI,
        speed: TANK_SPEED,
        health: 100,
        kills: 0,
        shield: 0,
        lastFireTime: 0,
        inputs: { up: false, down: false, left: false, right: false }
      }
    };

    this.bullets = [];
    this.particles = [];
    this.powerups = [];
    this.winner = null;
    this.lastTick = Date.now();
    this.botDecisionCooldown = 0;
  }

  handleInput(playerNum, inputs) {
    if (this.tanks[playerNum]) {
      // Map both (up, down, left, right) and (forward, backward)
      const mapped = {
        up: inputs.up ?? inputs.forward ?? false,
        down: inputs.down ?? inputs.backward ?? false,
        left: inputs.left ?? false,
        right: inputs.right ?? false
      };
      this.tanks[playerNum].inputs = { ...this.tanks[playerNum].inputs, ...mapped };
    }
  }

  handleAim(playerNum, angle) {
    if (this.tanks[playerNum] && typeof angle === 'number') {
      this.tanks[playerNum].turretAngle = angle;
    }
  }

  fire(playerNum) {
    if (this.winner) return false;
    const tank = this.tanks[playerNum];
    if (!tank || tank.health <= 0) return false;

    const now = Date.now();
    if (now - tank.lastFireTime < 260) return false; // Rapid responsive fire rate
    tank.lastFireTime = now;

    // Spawn bullet at muzzle
    const bx = tank.x + Math.cos(tank.turretAngle) * (TANK_RADIUS + 10);
    const by = tank.y + Math.sin(tank.turretAngle) * (TANK_RADIUS + 10);

    this.bullets.push({
      id: 'b_' + Math.random().toString(36).substring(2, 8),
      owner: playerNum,
      x: bx,
      y: by,
      vx: Math.cos(tank.turretAngle) * BULLET_SPEED,
      vy: Math.sin(tank.turretAngle) * BULLET_SPEED,
      bounces: 0,
      createdAt: now
    });

    return true;
  }

  // Update game state (called 30 times per second)
  tick() {
    if (this.winner) return;
    const now = Date.now();

    // 1. Bot AI decision
    if (this.isBot && this.tanks[2].health > 0) {
      this.updateBot(now);
    }

    // 2. Update tank positions with fluid 8-directional movement & wall sliding
    for (const num of [1, 2]) {
      const tank = this.tanks[num];
      if (tank.health <= 0) continue;

      const { up, down, left, right } = tank.inputs;

      let dx = 0;
      let dy = 0;

      if (up) dy -= 1;
      if (down) dy += 1;
      if (left) dx -= 1;
      if (right) dx += 1;

      if (dx !== 0 || dy !== 0) {
        // Normalize diagonal speed so diagonal move isn't 1.41x faster
        const length = Math.hypot(dx, dy);
        const moveDist = tank.speed;
        const normDx = (dx / length) * moveDist;
        const normDy = (dy / length) * moveDist;

        // Smoothly orient chassis towards movement direction
        tank.angle = Math.atan2(dy, dx);

        // Wall sliding: test X and Y independently so tank slides smoothly along walls
        const newX = tank.x + normDx;
        const newY = tank.y + normDy;

        if (this.canMoveTankTo(newX, tank.y, num)) {
          tank.x = newX;
        }
        if (this.canMoveTankTo(tank.x, newY, num)) {
          tank.y = newY;
        }
      }
    }

    // 3. Update bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      let nx = b.x + b.vx;
      let ny = b.y + b.vy;

      // Arena boundary bounce
      let bounced = false;
      if (nx <= 6 || nx >= ARENA_WIDTH - 6) {
        b.vx = -b.vx;
        nx = b.x + b.vx;
        bounced = true;
      }
      if (ny <= 6 || ny >= ARENA_HEIGHT - 6) {
        b.vy = -b.vy;
        ny = b.y + b.vy;
        bounced = true;
      }

      // Obstacle bounces
      for (const obs of OBSTACLES) {
        if (nx >= obs.x && nx <= obs.x + obs.w && ny >= obs.y && ny <= obs.y + obs.h) {
          const fromLeft = Math.abs(b.x - obs.x);
          const fromRight = Math.abs(b.x - (obs.x + obs.w));
          const fromTop = Math.abs(b.y - obs.y);
          const fromBottom = Math.abs(b.y - (obs.y + obs.h));
          const minD = Math.min(fromLeft, fromRight, fromTop, fromBottom);

          if (minD === fromLeft || minD === fromRight) {
            b.vx = -b.vx;
          } else {
            b.vy = -b.vy;
          }
          nx = b.x + b.vx;
          ny = b.y + b.vy;
          bounced = true;
          break;
        }
      }

      if (bounced) {
        b.bounces++;
        if (b.bounces > BULLET_MAX_BOUNCES) {
          this.bullets.splice(i, 1);
          continue;
        }
      }

      b.x = nx;
      b.y = ny;

      // Check hit against tanks
      let bulletHit = false;
      for (const targetNum of [1, 2]) {
        if (b.owner === targetNum && b.bounces === 0) continue;

        const target = this.tanks[targetNum];
        if (target.health <= 0) continue;

        const dx = b.x - target.x;
        const dy = b.y - target.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= TANK_RADIUS + 5) {
          bulletHit = true;
          target.health -= 35; // 3 hits kill

          if (target.health <= 0) {
            target.health = 0;
            const attackerNum = b.owner;
            this.tanks[attackerNum].kills++;

            if (this.tanks[attackerNum].kills >= MAX_KILLS) {
              this.winner = attackerNum;
            } else {
              setTimeout(() => {
                if (!this.winner) {
                  this.respawnTank(targetNum);
                }
              }, 1200);
            }
          }
          break;
        }
      }

      if (bulletHit) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Expire old bullets
      if (now - b.createdAt > 4500) {
        this.bullets.splice(i, 1);
      }
    }
  }

  respawnTank(num) {
    const tank = this.tanks[num];
    tank.health = 100;
    tank.x = num === 1 ? 100 : 700;
    tank.y = 250;
    tank.angle = num === 1 ? 0 : Math.PI;
    tank.turretAngle = tank.angle;
  }

  canMoveTankTo(nx, ny, num) {
    // Arena bounds
    if (nx - TANK_RADIUS < 10 || nx + TANK_RADIUS > ARENA_WIDTH - 10) return false;
    if (ny - TANK_RADIUS < 10 || ny + TANK_RADIUS > ARENA_HEIGHT - 10) return false;

    // Obstacles
    for (const obs of OBSTACLES) {
      if (
        nx + TANK_RADIUS > obs.x &&
        nx - TANK_RADIUS < obs.x + obs.w &&
        ny + TANK_RADIUS > obs.y &&
        ny - TANK_RADIUS < obs.y + obs.h
      ) {
        return false;
      }
    }

    // Other tank
    const otherNum = num === 1 ? 2 : 1;
    const other = this.tanks[otherNum];
    if (other && other.health > 0) {
      if (Math.hypot(nx - other.x, ny - other.y) < TANK_RADIUS * 2) {
        return false;
      }
    }

    return true;
  }

  // Smart Bot Tank with Direct 8-Directional Navigation
  updateBot(now) {
    const bot = this.tanks[2];
    const player = this.tanks[1];
    if (player.health <= 0) return;

    // Aim turret directly at player
    bot.turretAngle = Math.atan2(player.y - bot.y, player.x - bot.x);

    const distToPlayer = Math.hypot(player.x - bot.x, player.y - bot.y);

    // Fire if in line of sight
    if (distToPlayer < 480 && Math.random() < 0.26) {
      this.fire(2);
    }

    // Tactical movement decision
    if (now > this.botDecisionCooldown) {
      this.botDecisionCooldown = now + 240;

      let dx = 0;
      let dy = 0;

      if (distToPlayer > 260) {
        dx = player.x > bot.x ? 1 : -1;
        dy = player.y > bot.y ? 1 : -1;
      } else if (distToPlayer < 130) {
        dx = player.x > bot.x ? -1 : 1;
        dy = player.y > bot.y ? -1 : 1;
      } else {
        // Flank / strafe
        dx = Math.random() < 0.5 ? 1 : -1;
        dy = Math.random() < 0.5 ? 1 : -1;
      }

      bot.inputs = {
        up: dy < 0,
        down: dy > 0,
        left: dx < 0,
        right: dx > 0
      };
    }
  }

  getState() {
    return {
      roomCode: this.roomCode,
      tanks: {
        1: {
          x: Math.round(this.tanks[1].x),
          y: Math.round(this.tanks[1].y),
          angle: Number(this.tanks[1].angle.toFixed(2)),
          turretAngle: Number(this.tanks[1].turretAngle.toFixed(2)),
          health: this.tanks[1].health,
          kills: this.tanks[1].kills
        },
        2: {
          x: Math.round(this.tanks[2].x),
          y: Math.round(this.tanks[2].y),
          angle: Number(this.tanks[2].angle.toFixed(2)),
          turretAngle: Number(this.tanks[2].turretAngle.toFixed(2)),
          health: this.tanks[2].health,
          kills: this.tanks[2].kills
        }
      },
      bullets: this.bullets.map(b => ({
        id: b.id,
        x: Math.round(b.x),
        y: Math.round(b.y),
        owner: b.owner
      })),
      obstacles: OBSTACLES,
      winner: this.winner,
      isBot: this.isBot,
      maxKills: MAX_KILLS
    };
  }
}
