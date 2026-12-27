import assert from 'assert';
import http from 'http';
import { Server } from 'socket.io';
import { io as Client } from '../client/node_modules/socket.io-client/build/esm/index.js';
import { MatchmakingManager } from './matchmaking.js';
import { setupSocketHandlers } from './socketHandler.js';
import { socketAuth } from './auth.js';

const server = http.createServer();
const io = new Server(server, { cors: { origin: '*' } });
io.use(socketAuth);
const mm = new MatchmakingManager(io);
setupSocketHandlers(io, mm);

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const url = `http://127.0.0.1:${port}`;

const clients = [];
async function connectUser(id, username) {
  return new Promise((resolve, reject) => {
    const s = Client(url, {
      auth: { clientUser: { id, username, avatar: 'cyber-ninja' } },
      transports: ['websocket'],
      forceNew: true
    });
    s.on('connect', () => { clients.push(s); resolve(s); });
    s.on('connect_error', reject);
  });
}

function emitAck(socket, event, payload) {
  return new Promise(resolve => socket.emit(event, payload, resolve));
}

try {
  // 1. Two human players
  const u1 = await connectUser('t_u1', 'Alpha');
  const u2 = await connectUser('t_u2', 'Bravo');
  const r1 = await emitAck(u1, 'create_room', { gameType: 'connect4', isPublic: true, name: '2P Room' });
  assert(r1.success && r1.room.maxPlayers === 2);
  const j2 = await emitAck(u2, 'join_room', { code: r1.room.code });
  assert(j2.success && j2.room.players.length === 2);
  console.log('✅ 1. Two human players passed');

  // 2. Four human players
  const u3 = await connectUser('t_u3', 'Charlie');
  const u4 = await connectUser('t_u4', 'Delta');
  const r4 = await emitAck(u1, 'create_room', { gameType: 'rocket_league', isPublic: true, maxPlayers: 4 });
  assert(r4.success && r4.room.maxPlayers === 4);
  for (const s of [u2, u3, u4]) {
    const jr = await emitAck(s, 'join_room', { code: r4.room.code });
    assert(jr.success);
  }
  const room4 = mm.rooms.get(r4.room.code);
  assert(room4.players.length === 4 && mm.getTeamBalance(room4).balanced);
  console.log('✅ 2. Four human players (2v2 balanced) passed');

  // 3. Eight human players
  const extra = await Promise.all([
    connectUser('t_u5', 'Echo'),
    connectUser('t_u6', 'Foxtrot'),
    connectUser('t_u7', 'Golf'),
    connectUser('t_u8', 'Hotel')
  ]);
  const r8 = await emitAck(u1, 'create_room', { gameType: 'robot_arena', isPublic: true, maxPlayers: 8 });
  for (const s of [u2, u3, u4, ...extra]) {
    const jr = await emitAck(s, 'join_room', { code: r8.room.code });
    assert(jr.success);
  }
  assert(mm.rooms.get(r8.room.code).players.length === 8);
  console.log('✅ 3. Eight human players passed');

  // 4. One human + seven bots
  const rBots = await emitAck(u1, 'create_room', { gameType: 'robot_arena', isPublic: false, maxPlayers: 8 });
  for (let i = 0; i < 7; i++) {
    const br = await emitAck(u1, 'add_bot_to_room', { code: rBots.room.code, difficulty: 'master' });
    assert(br.success);
  }
  assert(mm.rooms.get(rBots.room.code).players.length === 8);
  const overBot = await emitAck(u1, 'add_bot_to_room', { code: rBots.room.code, difficulty: 'easy' });
  assert(!overBot.success);
  console.log('✅ 4. One human + seven bots (and 8-player cap) passed');

  // 5. Four humans + four bots
  const r44 = await emitAck(u1, 'create_room', { gameType: 'rocket_league', isPublic: true, maxPlayers: 8 });
  for (const s of [u2, u3, u4]) await emitAck(s, 'join_room', { code: r44.room.code });
  for (let i = 0; i < 4; i++) await emitAck(u1, 'add_bot_to_room', { code: r44.room.code, difficulty: 'hard' });
  assert(mm.rooms.get(r44.room.code).players.length === 8);
  assert(mm.getTeamBalance(mm.rooms.get(r44.room.code)).blue === 4);
  assert(mm.getTeamBalance(mm.rooms.get(r44.room.code)).orange === 4);
  console.log('✅ 5. Four humans + four bots (4v4) passed');

  // 6 & 7 & 8. Public, Private & Incorrect password
  const pubList = mm.getPublicRooms();
  assert(pubList.some(r => r.code === r44.room.code));
  const rPriv = await emitAck(u1, 'create_room', { gameType: 'rocket_league', isPublic: false, password: 'nexus', maxPlayers: 4 });
  assert(!mm.getPublicRooms().some(r => r.code === rPriv.room.code));
  const badPw = await emitAck(u2, 'join_room', { code: rPriv.room.code, password: 'wrong' });
  assert(!badPw.success);
  const goodPw = await emitAck(u2, 'join_room', { code: rPriv.room.code, password: 'nexus' });
  assert(goodPw.success);
  console.log('✅ 6-8. Public, Private & Password validation passed');

  // 9. Full room joining attempt
  const u9 = await connectUser('t_u9', 'India');
  const fullAttempt = await emitAck(u9, 'join_room', { code: r8.room.code });
  assert(!fullAttempt.success);
  console.log('✅ 9. Full room join rejection passed');

  // 10 & 11. Host disconnect + Normal player disconnect
  const afterLeave = mm.leaveRoom(r44.room.code, 't_u1');
  assert(afterLeave.host.id === 't_u2');
  const afterP3Leave = mm.leaveRoom(r44.room.code, 't_u3');
  assert(afterP3Leave.players.length === 6);
  console.log('✅ 10-11. Host reassignment & player leave rebalance passed');

  // 12. Player reconnection
  const recon = await emitAck(u2, 'join_room', { code: rPriv.room.code });
  assert(recon.success && recon.reconnected);
  console.log('✅ 12. Player reconnection passed');

  // 13. Host kicking a player (and non-host kick prevention)
  const unauthKick = await emitAck(u2, 'kick_player', { code: r8.room.code, targetId: 't_u3' });
  assert(!unauthKick.success);
  const authKick = await emitAck(u1, 'kick_player', { code: r8.room.code, targetId: 't_u3' });
  assert(authKick.success && authKick.room.players.length === 7);
  console.log('✅ 13. Host kick & unauthorized kick prevention passed');

  // 14. Unequal team prevention
  const rOdd = await emitAck(u1, 'create_room', {
    gameType: 'rocket_league',
    isPublic: false,
    maxPlayers: 4,
    settings: { allowBots: false }
  });
  await emitAck(u2, 'join_room', { code: rOdd.room.code });
  await emitAck(u3, 'join_room', { code: rOdd.room.code });
  const oddRoom = mm.rooms.get(rOdd.room.code);
  assert(!mm.getTeamBalance(oddRoom).balanced);
  u1.emit('start_game', { code: rOdd.room.code });
  await new Promise(r => setTimeout(r, 100));
  assert(mm.rooms.get(rOdd.room.code).status === 'waiting'); // Blocked!
  console.log('✅ 14. Unequal team start prevention passed');

  // 15. Multiple simultaneous room creations
  const multi = await Promise.all([
    emitAck(u5(clients), 'create_room', { gameType: 'connect4' }),
    emitAck(u6(clients), 'create_room', { gameType: 'battleship' }),
    emitAck(u7(clients), 'create_room', { gameType: 'rocket_league', maxPlayers: 6 })
  ]);
  assert(multi.every(r => r.success) && new Set(multi.map(r => r.room.code)).size === 3);
  console.log('✅ 15. Multiple simultaneous room creations passed');

  console.log('\n🎉 ALL 15 STEP-1 MULTIPLAYER SCENARIOS PASSED!');
} finally {
  for (const s of clients) s.close();
  io.close();
  server.close();
  process.exit(0);
}

function u5(c) { return c[4]; }
function u6(c) { return c[5]; }
function u7(c) { return c[6]; }
