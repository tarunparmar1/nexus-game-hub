import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { authRouter, socketAuth } from './auth.js';
import { MatchmakingManager } from './matchmaking.js';
import { setupSocketHandlers } from './socketHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

// CORS config
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://client-two-sooty-61.vercel.app'
];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      callback(null, true); // Permissive in dev
    }
  },
  credentials: true
}));

app.use(express.json());

// Security: Rate limiter for authentication routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Max 100 requests per IP
  message: { error: 'Too many authentication attempts. Please try again later.' }
});

// API Routes
app.use('/api/auth', authLimiter, authRouter);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'Nexus Multiplayer Game Hub Server'
  });
});

// Serve frontend build if available
const clientDistPath = path.join(__dirname, '../client/dist');
app.use(express.static(clientDistPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
    return next();
  }
  const indexPath = path.join(clientDistPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.status(200).send('Game Hub API Server is running. Client dev server is on port 5173.');
    }
  });
});

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: [
      'https://client-two-sooty-61.vercel.app',
      'http://localhost:5173',
      'http://127.0.0.1:5173'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['websocket', 'polling'],
  pingTimeout: 60000,
  pingInterval: 25000
});

// Socket Auth Middleware
io.use(socketAuth);

// Initialize Matchmaking and Socket Handlers
const mm = new MatchmakingManager(io);
setupSocketHandlers(io, mm);

const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🎮 NEXUS Game Hub Server running on http://localhost:${PORT}`);
});
