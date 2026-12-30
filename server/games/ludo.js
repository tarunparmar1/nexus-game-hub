// ============================================================================
// NEXUS LUDO — Server-Authoritative Traditional Indian Ludo Engine
// Supports 2–4 Players (Online, Local/Rooms, & Smart AI Bots)
//
// Progress model per token:
//   -1       = HOME (yard)
//    0..50   = Main 52-cell clockwise track (51 steps around before home entry)
//   51..56   = Colored home stretch (56 is the final cell, 57 = FINISHED)
//   57       = FINISHED (center triangle)
// ============================================================================

export const LUDO_COLORS = ['red', 'green', 'yellow', 'blue'];

// Starting global index on the 52-cell main track for each color
export const START_INDEX = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39
};

// Traditional safe cells on the 52-cell main track (4 starts + 4 stars)
export const SAFE_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

export const MAX_PROGRESS = 57;

export function getGlobalTrackIndex(color, progress) {
  if (progress < 0 || progress > 50) return null;
  return (START_INDEX[color] + progress) % 52;
}

export class LudoGame {
  constructor(roomCode, players = [], options = {}) {
    this.roomCode = roomCode;
    this.gameType = 'ludo';
    this.threeSixRule = options.threeSixRule !== undefined ? Boolean(options.threeSixRule) : true;
    this.startedAt = Date.now();
    this.finished = false;
    this.winnerId = null;
    this.rankings = [];

    const activePlayers = players.slice(0, 4);
    // For 2 players, place them diagonally opposite (red & yellow) for classic fairness
    const colorOrder = activePlayers.length === 2
      ? ['red', 'yellow']
      : LUDO_COLORS;

    this.playerOrder = [];
    this.players = {};
    activePlayers.forEach((p, idx) => {
      const color = colorOrder[idx];
      this.playerOrder.push(p.id);
      this.players[p.id] = {
        id: p.id,
        username: p.username || `Player ${idx + 1}`,
        avatar: p.avatar || 'cyber-ninja',
        color,
        isBot: Boolean(p.isBot),
        difficulty: p.difficulty || 'medium',
        tokens: [0, 1, 2, 3].map(tid => ({
          id: tid,
          color,
          progress: -1, // HOME
          status: 'HOME' // 'HOME' | 'ACTIVE' | 'FINISHED'
        })),
        captures: 0,
        finishedCount: 0,
        rank: null
      };
    });

    this.turnIndex = 0;
    this.diceValue = null;
    this.phase = 'roll'; // 'roll' | 'move' | 'ended'
    this.consecutiveSixes = 0;
    this.validMoves = []; // token IDs that can move with current diceValue
    this.lastEvent = null;
  }

  getCurrentPlayerId() {
    return this.playerOrder[this.turnIndex];
  }

  getCurrentPlayer() {
    return this.players[this.getCurrentPlayerId()];
  }

  getValidTokenIds(player, dice) {
    if (!player || dice === null) return [];
    const valid = [];
    for (const t of player.tokens) {
      if (t.status === 'FINISHED') continue;
      if (t.status === 'HOME') {
        if (dice === 6) valid.push(t.id);
      } else {
        const next = t.progress + dice;
        if (next <= MAX_PROGRESS) valid.push(t.id);
      }
    }
    return valid;
  }

  rollDice(playerId, forcedValue = null) {
    if (this.finished) return { success: false, error: 'Game already ended' };
    if (this.phase !== 'roll') return { success: false, error: 'Move a token first' };
    if (playerId !== this.getCurrentPlayerId()) return { success: false, error: 'Not your turn' };

    const player = this.players[playerId];
    const value = forcedValue !== null
      ? forcedValue
      : Math.floor(Math.random() * 6) + 1;

    this.diceValue = value;

    // Track consecutive sixes
    if (value === 6) {
      this.consecutiveSixes += 1;
      if (this.threeSixRule && this.consecutiveSixes >= 3) {
        this.lastEvent = {
          type: 'three_sixes',
          playerId,
          username: player.username,
          dice: 6,
          ts: Date.now()
        };
        this.advanceTurn();
        return { success: true, dice: value, forfeited: true };
      }
    } else {
      this.consecutiveSixes = 0;
    }

    const valid = this.getValidTokenIds(player, value);
    this.validMoves = valid;

    if (valid.length === 0) {
      this.lastEvent = {
        type: 'no_moves',
        playerId,
        username: player.username,
        dice: value,
        ts: Date.now()
      };
      if (value === 6) {
        // Still gets extra roll? Traditional rule: no legal moves passes unless rule says otherwise;
        // staying consistent with prompt: auto-pass unless extra-turn applies.
        this.phase = 'roll';
        this.diceValue = null;
        this.validMoves = [];
      } else {
        this.advanceTurn();
      }
      return { success: true, dice: value, validMoves: [] };
    }

    this.phase = 'move';
    this.lastEvent = {
      type: 'rolled',
      playerId,
      username: player.username,
      dice: value,
      ts: Date.now()
    };
    return { success: true, dice: value, validMoves: valid };
  }

  moveToken(playerId, tokenId) {
    if (this.finished) return { success: false, error: 'Game already ended' };
    if (this.phase !== 'move') return { success: false, error: 'Roll the dice first' };
    if (playerId !== this.getCurrentPlayerId()) return { success: false, error: 'Not your turn' };
    if (!this.validMoves.includes(tokenId)) return { success: false, error: 'Invalid token move' };

    const player = this.players[playerId];
    const token = player.tokens.find(t => t.id === tokenId);
    const dice = this.diceValue;
    let capturedInfo = null;
    let reachedHome = false;

    if (token.status === 'HOME' && dice === 6) {
      token.progress = 0;
      token.status = 'ACTIVE';
    } else {
      token.progress += dice;
      if (token.progress === MAX_PROGRESS) {
        token.status = 'FINISHED';
        player.finishedCount += 1;
        reachedHome = true;
      }
    }

    // Check capture on main track (0..50) if NOT a safe cell
    if (token.status === 'ACTIVE' && token.progress <= 50) {
      const globalIdx = getGlobalTrackIndex(player.color, token.progress);
      if (globalIdx !== null && !SAFE_CELLS.has(globalIdx)) {
        for (const otherId of this.playerOrder) {
          if (otherId === playerId) continue;
          const other = this.players[otherId];
          for (const ot of other.tokens) {
            if (ot.status === 'ACTIVE' && ot.progress <= 50) {
              const otherGlobal = getGlobalTrackIndex(other.color, ot.progress);
              if (otherGlobal === globalIdx) {
                ot.progress = -1;
                ot.status = 'HOME';
                player.captures += 1;
                capturedInfo = { victimId: otherId, victimName: other.username, tokenId: ot.id };
              }
            }
          }
        }
      }
    }

    this.lastEvent = {
      type: capturedInfo ? 'capture' : (reachedHome ? 'home' : 'move'),
      playerId,
      username: player.username,
      tokenId,
      dice,
      captured: capturedInfo,
      ts: Date.now()
    };

    // Check win condition (all 4 tokens FINISHED)
    if (player.finishedCount === 4 && player.rank === null) {
      player.rank = this.rankings.length + 1;
      this.rankings.push(player.id);
      if (!this.winnerId) {
        this.winnerId = player.id;
        this.finished = true;
        this.phase = 'ended';
        return { success: true, winnerId: this.winnerId, captured: capturedInfo, reachedHome };
      }
    }

    // Extra turn on: rolling 6, capturing opponent, or reaching final home
    const extraTurn = dice === 6 || Boolean(capturedInfo) || reachedHome;
    this.validMoves = [];
    this.diceValue = null;

    if (extraTurn) {
      this.phase = 'roll';
    } else {
      this.advanceTurn();
    }

    return { success: true, extraTurn, captured: capturedInfo, reachedHome };
  }

  advanceTurn() {
    this.diceValue = null;
    this.validMoves = [];
    this.consecutiveSixes = 0;
    this.phase = 'roll';
    this.turnIndex = (this.turnIndex + 1) % this.playerOrder.length;
  }

  chooseBestBotMove() {
    const bot = this.getCurrentPlayer();
    if (!bot || !this.validMoves.length) return null;
    if (bot.difficulty === 'easy') {
      return this.validMoves[Math.floor(Math.random() * this.validMoves.length)];
    }

    let bestId = this.validMoves[0];
    let bestScore = -999;

    for (const tid of this.validMoves) {
      const t = bot.tokens.find(x => x.id === tid);
      const nextProg = t.status === 'HOME' ? 0 : t.progress + this.diceValue;
      let score = nextProg; // Prefer advancing

      if (nextProg === MAX_PROGRESS) score += 200; // Finishing highest priority
      if (t.status === 'HOME') score += 90;       // Bring token out

      if (nextProg >= 0 && nextProg <= 50) {
        const gIdx = getGlobalTrackIndex(bot.color, nextProg);
        if (SAFE_CELLS.has(gIdx)) score += 35;    // Safe cell bonus

        // Capture bonus
        if (!SAFE_CELLS.has(gIdx)) {
          for (const oid of this.playerOrder) {
            if (oid === bot.id) continue;
            for (const ot of this.players[oid].tokens) {
              if (ot.status === 'ACTIVE' && ot.progress <= 50) {
                if (getGlobalTrackIndex(this.players[oid].color, ot.progress) === gIdx) {
                  score += 180;
                }
              }
            }
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestId = tid;
      }
    }

    return bestId;
  }

  getResults() {
    const sorted = this.playerOrder
      .map(id => this.players[id])
      .sort((a, b) => b.finishedCount - a.finishedCount || b.captures - a.captures)
      .map((p, i) => ({
        id: p.id,
        username: p.username,
        avatar: p.avatar,
        rank: i + 1,
        kills: p.captures,
        deaths: 0,
        finishedCount: p.finishedCount,
        color: p.color
      }));
    return {
      gameType: 'ludo',
      winnerId: this.winnerId,
      isDraw: false,
      durationSec: Math.max(1, (Date.now() - this.startedAt) / 1000),
      rankings: sorted
    };
  }

  getState() {
    return {
      roomCode: this.roomCode,
      phase: this.phase,
      currentPlayerId: this.getCurrentPlayerId(),
      diceValue: this.diceValue,
      consecutiveSixes: this.consecutiveSixes,
      validMoves: this.validMoves,
      winnerId: this.winnerId,
      lastEvent: this.lastEvent,
      players: this.playerOrder.map(id => {
        const p = this.players[id];
        return {
          id: p.id,
          username: p.username,
          color: p.color,
          isBot: p.isBot,
          captures: p.captures,
          finishedCount: p.finishedCount,
          tokens: p.tokens.map(t => ({
            id: t.id,
            color: t.color,
            progress: t.progress,
            status: t.status,
            globalIndex: getGlobalTrackIndex(p.color, t.progress)
          }))
        };
      })
    };
  }
}
