import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, 'data.json');

export const ALLOWED_CAR_MODELS = ['cyber_blue_car', 'car2_gt', 'car3_aventador', 'nexus_viper_procedural'];
export const ALLOWED_ROBOT_MODELS = ['nexus_striker_bot'];

// Default Seed Bots
const DEFAULT_BOTS = [
  {
    id: 'bot_alpha',
    username: 'AlphaBot',
    avatar: 'arcade-robot',
    bio: 'Deterministic AI calculation unit. Prepared to calculate optimal countermoves.',
    isBot: true,
    theme: 'cyberpunk',
    elo: 1350,
    wins: 42,
    losses: 18,
    ties: 5,
    xp: 2450,
    level: 7
  },
  {
    id: 'bot_viper',
    username: 'CyberViper',
    avatar: 'shadow-assassin',
    bio: 'Swift strikes, zero hesitation. Do not blink.',
    isBot: true,
    theme: 'crimson',
    elo: 1620,
    wins: 89,
    losses: 31,
    ties: 8,
    xp: 5120,
    level: 14
  },
  {
    id: 'bot_nova',
    username: 'NovaStrike',
    avatar: 'cosmic-pilot',
    bio: 'Starlight tactical pilot. Let us test your reflexes in the arena.',
    isBot: true,
    theme: 'nebula',
    elo: 1850,
    wins: 144,
    losses: 46,
    ties: 12,
    xp: 8800,
    level: 22
  },
  {
    id: 'bot_matrix',
    username: 'ZeroMatrix',
    avatar: 'synth-skull',
    bio: 'System breach detected. I control the grid.',
    isBot: true,
    theme: 'matrix',
    elo: 1480,
    wins: 65,
    losses: 29,
    ties: 6,
    xp: 3900,
    level: 11
  },
  {
    id: 'bot_titan',
    username: 'TitanCore',
    avatar: 'pixel-dragon',
    bio: 'Heavy armor unit built for arena domination.',
    isBot: true,
    theme: 'synthwave',
    elo: 1540,
    wins: 72,
    losses: 34,
    ties: 4,
    xp: 4200,
    level: 12
  },
  {
    id: 'bot_pulse',
    username: 'PulseRunner',
    avatar: 'neon-wizard',
    bio: 'Boosted to the max. Try keeping up.',
    isBot: true,
    theme: 'cyberpunk',
    elo: 1290,
    wins: 38,
    losses: 27,
    ties: 5,
    xp: 2100,
    level: 6
  },
  {
    id: 'bot_phantom',
    username: 'PhantomX',
    avatar: 'hyper-alien',
    bio: 'Stealth engaged. Target acquired.',
    isBot: true,
    theme: 'nebula',
    elo: 1710,
    wins: 105,
    losses: 40,
    ties: 7,
    xp: 6300,
    level: 17
  },
  {
    id: 'bot_ember',
    username: 'EmberHawk',
    avatar: 'phoenix',
    bio: 'Rising from the ashes of every match.',
    isBot: true,
    theme: 'crimson',
    elo: 1410,
    wins: 51,
    losses: 30,
    ties: 4,
    xp: 3050,
    level: 9
  }
];

class Database {
  constructor() {
    this.data = {
      users: {},
      matches: []
    };
    this.init();
  }

  init() {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        if (!this.data.users) this.data.users = {};
        if (!this.data.matches) this.data.matches = [];
      } else {
        this.save();
      }
    } catch (err) {
      console.error('Error loading DB, initializing fresh:', err);
      this.data = { users: {}, matches: [] };
      this.save();
    }

    // Ensure seed bots are loaded
    for (const bot of DEFAULT_BOTS) {
      if (!this.data.users[bot.id]) {
        this.data.users[bot.id] = { ...bot, createdAt: new Date().toISOString() };
      }
    }
    this.save();
  }

  save() {
    try {
      const tempPath = `${DATA_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempPath, DATA_FILE);
    } catch (err) {
      console.error('Failed to write DB file:', err);
    }
  }

  // User Operations
  async createUser({ username, email, password, avatar = 'cyber-ninja', theme = 'cyberpunk' }) {
    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    // Check existing
    const existing = Object.values(this.data.users).find(
      u => u.username.toLowerCase() === cleanUsername.toLowerCase() || (u.email && u.email === cleanEmail)
    );
    if (existing) {
      throw new Error('Username or email already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const id = 'user_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    const newUser = {
      id,
      username: cleanUsername,
      email: cleanEmail,
      passwordHash,
      avatar,
      bio: 'Ready to play! Let the games begin.',
      theme,
      loadout: {
        carModelId: 'cyber_blue_car',
        carColor: null,
        robotModelId: 'nexus_striker_bot',
        robotColor: null
      },
      elo: 1200,
      wins: 0,
      losses: 0,
      ties: 0,
      xp: 0,
      level: 1,
      isBot: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.data.users[id] = newUser;
    this.save();

    const { passwordHash: _, ...safeUser } = newUser;
    return safeUser;
  }

  findByUsername(username) {
    const clean = username.trim().toLowerCase();
    return Object.values(this.data.users).find(u => u.username.toLowerCase() === clean);
  }

  findById(id) {
    return this.data.users[id] || null;
  }

  getSafeUser(id) {
    const user = this.findById(id);
    if (!user) return null;
    const { passwordHash: _, ...safe } = user;
    return safe;
  }

  async verifyPassword(user, password) {
    if (!user || !user.passwordHash) return false;
    return bcrypt.compare(password, user.passwordHash);
  }

  async updateUser(id, updates) {
    const user = this.data.users[id];
    if (!user) throw new Error('User not found');

    if (updates.username && updates.username.trim().toLowerCase() !== user.username.toLowerCase()) {
      const newUsername = updates.username.trim();
      const existing = Object.values(this.data.users).find(
        u => u.id !== id && u.username.toLowerCase() === newUsername.toLowerCase()
      );
      if (existing) throw new Error('Username already taken');
      user.username = newUsername;
    }

    if (updates.password) {
      if (updates.password.length < 6) throw new Error('Password must be at least 6 characters');
      const salt = await bcrypt.genSalt(10);
      user.passwordHash = await bcrypt.hash(updates.password, salt);
    }

    if (updates.avatar !== undefined) user.avatar = updates.avatar;
    if (updates.bio !== undefined) user.bio = updates.bio.slice(0, 160);
    if (updates.theme !== undefined) user.theme = updates.theme;
    if (updates.loadout && typeof updates.loadout === 'object') {
      const prev = user.loadout || {
        carModelId: 'cyber_blue_car',
        carColor: null,
        robotModelId: 'nexus_striker_bot',
        robotColor: null
      };
      const nextCar = ALLOWED_CAR_MODELS.includes(updates.loadout.carModelId) ? updates.loadout.carModelId : prev.carModelId;
      const nextRobot = ALLOWED_ROBOT_MODELS.includes(updates.loadout.robotModelId) ? updates.loadout.robotModelId : prev.robotModelId;
      const hexOk = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
      user.loadout = {
        carModelId: nextCar,
        carColor: updates.loadout.carColor === null ? null : (hexOk(updates.loadout.carColor) ? updates.loadout.carColor : prev.carColor),
        carConfig: updates.loadout.carConfig && typeof updates.loadout.carConfig === 'object'
          ? { ...(prev.carConfig || {}), ...updates.loadout.carConfig }
          : (prev.carConfig || null),
        robotModelId: nextRobot,
        robotColor: updates.loadout.robotColor === null ? null : (hexOk(updates.loadout.robotColor) ? updates.loadout.robotColor : prev.robotColor)
      };
    }

    user.updatedAt = new Date().toISOString();
    this.save();

    return this.getSafeUser(id);
  }

  // Match and Stats Recording
  recordMatch({ gameType, player1Id, player2Id, winnerId, isDraw = false, details = {} }) {
    const p1 = this.data.users[player1Id];
    const p2 = this.data.users[player2Id];

    let eloChangeP1 = 0;
    let eloChangeP2 = 0;

    if (p1 && p2) {
      // Elo calculation (K-factor = 32)
      const K = 32;
      const expectedP1 = 1 / (1 + Math.pow(10, (p2.elo - p1.elo) / 400));
      const expectedP2 = 1 / (1 + Math.pow(10, (p1.elo - p2.elo) / 400));

      const actualP1 = isDraw ? 0.5 : (winnerId === player1Id ? 1 : 0);
      const actualP2 = isDraw ? 0.5 : (winnerId === player2Id ? 1 : 0);

      eloChangeP1 = Math.round(K * (actualP1 - expectedP1));
      eloChangeP2 = Math.round(K * (actualP2 - expectedP2));

      // Update P1
      p1.elo = Math.max(100, (p1.elo || 1200) + eloChangeP1);
      if (isDraw) {
        p1.ties = (p1.ties || 0) + 1;
        p1.xp = (p1.xp || 0) + 50;
      } else if (winnerId === player1Id) {
        p1.wins = (p1.wins || 0) + 1;
        p1.xp = (p1.xp || 0) + 120;
      } else {
        p1.losses = (p1.losses || 0) + 1;
        p1.xp = (p1.xp || 0) + 30;
      }
      p1.level = Math.floor(Math.sqrt((p1.xp || 0) / 100)) + 1;

      // Update P2
      p2.elo = Math.max(100, (p2.elo || 1200) + eloChangeP2);
      if (isDraw) {
        p2.ties = (p2.ties || 0) + 1;
        p2.xp = (p2.xp || 0) + 50;
      } else if (winnerId === player2Id) {
        p2.wins = (p2.wins || 0) + 1;
        p2.xp = (p2.xp || 0) + 120;
      } else {
        p2.losses = (p2.losses || 0) + 1;
        p2.xp = (p2.xp || 0) + 30;
      }
      p2.level = Math.floor(Math.sqrt((p2.xp || 0) / 100)) + 1;
    }

    const matchRecord = {
      id: 'match_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      gameType,
      player1: {
        id: player1Id,
        username: p1 ? p1.username : 'Unknown',
        avatar: p1 ? p1.avatar : 'cyber-ninja',
        eloChange: eloChangeP1
      },
      player2: {
        id: player2Id,
        username: p2 ? p2.username : 'Unknown',
        avatar: p2 ? p2.avatar : 'arcade-robot',
        eloChange: eloChangeP2
      },
      winnerId,
      isDraw,
      details,
      createdAt: new Date().toISOString()
    };

    this.data.matches.unshift(matchRecord);
    // Keep last 300 matches
    if (this.data.matches.length > 300) {
      this.data.matches = this.data.matches.slice(0, 300);
    }
    this.save();

    return matchRecord;
  }

  ensureGameStats(user, gameType) {
    if (!user.gameStats) user.gameStats = {};
    if (gameType === 'rocket_league' && !user.gameStats.rocket_league) {
      user.gameStats.rocket_league = {
        matches: 0, wins: 0, losses: 0, goals: 0, assists: 0, saves: 0, mvps: 0, playtime: 0, elo: 1200
      };
    }
    if (gameType === 'robot_arena' && !user.gameStats.robot_arena) {
      user.gameStats.robot_arena = {
        matches: 0, wins: 0, losses: 0, kills: 0, deaths: 0, bestStreak: 0, playtime: 0, elo: 1200
      };
    }
    return user.gameStats[gameType];
  }

  // Team Match Recording (e.g. NEXUS Rocket League 1v1 - 4v4)
  recordTeamMatch({ gameType = 'rocket_league', players = [], winningTeam = null, isDraw = false, score = {}, durationSec = 0, mvpId = null }) {
    const teamBluePlayers = players.filter(p => p.team === 'blue');
    const teamOrangePlayers = players.filter(p => p.team === 'orange');
    const avgElo = (list) => {
      if (!list.length) return 1200;
      return list.reduce((sum, p) => {
        const u = this.data.users[p.id];
        return sum + (u?.gameStats?.[gameType]?.elo || u?.elo || 1200);
      }, 0) / list.length;
    };

    const avgBlue = avgElo(teamBluePlayers);
    const avgOrange = avgElo(teamOrangePlayers);
    const participants = [];
    const updatedUsers = {};

    for (const p of players) {
      const u = this.data.users[p.id];
      const won = !isDraw && winningTeam && p.team === winningTeam;
      const oppAvg = p.team === 'blue' ? avgOrange : avgBlue;
      let eloChange = 0;

      if (u) {
        const gs = this.ensureGameStats(u, gameType);
        const expected = 1 / (1 + Math.pow(10, (oppAvg - (gs.elo || 1200)) / 400));
        const actual = isDraw ? 0.5 : (won ? 1 : 0);
        eloChange = Math.round(32 * (actual - expected));

        gs.elo = Math.max(100, (gs.elo || 1200) + eloChange);
        gs.matches = (gs.matches || 0) + 1;
        gs.goals = (gs.goals || 0) + (p.goals || 0);
        gs.assists = (gs.assists || 0) + (p.assists || 0);
        gs.saves = (gs.saves || 0) + (p.saves || 0);
        if (mvpId === p.id) gs.mvps = (gs.mvps || 0) + 1;
        gs.playtime = (gs.playtime || 0) + Math.round(durationSec);

        // Update overall profile stats too
        u.elo = Math.max(100, (u.elo || 1200) + Math.round(eloChange * 0.7));
        if (isDraw) {
          u.ties = (u.ties || 0) + 1;
          u.xp = (u.xp || 0) + 60;
        } else if (won) {
          gs.wins = (gs.wins || 0) + 1;
          u.wins = (u.wins || 0) + 1;
          u.xp = (u.xp || 0) + 140 + (p.goals || 0) * 15 + (mvpId === p.id ? 40 : 0);
        } else {
          gs.losses = (gs.losses || 0) + 1;
          u.losses = (u.losses || 0) + 1;
          u.xp = (u.xp || 0) + 40 + (p.goals || 0) * 10;
        }
        u.level = Math.floor(Math.sqrt((u.xp || 0) / 100)) + 1;
        updatedUsers[p.id] = this.getSafeUser(p.id);
      }

      participants.push({
        id: p.id,
        username: u?.username || p.username || 'Player',
        avatar: u?.avatar || p.avatar || 'cyber-ninja',
        team: p.team,
        goals: p.goals || 0,
        assists: p.assists || 0,
        saves: p.saves || 0,
        isMvp: mvpId === p.id,
        eloChange
      });
    }

    const matchRecord = {
      id: 'match_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      gameType,
      mode: 'team',
      winningTeam,
      isDraw,
      score,
      durationSec: Math.round(durationSec),
      mvpId,
      participants,
      player1: participants[0] || { id: '', username: 'Team Blue', eloChange: 0 },
      player2: participants[1] || { id: '', username: 'Team Orange', eloChange: 0 },
      createdAt: new Date().toISOString()
    };

    this.data.matches.unshift(matchRecord);
    if (this.data.matches.length > 300) {
      this.data.matches = this.data.matches.slice(0, 300);
    }
    this.save();
    return { matchRecord, updatedUsers };
  }

  // Free-For-All Match Recording (e.g. NEXUS Robot Arena up to 8 players)
  recordFFAMatch({ gameType = 'robot_arena', rankings = [], durationSec = 0 }) {
    const participants = [];
    const updatedUsers = {};
    const totalPlayers = Math.max(2, rankings.length);
    const avgElo = rankings.reduce((sum, p) => {
      const u = this.data.users[p.id];
      return sum + (u?.gameStats?.[gameType]?.elo || u?.elo || 1200);
    }, 0) / rankings.length;

    for (let i = 0; i < rankings.length; i++) {
      const p = rankings[i];
      const rank = i + 1;
      const won = rank === 1;
      const u = this.data.users[p.id];
      let eloChange = 0;

      if (u) {
        const gs = this.ensureGameStats(u, gameType);
        const scoreFraction = (totalPlayers - rank) / (totalPlayers - 1);
        const expected = 1 / (1 + Math.pow(10, (avgElo - (gs.elo || 1200)) / 400));
        eloChange = Math.round(36 * (scoreFraction - expected));

        gs.elo = Math.max(100, (gs.elo || 1200) + eloChange);
        gs.matches = (gs.matches || 0) + 1;
        gs.kills = (gs.kills || 0) + (p.kills || 0);
        gs.deaths = (gs.deaths || 0) + (p.deaths || 0);
        gs.bestStreak = Math.max(gs.bestStreak || 0, p.bestStreak || 0);
        gs.totalDamage = (gs.totalDamage || 0) + (p.damageDealt || 0);
        gs.playtime = (gs.playtime || 0) + Math.round(durationSec);

        u.elo = Math.max(100, (u.elo || 1200) + Math.round(eloChange * 0.7));
        if (won) {
          gs.wins = (gs.wins || 0) + 1;
          u.wins = (u.wins || 0) + 1;
          u.xp = (u.xp || 0) + 160 + (p.kills || 0) * 10;
        } else {
          gs.losses = (gs.losses || 0) + 1;
          u.losses = (u.losses || 0) + 1;
          u.xp = (u.xp || 0) + 35 + (p.kills || 0) * 8;
        }
        u.level = Math.floor(Math.sqrt((u.xp || 0) / 100)) + 1;
        updatedUsers[p.id] = this.getSafeUser(p.id);
      }

      participants.push({
        id: p.id,
        username: u?.username || p.username || 'Robot',
        avatar: u?.avatar || p.avatar || 'arcade-robot',
        rank,
        kills: p.kills || 0,
        deaths: p.deaths || 0,
        bestStreak: p.bestStreak || 0,
        eloChange
      });
    }

    const matchRecord = {
      id: 'match_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      gameType,
      mode: 'ffa',
      winnerId: rankings[0]?.id || null,
      isDraw: false,
      durationSec: Math.round(durationSec),
      participants,
      player1: participants[0] || { id: '', username: 'Winner', eloChange: 0 },
      player2: participants[1] || { id: '', username: 'Runner-Up', eloChange: 0 },
      createdAt: new Date().toISOString()
    };

    this.data.matches.unshift(matchRecord);
    if (this.data.matches.length > 300) {
      this.data.matches = this.data.matches.slice(0, 300);
    }
    this.save();
    return { matchRecord, updatedUsers };
  }

  getLeaderboard(limit = 20, gameType = 'overall') {
    const list = Object.values(this.data.users)
      .map(u => {
        const { passwordHash: _, ...safe } = u;
        if (gameType === 'rocket_league' || gameType === 'robot_arena') {
          const gs = safe.gameStats?.[gameType] || { matches: 0, wins: 0, losses: 0, elo: 1200 };
          const total = gs.matches || 0;
          const winRate = total > 0 ? Math.round(((gs.wins || 0) / total) * 100) : 0;
          return {
            ...safe,
            elo: gs.elo || 1200,
            wins: gs.wins || 0,
            losses: gs.losses || 0,
            winRate,
            totalGames: total,
            gameStatDetail: gs
          };
        }
        const total = (safe.wins || 0) + (safe.losses || 0) + (safe.ties || 0);
        const winRate = total > 0 ? Math.round(((safe.wins || 0) / total) * 100) : 0;
        return { ...safe, winRate, totalGames: total };
      })
      .sort((a, b) => (b.elo || 1200) - (a.elo || 1200));

    return list.slice(0, limit);
  }

  getUserHistory(userId, limit = 15) {
    return this.data.matches
      .filter(m =>
        m.player1?.id === userId ||
        m.player2?.id === userId ||
        (Array.isArray(m.participants) && m.participants.some(p => p.id === userId))
      )
      .slice(0, limit);
  }

  getRandomBot(excludeIds = []) {
    const bots = Object.values(this.data.users).filter(u => u.isBot && !excludeIds.includes(u.id));
    if (!bots.length) {
      const allBots = Object.values(this.data.users).filter(u => u.isBot);
      return allBots[Math.floor(Math.random() * allBots.length)] || DEFAULT_BOTS[0];
    }
    return bots[Math.floor(Math.random() * bots.length)];
  }
}

export const db = new Database();

