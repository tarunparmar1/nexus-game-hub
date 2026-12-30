import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { sound } from '../utils/audio';

const SocketContext = createContext();

export function SocketProvider({ children }) {
  const { token, user, refreshUser } = useAuth();
  const socketRef = useRef(null);

  const [connected, setConnected] = useState(false);
  const [publicRooms, setPublicRooms] = useState([]);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [inQueue, setInQueue] = useState(null); // { gameType, timeoutSeconds }
  const [gameActive, setGameActive] = useState(false);
  const [gameType, setGameType] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [messages, setMessages] = useState([]);
  const [gameOverData, setGameOverData] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const [roomError, setRoomError] = useState(null);


  useEffect(() => {
    const SOCKET_URL = import.meta.env.CLIENT_API_URL;


    if (!SOCKET_URL) {
      console.error('CLIENT_API_URL is not configured');
      return;
    }

    const socket = io(SOCKET_URL, {
      auth: {
        token,
        clientUser: user
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      withCredentials: true
    });


    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      console.log('Socket connected:');
    });
    socket.on('connect_error', (error) => {
      console.error('Socket connection failed:', error.message);
    });
    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('lobby_rooms_update', (rooms) => {
      setPublicRooms(rooms);
    });

    // Matchmaking events
    socket.on('queue_joined', ({ gameType, timeoutSeconds, waitingCount, targetPlayers }) => {
      setInQueue({ gameType, timeoutSeconds, waitingCount: waitingCount || 1, targetPlayers: targetPlayers || 2 });
      sound.click();
    });

    socket.on('queue_status', ({ gameType, waitingCount, targetPlayers }) => {
      setInQueue(prev => prev ? { ...prev, gameType, waitingCount, targetPlayers } : prev);
    });

    socket.on('queue_left', () => {
      setInQueue(null);
    });

    socket.on('match_found', ({ roomCode, gameType }) => {
      setInQueue(null);
      sound.win();
      socket.emit('join_room', { code: roomCode }, (res) => {
        if (res.success) {
          setCurrentRoom(res.room);
          setGameType(gameType);
          // Host triggers game start once joined
          if (res.room.host?.id === user?.id) {
            socket.emit('start_game', { code: roomCode });
          }
        }
      });
    });

    // Room events
    socket.on('room_updated', (room) => {
      setCurrentRoom(room);
      setRoomError(null);
    });

    socket.on('room_error', ({ message }) => {
      setRoomError(message);
      sound.lose();
    });

    socket.on('kicked_from_room', () => {
      setCurrentRoom(null);
      setGameActive(false);
      setGameState(null);
      setCountdown(null);
      setRoomError('You were removed from the room by the host.');
    });

    socket.on('room_closed', () => {
      setCurrentRoom(null);
      setGameActive(false);
      setGameState(null);
      setCountdown(null);
    });

    socket.on('match_countdown', ({ remaining }) => {
      setCountdown(remaining);
      sound.click();
    });

    socket.on('chat_message', (msg) => {
      setMessages(prev => [...prev.slice(-40), msg]);
      if (!msg.system) sound.click();
    });

    // Game starting event
    socket.on('game_started', ({ gameType, state }) => {
      setCountdown(null);
      setGameActive(true);
      setGameType(gameType);
      setGameState(state);
      setGameOverData(null);
      sound.win();
    });

    // Connect 4 updates
    socket.on('c4_board_update', (state) => {
      setGameState(state);
      sound.chipDrop();
    });

    // Battleship updates
    socket.on('bs_fleet_placed', ({ ready, phase }) => {
      setGameState(prev => ({ ...prev, ready, phase }));
    });

    socket.on('bs_battle_start', (state) => {
      setGameState(state);
      sound.sonar();
    });

    socket.on('bs_shot_result', (state) => {
      setGameState(state);
      if (state.lastShot) {
        if (state.lastShot.isHit) {
          if (state.lastShot.sunkShip) sound.sunk();
          else sound.hit();
        } else {
          sound.sonar();
        }
      }
    });

    // Wordle updates
    socket.on('wordle_update', (state) => {
      setGameState(state);
      sound.click();
    });

    // Tanks physics snapshot
    socket.on('tanks_snapshot', (state) => {
      setGameState(state);
    });

    // Snake physics snapshot
    socket.on('snake_snapshot', (state) => {
      setGameState(state);
    });

    // Racing physics snapshot
    socket.on('racing_snapshot', (state) => {
      setGameState(state);
    });

    // 3D Rocket League snapshot
    socket.on('rl_snapshot', (state) => {
      setGameState(state);
    });

    // 3D Robot Arena FPS snapshot
    socket.on('ra_snapshot', (state) => {
      setGameState(state);
    });

    // 2D Air Hockey Arena snapshot
    socket.on('ah_snapshot', (state) => {
      setGameState(state);
    });

    // 2D Ludo update
    socket.on('ludo_update', (state) => {
      setGameState(state);
    });

    // Game Over event
    socket.on('game_over', (data) => {
      setGameOverData(data);
      // Play appropriate sound
      if (data.isDraw) {
        sound.lose();
      } else {
        const myId = user?.id;
        if (data.winnerId === myId) sound.win();
        else if (data.winningTeam && data.participants?.some(p => p.id === myId && p.team === data.winningTeam)) sound.win();
        else sound.lose();
      }

      // Update user stats in auth context if present
      if (user) {
        if (data.updatedUsers && data.updatedUsers[user.id]) {
          refreshUser(data.updatedUsers[user.id]);
        } else if (data.updatedP1 && data.updatedP1.id === user.id) {
          refreshUser(data.updatedP1);
        } else if (data.updatedP2 && data.updatedP2.id === user.id) {
          refreshUser(data.updatedP2);
        }
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  useEffect(() => {
    if (socketRef.current && user?.loadout) {
      socketRef.current.emit('update_loadout', user.loadout);
    }
  }, [user?.loadout]);

  // Actions
  const joinMatchmaking = (gameType, options = {}) => {
    if (!socketRef.current) return;
    socketRef.current.emit('join_matchmaking', { gameType, ...options });
  };

  const leaveMatchmaking = () => {
    if (!socketRef.current) return;
    socketRef.current.emit('leave_matchmaking');
    setInQueue(null);
  };

  const createRoom = (gameType, isPublic = true, name = null, extra = {}) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current) return reject('Socket not connected');
      socketRef.current.emit('create_room', { gameType, isPublic, name, ...extra }, (res) => {
        if (res.success) {
          setCurrentRoom(res.room);
          setGameType(gameType);
          setMessages([]);
          setRoomError(null);
          resolve(res.room);
        } else {
          reject(res.error);
        }
      });
    });
  };

  const joinRoom = (code, extra = {}) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current) return reject('Socket not connected');
      socketRef.current.emit('join_room', { code, ...extra }, (res) => {
        if (res.success) {
          setCurrentRoom(res.room);
          setGameType(res.room.gameType);
          setMessages(res.room.messages || []);
          setRoomError(null);
          resolve(res.room);
        } else {
          setRoomError(res.error);
          reject(res.error);
        }
      });
    });
  };

  const addBot = (code, difficulty = 'medium', team = null) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current) return reject('Socket not connected');
      socketRef.current.emit('add_bot_to_room', { code, difficulty, team }, (res) => {
        if (res.success) {
          setCurrentRoom(res.room);
          resolve(res);
        } else {
          reject(res.error);
        }
      });
    });
  };

  const removeBot = (code, botId) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current) return reject('Socket not connected');
      socketRef.current.emit('remove_bot_from_room', { code, botId }, (res) => {
        if (res.success) {
          setCurrentRoom(res.room);
          resolve(res);
        } else {
          reject(res.error);
        }
      });
    });
  };

  const kickPlayer = (code, targetId) => {
    return new Promise((resolve, reject) => {
      if (!socketRef.current) return reject('Socket not connected');
      socketRef.current.emit('kick_player', { code, targetId }, (res) => {
        if (res.success) {
          setCurrentRoom(res.room);
          resolve(res);
        } else {
          reject(res.error);
        }
      });
    });
  };

  const switchTeam = (code, targetId = null, targetTeam = null) => {
    if (!socketRef.current) return;
    socketRef.current.emit('switch_team', { code, targetId, targetTeam });
  };

  const updateRoomSettings = (code, updates) => {
    if (!socketRef.current) return;
    socketRef.current.emit('update_room_settings', { code, updates });
  };

  const toggleReady = (code) => {
    if (!socketRef.current) return;
    socketRef.current.emit('toggle_ready', { code });
  };

  const leaveRoom = (code) => {
    if (!socketRef.current) return;
    socketRef.current.emit('leave_room', { code });
    setCurrentRoom(null);
    setGameActive(false);
    setGameState(null);
    setGameOverData(null);
    setCountdown(null);
    setRoomError(null);
  };

  const startGame = (code) => {
    if (!socketRef.current) return;
    socketRef.current.emit('start_game', { code });
  };

  const sendChat = (message) => {
    if (!socketRef.current || !currentRoom) return;
    socketRef.current.emit('send_chat', { code: currentRoom.code, message });
  };

  const dismissGameOver = () => {
    setGameOverData(null);
    setGameActive(false);
    setGameState(null);
    setCountdown(null);
  };

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      connected,
      publicRooms,
      currentRoom,
      gameActive,
      gameType,
      gameState,
      messages,
      inQueue,
      gameOverData,
      countdown,
      roomError,
      setRoomError,
      joinMatchmaking,
      leaveMatchmaking,
      createRoom,
      joinRoom,
      addBot,
      removeBot,
      kickPlayer,
      switchTeam,
      updateRoomSettings,
      toggleReady,
      leaveRoom,
      startGame,
      sendChat,
      dismissGameOver
    }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
}

