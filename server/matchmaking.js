// ============================================================================
// MATCHMAKING & ROOM MANAGER
// ============================================================================

import { db } from './db.js';

export const GAME_CONFIG = {
  connect4: { minPlayers: 2, maxPlayers: 2, isTeam: false, hasDuration: false, hasRounds: false },
  battleship: { minPlayers: 2, maxPlayers: 2, isTeam: false, hasDuration: false, hasRounds: false },
  wordle: { minPlayers: 2, maxPlayers: 2, isTeam: false, hasDuration: true, hasRounds: false },
  tanks: { minPlayers: 2, maxPlayers: 2, isTeam: false, hasDuration: false, hasRounds: true },
  snake: { minPlayers: 2, maxPlayers: 2, isTeam: false, hasDuration: false, hasRounds: true },
  racing: { minPlayers: 2, maxPlayers: 8, isTeam: false, hasDuration: false, hasRounds: true },
  rocket_league: { minPlayers: 2, maxPlayers: 8, isTeam: true, hasDuration: true, hasRounds: false, defaultDuration: 300 },
  robot_arena: { minPlayers: 2, maxPlayers: 8, isTeam: false, hasDuration: true, hasRounds: false, defaultDuration: 300 },
  air_hockey: { minPlayers: 2, maxPlayers: 4, isTeam: false, hasDuration: true, hasRounds: false, defaultDuration: 180 },
  ludo: { minPlayers: 2, maxPlayers: 4, isTeam: false, hasDuration: false, hasRounds: false }
};

export class MatchmakingManager {
  constructor(io) {
    this.io = io;
    this.queues = {
      connect4: [],
      battleship: [],
      wordle: [],
      tanks: [],
      snake: [],
      racing: [],
      rocket_league: [],
      robot_arena: [],
      air_hockey: [],
      ludo: []
    };
    this.rooms = new Map(); // roomCode -> Room Object
    this.activeGames = new Map(); // roomCode -> Game Instance
    this.tankTickIntervals = new Map(); // roomCode -> intervalId
    this.snakeTickIntervals = new Map(); // roomCode -> intervalId
    this.racingTickIntervals = new Map(); // roomCode -> intervalId
    this.rocketLeagueTickIntervals = new Map();
    this.robotArenaTickIntervals = new Map();
    this.airHockeyTickIntervals = new Map();
    this.countdownTimers = new Map();
    this.disconnectTimers = new Map(); // `${code}:${userId}` -> timeout
  }

  // --- PUBLIC LOBBY / ROOMS LIST ---
  getPublicRooms() {
    const list = [];
    for (const [code, r] of this.rooms.entries()) {
      const canSpectateLive = r.status === 'in_game' && r.settings?.allowSpectators !== false;
      if (r.isPublic && (r.status === 'waiting' || canSpectateLive)) {
        list.push({
          code,
          gameType: r.gameType,
          name: r.name,
          status: r.status,
          host: r.host.username,
          playersCount: r.players.length,
          maxPlayers: r.maxPlayers,
          allowSpectators: r.settings?.allowSpectators !== false,
          spectatorsCount: (r.spectators || []).length,
          maxSpectators: r.settings?.maxSpectators ?? 4,
          hasPassword: Boolean(r.password),
          gameMode: r.settings?.gameMode || 'standard',
          duration: r.settings?.duration || 300,
          createdAt: r.createdAt
        });
      }
    }
    return list;
  }

  broadcastPublicRooms() {
    this.io.emit('lobby_rooms_update', this.getPublicRooms());
  }

  sanitizeRoomForClient(room) {
    if (!room) return null;
    const { password, ...rest } = room;
    return {
      ...rest,
      hasPassword: Boolean(password),
      teamBalance: this.getTeamBalance(room)
    };
  }

  getTeamBalance(room) {
    const cfg = GAME_CONFIG[room.gameType];
    if (!cfg || !cfg.isTeam) return { isTeamGame: false, balanced: true, blue: 0, orange: 0 };
    const blue = room.players.filter(p => p.team === 'blue').length;
    const orange = room.players.filter(p => p.team === 'orange').length;
    const total = room.players.length;
    return {
      isTeamGame: true,
      blue,
      orange,
      balanced: total >= 2 && total % 2 === 0 && blue === orange,
      suggestion: total % 2 === 1 ? `Add 1 bot or player for ${Math.ceil(total / 2)}v${Math.ceil(total / 2)}` : null
    };
  }

  assignBalancedTeam(room) {
    const blue = room.players.filter(p => p.team === 'blue').length;
    const orange = room.players.filter(p => p.team === 'orange').length;
    return blue <= orange ? 'blue' : 'orange';
  }

  rebalanceTeams(room) {
    if (!GAME_CONFIG[room.gameType]?.isTeam) return;
    room.players.forEach((p, idx) => {
      p.team = idx % 2 === 0 ? 'blue' : 'orange';
    });
  }

  // --- CREATE ROOM ---
  createRoom(user, {
    gameType,
    isPublic = true,
    name = null,
    maxPlayers = null,
    password = '',
    settings = {}
  }) {
    if (!GAME_CONFIG[gameType]) {
      throw new Error(`Unsupported game type: ${gameType}`);
    }
    const cfg = GAME_CONFIG[gameType];
    const clampedMax = Math.max(
      cfg.minPlayers,
      Math.min(cfg.maxPlayers, Number(maxPlayers) || (cfg.maxPlayers > 2 ? 4 : 2))
    );

    const code = this.generateRoomCode();
    const initialPlayer = {
      ...user,
      ready: true,
      playerNum: 1,
      disconnected: false,
      team: cfg.isTeam ? 'blue' : null
    };

    const allowedModes = cfg.isTeam ? ['team', 'ai_practice'] : ['individual', 'standard', 'ai_practice'];
    const requestedMode = settings.gameMode || (cfg.isTeam ? 'team' : 'individual');
    const gameMode = allowedModes.includes(requestedMode) ? requestedMode : (cfg.isTeam ? 'team' : 'individual');

    const room = {
      code,
      gameType,
      name: (name || `${user.username}'s Arena`).slice(0, 48),
      isPublic: Boolean(isPublic),
      password: password ? String(password).slice(0, 32) : '',
      status: 'waiting', // 'waiting', 'countdown', 'in_game', 'finished'
      host: user,
      players: [initialPlayer],
      spectators: [],
      maxPlayers: clampedMax,
      settings: {
        gameMode,
        allowSpectators: settings.allowSpectators !== undefined ? Boolean(settings.allowSpectators) : true,
        maxSpectators: Math.max(0, Math.min(12, settings.maxSpectators !== undefined ? Number(settings.maxSpectators) : 4)),
        allowBots: settings.allowBots !== undefined ? Boolean(settings.allowBots) : true,
        duration: Math.max(60, Math.min(1800, Number(settings.duration) || cfg.defaultDuration || 300)),
        difficulty: settings.difficulty || 'normal',
        botDifficulty: ['easy', 'medium', 'hard', 'master'].includes(settings.botDifficulty) ? settings.botDifficulty : 'medium',
        rounds: Math.max(1, Math.min(9, Number(settings.rounds) || 3)),
        countdown: Math.max(0, Math.min(10, settings.countdown !== undefined ? Number(settings.countdown) : 3)),
        botFallbackSeconds: Math.max(3, Math.min(30, Number(settings.botFallbackSeconds) || 7)),
        killLimit: settings.killLimit !== undefined ? Math.max(0, Math.min(100, Number(settings.killLimit))) : 25,
        abilitiesEnabled: settings.abilitiesEnabled !== undefined ? Boolean(settings.abilitiesEnabled) : true,
        respawnDelay: settings.respawnDelay !== undefined ? Math.max(1, Math.min(10, Number(settings.respawnDelay))) : 3,
        arenaId: typeof settings.arenaId === 'string' && settings.arenaId ? settings.arenaId : (gameType === 'rocket_league' ? 'cyber_stadium' : 'cyber_facility')
      },
      createdAt: Date.now(),
      messages: []
    };

    this.rooms.set(code, room);
    this.broadcastPublicRooms();
    return this.sanitizeRoomForClient(room);
  }

  // --- JOIN ROOM ---
  joinRoom(code, user, { password = '', asSpectator = false } = {}) {
    if (!code || typeof code !== 'string') return { success: false, error: 'Invalid room code' };
    const cleanCode = code.trim().toUpperCase();
    const room = this.rooms.get(cleanCode);
    if (!room) return { success: false, error: 'Room not found' };

    // Cancel any pending disconnect grace timer for this user
    const timerKey = `${cleanCode}:${user.id}`;
    if (this.disconnectTimers.has(timerKey)) {
      clearTimeout(this.disconnectTimers.get(timerKey));
      this.disconnectTimers.delete(timerKey);
    }

    // Allow reconnect if user is already in the room
    const existing = room.players.find(p => p.id === user.id);
    if (existing) {
      existing.disconnected = false;
      return { success: true, room: this.sanitizeRoomForClient(room), reconnected: true };
    }

    if (room.password && room.password !== password) {
      return { success: false, error: 'Incorrect room password' };
    }

    // Spectator join
    if (asSpectator || room.status === 'in_game') {
      if (!room.settings?.allowSpectators) {
        return { success: false, error: room.status === 'in_game' ? 'Game already in progress (spectators disabled)' : 'Spectators are disabled in this room' };
      }
      const maxSpecs = room.settings?.maxSpectators ?? 4;
      if ((room.spectators || []).length >= maxSpecs) {
        return { success: false, error: 'Spectator slots are full' };
      }
      if (!room.spectators.find(s => s.id === user.id)) {
        room.spectators.push({ id: user.id, username: user.username, avatar: user.avatar });
      }
      return { success: true, room: this.sanitizeRoomForClient(room), isSpectator: true };
    }

    if (room.status !== 'waiting') return { success: false, error: 'Game already in progress' };

    if (room.players.length >= room.maxPlayers) {
      return { success: false, error: 'Room is full' };
    }

    const cfg = GAME_CONFIG[room.gameType];
    const playerNum = room.players.length + 1;
    room.players.push({
      ...user,
      ready: false,
      disconnected: false,
      playerNum,
      team: cfg?.isTeam ? this.assignBalancedTeam(room) : null
    });

    this.broadcastPublicRooms();
    return { success: true, room: this.sanitizeRoomForClient(room) };
  }

  // --- ADD BOT TO ROOM ---
  addBotToRoom(code, botDifficulty = null, preferredTeam = null, actorId = null) {
    const room = this.rooms.get(code);
    if (!room) return { success: false, error: 'Room not found' };
    if (actorId && room.host.id !== actorId) return { success: false, error: 'Only host can add bots' };
    if (room.settings?.allowBots === false) return { success: false, error: 'AI Bots are disabled in this room' };
    if (room.players.length >= room.maxPlayers) return { success: false, error: 'Room already full' };

    const excludeIds = room.players.map(p => p.id);
    const randomBot = db.getRandomBot(excludeIds);
    const cfg = GAME_CONFIG[room.gameType];
    const difficulty = botDifficulty || room.settings?.botDifficulty || 'medium';

    // Ensure unique bot id if all seed bots are already used
    const uniqueBotId = excludeIds.includes(randomBot.id)
      ? `${randomBot.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
      : randomBot.id;

    const botUser = {
      id: uniqueBotId,
      username: randomBot.username,
      avatar: randomBot.avatar,
      theme: randomBot.theme || 'cyberpunk',
      isBot: true,
      ready: true,
      playerNum: room.players.length + 1,
      team: cfg?.isTeam ? (preferredTeam || this.assignBalancedTeam(room)) : null,
      difficulty,
      elo: randomBot.elo
    };

    room.players.push(botUser);
    this.broadcastPublicRooms();
    return { success: true, room: this.sanitizeRoomForClient(room), botUser };
  }

  // --- REMOVE BOT FROM ROOM ---
  removeBotFromRoom(code, botId, actorId = null) {
    const room = this.rooms.get(code);
    if (!room) return { success: false, error: 'Room not found' };
    if (actorId && room.host.id !== actorId) return { success: false, error: 'Only host can remove bots' };
    const idx = room.players.findIndex(p => p.id === botId && p.isBot);
    if (idx === -1) return { success: false, error: 'Bot not found' };
    const removed = room.players.splice(idx, 1)[0];
    room.players.forEach((p, i) => { p.playerNum = i + 1; });
    this.broadcastPublicRooms();
    return { success: true, room: this.sanitizeRoomForClient(room), removed };
  }

  // --- KICK PLAYER ---
  kickPlayer(code, hostId, targetId) {
    const room = this.rooms.get(code);
    if (!room) return { success: false, error: 'Room not found' };
    if (room.host.id !== hostId) return { success: false, error: 'Only host can kick players' };
    if (targetId === hostId) return { success: false, error: 'Host cannot kick themselves' };
    const idx = room.players.findIndex(p => p.id === targetId);
    if (idx === -1) return { success: false, error: 'Player not found' };
    const kicked = room.players.splice(idx, 1)[0];
    room.players.forEach((p, i) => { p.playerNum = i + 1; });
    this.broadcastPublicRooms();
    return { success: true, room: this.sanitizeRoomForClient(room), kicked };
  }

  // --- SWITCH TEAM ---
  switchTeam(code, actorId, targetId, targetTeam = null) {
    const room = this.rooms.get(code);
    if (!room) return { success: false, error: 'Room not found' };
    if (!GAME_CONFIG[room.gameType]?.isTeam) return { success: false, error: 'Not a team game' };
    if (actorId !== room.host.id && actorId !== targetId) {
      return { success: false, error: 'Only host can move other players' };
    }
    const player = room.players.find(p => p.id === targetId);
    if (!player) return { success: false, error: 'Player not found' };
    player.team = targetTeam || (player.team === 'blue' ? 'orange' : 'blue');
    return { success: true, room: this.sanitizeRoomForClient(room) };
  }

  // --- UPDATE ROOM SETTINGS ---
  updateRoomSettings(code, hostId, updates) {
    const room = this.rooms.get(code);
    if (!room || room.status !== 'waiting') return { success: false, error: 'Cannot update settings' };
    if (room.host.id !== hostId) return { success: false, error: 'Only host can edit settings' };
    const cfg = GAME_CONFIG[room.gameType];
    if (updates.maxPlayers !== undefined) {
      room.maxPlayers = Math.max(
        Math.max(cfg.minPlayers, room.players.length),
        Math.min(cfg.maxPlayers, Number(updates.maxPlayers))
      );
    }
    if (updates.duration !== undefined) {
      room.settings.duration = Math.max(60, Math.min(1800, Number(updates.duration)));
    }
    if (updates.botDifficulty) room.settings.botDifficulty = updates.botDifficulty;
    if (updates.difficulty) room.settings.difficulty = updates.difficulty;
    if (updates.rounds !== undefined) room.settings.rounds = Math.max(1, Math.min(9, Number(updates.rounds)));
    if (updates.countdown !== undefined) room.settings.countdown = Math.max(0, Math.min(10, Number(updates.countdown)));
    if (updates.allowSpectators !== undefined) room.settings.allowSpectators = Boolean(updates.allowSpectators);
    if (updates.maxSpectators !== undefined) room.settings.maxSpectators = Math.max(0, Math.min(12, Number(updates.maxSpectators)));
    if (updates.allowBots !== undefined) room.settings.allowBots = Boolean(updates.allowBots);
    if (typeof updates.arenaId === 'string' && updates.arenaId) room.settings.arenaId = updates.arenaId;
    this.broadcastPublicRooms();
    return { success: true, room: this.sanitizeRoomForClient(room) };
  }

  // --- QUEUE MATCHMAKING (PLAY ONLINE, 2-8 PLAYERS) ---
  addToQueue(socket, gameType, options = {}) {
    const queue = this.queues[gameType];
    if (!queue) return;

    // Prevent joining multiple queues simultaneously or duplicate entries by user.id
    this.removeFromQueue(socket.id, socket.user?.id);

    const cfg = GAME_CONFIG[gameType] || GAME_CONFIG.connect4;
    const targetPlayers = cfg.maxPlayers > 2
      ? Math.max(2, Math.min(cfg.maxPlayers, Number(options.targetPlayers) || 4))
      : 2;
    const gameMode = options.gameMode || (cfg.isTeam ? 'team' : 'individual');
    const botFallbackSeconds = Math.max(3, Math.min(30, Number(options.botFallbackSeconds) || 7));

    const queueEntry = {
      socketId: socket.id,
      user: socket.user,
      gameType,
      targetPlayers,
      gameMode,
      joinedAt: Date.now(),
      timer: null
    };

    // Match immediately if we have enough players in queue for this game & mode
    const matchingEntries = queue.filter(q => q.user.id !== socket.user.id && q.gameMode === gameMode);
    if (matchingEntries.length >= targetPlayers - 1) {
      const group = matchingEntries.slice(0, targetPlayers - 1);
      for (const g of group) {
        if (g.timer) clearTimeout(g.timer);
        const idx = queue.indexOf(g);
        if (idx !== -1) queue.splice(idx, 1);
      }

      const room = this.createRoom(group[0].user, {
        gameType,
        isPublic: false,
        name: targetPlayers > 2 ? `${gameType === 'rocket_league' ? 'Cyberball' : 'Cyber Warfare'} Match` : 'Ranked Match',
        maxPlayers: targetPlayers,
        settings: { gameMode: queueEntry.gameMode, countdown: 3 }
      });

      for (let i = 1; i < group.length; i++) {
        this.joinRoom(room.code, group[i].user);
      }
      this.joinRoom(room.code, socket.user);

      for (const g of group) {
        this.io.to(g.socketId).emit('match_found', { roomCode: room.code, gameType });
      }
      socket.emit('match_found', { roomCode: room.code, gameType });
      return;
    }

    // Start configurable bot fallback timer (default 7 seconds)
    queueEntry.timer = setTimeout(() => {
      this.fillQueueMatchWithBots(queueEntry);
    }, botFallbackSeconds * 1000);

    queue.push(queueEntry);
    this.broadcastQueueStatus(gameType);
    socket.emit('queue_joined', {
      gameType,
      timeoutSeconds: botFallbackSeconds,
      waitingCount: queue.length,
      targetPlayers
    });
  }

  broadcastQueueStatus(gameType) {
    const queue = this.queues[gameType] || [];
    for (const q of queue) {
      this.io.to(q.socketId).emit('queue_status', {
        gameType,
        waitingCount: queue.length,
        targetPlayers: q.targetPlayers
      });
    }
  }

  fillQueueMatchWithBots(queueEntry) {
    const { socketId, user, gameType, targetPlayers } = queueEntry;
    const queue = this.queues[gameType];
    if (!queue) return;

    // Pull all currently waiting humans for this game up to targetPlayers
    const idxSelf = queue.findIndex(q => q.socketId === socketId);
    if (idxSelf === -1) return; // Already matched or left

    const humans = queue.splice(0, Math.min(queue.length, targetPlayers));
    for (const h of humans) {
      if (h.timer) clearTimeout(h.timer);
    }

    const room = this.createRoom(humans[0].user, {
      gameType,
      isPublic: false,
      name: GAME_CONFIG[gameType]?.maxPlayers > 2 ? `Quick Match (${targetPlayers}P)` : 'Solo vs Bot Match',
      maxPlayers: targetPlayers,
      settings: { countdown: 3 }
    });

    for (let i = 1; i < humans.length; i++) {
      this.joinRoom(room.code, humans[i].user);
    }

    // Ensure even team count for team games, fill remaining slots with bots
    const desiredCount = GAME_CONFIG[gameType]?.isTeam
      ? (targetPlayers % 2 === 0 ? targetPlayers : targetPlayers + 1)
      : targetPlayers;

    while (room.players.length < Math.min(desiredCount, GAME_CONFIG[gameType]?.maxPlayers || 2)) {
      this.addBotToRoom(room.code, 'medium');
    }

    const actualRoom = this.rooms.get(room.code);
    for (const h of humans) {
      this.io.to(h.socketId).emit('match_found', {
        roomCode: room.code,
        gameType,
        vsBot: humans.length < (actualRoom?.players.length || 2)
      });
    }
    this.broadcastQueueStatus(gameType);
  }

  removeFromQueue(socketId, userId = null) {
    for (const gameType of Object.keys(this.queues)) {
      const queue = this.queues[gameType];
      for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i].socketId === socketId || (userId && queue[i].user?.id === userId)) {
          if (queue[i].timer) clearTimeout(queue[i].timer);
          queue.splice(i, 1);
          this.broadcastQueueStatus(gameType);
        }
      }
    }
  }

  findUserRooms(userId) {
    const found = [];
    for (const [code, room] of this.rooms.entries()) {
      if (room.players.some(p => p.id === userId) || room.spectators?.some(s => s.id === userId)) {
        found.push(code);
      }
    }
    return found;
  }

  leaveRoom(code, userId) {
    const room = this.rooms.get(code);
    if (!room) return null;

    room.spectators = (room.spectators || []).filter(s => s.id !== userId);
    const wasPlayer = room.players.some(p => p.id === userId);
    room.players = room.players.filter(p => p.id !== userId);

    const remainingHumans = room.players.filter(p => !p.isBot);
    if (remainingHumans.length === 0) {
      this.rooms.delete(code);
      this.cleanupGame(code);
      this.broadcastPublicRooms();
      return null;
    }

    if (room.host.id === userId) {
      room.host = remainingHumans[0];
    }

    if (wasPlayer && room.status === 'waiting') {
      room.players.forEach((p, i) => { p.playerNum = i + 1; });
      if (GAME_CONFIG[room.gameType]?.isTeam) {
        this.rebalanceTeams(room);
      }
    }

    this.broadcastPublicRooms();
    return this.sanitizeRoomForClient(room);
  }

  cleanupGame(code) {
    if (this.countdownTimers.has(code)) {
      clearInterval(this.countdownTimers.get(code));
      this.countdownTimers.delete(code);
    }
    if (this.tankTickIntervals.has(code)) {
      clearInterval(this.tankTickIntervals.get(code));
      this.tankTickIntervals.delete(code);
    }
    if (this.snakeTickIntervals.has(code)) {
      clearInterval(this.snakeTickIntervals.get(code));
      this.snakeTickIntervals.delete(code);
    }
    if (this.racingTickIntervals.has(code)) {
      clearInterval(this.racingTickIntervals.get(code));
      this.racingTickIntervals.delete(code);
    }
    if (this.rocketLeagueTickIntervals.has(code)) {
      clearInterval(this.rocketLeagueTickIntervals.get(code));
      this.rocketLeagueTickIntervals.delete(code);
    }
    if (this.robotArenaTickIntervals.has(code)) {
      clearInterval(this.robotArenaTickIntervals.get(code));
      this.robotArenaTickIntervals.delete(code);
    }
    if (this.airHockeyTickIntervals.has(code)) {
      clearInterval(this.airHockeyTickIntervals.get(code));
      this.airHockeyTickIntervals.delete(code);
    }
    this.activeGames.delete(code);
  }

  generateRoomCode() {
    let code;
    do {
      code = Math.random().toString(36).substring(2, 7).toUpperCase();
    } while (this.rooms.has(code));
    return code;
  }
}

