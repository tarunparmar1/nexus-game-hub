// ============================================================================
// NEXUS AIR HOCKEY ARENA — Server-Authoritative 2–4 Player 2D Physics Engine
// Top-down futuristic square table with rounded corners & up to 4 goals:
//   Slot 0 (Bottom) -> Cyan   (#00f0ff)
//   Slot 1 (Top)    -> Red    (#ff3366)
//   Slot 2 (Left)   -> Purple (#a855f7)
//   Slot 3 (Right)  -> Yellow (#facc15)
// ============================================================================

export const AH_CONFIG = {
  size: 640,          // Logical square arena (0..640 x 0..640)
  puckRadius: 15,
  paddleRadius: 28,
  goalHalfWidth: 105, // Opening width = 210
  maxPuckSpeed: 760,
  minPuckSpeed: 10,
  friction: 0.994,    // Per 60Hz equivalent step
  paddleSpeed: 420
};

const PLAYER_SLOTS = [
  { side: 'bottom', color: '#00f0ff', startX: 320, startY: 540 },
  { side: 'top',    color: '#ff3366', startX: 320, startY: 100 },
  { side: 'left',   color: '#a855f7', startX: 100, startY: 320 },
  { side: 'right',  color: '#facc15', startX: 540, startY: 320 }
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class AirHockeyGame {
  constructor(roomCode, players = [], options = {}) {
    this.roomCode = roomCode;
    this.gameType = 'air_hockey';
    this.gameMode = options.gameMode === 'team' ? 'team' : 'individual';
    this.size = AH_CONFIG.size;
    this.duration = Math.max(60, Math.min(600, Number(options.duration) || 180));
    this.timeRemaining = this.duration;
    this.scoreLimit = Number(options.scoreLimit) || 7;
    this.startedAt = Date.now();
    this.finished = false;
    this.winnerId = null;
    this.winningTeam = null;
    this.isDraw = false;
    this.teamScore = { blue: 0, orange: 0 };
    this.phase = 'countdown'; // 'countdown' | 'playing' | 'goal' | 'ended'
    this.phaseTimer = 2.5;
    this.lastScorerId = null;
    this.lastGoalSide = null;
    this.lastHitBy = null;

    this.paddles = {};
    this.playerOrder = [];
    this.inputs = {};

    const list = players.slice(0, 4);
    list.forEach((p, idx) => {
      const slot = PLAYER_SLOTS[idx];
      const team = this.gameMode === 'team'
        ? (p.team || (idx % 2 === 0 ? 'blue' : 'orange'))
        : null;
      const color = this.gameMode === 'team'
        ? (team === 'blue' ? '#00f0ff' : '#ff6a00')
        : slot.color;
      this.playerOrder.push(p.id);
      this.paddles[p.id] = {
        id: p.id,
        username: p.username || `Player ${idx + 1}`,
        avatar: p.avatar || 'cyber-ninja',
        side: slot.side,
        team,
        color,
        isBot: Boolean(p.isBot),
        x: slot.startX,
        y: slot.startY,
        vx: 0,
        vy: 0,
        score: 0,
        hits: 0
      };
      this.inputs[p.id] = { dx: 0, dy: 0, targetX: null, targetY: null };
    });

    this.puck = { x: 320, y: 320, vx: 0, vy: 0 };
    this.events = [];
  }

  handleInput(playerId, input) {
    if (!this.paddles[playerId] || !input) return;
    const prev = this.inputs[playerId];
    prev.dx = clamp(Number(input.dx) || 0, -1, 1);
    prev.dy = clamp(Number(input.dy) || 0, -1, 1);
    prev.targetX = typeof input.targetX === 'number' ? clamp(input.targetX, 0, this.size) : null;
    prev.targetY = typeof input.targetY === 'number' ? clamp(input.targetY, 0, this.size) : null;
  }

  resetPositions() {
    this.puck.x = 320;
    this.puck.y = 320;
    // Slight random kickoff push so puck never stalls
    const angle = Math.random() * Math.PI * 2;
    this.puck.vx = Math.cos(angle) * 140;
    this.puck.vy = Math.sin(angle) * 140;
    this.lastHitBy = null;

    this.playerOrder.forEach((id, idx) => {
      const slot = PLAYER_SLOTS[idx];
      const pad = this.paddles[id];
      pad.x = slot.startX;
      pad.y = slot.startY;
      pad.vx = 0;
      pad.vy = 0;
    });
  }

  clampPaddleToZone(pad) {
    const r = AH_CONFIG.paddleRadius;
    const S = this.size;
    const mid = S / 2;
    if (pad.side === 'bottom') {
      pad.x = clamp(pad.x, r + 6, S - r - 6);
      pad.y = clamp(pad.y, mid + r + 12, S - r - 8);
    } else if (pad.side === 'top') {
      pad.x = clamp(pad.x, r + 6, S - r - 6);
      pad.y = clamp(pad.y, r + 8, mid - r - 12);
    } else if (pad.side === 'left') {
      pad.x = clamp(pad.x, r + 8, mid - r - 12);
      pad.y = clamp(pad.y, r + 6, S - r - 6);
    } else if (pad.side === 'right') {
      pad.x = clamp(pad.x, mid + r + 12, S - r - 8);
      pad.y = clamp(pad.y, r + 6, S - r - 6);
    }
  }

  updateBot(pad, dt) {
    const pk = this.puck;
    let tx = 320;
    let ty = 320;

    if (pad.side === 'bottom') {
      tx = pk.y > 260 ? pk.x : 320;
      ty = pk.y > 330 ? clamp(pk.y - 10, 350, 560) : 540;
    } else if (pad.side === 'top') {
      tx = pk.y < 380 ? pk.x : 320;
      ty = pk.y < 310 ? clamp(pk.y + 10, 80, 290) : 100;
    } else if (pad.side === 'left') {
      tx = pk.x < 310 ? clamp(pk.x + 10, 80, 290) : 100;
      ty = pk.x < 380 ? pk.y : 320;
    } else if (pad.side === 'right') {
      tx = pk.x > 330 ? clamp(pk.x - 10, 350, 560) : 540;
      ty = pk.x > 260 ? pk.y : 320;
    }

    const dx = tx - pad.x;
    const dy = ty - pad.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = Math.min(AH_CONFIG.paddleSpeed * 0.72, dist / Math.max(dt, 0.016));
    pad.vx = (dx / dist) * speed;
    pad.vy = (dy / dist) * speed;
    pad.x += pad.vx * dt;
    pad.y += pad.vy * dt;
    this.clampPaddleToZone(pad);
  }

  tick(dt = 1 / 30) {
    this.events = [];
    if (this.finished) return;

    if (this.phase === 'countdown') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'playing';
        this.resetPositions();
      }
      return;
    }

    if (this.phase === 'goal') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.phase = 'playing';
        this.resetPositions();
      }
      return;
    }

    // Active play timer
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    if (this.timeRemaining <= 0) {
      this.finishMatch();
      return;
    }

    // Update paddles
    for (const id of this.playerOrder) {
      const pad = this.paddles[id];
      if (pad.isBot) {
        this.updateBot(pad, dt);
        continue;
      }
      const inp = this.inputs[id];
      if (inp.targetX !== null && inp.targetY !== null) {
        const dx = inp.targetX - pad.x;
        const dy = inp.targetY - pad.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1) {
          const maxStep = AH_CONFIG.paddleSpeed * 1.45 * dt;
          const step = Math.min(dist, maxStep);
          pad.vx = (dx / dist) * (step / dt);
          pad.vy = (dy / dist) * (step / dt);
          pad.x += (dx / dist) * step;
          pad.y += (dy / dist) * step;
        } else {
          pad.vx = 0;
          pad.vy = 0;
        }
      } else {
        pad.vx = inp.dx * AH_CONFIG.paddleSpeed;
        pad.vy = inp.dy * AH_CONFIG.paddleSpeed;
        pad.x += pad.vx * dt;
        pad.y += pad.vy * dt;
      }
      this.clampPaddleToZone(pad);
    }

    // Update puck movement & friction
    const pk = this.puck;
    pk.x += pk.vx * dt;
    pk.y += pk.vy * dt;
    const damp = Math.pow(AH_CONFIG.friction, dt * 60);
    pk.vx *= damp;
    pk.vy *= damp;

    // Speed clamp
    const spd = Math.hypot(pk.vx, pk.vy);
    if (spd > AH_CONFIG.maxPuckSpeed) {
      const scale = AH_CONFIG.maxPuckSpeed / spd;
      pk.vx *= scale;
      pk.vy *= scale;
    }

    // Paddle-puck circular collisions
    const minDist = AH_CONFIG.paddleRadius + AH_CONFIG.puckRadius;
    for (const id of this.playerOrder) {
      const pad = this.paddles[id];
      const dx = pk.x - pad.x;
      const dy = pk.y - pad.y;
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : -1;
        // Push puck out of overlap
        pk.x = pad.x + nx * (minDist + 1);
        pk.y = pad.y + ny * (minDist + 1);
        // Transfer impulse from paddle velocity + bounce
        const relVx = pk.vx - pad.vx;
        const relVy = pk.vy - pad.vy;
        const sepVel = relVx * nx + relVy * ny;
        if (sepVel < 0) {
          const restitution = 1.15;
          pk.vx -= (1 + restitution) * sepVel * nx;
          pk.vy -= (1 + restitution) * sepVel * ny;
        }
        pk.vx += pad.vx * 0.45;
        pk.vy += pad.vy * 0.45;
        pad.hits += 1;
        this.lastHitBy = pad.id;
        this.events.push({ type: 'hit', x: pk.x, y: pk.y, color: pad.color });
      }
    }

    // Wall collisions & active goal checks
    const activeSides = new Set(this.playerOrder.map(id => this.paddles[id].side));
    const S = this.size;
    const r = AH_CONFIG.puckRadius;
    const mid = S / 2;
    const gh = AH_CONFIG.goalHalfWidth;
    const inGoalX = pk.x > mid - gh && pk.x < mid + gh;
    const inGoalY = pk.y > mid - gh && pk.y < mid + gh;

    if (pk.y < r) {
      if (activeSides.has('top') && inGoalX) {
        if (pk.y < -r * 0.4) return this.handleGoal('top');
      } else {
        pk.y = r;
        pk.vy = Math.abs(pk.vy) * 0.94;
        this.events.push({ type: 'wall', x: pk.x, y: r });
      }
    } else if (pk.y > S - r) {
      if (activeSides.has('bottom') && inGoalX) {
        if (pk.y > S + r * 0.4) return this.handleGoal('bottom');
      } else {
        pk.y = S - r;
        pk.vy = -Math.abs(pk.vy) * 0.94;
        this.events.push({ type: 'wall', x: pk.x, y: S - r });
      }
    }

    if (pk.x < r) {
      if (activeSides.has('left') && inGoalY) {
        if (pk.x < -r * 0.4) return this.handleGoal('left');
      } else {
        pk.x = r;
        pk.vx = Math.abs(pk.vx) * 0.94;
        this.events.push({ type: 'wall', x: r, y: pk.y });
      }
    } else if (pk.x > S - r) {
      if (activeSides.has('right') && inGoalY) {
        if (pk.x > S + r * 0.4) return this.handleGoal('right');
      } else {
        pk.x = S - r;
        pk.vx = -Math.abs(pk.vx) * 0.94;
        this.events.push({ type: 'wall', x: S - r, y: pk.y });
      }
    }
  }

  handleGoal(concededSide) {
    const defenderId = this.playerOrder.find(id => this.paddles[id].side === concededSide);
    const defender = defenderId ? this.paddles[defenderId] : null;
    let scorerId = this.lastHitBy && this.lastHitBy !== defenderId ? this.lastHitBy : null;
    if (this.gameMode === 'team' && scorerId && defender && this.paddles[scorerId]?.team === defender.team) {
      scorerId = null;
    }
    if (!scorerId) {
      if (this.gameMode === 'team' && defender) {
        const oppTeam = defender.team === 'blue' ? 'orange' : 'blue';
        this.teamScore[oppTeam] += 1;
      } else if (this.playerOrder.length === 2) {
        scorerId = this.playerOrder.find(id => id !== defenderId);
      }
    }
    if (scorerId && this.paddles[scorerId]) {
      this.paddles[scorerId].score += 1;
      if (this.gameMode === 'team' && this.paddles[scorerId].team) {
        this.teamScore[this.paddles[scorerId].team] += 1;
      }
    }

    this.lastScorerId = scorerId;
    this.lastGoalSide = concededSide;
    this.phase = 'goal';
    this.phaseTimer = 1.6;
    this.events.push({
      type: 'goal',
      side: concededSide,
      scorerName: scorerId ? this.paddles[scorerId]?.username : 'GOAL'
    });

    if (this.gameMode === 'team') {
      if (this.teamScore.blue >= this.scoreLimit || this.teamScore.orange >= this.scoreLimit) {
        this.finishMatch();
      }
    } else if (scorerId && this.paddles[scorerId].score >= this.scoreLimit) {
      this.finishMatch();
    }
  }

  finishMatch() {
    this.finished = true;
    this.phase = 'ended';
    if (this.gameMode === 'team') {
      if (this.teamScore.blue === this.teamScore.orange) {
        this.isDraw = true;
        this.winningTeam = null;
      } else {
        this.isDraw = false;
        this.winningTeam = this.teamScore.blue > this.teamScore.orange ? 'blue' : 'orange';
      }
      return;
    }
    const sorted = this.playerOrder
      .map(id => this.paddles[id])
      .sort((a, b) => b.score - a.score || b.hits - a.hits);
    if (sorted.length >= 2 && sorted[0].score === sorted[1].score) {
      this.isDraw = true;
      this.winnerId = null;
    } else {
      this.isDraw = false;
      this.winnerId = sorted[0]?.id || null;
    }
  }

  getResults() {
    const rankings = this.playerOrder
      .map(id => this.paddles[id])
      .sort((a, b) => b.score - a.score || b.hits - a.hits)
      .map((p, i) => ({
        id: p.id,
        username: p.username,
        avatar: p.avatar,
        rank: i + 1,
        kills: p.score, // Mapped for shared recordFFAMatch compatibility
        deaths: 0,
        score: p.score,
        hits: p.hits
      }));
    return {
      gameType: 'air_hockey',
      winnerId: this.winnerId,
      isDraw: this.isDraw,
      durationSec: Math.max(1, (Date.now() - this.startedAt) / 1000),
      rankings
    };
  }

  getState() {
    return {
      roomCode: this.roomCode,
      gameMode: this.gameMode,
      teamScore: this.gameMode === 'team' ? { ...this.teamScore } : null,
      size: this.size,
      phase: this.phase,
      phaseTimer: Math.max(0, Number(this.phaseTimer.toFixed(1))),
      timeRemaining: Math.max(0, Number(this.timeRemaining.toFixed(1))),
      lastGoalSide: this.lastGoalSide,
      lastScorerId: this.lastScorerId,
      puck: {
        x: Math.round(this.puck.x),
        y: Math.round(this.puck.y),
        vx: Math.round(this.puck.vx),
        vy: Math.round(this.puck.vy)
      },
      paddles: this.playerOrder.map(id => {
        const p = this.paddles[id];
        return {
          id: p.id,
          username: p.username,
          side: p.side,
          team: p.team,
          color: p.color,
          isBot: p.isBot,
          x: Math.round(p.x),
          y: Math.round(p.y),
          score: p.score
        };
      }),
      events: this.events
    };
  }
}
