import express from 'express';
import jwt from 'jsonwebtoken';
import { db, ALLOWED_CAR_MODELS, ALLOWED_ROBOT_MODELS } from './db.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'nexus_super_secure_jwt_secret_key_2026_!@#$';

export function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      theme: user.theme
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Authentication Middleware for Express
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication token required' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.getSafeUser(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'User account not found' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Optional Auth (for public stats or guest sessions)
export function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = db.getSafeUser(decoded.id);
    } catch {
      // Ignore invalid token in optional auth
    }
  }
  next();
}

// Socket.io Auth Middleware
export function socketAuth(socket, next) {
  const token = socket.handshake.auth?.token || socket.handshake.query?.token;
  const clientUser = socket.handshake.auth?.clientUser;

  if (!token) {
    // Generate or synchronize guest credentials
    const guestId = clientUser?.id || ('guest_' + Math.random().toString(36).substring(2, 9));
    const guestName = clientUser?.username || ('Player_' + Math.floor(1000 + Math.random() * 9000));
    socket.user = {
      id: guestId,
      username: guestName,
      avatar: clientUser?.avatar || 'cyber-ninja',
      theme: clientUser?.theme || 'cyberpunk',
      isGuest: true,
      elo: 1200,
      level: 1
    };
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = db.getSafeUser(decoded.id);
    if (user) {
      socket.user = { ...user, isGuest: false };
    } else {
      socket.user = {
        id: decoded.id,
        username: decoded.username || 'Player',
        avatar: decoded.avatar || 'cyber-ninja',
        theme: decoded.theme || 'cyberpunk',
        isGuest: true
      };
    }
    next();
  } catch {
    // Fallback to guest
    const guestId = 'guest_' + Math.random().toString(36).substring(2, 9);
    socket.user = {
      id: guestId,
      username: 'Guest_' + Math.floor(1000 + Math.random() * 9000),
      avatar: 'cyber-ninja',
      theme: 'cyberpunk',
      isGuest: true,
      elo: 1200,
      level: 1
    };
    next();
  }
}

export const authRouter = express.Router();

// Register
authRouter.post('/register', async (req, res) => {
  try {
    const { username, email, password, avatar, theme } = req.body;

    if (!username || username.trim().length < 3 || username.trim().length > 16) {
      return res.status(400).json({ error: 'Username must be between 3 and 16 characters' });
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(username.trim())) {
      return res.status(400).json({ error: 'Username can only contain letters, numbers, underscores, and dashes' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }

    const user = await db.createUser({
      username,
      email,
      password,
      avatar: avatar || 'cyber-ninja',
      theme: theme || 'cyberpunk'
    });

    const token = signToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Registration failed' });
  }
});

// Login
authRouter.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = db.findByUsername(username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const valid = await db.verifyPassword(user, password);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const safeUser = db.getSafeUser(user.id);
    const token = signToken(safeUser);
    res.json({ user: safeUser, token });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// Current User Profile
authRouter.get('/me', requireAuth, (req, res) => {
  const history = db.getUserHistory(req.user.id);
  res.json({ user: req.user, history });
});

// Edit Profile
authRouter.put('/profile', requireAuth, async (req, res) => {
  try {
    const { username, avatar, bio, theme, loadout, currentPassword, newPassword } = req.body;
    const updates = {};

    if (username && username.trim() !== req.user.username) {
      if (username.trim().length < 3 || username.trim().length > 16) {
        return res.status(400).json({ error: 'Username must be 3-16 characters' });
      }
      if (!/^[a-zA-Z0-9_-]+$/.test(username.trim())) {
        return res.status(400).json({ error: 'Username can only contain letters, numbers, underscores and dashes' });
      }
      updates.username = username.trim();
    }

    if (avatar) updates.avatar = avatar;
    if (bio !== undefined) updates.bio = bio;
    if (theme) updates.theme = theme;
    if (loadout && typeof loadout === 'object') {
      if (loadout.carModelId && !ALLOWED_CAR_MODELS.includes(loadout.carModelId)) {
        return res.status(400).json({ error: 'Invalid car model ID' });
      }
      if (loadout.robotModelId && !ALLOWED_ROBOT_MODELS.includes(loadout.robotModelId)) {
        return res.status(400).json({ error: 'Invalid robot model ID' });
      }
      updates.loadout = loadout;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required to set a new password' });
      }
      const fullUser = db.findById(req.user.id);
      const isMatch = await db.verifyPassword(fullUser, currentPassword);
      if (!isMatch) {
        return res.status(400).json({ error: 'Current password does not match' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters' });
      }
      updates.password = newPassword;
    }

    const updatedUser = await db.updateUser(req.user.id, updates);
    const token = signToken(updatedUser);
    res.json({ user: updatedUser, token });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update profile' });
  }
});

// View any Player Profile by ID or Username
authRouter.get('/player/:idOrName', (req, res) => {
  const { idOrName } = req.params;
  let user = db.findById(idOrName);
  if (!user) {
    user = db.findByUsername(idOrName);
  }
  if (!user) {
    return res.status(404).json({ error: 'Player not found' });
  }

  const safeUser = db.getSafeUser(user.id);
  const history = db.getUserHistory(user.id);
  res.json({ player: safeUser, history });
});

// Global Leaderboard
authRouter.get('/leaderboard', (req, res) => {
  const gameType = req.query.game || 'overall';
  const leaderboard = db.getLeaderboard(25, gameType);
  res.json({ leaderboard, gameType });
});

