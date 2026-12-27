import React, { useRef, useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { LogOut, Gauge, Flame, Trophy, Flag, Zap, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';

export const TRACK_WIDTH = 800;
export const TRACK_HEIGHT = 500;
export const TOTAL_LAPS = 3;

export const WAYPOINTS = [
  { x: 400, y: 70 },
  { x: 620, y: 75 },
  { x: 720, y: 150 },
  { x: 720, y: 350 },
  { x: 620, y: 425 },
  { x: 400, y: 430 },
  { x: 260, y: 425 },
  { x: 140, y: 360 },
  { x: 180, y: 250 },
  { x: 100, y: 160 },
  { x: 200, y: 75 }
];

export default function RacingView() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme, gameThemes } = useTheme();

  const canvasRef = useRef(null);
  const keysRef = useRef({ gas: false, brake: false, left: false, right: false, nitro: false });
  const [activeKeys, setActiveKeys] = useState({ gas: false, brake: false, left: false, right: false, nitro: false });

  const playerNum = currentRoom?.players[0]?.id === user?.id ? 1 : 2;
  const rTheme = gameThemes.racing || {
    trackAsphalt: '#0d111a',
    trackBorder: '#242b47',
    boostPad: '#00f0ff',
    p1: { body: '#00f0ff', trail: 'rgba(0, 240, 255, 0.6)' },
    p2: { body: '#ff007f', trail: 'rgba(255, 0, 127, 0.6)' },
    bot: { body: '#a855f7', trail: 'rgba(168, 85, 247, 0.6)' }
  };

  // Keyboard controls listener
  useEffect(() => {
    const sendInputs = () => {
      if (socket && currentRoom) {
        socket.emit('racing_input', { code: currentRoom.code, inputs: keysRef.current });
      }
    };

    const handleKeyDown = (e) => {
      const k = e.key.toLowerCase();
      let changed = false;

      if (k === 'w' || k === 'arrowup') {
        if (!keysRef.current.gas) { keysRef.current.gas = true; changed = true; }
      } else if (k === 's' || k === 'arrowdown') {
        if (!keysRef.current.brake) { keysRef.current.brake = true; changed = true; }
      } else if (k === 'a' || k === 'arrowleft') {
        if (!keysRef.current.left) { keysRef.current.left = true; changed = true; }
      } else if (k === 'd' || k === 'arrowright') {
        if (!keysRef.current.right) { keysRef.current.right = true; changed = true; }
      } else if (k === ' ' || k === 'shift') {
        if (!keysRef.current.nitro) {
          keysRef.current.nitro = true;
          changed = true;
          sound.laser();
        }
      }

      if (changed) {
        setActiveKeys({ ...keysRef.current });
        sendInputs();
      }
    };

    const handleKeyUp = (e) => {
      const k = e.key.toLowerCase();
      let changed = false;

      if (k === 'w' || k === 'arrowup') {
        if (keysRef.current.gas) { keysRef.current.gas = false; changed = true; }
      } else if (k === 's' || k === 'arrowdown') {
        if (keysRef.current.brake) { keysRef.current.brake = false; changed = true; }
      } else if (k === 'a' || k === 'arrowleft') {
        if (keysRef.current.left) { keysRef.current.left = false; changed = true; }
      } else if (k === 'd' || k === 'arrowright') {
        if (keysRef.current.right) { keysRef.current.right = false; changed = true; }
      } else if (k === ' ' || k === 'shift') {
        if (keysRef.current.nitro) { keysRef.current.nitro = false; changed = true; }
      }

      if (changed) {
        setActiveKeys({ ...keysRef.current });
        sendInputs();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [socket, currentRoom]);

  // Touch virtual buttons
  const handleVirtualKey = (key, isPressed) => {
    keysRef.current[key] = isPressed;
    setActiveKeys({ ...keysRef.current });
    if (socket && currentRoom) {
      socket.emit('racing_input', { code: currentRoom.code, inputs: keysRef.current });
    }
  };

  // Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !gameState) return;
    const ctx = canvas.getContext('2d');

    // Clear with dark off-road grass/void
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, TRACK_WIDTH, TRACK_HEIGHT);

    // Draw Race Track Road Surface
    ctx.strokeStyle = rTheme.trackAsphalt;
    ctx.lineWidth = 90;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(WAYPOINTS[0].x, WAYPOINTS[0].y);
    for (let i = 1; i < WAYPOINTS.length; i++) {
      ctx.lineTo(WAYPOINTS[i].x, WAYPOINTS[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    // Track Glowing Borders
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Track Inner Center Line (Dashed)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Checkered Start / Finish Line
    const finishX = 400;
    for (let y = 25; y <= 115; y += 12) {
      for (let x = finishX - 10; x <= finishX + 10; x += 10) {
        ctx.fillStyle = ((x + y) / 10) % 2 === 0 ? '#ffffff' : '#000000';
        ctx.fillRect(x, y, 10, 12);
      }
    }

    // Boost Pads
    if (gameState.boostPads) {
      for (const pad of gameState.boostPads) {
        ctx.fillStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 15;
        ctx.fillRect(pad.x, pad.y, pad.w, pad.h);
        ctx.shadowBlur = 0;

        // Glowing Chevron Arrows on Pad
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(pad.x + 15, pad.y + 7);
        ctx.lineTo(pad.x + 35, pad.y + 15);
        ctx.lineTo(pad.x + 15, pad.y + 23);
        ctx.fill();
      }
    }

    // Helper to draw a sleek Formula Cyber Race Car
    const drawRacer = (r, color, isNitro, isP1) => {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);

      // Nitro Jet Exhaust Flames
      if (isNitro) {
        ctx.fillStyle = '#00f0ff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(-18, -4);
        ctx.lineTo(-32 - Math.random() * 8, 0);
        ctx.lineTo(-18, 4);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // Wheels
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-12, -12, 8, 4);
      ctx.fillRect(8, -12, 8, 4);
      ctx.fillRect(-12, 8, 8, 4);
      ctx.fillRect(8, 8, 8, 4);

      // Car Body
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.roundRect(-14, -8, 28, 16, 4);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Cockpit Windshield
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-2, -5, 10, 10, 2);
      ctx.fill();

      // Rear Spoiler
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-16, -10, 4, 20);

      ctx.restore();
    };

    // Draw P1
    if (gameState.racers?.[1]) {
      drawRacer(gameState.racers[1], rTheme.p1.body, gameState.racers[1].isNitro, true);
    }

    // Draw P2 / Bot
    if (gameState.racers?.[2]) {
      const p2Color = gameState.isBot ? rTheme.bot.body : rTheme.p2.body;
      drawRacer(gameState.racers[2], p2Color, gameState.racers[2].isNitro, false);
    }
  }, [gameState, rTheme]);

  const myRacer = gameState?.racers?.[playerNum];
  const rivalNum = playerNum === 1 ? 2 : 1;
  const rivalRacer = gameState?.racers?.[rivalNum];

  const currentLap = myRacer?.lap || 1;
  const speedKmh = myRacer?.speed || 0;
  const nitroPercent = myRacer?.nitro || 100;

  // Determine race leader
  const myProgress = (myRacer?.lap || 1) * 10 + (myRacer?.checkpoint || 0);
  const rivalProgress = (rivalRacer?.lap || 1) * 10 + (rivalRacer?.checkpoint || 0);
  const isLeader = myProgress >= rivalProgress;

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 flex flex-col items-center">
      {/* Header */}
      <div 
        className="w-full p-4 rounded-2xl border mb-3 flex items-center justify-between shadow-lg"
        style={{ backgroundColor: `${theme.bgCard}dd`, borderColor: theme.border }}
      >
        <div className="flex items-center gap-3">
          <Flag className="w-6 h-6 text-yellow-400 animate-pulse" />
          <div>
            <h2 className="text-lg font-black font-['Chakra_Petch']">CYBER RACERS: NEON CIRCUIT</h2>
            <p className="text-xs text-gray-400">WASD / Arrows to Drive • Space for Nitro Boost • Hit Boost Pads to Outspeed!</p>
          </div>
        </div>

        <button
          onClick={() => { sound.click(); leaveRoom(currentRoom.code); }}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-rose-400 hover:text-rose-300 border border-rose-500/30 hover:bg-rose-500/10 transition flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave Arena</span>
        </button>
      </div>

      {/* Racing HUD Dashboard */}
      <div 
        className="w-full max-w-4xl p-3 rounded-2xl border mb-3 flex items-center justify-around font-['Chakra_Petch']"
        style={{ backgroundColor: `${theme.bgSecondary}90`, borderColor: theme.border }}
      >
        {/* Lap Counter */}
        <div className="flex items-center gap-3">
          <Flag className="w-5 h-5 text-yellow-400" />
          <div>
            <div className="text-[10px] text-gray-400 font-bold uppercase">Lap Progress</div>
            <div className="text-lg font-black text-white">
              {currentLap} / {TOTAL_LAPS}
              {currentLap === TOTAL_LAPS && <span className="ml-2 text-xs text-rose-400 font-bold animate-pulse">FINAL LAP!</span>}
            </div>
          </div>
        </div>

        {/* Position Badge */}
        <div className="text-center">
          <div className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Position</div>
          <div className={`text-xl font-black ${isLeader ? 'text-emerald-400' : 'text-amber-400'}`}>
            {isLeader ? '🥇 1st Place' : '🥈 2nd Place'}
          </div>
        </div>

        {/* Speedometer */}
        <div className="flex items-center gap-3">
          <Gauge className="w-5 h-5 text-cyan-400" />
          <div>
            <div className="text-[10px] text-gray-400 font-bold uppercase">Speed</div>
            <div className="text-lg font-black text-white">{speedKmh} <span className="text-xs font-semibold text-gray-400">KM/H</span></div>
          </div>
        </div>

        {/* Nitro Meter */}
        <div className="w-36">
          <div className="flex justify-between text-[10px] font-bold text-gray-400 mb-1">
            <span className="flex items-center gap-1 text-cyan-400">
              <Zap className="w-3 h-3 fill-cyan-400" /> NITRO
            </span>
            <span>{nitroPercent}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-black/60 overflow-hidden border border-white/10">
            <div 
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${nitroPercent}%`,
                background: nitroPercent > 20 ? 'linear-gradient(90deg, #00f0ff, #38bdf8)' : '#ff3344'
              }}
            />
          </div>
        </div>
      </div>

      {/* 2D Canvas Track */}
      <div 
        className="rounded-3xl border-2 shadow-2xl overflow-hidden relative max-w-full"
        style={{ borderColor: theme.border }}
      >
        <canvas
          ref={canvasRef}
          width={TRACK_WIDTH}
          height={TRACK_HEIGHT}
          className="w-full max-w-[800px] h-auto aspect-[8/5] block"
        />
      </div>

      {/* Virtual On-Screen Controls */}
      <div className="w-full max-w-xl mt-4 flex items-center justify-between px-2">
        {/* Steer Left / Right */}
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => handleVirtualKey('left', true)}
            onMouseUp={() => handleVirtualKey('left', false)}
            onTouchStart={() => handleVirtualKey('left', true)}
            onTouchEnd={() => handleVirtualKey('left', false)}
            className={`p-3 rounded-xl border flex items-center justify-center transition active:scale-95 ${
              activeKeys.left ? 'bg-cyan-500 text-black font-black' : 'bg-black/40 text-gray-300 border-white/10'
            }`}
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <button
            onMouseDown={() => handleVirtualKey('right', true)}
            onMouseUp={() => handleVirtualKey('right', false)}
            onTouchStart={() => handleVirtualKey('right', true)}
            onTouchEnd={() => handleVirtualKey('right', false)}
            className={`p-3 rounded-xl border flex items-center justify-center transition active:scale-95 ${
              activeKeys.right ? 'bg-cyan-500 text-black font-black' : 'bg-black/40 text-gray-300 border-white/10'
            }`}
          >
            <ArrowRight className="w-6 h-6" />
          </button>
        </div>

        {/* Center Guide */}
        <div className="hidden sm:block text-center text-xs text-gray-400">
          <div className="font-bold text-gray-300">🏁 Controls:</div>
          <div><b>W</b>: Gas • <b>S</b>: Brake • <b>A/D</b>: Steer</div>
          <div><b>Space</b>: Nitro Boost</div>
        </div>

        {/* Gas, Brake & Nitro */}
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => handleVirtualKey('brake', true)}
            onMouseUp={() => handleVirtualKey('brake', false)}
            onTouchStart={() => handleVirtualKey('brake', true)}
            onTouchEnd={() => handleVirtualKey('brake', false)}
            className={`px-3 py-3 rounded-xl border text-xs font-bold transition active:scale-95 ${
              activeKeys.brake ? 'bg-rose-500 text-white' : 'bg-black/40 text-gray-300 border-white/10'
            }`}
          >
            BRAKE
          </button>
          <button
            onMouseDown={() => handleVirtualKey('gas', true)}
            onMouseUp={() => handleVirtualKey('gas', false)}
            onTouchStart={() => handleVirtualKey('gas', true)}
            onTouchEnd={() => handleVirtualKey('gas', false)}
            className={`px-4 py-3 rounded-xl font-black text-sm transition active:scale-95 ${
              activeKeys.gas ? 'bg-emerald-400 text-black shadow-glow-green' : 'bg-emerald-600/60 text-white border border-emerald-500/40'
            }`}
          >
            GAS
          </button>
          <button
            onMouseDown={() => handleVirtualKey('nitro', true)}
            onMouseUp={() => handleVirtualKey('nitro', false)}
            onTouchStart={() => handleVirtualKey('nitro', true)}
            onTouchEnd={() => handleVirtualKey('nitro', false)}
            className={`px-4 py-3 rounded-xl font-black text-sm uppercase transition active:scale-95 text-black ${
              activeKeys.nitro ? 'bg-cyan-300 shadow-glow-cyan' : 'bg-gradient-to-r from-cyan-400 to-blue-500 shadow-md'
            }`}
          >
            <Zap className="w-5 h-5 fill-black" />
          </button>
        </div>
      </div>
    </div>
  );
}
