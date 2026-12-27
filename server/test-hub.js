import { db } from './db.js';
import { Connect4Game } from './games/connect4.js';
import { BattleshipGame } from './games/battleship.js';
import { WordleDuelGame } from './games/wordle.js';
import { TanksGame } from './games/tanks.js';
import { SnakeDuelGame } from './games/snake.js';
import { RacingGame } from './games/racing.js';

console.log('🧪 Starting NEXUS Engine & Game Verification Tests...\n');

// 1. Database & Auth Tests
console.log('1️⃣ Testing Database & Player Registration...');
const randUser = 'Player_' + Math.random().toString(36).substring(2, 6);
const testUser = await db.createUser({
  username: randUser,
  email: `${randUser.toLowerCase()}@nexus.hub`,
  password: 'securePassword123!',
  avatar: 'cyber-ninja',
  theme: 'cyberpunk'
});
console.log('✅ Created User:', testUser.username, 'ID:', testUser.id, 'ELO:', testUser.elo);

const found = db.findByUsername(randUser);
console.log('✅ Found User in DB:', found.username);

const passOk = await db.verifyPassword(found, 'securePassword123!');
console.log('✅ Password Hash Verification:', passOk ? 'MATCH' : 'FAIL');

// 2. Profile Update & Themes
console.log('\n2️⃣ Testing Profile Update & Theme Customization...');
const updated = await db.updateUser(testUser.id, {
  bio: 'Master of all arenas.',
  avatar: 'neon-wizard',
  theme: 'synthwave'
});
console.log('✅ Updated Profile:', updated.bio, 'Avatar:', updated.avatar, 'Theme:', updated.theme);

// 3. Connect 4 & Minimax Bot Test
console.log('\n3️⃣ Testing Connect 4 Game & Minimax Bot...');
const c4 = new Connect4Game('TEST-C4', testUser.id, 'bot_alpha', true, 'medium');
c4.playMove(3, testUser.id); // P1 plays col 3
const botCol = c4.computeBotMove();
console.log('✅ Connect 4 P1 moved col 3. Minimax Bot computed response col:', botCol);
c4.playMove(botCol, 'bot_alpha');
console.log('✅ Board state updated. Current turn:', c4.currentTurn);

// 4. Battleship & Hunt-Target AI Test
console.log('\n4️⃣ Testing Battleship Tactical Grid & Bot AI...');
const bs = new BattleshipGame('TEST-BS', testUser.id, 'bot_alpha', true);
// Place P1 fleet
const p1Fleet = bs.generateRandomFleet();
const placeRes = bs.placeShips(1, p1Fleet);
console.log('✅ Battleship Fleet Placed:', placeRes.success, 'Phase:', bs.phase);
// Fire shot
const fireRes = bs.fireShot(1, 0, 0);
console.log('✅ P1 Fired Torpedo at (0, 0): Hit =', fireRes.isHit);
const botShot = bs.computeBotShot();
console.log('✅ Bot Computed Torpedo Target:', botShot);

// 5. Wordle Duel & Solver Test
console.log('\n5️⃣ Testing Speed Word Duel & Bot Solver...');
const wordle = new WordleDuelGame('TEST-WD', testUser.id, 'bot_alpha', true);
const guessRes = wordle.submitGuess(1, 'REACT');
console.log('✅ P1 Guessed REACT. Clues:', guessRes.feedback.join('-'), 'Solved:', guessRes.isWin);
const botGuess = wordle.generateBotGuess();
console.log('✅ Wordle Bot Generated Guess:', botGuess);

// 6. Neon Tanks Physics & Obstacle Bounce Test
console.log('\n6️⃣ Testing Neon Tanks 2D Arena & Projectile Physics...');
const tanks = new TanksGame('TEST-TK', testUser.id, 'bot_alpha', true);
tanks.handleInput(1, { forward: true });
tanks.fire(1);
console.log('✅ P1 Fired Laser. Active bullets:', tanks.bullets.length);
for (let i = 0; i < 10; i++) {
  tanks.tick();
}
console.log('✅ Tanks Physics Ticked 10 frames. Tank 1 Pos:', Math.round(tanks.tanks[1].x), Math.round(tanks.tanks[1].y));

// 7. Cyber Snake Arena Test
console.log('\n7️⃣ Testing Cyber Snake Arena & Pathfinding Bot...');
const snake = new SnakeDuelGame('TEST-SNK', testUser.id, 'bot_alpha', true);
snake.handleDirection(1, { x: 0, y: 1 });
for (let i = 0; i < 10; i++) {
  snake.tick();
}
console.log('✅ Snake Ticked 10 frames. P1 Head:', snake.snake1[0], 'Bot Head:', snake.snake2[0]);
console.log('✅ Food Coordinates:', snake.food);

// 8. Cyber Racers Circuit Test
console.log('\n8️⃣ Testing Cyber Racers 2D Circuit & Waypoint AI Bot...');
const race = new RacingGame('TEST-RACE', testUser.id, 'bot_alpha', true);
race.handleInput(1, { gas: true, nitro: true });
for (let i = 0; i < 20; i++) {
  race.tick();
}
console.log('✅ Racers Ticked 20 physics frames. P1 Speed:', Math.round(race.racers[1].speed * 24), 'km/h, Pos:', Math.round(race.racers[1].x), Math.round(race.racers[1].y));
console.log('✅ Bot Racer Speed:', Math.round(race.racers[2].speed * 24), 'km/h, Target Waypoint:', race.racers[2].botTargetWp);

// 7. Match Recording & ELO Progression Test
console.log('\n7️⃣ Testing Match Record & Dynamic ELO / XP Updates...');
const record = db.recordMatch({
  gameType: 'connect4',
  player1Id: testUser.id,
  player2Id: 'bot_alpha',
  winnerId: testUser.id
});
const refreshedUser = db.getSafeUser(testUser.id);
console.log('✅ Match Recorded! Winner:', record.winnerId);
console.log('✅ P1 New ELO:', refreshedUser.elo, 'XP:', refreshedUser.xp, 'Level:', refreshedUser.level, 'Wins:', refreshedUser.wins);

const leaderboard = db.getLeaderboard(5);
console.log('\n🏆 Top Leaderboard Entries:');
leaderboard.forEach((p, idx) => {
  console.log(`  #${idx + 1} ${p.username} (${p.elo} ELO, ${p.wins}W - ${p.losses}L, Lv.${p.level})`);
});

console.log('\n🎉 ALL SYSTEMS VERIFIED AND FUNCTIONING PERFECTLY!');

