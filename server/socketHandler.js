// ============================================================================
// SOCKET.IO EVENT HANDLERS & REAL-TIME GAME ORCHESTRATION
// ============================================================================

import { db, ALLOWED_CAR_MODELS, ALLOWED_ROBOT_MODELS } from './db.js';
import { Connect4Game } from './games/connect4.js';
import { BattleshipGame } from './games/battleship.js';
import { WordleDuelGame } from './games/wordle.js';
import { TanksGame } from './games/tanks.js';
import { SnakeDuelGame } from './games/snake.js';
import { RacingGame } from './games/racing.js';
import { RocketLeagueGame } from './games/rocketLeague.js';
import { RobotArenaGame } from './games/robotArena.js';
import { AirHockeyGame } from './games/airHockey.js';
import { LudoGame } from './games/ludo.js';
import { GAME_CONFIG } from './matchmaking.js';

export function setupSocketHandlers(io, mm) {
  io.on('connection', (socket) => {
    const user = socket.user;
    socket.join(`user_${user.id}`);

    // Send initial list of open rooms
    socket.emit('lobby_rooms_update', mm.getPublicRooms());

    socket.on('update_loadout', (loadout) => {
      if (!loadout || typeof loadout !== 'object') return;
      const hexOk = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
      const prev = user.loadout || {};
      user.loadout = {
        carModelId: ALLOWED_CAR_MODELS.includes(loadout.carModelId) ? loadout.carModelId : (prev.carModelId || 'cyber_blue_car'),
        carColor: loadout.carColor === null ? null : (hexOk(loadout.carColor) ? loadout.carColor : prev.carColor || null),
        carConfig: loadout.carConfig && typeof loadout.carConfig === 'object' ? loadout.carConfig : (prev.carConfig || null),
        robotModelId: ALLOWED_ROBOT_MODELS.includes(loadout.robotModelId) ? loadout.robotModelId : (prev.robotModelId || 'nexus_striker_bot'),
        robotColor: loadout.robotColor === null ? null : (hexOk(loadout.robotColor) ? loadout.robotColor : prev.robotColor || null)
      };
    });

    // --- MATCHMAKING (PLAY ONLINE) ---
    socket.on('join_matchmaking', ({ gameType, targetPlayers, gameMode, botFallbackSeconds }) => {
      mm.addToQueue(socket, gameType, { targetPlayers, gameMode, botFallbackSeconds });
    });

    socket.on('leave_matchmaking', () => {
      mm.removeFromQueue(socket.id, user.id);
      socket.emit('queue_left');
    });

    // --- ROOM CREATION & LOBBY ---
    socket.on('create_room', ({ gameType, isPublic, name, maxPlayers, password, settings }, callback) => {
      try {
        const room = mm.createRoom(user, { gameType, isPublic, name, maxPlayers, password, settings });
        socket.join(room.code);
        if (typeof callback === 'function') callback({ success: true, room });
      } catch (err) {
        if (typeof callback === 'function') callback({ success: false, error: err.message });
      }
    });

    socket.on('join_room', ({ code, password, asSpectator }, callback) => {
      const result = mm.joinRoom(code, user, { password, asSpectator });
      if (result.success) {
        const roomCode = result.room.code;
        socket.join(roomCode);
        io.to(roomCode).emit('room_updated', result.room);
        io.to(roomCode).emit('player_joined', {
          code: roomCode,
          player: { id: user.id, username: user.username, avatar: user.avatar },
          reconnected: Boolean(result.reconnected),
          isSpectator: Boolean(result.isSpectator)
        });
        io.to(roomCode).emit('chat_message', {
          id: 'sys_' + Date.now(),
          system: true,
          text: result.reconnected
            ? `${user.username} reconnected to the arena.`
            : (result.isSpectator ? `${user.username} is spectating the arena.` : `${user.username} joined the arena.`)
        });

        // If reconnecting or spectating a live game, send active game state immediately
        const activeGame = mm.activeGames.get(roomCode);
        if ((result.reconnected || result.isSpectator) && activeGame && result.room.status === 'in_game') {
          const state = typeof activeGame.getClientState === 'function'
            ? activeGame.getClientState(activeGame.players?.[1] === user.id ? 1 : 2)
            : activeGame.getState();
          socket.emit('game_started', {
            gameType: result.room.gameType,
            state,
            isSpectator: Boolean(result.isSpectator)
          });
        }
      }
      if (typeof callback === 'function') callback(result);
    });

    socket.on('add_bot_to_room', ({ code, difficulty, team }, callback) => {
      const result = mm.addBotToRoom(code, difficulty, team, user.id);
      if (result.success) {
        io.to(code).emit('room_updated', result.room);
        io.to(code).emit('player_joined', { code, player: result.botUser, isBot: true });
        io.to(code).emit('chat_message', {
          id: 'sys_' + Date.now(),
          system: true,
          text: `AI Bot ${result.botUser.username} entered the match!`
        });
      }
      if (typeof callback === 'function') callback(result);
    });

    socket.on('remove_bot_from_room', ({ code, botId }, callback) => {
      const result = mm.removeBotFromRoom(code, botId, user.id);
      if (result.success) {
        io.to(code).emit('room_updated', result.room);
        io.to(code).emit('player_left', { code, playerId: botId, isBot: true });
        io.to(code).emit('chat_message', {
          id: 'sys_' + Date.now(),
          system: true,
          text: `AI Bot ${result.removed.username} removed.`
        });
      }
      if (typeof callback === 'function') callback(result);
    });

    socket.on('kick_player', ({ code, targetId }, callback) => {
      const result = mm.kickPlayer(code, user.id, targetId);
      if (result.success) {
        io.to(`user_${targetId}`).emit('kicked_from_room', { code, reason: 'Removed by host' });
        io.to(code).emit('room_updated', result.room);
        io.to(code).emit('chat_message', {
          id: 'sys_' + Date.now(),
          system: true,
          text: `${result.kicked.username} was removed by the host.`
        });
      }
      if (typeof callback === 'function') callback(result);
    });

    socket.on('switch_team', ({ code, targetId, targetTeam }, callback) => {
      const result = mm.switchTeam(code, user.id, targetId || user.id, targetTeam);
      if (result.success) {
        io.to(code).emit('room_updated', result.room);
      }
      if (typeof callback === 'function') callback(result);
    });

    socket.on('update_room_settings', ({ code, updates }, callback) => {
      const result = mm.updateRoomSettings(code, user.id, updates || {});
      if (result.success) {
        io.to(code).emit('room_updated', result.room);
      }
      if (typeof callback === 'function') callback(result);
    });

    // --- READY & AUTO-START LOGIC ---
    socket.on('toggle_ready', ({ code }) => {
      const room = mm.rooms.get(code);
      if (!room || room.status !== 'waiting') return;

      const player = room.players.find(p => p.id === user.id);
      if (player) {
        player.ready = !player.ready;
        io.to(code).emit('room_updated', mm.sanitizeRoomForClient(room));

        const humanPlayers = room.players.filter(p => !p.isBot);
        const allHumansReady = humanPlayers.length > 0 && humanPlayers.every(p => p.ready);
        const isLegacy2P = !GAME_CONFIG[room.gameType] || GAME_CONFIG[room.gameType].maxPlayers === 2;

        // Preserve instant auto-start for 2P games; multi-player 3D games wait for host or full ready
        if (allHumansReady && (isLegacy2P || room.players.length >= 2)) {
          launchGameWithCountdown(io, mm, code);
        }
      }
    });

    socket.on('leave_room', ({ code }) => {
      socket.leave(code);
      const room = mm.leaveRoom(code, user.id);
      if (room) {
        io.to(code).emit('room_updated', room);
        io.to(code).emit('player_left', { code, playerId: user.id, username: user.username });
        io.to(code).emit('chat_message', {
          id: 'sys_' + Date.now(),
          system: true,
          text: `${user.username} left the room.`
        });
      } else {
        io.to(code).emit('room_closed', { code });
      }
    });

    socket.on('send_chat', ({ code, message }) => {
      if (!message || !message.trim()) return;
      const cleanText = message.trim().slice(0, 200);
      const chatMsg = {
        id: 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        senderId: user.id,
        senderName: user.username,
        avatar: user.avatar,
        text: cleanText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      const room = mm.rooms.get(code);
      if (room) {
        room.messages = (room.messages || []).slice(-40);
        room.messages.push(chatMsg);
        io.to(code).emit('chat_message', chatMsg);
      }
    });

    // --- START GAME ---
    socket.on('start_game', ({ code }) => {
      const room = mm.rooms.get(code);
      if (!room) return;
      if (room.host.id !== user.id) {
        socket.emit('room_error', { message: 'Only the room host can start the match.' });
        return;
      }
      if (room.status !== 'waiting' && room.status !== 'finished') return; // Prevent duplicate match starts
      if (room.status === 'finished') room.status = 'waiting';
      launchGameWithCountdown(io, mm, code);
    });

    // ========================================================================
    // GAME SPECIFIC HANDLERS
    // ========================================================================

    // --- 1. CONNECT 4 ---
    socket.on('c4_drop_chip', ({ code, col }) => {
      const game = mm.activeGames.get(code);
      if (!game) return;

      const result = game.playMove(col, user.id);
      if (!result.success) {
        return socket.emit('move_error', { message: result.error });
      }

      io.to(code).emit('c4_board_update', game.getState());

      if (game.winner) {
        handleGameOver(io, mm, code, 'connect4', game.winner, game.players);
        return;
      }

      // If playing with Bot and it's Bot's turn
      if (game.isBot && game.currentTurn === 2) {
        setTimeout(() => {
          const botGame = mm.activeGames.get(code);
          if (!botGame || botGame.winner) return;

          const botCol = botGame.computeBotMove();
          if (botCol !== null) {
            botGame.playMove(botCol, botGame.players[2]);
            io.to(code).emit('c4_board_update', botGame.getState());
            if (botGame.winner) {
              handleGameOver(io, mm, code, 'connect4', botGame.winner, botGame.players);
            }
          }
        }, 750);
      }
    });

    // --- 2. BATTLESHIP ---
    socket.on('bs_place_fleet', ({ code, ships }) => {
      const game = mm.activeGames.get(code);
      if (!game) return;

      const playerNum = game.players[1] === user.id ? 1 : 2;
      const res = game.placeShips(playerNum, ships);
      if (!res.success) {
        return socket.emit('move_error', { message: res.error });
      }

      // Send updated state to this player
      socket.emit('bs_fleet_placed', { ready: game.ready, phase: game.phase });

      // If both ready, notify both clients that battle starts!
      if (game.phase === 'battle') {
        io.to(`user_${game.players[1]}`).emit('bs_battle_start', game.getClientState(1));
        if (!game.isBot) {
          io.to(`user_${game.players[2]}`).emit('bs_battle_start', game.getClientState(2));
        }
      }
    });

    socket.on('bs_fire', ({ code, r, c }) => {
      const game = mm.activeGames.get(code);
      if (!game) return;

      const playerNum = game.players[1] === user.id ? 1 : 2;
      const res = game.fireShot(playerNum, r, c);
      if (!res.success) {
        return socket.emit('move_error', { message: res.error });
      }

      // Update both clients with their respective fog of war states
      io.to(`user_${game.players[1]}`).emit('bs_shot_result', game.getClientState(1));
      if (!game.isBot) {
        io.to(`user_${game.players[2]}`).emit('bs_shot_result', game.getClientState(2));
      }

      if (game.winner) {
        handleGameOver(io, mm, code, 'battleship', game.winner, game.players);
        return;
      }

      // Bot turn handling
      if (game.isBot && game.currentTurn === 2) {
        triggerBotBattleshipShot(io, mm, code, game);
      }
    });

    // --- 3. WORDLE CLASH ---
    socket.on('wordle_guess', ({ code, guess }) => {
      const game = mm.activeGames.get(code);
      if (!game) return;

      const playerNum = game.players[1] === user.id ? 1 : 2;
      const res = game.submitGuess(playerNum, guess);
      if (!res.success) {
        return socket.emit('move_error', { message: res.error });
      }

      // Send personalized client state to both
      io.to(`user_${game.players[1]}`).emit('wordle_update', game.getClientState(1));
      if (!game.isBot) {
        io.to(`user_${game.players[2]}`).emit('wordle_update', game.getClientState(2));
      }

      if (game.winner || game.isDraw) {
        handleGameOver(io, mm, code, 'wordle', game.winner, game.players, game.isDraw);
      }
    });

    // --- 4. NEON TANKS ---
    socket.on('tanks_input', ({ code, inputs }) => {
      const game = mm.activeGames.get(code);
      if (!game) return;
      const playerNum = game.players[1] === user.id ? 1 : 2;
      game.handleInput(playerNum, inputs);
    });

    socket.on('tanks_aim', ({ code, angle }) => {
      const game = mm.activeGames.get(code);
      if (!game) return;
      const playerNum = game.players[1] === user.id ? 1 : 2;
      game.handleAim(playerNum, angle);
    });

    socket.on('tanks_fire', ({ code }) => {
      const game = mm.activeGames.get(code);
      if (!game) return;
      const playerNum = game.players[1] === user.id ? 1 : 2;
      game.fire(playerNum);
    });

    // --- 5. CYBER SNAKE ---
    socket.on('snake_direction', ({ code, dir }) => {
      const game = mm.activeGames.get(code);
      if (!game) return;
      const playerNum = game.players[1] === user.id ? 1 : 2;
      game.handleDirection(playerNum, dir);
    });

    // --- 5B. AIR HOCKEY ARENA ---
    socket.on('ah_input', ({ code, input }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'air_hockey') return;
      game.handleInput(user.id, input);
    });

    // --- 5C. LUDO ---
    socket.on('ludo_roll', ({ code }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'ludo') return;
      const res = game.rollDice(user.id);
      if (!res.success) return;
      io.to(code).emit('ludo_update', game.getState());
      scheduleLudoBotTurn(io, mm, code);
    });

    socket.on('ludo_move', ({ code, tokenId }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'ludo') return;
      const res = game.moveToken(user.id, Number(tokenId));
      if (!res.success) return;
      io.to(code).emit('ludo_update', game.getState());
      if (game.finished) {
        const results = game.getResults();
        const { matchRecord, updatedUsers } = db.recordFFAMatch(results);
        io.to(code).emit('game_over', {
          gameType: 'ludo',
          mode: 'ffa',
          winnerId: results.winnerId,
          isDraw: false,
          rankings: results.rankings,
          participants: matchRecord.participants,
          matchRecord,
          updatedUsers
        });
        const room = mm.rooms.get(code);
        if (room) {
          room.status = 'finished';
          mm.broadcastPublicRooms();
        }
        return;
      }
      scheduleLudoBotTurn(io, mm, code);
    });

    // --- 6. CYBER RACING ---
    socket.on('racing_input', ({ code, inputs }) => {
      const game = mm.activeGames.get(code);
      if (!game) return;
      const playerNum = game.players[1] === user.id ? 1 : 2;
      game.handleInput(playerNum, inputs);
    });

    // --- 7. NEXUS ROCKET LEAGUE (3D) ---
    socket.on('rl_input', ({ code, input }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'rocket_league') return;
      game.handleInput(user.id, input);
    });

    socket.on('rl_skill', ({ code, skill }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'rocket_league') return;
      game.activateSkill(user.id, skill);
    });

    socket.on('rl_respawn', ({ code }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'rocket_league') return;
      game.respawnCar(user.id);
    });

    // --- 8. NEXUS ROBOT ARENA FPS (3D) ---
    socket.on('ra_input', ({ code, input }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'robot_arena') return;
      game.handleInput(user.id, input);
    });

    socket.on('ra_weapon', ({ code, weaponId }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'robot_arena') return;
      game.switchWeapon(user.id, weaponId);
    });

    socket.on('ra_reload', ({ code }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'robot_arena') return;
      game.startReload(user.id);
    });

    socket.on('ra_skill', ({ code, skill }) => {
      const game = mm.activeGames.get(code);
      if (!game || game.gameType !== 'robot_arena') return;
      game.activateSkill(user.id, skill);
    });

    // --- QUICK EMOTES ---
    socket.on('send_emote', ({ code, emoji }) => {
      if (!emoji) return;
      io.to(code).emit('emote_reaction', {
        id: 'emo_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
        senderId: user.id,
        senderName: user.username,
        emoji: emoji.slice(0, 4)
      });
    });

    // Disconnect handling with reconnect grace period
    socket.on('disconnect', () => {
      mm.removeFromQueue(socket.id, user.id);
      const userRooms = mm.findUserRooms(user.id);
      for (const code of userRooms) {
        const room = mm.rooms.get(code);
        if (!room) continue;
        const player = room.players.find(p => p.id === user.id);
        if (player) {
          player.disconnected = true;
          io.to(code).emit('room_updated', mm.sanitizeRoomForClient(room));
        }

        const graceMs = room.status === 'in_game' ? 20000 : 8000;
        const timerKey = `${code}:${user.id}`;
        if (mm.disconnectTimers.has(timerKey)) clearTimeout(mm.disconnectTimers.get(timerKey));

        const timer = setTimeout(() => {
          mm.disconnectTimers.delete(timerKey);
          const currentRoom = mm.rooms.get(code);
          if (!currentRoom) return;
          const p = currentRoom.players.find(x => x.id === user.id);
          if (p && p.disconnected) {
            const updated = mm.leaveRoom(code, user.id);
            if (updated) {
              io.to(code).emit('room_updated', updated);
              io.to(code).emit('player_left', { code, playerId: user.id, username: user.username, disconnected: true });
              io.to(code).emit('chat_message', {
                id: 'sys_' + Date.now(),
                system: true,
                text: `${user.username} disconnected.`
              });
            } else {
              io.to(code).emit('room_closed', { code });
            }
          }
        }, graceMs);
        mm.disconnectTimers.set(timerKey, timer);
      }
    });
  });
}

// Pre-game countdown wrapper for 3D games (instant for 2D legacy games unless configured)
function launchGameWithCountdown(io, mm, code) {
  const room = mm.rooms.get(code);
  if (!room || room.status !== 'waiting') return;

  const is3D = room.gameType === 'rocket_league' || room.gameType === 'robot_arena';
  const countdownSec = is3D ? (room.settings?.countdown ?? 3) : 0;

  if (room.gameType === 'rocket_league') {
    // Enforce equal teams: auto-fill 1 bot if odd and bots allowed
    if (room.players.length < 2 && room.settings?.allowBots !== false) {
      mm.addBotToRoom(code, room.settings?.botDifficulty || 'medium', 'orange');
    } else if (room.players.length % 2 === 1 && room.settings?.allowBots !== false) {
      mm.addBotToRoom(code, room.settings?.botDifficulty || 'medium');
    }
    const bal = mm.getTeamBalance(room);
    if (!bal.balanced) {
      io.to(code).emit('room_error', {
        message: bal.suggestion || 'Teams must be balanced (1v1, 2v2, 3v3, or 4v4) before starting.'
      });
      return;
    }
  } else if (room.players.length < 2 && room.settings?.allowBots !== false) {
    mm.addBotToRoom(code, room.settings?.botDifficulty || 'medium');
  }

  if (countdownSec <= 0) {
    launchGame(io, mm, code);
    return;
  }

  room.status = 'countdown';
  let remaining = countdownSec;
  io.to(code).emit('match_countdown', { remaining });
  const timer = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      clearInterval(timer);
      mm.countdownTimers.delete(code);
      const r = mm.rooms.get(code);
      if (r) {
        r.status = 'waiting';
        launchGame(io, mm, code);
      }
    } else {
      io.to(code).emit('match_countdown', { remaining });
    }
  }, 1000);
  mm.countdownTimers.set(code, timer);
}

// Universal Game Launcher (Ensures bots are auto-added if needed and starts game)
function launchGame(io, mm, code) {
  const room = mm.rooms.get(code);
  if (!room || (room.status !== 'waiting' && room.status !== 'finished')) return;

  // If room is missing a second player, automatically include an AI Bot!
  if (room.players.length < 2) {
    mm.addBotToRoom(code, room.settings?.botDifficulty || 'medium');
  }

  const p1 = room.players[0];
  const p2 = room.players[1];
  const isBot = Boolean(p2.isBot);

  room.status = 'in_game';
  mm.broadcastPublicRooms();

  let gameInstance;
  switch (room.gameType) {
    case 'connect4':
      gameInstance = new Connect4Game(code, p1.id, p2.id, isBot, p2.difficulty || 'medium');
      mm.activeGames.set(code, gameInstance);
      io.to(code).emit('game_started', {
        gameType: 'connect4',
        state: gameInstance.getState()
      });
      break;

    case 'battleship':
      gameInstance = new BattleshipGame(code, p1.id, p2.id, isBot);
      mm.activeGames.set(code, gameInstance);
      io.to(`user_${p1.id}`).emit('game_started', {
        gameType: 'battleship',
        state: gameInstance.getClientState(1)
      });
      if (!p2.isBot) {
        io.to(`user_${p2.id}`).emit('game_started', {
          gameType: 'battleship',
          state: gameInstance.getClientState(2)
        });
      }
      break;

    case 'wordle':
      gameInstance = new WordleDuelGame(code, p1.id, p2.id, isBot);
      mm.activeGames.set(code, gameInstance);
      io.to(`user_${p1.id}`).emit('game_started', {
        gameType: 'wordle',
        state: gameInstance.getClientState(1)
      });
      if (!p2.isBot) {
        io.to(`user_${p2.id}`).emit('game_started', {
          gameType: 'wordle',
          state: gameInstance.getClientState(2)
        });
      }
      if (isBot) {
        scheduleBotWordleGuesses(io, mm, code, gameInstance, p1.id);
      }
      break;

    case 'tanks':
      gameInstance = new TanksGame(code, p1.id, p2.id, isBot);
      mm.activeGames.set(code, gameInstance);
      io.to(code).emit('game_started', {
        gameType: 'tanks',
        state: gameInstance.getState()
      });
      startTanksLoop(io, mm, code, gameInstance, room);
      break;

    case 'snake':
      gameInstance = new SnakeDuelGame(code, p1.id, p2.id, isBot);
      mm.activeGames.set(code, gameInstance);
      io.to(code).emit('game_started', {
        gameType: 'snake',
        state: gameInstance.getState()
      });
      startSnakeLoop(io, mm, code, gameInstance, room);
      break;

    case 'air_hockey':
      gameInstance = new AirHockeyGame(code, room.players, {
        duration: room.settings?.duration || 180,
        gameMode: room.settings?.gameMode || 'individual'
      });
      mm.activeGames.set(code, gameInstance);
      io.to(code).emit('game_started', {
        gameType: 'air_hockey',
        state: gameInstance.getState()
      });
      startAirHockeyLoop(io, mm, code);
      break;

    case 'ludo':
      gameInstance = new LudoGame(code, room.players, {
        threeSixRule: true
      });
      mm.activeGames.set(code, gameInstance);
      io.to(code).emit('game_started', {
        gameType: 'ludo',
        state: gameInstance.getState()
      });
      scheduleLudoBotTurn(io, mm, code);
      break;

    case 'racing':
      gameInstance = new RacingGame(code, p1.id, p2.id, isBot);
      mm.activeGames.set(code, gameInstance);
      io.to(code).emit('game_started', {
        gameType: 'racing',
        state: gameInstance.getState()
      });
      startRacingLoop(io, mm, code, gameInstance, room);
      break;

    case 'rocket_league':
      gameInstance = new RocketLeagueGame(code, room.players, {
        duration: room.settings?.duration || 300,
        arenaId: room.settings?.arenaId || 'cyber_stadium'
      });
      mm.activeGames.set(code, gameInstance);
      io.to(code).emit('game_started', {
        gameType: 'rocket_league',
        state: gameInstance.getState()
      });
      startRocketLeagueLoop(io, mm, code);
      break;

    case 'robot_arena':
      gameInstance = new RobotArenaGame(code, room.players, {
        duration: room.settings?.duration || 300,
        killLimit: room.settings?.killLimit ?? 25,
        abilitiesEnabled: room.settings?.abilitiesEnabled ?? true,
        respawnDelay: room.settings?.respawnDelay ?? 3,
        arenaId: room.settings?.arenaId || 'cyber_facility'
      });
      mm.activeGames.set(code, gameInstance);
      io.to(code).emit('game_started', {
        gameType: 'robot_arena',
        state: gameInstance.getState()
      });
      startRobotArenaLoop(io, mm, code);
      break;
  }
}

// Bot Battleship loop
function triggerBotBattleshipShot(io, mm, code, game) {
  setTimeout(() => {
    const activeGame = mm.activeGames.get(code);
    if (!activeGame || activeGame.phase !== 'battle' || activeGame.currentTurn !== 2) return;

    const shot = activeGame.computeBotShot();
    if (!shot) return;

    const res = activeGame.fireShot(2, shot.r, shot.c);
    activeGame.updateBotMemory(shot.r, shot.c, res.isHit, res.sunkShip);

    io.to(`user_${activeGame.players[1]}`).emit('bs_shot_result', activeGame.getClientState(1));

    if (activeGame.winner) {
      handleGameOver(io, mm, code, 'battleship', activeGame.winner, activeGame.players);
    } else if (activeGame.currentTurn === 2) {
      triggerBotBattleshipShot(io, mm, code, activeGame);
    }
  }, 1000);
}

// Bot Wordle Guess Interval
function scheduleBotWordleGuesses(io, mm, code, game, p1Id) {
  const botInterval = setInterval(() => {
    const activeGame = mm.activeGames.get(code);
    if (!activeGame || activeGame.winner || activeGame.isDraw) {
      clearInterval(botInterval);
      return;
    }

    const botGuess = activeGame.generateBotGuess();
    if (!botGuess) {
      clearInterval(botInterval);
      return;
    }

    activeGame.submitGuess(2, botGuess);
    io.to(`user_${p1Id}`).emit('wordle_update', activeGame.getClientState(1));

    if (activeGame.winner || activeGame.isDraw) {
      clearInterval(botInterval);
      handleGameOver(io, mm, code, 'wordle', activeGame.winner, activeGame.players, activeGame.isDraw);
    }
  }, 3800);
}

// Tanks Server Physics Loop (30 Ticks / Sec)
function startTanksLoop(io, mm, code, game, room) {
  const interval = setInterval(() => {
    const activeGame = mm.activeGames.get(code);
    if (!activeGame || activeGame.winner) {
      clearInterval(interval);
      mm.tankTickIntervals.delete(code);
      if (activeGame && activeGame.winner) {
        handleGameOver(io, mm, code, 'tanks', activeGame.winner, activeGame.players);
      }
      return;
    }

    activeGame.tick();
    io.to(code).emit('tanks_snapshot', activeGame.getState());
  }, 33); // ~30 FPS

  mm.tankTickIntervals.set(code, interval);
}

// Cyber Snake Server Physics Loop (12.5 Ticks / Sec)
function startSnakeLoop(io, mm, code, game, room) {
  const interval = setInterval(() => {
    const activeGame = mm.activeGames.get(code);
    if (!activeGame || activeGame.winner) {
      clearInterval(interval);
      mm.snakeTickIntervals.delete(code);
      if (activeGame && activeGame.winner) {
        handleGameOver(io, mm, code, 'snake', activeGame.winner, activeGame.players);
      }
      return;
    }

    activeGame.tick();
    io.to(code).emit('snake_snapshot', activeGame.getState());
  }, 80);

  mm.snakeTickIntervals.set(code, interval);
}

// Cyber Racers Server Physics Loop (30 Ticks / Sec)
function startRacingLoop(io, mm, code, game, room) {
  const interval = setInterval(() => {
    const activeGame = mm.activeGames.get(code);
    if (!activeGame || activeGame.winner) {
      clearInterval(interval);
      mm.racingTickIntervals.delete(code);
      if (activeGame && activeGame.winner) {
        handleGameOver(io, mm, code, 'racing', activeGame.winner, activeGame.players);
      }
      return;
    }

    activeGame.tick();
    io.to(code).emit('racing_snapshot', activeGame.getState());
  }, 33); // ~30 FPS

  mm.racingTickIntervals.set(code, interval);
}

// NEXUS Rocket League Physics Loop (Fixed 30 Hz Physics, ~20 Hz Network Broadcast)
function startRocketLeagueLoop(io, mm, code) {
  if (mm.rocketLeagueTickIntervals.has(code)) {
    clearInterval(mm.rocketLeagueTickIntervals.get(code));
  }
  let lastBroadcast = 0;
  const interval = setInterval(() => {
    const activeGame = mm.activeGames.get(code);
    if (!activeGame || activeGame.finished) {
      clearInterval(interval);
      mm.rocketLeagueTickIntervals.delete(code);
      if (activeGame && activeGame.finished) {
        const res = activeGame.getResults();
        const { matchRecord, updatedUsers } = db.recordTeamMatch(res);
        io.to(code).emit('game_over', {
          gameType: 'rocket_league',
          mode: 'team',
          winningTeam: res.winningTeam,
          isDraw: res.isDraw,
          score: res.score,
          mvpId: res.mvpId,
          participants: matchRecord.participants,
          matchRecord,
          updatedUsers
        });
        const room = mm.rooms.get(code);
        if (room) {
          room.status = 'finished';
          mm.broadcastPublicRooms();
        }
      }
      return;
    }

    activeGame.tick(1 / 30);
    // Keep physics at fixed 30 Hz, throttle routine snapshots to ~20 Hz (50ms)
    // Immediate broadcast when events occur (goals, touches, phase changes)
    const now = Date.now();
    if (activeGame.events.length > 0 || now - lastBroadcast >= 50) {
      lastBroadcast = now;
      io.to(code).emit('rl_snapshot', activeGame.getState());
    }
  }, 33);

  mm.rocketLeagueTickIntervals.set(code, interval);
}

// NEXUS Robot Arena FPS Physics Loop (Fixed 25 Hz Physics, ~16 Hz Network Broadcast)
function startRobotArenaLoop(io, mm, code) {
  if (mm.robotArenaTickIntervals.has(code)) {
    clearInterval(mm.robotArenaTickIntervals.get(code));
  }
  let lastBroadcast = 0;
  const interval = setInterval(() => {
    const activeGame = mm.activeGames.get(code);
    if (!activeGame || activeGame.finished) {
      clearInterval(interval);
      mm.robotArenaTickIntervals.delete(code);
      if (activeGame && activeGame.finished) {
        const res = activeGame.getResults();
        const { matchRecord, updatedUsers } = db.recordFFAMatch(res);
        io.to(code).emit('game_over', {
          gameType: 'robot_arena',
          mode: 'ffa',
          winnerId: res.winnerId,
          isDraw: false,
          rankings: res.rankings,
          participants: matchRecord.participants,
          matchRecord,
          updatedUsers
        });
        const room = mm.rooms.get(code);
        if (room) {
          room.status = 'finished';
          mm.broadcastPublicRooms();
        }
      }
      return;
    }

    activeGame.tick(1 / 25);
    // Keep physics fixed at 25 Hz, broadcast routine snapshots at ~16 Hz (60ms)
    // Immediate broadcast when combat events occur (shots, damage, kills, explosions)
    const now = Date.now();
    if (activeGame.events.length > 0 || now - lastBroadcast >= 60) {
      lastBroadcast = now;
      io.to(code).emit('ra_snapshot', activeGame.getState());
    }
  }, 40);

  mm.robotArenaTickIntervals.set(code, interval);
}

// Handle Game Over: Calculate ELO, record match in DB, emit celebration
function handleGameOver(io, mm, code, gameType, winnerNum, players, isDraw = false) {
  const p1Id = players[1];
  const p2Id = players[2];

  let winnerId = null;
  if (!isDraw) {
    winnerId = winnerNum === 1 ? p1Id : p2Id;
  }

  const matchRecord = db.recordMatch({
    gameType,
    player1Id: p1Id,
    player2Id: p2Id,
    winnerId,
    isDraw
  });

  io.to(code).emit('game_over', {
    winnerNum,
    winnerId,
    isDraw,
    matchRecord,
    updatedP1: db.getSafeUser(p1Id),
    updatedP2: db.getSafeUser(p2Id)
  });

  const room = mm.rooms.get(code);
  if (room) {
    room.status = 'finished';
    mm.broadcastPublicRooms();
  }
}

// NEXUS Air Hockey Arena Physics Loop (30 Hz Physics, ~20 Hz Broadcast)
function startAirHockeyLoop(io, mm, code) {
  if (mm.airHockeyTickIntervals.has(code)) {
    clearInterval(mm.airHockeyTickIntervals.get(code));
  }
  let lastBroadcast = 0;
  const interval = setInterval(() => {
    const activeGame = mm.activeGames.get(code);
    if (!activeGame || activeGame.finished) {
      clearInterval(interval);
      mm.airHockeyTickIntervals.delete(code);
      if (activeGame && activeGame.finished) {
        const res = activeGame.getResults();
        const { matchRecord, updatedUsers } = db.recordFFAMatch(res);
        io.to(code).emit('game_over', {
          gameType: 'air_hockey',
          mode: 'ffa',
          winnerId: res.winnerId,
          isDraw: res.isDraw,
          rankings: res.rankings,
          participants: matchRecord.participants,
          matchRecord,
          updatedUsers
        });
        const room = mm.rooms.get(code);
        if (room) {
          room.status = 'finished';
          mm.broadcastPublicRooms();
        }
      }
      return;
    }

    activeGame.tick(1 / 30);
    const now = Date.now();
    if (activeGame.events.length > 0 || now - lastBroadcast >= 50) {
      lastBroadcast = now;
      io.to(code).emit('ah_snapshot', activeGame.getState());
    }
  }, 33);

  mm.airHockeyTickIntervals.set(code, interval);
}

// NEXUS Ludo AI Bot Auto-Turn Scheduler
function scheduleLudoBotTurn(io, mm, code) {
  const game = mm.activeGames.get(code);
  if (!game || game.gameType !== 'ludo' || game.finished) return;
  const current = game.getCurrentPlayer();
  if (!current || !current.isBot) return;

  setTimeout(() => {
    const active = mm.activeGames.get(code);
    if (!active || active.finished) return;
    if (active.getCurrentPlayerId() !== current.id) return;

    if (active.phase === 'roll') {
      active.rollDice(current.id);
      io.to(code).emit('ludo_update', active.getState());
      scheduleLudoBotTurn(io, mm, code);
    } else if (active.phase === 'move') {
      const best = active.chooseBestBotMove();
      if (best !== null) {
        active.moveToken(current.id, best);
        io.to(code).emit('ludo_update', active.getState());
        if (active.finished) {
          const results = active.getResults();
          const { matchRecord, updatedUsers } = db.recordFFAMatch(results);
          io.to(code).emit('game_over', {
            gameType: 'ludo',
            mode: 'ffa',
            winnerId: results.winnerId,
            isDraw: false,
            rankings: results.rankings,
            participants: matchRecord.participants,
            matchRecord,
            updatedUsers
          });
          const room = mm.rooms.get(code);
          if (room) {
            room.status = 'finished';
            mm.broadcastPublicRooms();
          }
          return;
        }
        scheduleLudoBotTurn(io, mm, code);
      }
    }
  }, 650);
}
