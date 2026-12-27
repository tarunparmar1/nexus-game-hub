import assert from 'assert';
import http from 'http';
import { Server } from 'socket.io';
import { io as Client } from '../client/node_modules/socket.io-client/build/esm/index.js';
import { RobotArenaGame, WEAPONS } from './games/robotArena.js';
import { MatchmakingManager } from './matchmaking.js';
import { setupSocketHandlers } from './socketHandler.js';
import { socketAuth } from './auth.js';

// 1. Test 2P, 4P, 6P, 8P FFA simulations
for (const count of [2, 4, 6, 8]) {
  const players = Array.from({ length: count }, (_, i) => ({
    id: `ra_p${i}`, username: `Unit_${i}`, isBot: i > 0, difficulty: i % 2 === 0 ? 'master' : 'medium'
  }));
  const g = new RobotArenaGame(`RA_${count}`, players, { duration: 180, killLimit: 15 });
  for (let t = 0; t < 100; t++) g.tick(1 / 25);
  const st = g.getState();
  assert.strictEqual(st.robots.length, count);
  assert.strictEqual(st.phase, 'playing');
}
console.log('✅ 2P, 4P, 6P, 8P FFA simulations passed');

// 2. Test Weapons, Shooting, Damage, Reloading, Respawn & Kill Limit
const g2 = new RobotArenaGame('RA_COMBAT', [
  { id: 'shooter', username: 'Shooter', isBot: false },
  { id: 'target', username: 'Target', isBot: false }
], { duration: 300, killLimit: 1, respawnDelay: 2 });
g2.phase = 'playing';
g2.robots.shooter.spawnProtectTimer = 0;
g2.robots.target.spawnProtectTimer = 0;
g2.robots.shooter.x = -28; g2.robots.shooter.y = 1.2; g2.robots.shooter.z = 10;
g2.robots.shooter.yaw = 0; g2.robots.shooter.pitch = 0; // Aiming -Z
g2.robots.target.x = -28; g2.robots.target.y = 1.2; g2.robots.target.z = 2;

for (const w of Object.keys(WEAPONS)) {
  g2.switchWeapon('shooter', w);
  assert.strictEqual(g2.robots.shooter.weapon, w);
}
g2.switchWeapon('shooter', 'plasma');
g2.handleInput('shooter', { firing: true, yaw: 0, pitch: 0 });
g2.tick(1 / 25);
assert(g2.robots.target.shield < 100 || g2.robots.target.hp < 200, 'Gun shot must damage target');
assert(g2.robots.shooter.damageDealt > 0, 'Damage dealt must be tracked');

// Verify 3s spawn protection blocks damage
g2.respawnRobot(g2.robots.target);
assert.strictEqual(g2.robots.target.hp, 200);
assert.strictEqual(g2.robots.target.shield, 100);
assert.strictEqual(g2.robots.target.spawnProtectTimer, 3.0);
g2.applyDamage(g2.robots.target, g2.robots.shooter, 90);
assert.strictEqual(g2.robots.target.hp, 200, 'Spawn protection must block HP damage');
assert.strictEqual(g2.robots.target.shield, 100, 'Spawn protection must block shield damage');
g2.robots.target.spawnProtectTimer = 0;
g2.robots.target.x = -28; g2.robots.target.y = 1.2; g2.robots.target.z = 2;

// Reload test
g2.startReload('shooter');
assert.strictEqual(g2.robots.shooter.reloading, true);

// Fire again after cooldown to trigger elimination & killLimit = 1
g2.robots.shooter.reloading = false;
g2.robots.shooter.fireCooldown = 0;
g2.robots.target.hp = 10; g2.robots.target.shield = 0;
g2.tick(1 / 25);
assert.strictEqual(g2.robots.shooter.kills, 1);
assert.strictEqual(g2.finished, true);
console.log('✅ Weapons, shooting, hit validation, reload, elimination & killLimit passed');

// 3. Test All 6 Abilities + Cooldowns + Abilities Disabled Flag
const gSkills = new RobotArenaGame('RA_SKILLS', [
  { id: 'a', username: 'A' }, { id: 'b', username: 'B' }
], { abilitiesEnabled: true });
gSkills.phase = 'playing';
for (const sk of ['dash', 'shield', 'overcharge', 'stealth', 'emp', 'scan']) {
  const res = gSkills.activateSkill('a', sk);
  assert(res.success, `Skill ${sk} should activate`);
  const repeat = gSkills.activateSkill('a', sk);
  assert(!repeat.success, `Skill ${sk} should respect cooldown`);
}
const gNoSkills = new RobotArenaGame('RA_NOSKILLS', [
  { id: 'a', username: 'A' }, { id: 'b', username: 'B' }
], { abilitiesEnabled: false });
gNoSkills.phase = 'playing';
assert(!gNoSkills.activateSkill('a', 'dash').success);
console.log('✅ All 6 abilities, cooldowns & abilitiesEnabled toggle passed');

// 4. Live Socket.IO Robot Arena Match & Snapshot Test
const server = http.createServer();
const io = new Server(server, { cors: { origin: '*' } });
io.use(socketAuth);
const mm = new MatchmakingManager(io);
setupSocketHandlers(io, mm);
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}`;

const c1 = Client(url, { auth: { clientUser: { id: 'ra_u1', username: 'BotHunter' } }, transports: ['websocket'] });
const c2 = Client(url, { auth: { clientUser: { id: 'ra_u2', username: 'CyberUnit' } }, transports: ['websocket'] });
await Promise.all([new Promise(r => c1.on('connect', r)), new Promise(r => c2.on('connect', r))]);

const created = await new Promise(r => c1.emit('create_room', {
  gameType: 'robot_arena', maxPlayers: 8, settings: { countdown: 0, duration: 120, killLimit: 20 }
}, r));
await new Promise(r => c2.emit('join_room', { code: created.room.code }, r));

const startedP = new Promise(r => c1.on('game_started', r));
const snapP = new Promise(r => c2.on('ra_snapshot', r));
c1.emit('start_game', { code: created.room.code });
const started = await startedP;
assert.strictEqual(started.gameType, 'robot_arena');

c1.emit('ra_weapon', { code: created.room.code, weaponId: 'rocket' });
c1.emit('ra_skill', { code: created.room.code, skill: 'overcharge' });
c1.emit('ra_input', { code: created.room.code, input: { forward: true, firing: true, yaw: 0, pitch: 0 } });
const snap = await snapP;
assert(snap.robots.length === 2 && snap.leaderboard.length === 2);
console.log('✅ Live Socket.IO Robot Arena FPS match & snapshot sync passed');

c1.close(); c2.close();
mm.cleanupGame(created.room.code);
io.close(); server.close();
process.exit(0);
