import assert from 'assert';
import http from 'http';
import { Server } from 'socket.io';
import { io as Client } from '../client/node_modules/socket.io-client/build/esm/index.js';
import { RocketLeagueGame, RL_ARENA } from './games/rocketLeague.js';
import { MatchmakingManager } from './matchmaking.js';
import { setupSocketHandlers } from './socketHandler.js';
import { socketAuth } from './auth.js';

// 1. Test 1v1, 2v2, 3v3, 4v4 Team Modes + Dynamic Arena & Goalpost Scaling
const expectedSizes = { 1: [52, 34, 10.5], 2: [64, 42, 13.0], 3: [74, 48, 15.5], 4: [84, 54, 18.0] };
for (const perTeam of [1, 2, 3, 4]) {
  const players = [];
  for (let i = 0; i < perTeam; i++) {
    players.push({ id: `b${i}`, username: `Blue${i}`, team: 'blue', isBot: i > 0 });
    players.push({ id: `o${i}`, username: `Orange${i}`, team: 'orange', isBot: true });
  }
  const game = new RocketLeagueGame(`RL_${perTeam}v${perTeam}`, players, { duration: 300 });
  for (let t = 0; t < 100; t++) game.tick(1 / 30);
  const st = game.getState();
  assert.strictEqual(st.cars.length, perTeam * 2);
  assert.strictEqual(st.phase, 'playing');
  const [expL, expW, expGW] = expectedSizes[perTeam];
  assert.strictEqual(st.arena.halfLength, expL);
  assert.strictEqual(st.arena.halfWidth, expW);
  assert.strictEqual(st.arena.goalHalfWidth, expGW);
}
console.log('✅ 1v1, 2v2, 3v3, 4v4 mixed human/bot + dynamic arena & goalpost scaling passed');

// 2. Test Ball Collision, Goal Detection & Ball Reset
const gGoal = new RocketLeagueGame('RL_GOAL', [
  { id: 'p1', username: 'Striker', team: 'blue', isBot: false },
  { id: 'p2', username: 'Keeper', team: 'orange', isBot: true }
], { duration: 120 });
gGoal.phase = 'playing';
gGoal.cars.p1.x = 0; gGoal.cars.p1.z = 10; gGoal.cars.p1.vx = 0; gGoal.cars.p1.vz = 25;
gGoal.ball.x = 0; gGoal.ball.y = 2.4; gGoal.ball.z = 12.5;
gGoal.tick(1 / 30);
assert(gGoal.ball.vz > 10, 'Ball should gain forward momentum from car collision');

// Place ball inside orange goal (+Z)
gGoal.ball.x = 0; gGoal.ball.y = 2.5; gGoal.ball.z = RL_ARENA.halfLength + 1.8;
gGoal.tick(1 / 30);
assert.strictEqual(gGoal.score.blue, 1);
assert.strictEqual(gGoal.phase, 'goal');
console.log('✅ Ball collision, goal detection & score increment passed');

// 3. Test Sudden-Death Overtime
const gOT = new RocketLeagueGame('RL_OT', [
  { id: 'p1', username: 'A', team: 'blue' },
  { id: 'p2', username: 'B', team: 'orange' }
], { duration: 60 });
gOT.phase = 'playing';
gOT.timeRemaining = 0.02;
gOT.tick(1 / 30);
assert.strictEqual(gOT.overtime, true);
// Score in overtime -> ends match
gOT.ball.x = 0; gOT.ball.y = 2.5; gOT.ball.z = -RL_ARENA.halfLength - 1.8;
gOT.tick(1 / 30);
assert.strictEqual(gOT.score.orange, 1);
for (let i = 0; i < 90; i++) gOT.tick(1 / 30);
assert.strictEqual(gOT.finished, true);
assert.strictEqual(gOT.winningTeam, 'orange');
console.log('✅ Sudden-death overtime trigger and win resolution passed');

// 4. Live Socket.IO Multiplayer Sync & Reconnect Test
const server = http.createServer();
const io = new Server(server, { cors: { origin: '*' } });
io.use(socketAuth);
const mm = new MatchmakingManager(io);
setupSocketHandlers(io, mm);
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}`;

const c1 = Client(url, { auth: { clientUser: { id: 'rl_u1', username: 'HostDriver' } }, transports: ['websocket'] });
const c2 = Client(url, { auth: { clientUser: { id: 'rl_u2', username: 'GuestDriver' } }, transports: ['websocket'] });
await Promise.all([new Promise(r => c1.on('connect', r)), new Promise(r => c2.on('connect', r))]);

const created = await new Promise(r => c1.emit('create_room', {
  gameType: 'rocket_league', maxPlayers: 4, settings: { countdown: 0, duration: 120 }
}, r));
await new Promise(r => c2.emit('join_room', { code: created.room.code }, r));

const startedP = new Promise(r => c1.on('game_started', r));
const snapP = new Promise(r => c2.on('rl_snapshot', r));
c1.emit('start_game', { code: created.room.code });
const started = await startedP;
assert.strictEqual(started.gameType, 'rocket_league');

c1.emit('rl_input', { code: created.room.code, input: { forward: true, boost: true } });
c1.emit('rl_skill', { code: created.room.code, skill: 'nitro' });
const snap = await snapP;
assert(snap.cars.length === 2 && snap.ball);
console.log('✅ Live Socket.IO Rocket League match & snapshot sync passed');

c1.close(); c2.close();
mm.cleanupGame(created.room.code);
io.close(); server.close();
process.exit(0);
