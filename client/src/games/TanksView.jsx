import React, { useRef, useEffect, useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { LogOut, Crosshair, Shield, Flame, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Zap } from 'lucide-react';

export const ARENA_WIDTH = 800;
export const ARENA_HEIGHT = 500;
export const TANK_RADIUS = 18;

export default function TanksView() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme, gameThemes } = useTheme();

  const canvasRef = useRef(null);
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const mousePosRef = useRef({ x: 400, y: 250 });

  const [activeKeys, setActiveKeys] = useState({ up: false, down: false, left: false, right: false });

  const playerNum = currentRoom?.players[0]?.id === user?.id ? 1 : 2;
  const tTheme = gameThemes.tanks;

  // Direct 8-Directional Input Listener
  useEffect(() => {
    const sendInputs = () => {
      if (socket && currentRoom) {
        socket.emit('tanks_input', { code: currentRoom.code, inputs: keysRef.current });
      }
    };

    const handleKeyDown = (e) => {
      const k = e.key.toLowerCase();
      let changed = false;

      if (k === 'w' || k === 'arrowup') {
        if (!keysRef.current.up) { keysRef.current.up = true; changed = true; }
      } else if (k === 's' || k === 'arrowdown') {
        if (!keysRef.current.down) { keysRef.current.down = true; changed = true; }
      } else if (k === 'a' || k === 'arrowleft') {
        if (!keysRef.current.left) { keysRef.current.left = true; changed = true; }
      } else if (k === 'd' || k === 'arrowright') {
        if (!keysRef.current.right) { keysRef.current.right = true; changed = true; }
      } else if (k === ' ') {
        e.preventDefault();
        sound.laser();
        socket?.emit('tanks_fire', { code: currentRoom.code });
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
        if (keysRef.current.up) { keysRef.current.up = false; changed = true; }
      } else if (k === 's' || k === 'arrowdown') {
        if (keysRef.current.down) { keysRef.current.down = false; changed = true; }
      } else if (k === 'a' || k === 'arrowleft') {
        if (keysRef.current.left) { keysRef.current.left = false; changed = true; }
      } else if (k === 'd' || k === 'arrowright') {
        if (keysRef.current.right) { keysRef.current.right = false; changed = true; }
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

  // Touch / On-screen D-Pad helpers
  const handleVirtualDir = (dir, isPressed) => {
    keysRef.current[dir] = isPressed;
    setActiveKeys({ ...keysRef.current });
    if (socket && currentRoom) {
      socket.emit('tanks_input', { code: currentRoom.code, inputs: keysRef.current });
    }
  };

  const handleVirtualFire = () => {
    sound.laser();
    socket?.emit('tanks_fire', { code: currentRoom.code });
  };

  // Precise Mouse Aiming
  const handleMouseMove = (e) => {
    if (!canvasRef.current || !socket || !gameState) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = ARENA_WIDTH / rect.width;
    const scaleY = ARENA_HEIGHT / rect.height;

    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;
    mousePosRef.current = { x: mouseX, y: mouseY };

    const myTank = gameState.tanks?.[playerNum];
    if (myTank) {
      const angle = Math.atan2(mouseY - myTank.y, mouseX - myTank.x);
      socket.emit('tanks_aim', { code: currentRoom.code, angle });
    }
  };

  const handleMouseDown = (e) => {
    if (e.button === 0 && socket) {
      sound.laser();
      socket.emit('tanks_fire', { code: currentRoom.code });
    }
  };

  // Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !gameState) return;
    const ctx = canvas.getContext('2d');

    // Clear Arena
    ctx.fillStyle = tTheme.canvasBg;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    // Cyber Grid
    ctx.strokeStyle = tTheme.gridLines;
    ctx.lineWidth = 1;
    for (let x = 0; x < ARENA_WIDTH; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ARENA_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y < ARENA_HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(ARENA_WIDTH, y);
      ctx.stroke();
    }

    // Draw Obstacles (Cyber Walls with glowing neon edges)
    if (gameState.obstacles) {
      for (const obs of gameState.obstacles) {
        ctx.fillStyle = tTheme.wallColor;
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

        ctx.strokeStyle = tTheme.wallBorder;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = tTheme.wallGlow;
        ctx.shadowBlur = 12;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);
        ctx.shadowBlur = 0;
      }
    }

    // Draw Targeting Laser Line from My Tank to Mouse Cursor
    const myTank = gameState.tanks?.[playerNum];
    if (myTank && myTank.health > 0) {
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(myTank.x, myTank.y);
      ctx.lineTo(mousePosRef.current.x, mousePosRef.current.y);
      ctx.stroke();
      ctx.setLineDash([]); // reset

      // Crosshair reticle at mouse
      const mx = mousePosRef.current.x;
      const my = mousePosRef.current.y;
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw Bullets / Lasers with motion glow
    if (gameState.bullets) {
      for (const b of gameState.bullets) {
        const isP1 = b.owner === 1;
        const bColor = isP1 ? tTheme.p1.laser : (gameState.isBot ? tTheme.bot.laser : tTheme.p2.laser);

        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = bColor;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // Draw Tanks
    if (gameState.tanks) {
      for (const num of [1, 2]) {
        const t = gameState.tanks[num];
        if (!t || t.health <= 0) continue;

        const isP1 = num === 1;
        const bodyColor = isP1 ? tTheme.p1.body : (gameState.isBot ? tTheme.bot.body : tTheme.p2.body);
        const turretColor = isP1 ? tTheme.p1.turret : (gameState.isBot ? tTheme.bot.turret : tTheme.p2.turret);

        ctx.save();
        ctx.translate(t.x, t.y);

        // Health bar
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(-22, -TANK_RADIUS - 16, 44, 6);
        ctx.fillStyle = t.health > 50 ? '#00ff88' : (t.health > 25 ? '#ffea00' : '#ff3344');
        ctx.fillRect(-22, -TANK_RADIUS - 16, (t.health / 100) * 44, 6);

        // Tank Body (Rotated by t.angle)
        ctx.rotate(t.angle);

        // Tread tracks
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-TANK_RADIUS - 2, -TANK_RADIUS, (TANK_RADIUS + 2) * 2, 7);
        ctx.fillRect(-TANK_RADIUS - 2, TANK_RADIUS - 7, (TANK_RADIUS + 2) * 2, 7);

        // Tank Chassis
        ctx.fillStyle = bodyColor;
        ctx.shadowColor = bodyColor;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.roundRect(-TANK_RADIUS + 2, -TANK_RADIUS + 5, (TANK_RADIUS - 2) * 2, (TANK_RADIUS - 5) * 2, 4);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();

        // Turret (Rotated by t.turretAngle independently!)
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(t.turretAngle);

        // Turret Barrel
        ctx.fillStyle = turretColor;
        ctx.shadowColor = turretColor;
        ctx.shadowBlur = 8;
        ctx.fillRect(0, -3.5, TANK_RADIUS + 12, 7);

        // Turret Center Dome
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();
      }
    }
  }, [gameState, tTheme, playerNum]);

  const p1Kills = gameState?.tanks?.[1]?.kills || 0;
  const p2Kills = gameState?.tanks?.[2]?.kills || 0;
  const p1Health = gameState?.tanks?.[1]?.health || 0;
  const p2Health = gameState?.tanks?.[2]?.health || 0;

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 flex flex-col items-center">
      {/* Header */}
      <div 
        className="w-full p-4 rounded-2xl border mb-3 flex items-center justify-between shadow-lg"
        style={{ backgroundColor: `${theme.bgCard}dd`, borderColor: theme.border }}
      >
        <div className="flex items-center gap-3">
          <Crosshair className="w-6 h-6 text-cyan-400 animate-pulse" />
          <div>
            <h2 className="text-lg font-black font-['Chakra_Petch']">NEON TANKS: BATTLE ARENA</h2>
            <p className="text-xs text-gray-400">Direct 8-Way Controls (WASD) • Aim with Mouse • Left-Click / Space to Shoot!</p>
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

      {/* Scoreboard Bar */}
      <div 
        className="w-full max-w-4xl p-3 rounded-2xl border mb-3 flex items-center justify-around font-['Chakra_Petch']"
        style={{ backgroundColor: `${theme.bgSecondary}90`, borderColor: theme.border }}
      >
        <div className="flex items-center gap-3">
          <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: tTheme.p1.body }} />
          <div>
            <div className="text-xs text-gray-400 font-bold uppercase">Player 1</div>
            <div className="text-lg font-black">{p1Kills} Kills <span className="text-xs font-semibold text-gray-400">({p1Health} HP)</span></div>
          </div>
        </div>

        <div className="text-center">
          <div className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">First to 3 Kills</div>
          <div className="text-2xl font-black text-yellow-400 font-mono">VS</div>
        </div>

        <div className="flex items-center gap-3 text-right">
          <div>
            <div className="text-xs text-gray-400 font-bold uppercase">
              {gameState?.isBot ? 'NexusBot AI' : 'Player 2'}
            </div>
            <div className="text-lg font-black">{p2Kills} Kills <span className="text-xs font-semibold text-gray-400">({p2Health} HP)</span></div>
          </div>
          <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: gameState?.isBot ? tTheme.bot.body : tTheme.p2.body }} />
        </div>
      </div>

      {/* 2D Canvas Arena */}
      <div 
        className="rounded-3xl border-2 shadow-2xl overflow-hidden relative cursor-crosshair max-w-full"
        style={{ borderColor: theme.border }}
      >
        <canvas
          ref={canvasRef}
          width={ARENA_WIDTH}
          height={ARENA_HEIGHT}
          onMouseMove={handleMouseMove}
          onMouseDown={handleMouseDown}
          className="w-full max-w-[800px] h-auto aspect-[8/5] block"
        />
      </div>

      {/* On-Screen D-Pad and Fire Controls (For Mobile & Touch or Easy Playing) */}
      <div className="w-full max-w-xl mt-4 flex items-center justify-between px-2">
        {/* Directional D-Pad */}
        <div className="grid grid-cols-3 gap-1.5 w-36">
          <div />
          <button
            onMouseDown={() => handleVirtualDir('up', true)}
            onMouseUp={() => handleVirtualDir('up', false)}
            onTouchStart={() => handleVirtualDir('up', true)}
            onTouchEnd={() => handleVirtualDir('up', false)}
            className={`p-2.5 rounded-xl border flex items-center justify-center transition active:scale-95 ${
              activeKeys.up ? 'bg-cyan-500 text-black font-black' : 'bg-black/40 text-gray-300 border-white/10'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <div />

          <button
            onMouseDown={() => handleVirtualDir('left', true)}
            onMouseUp={() => handleVirtualDir('left', false)}
            onTouchStart={() => handleVirtualDir('left', true)}
            onTouchEnd={() => handleVirtualDir('left', false)}
            className={`p-2.5 rounded-xl border flex items-center justify-center transition active:scale-95 ${
              activeKeys.left ? 'bg-cyan-500 text-black font-black' : 'bg-black/40 text-gray-300 border-white/10'
            }`}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            onMouseDown={() => handleVirtualDir('down', true)}
            onMouseUp={() => handleVirtualDir('down', false)}
            onTouchStart={() => handleVirtualDir('down', true)}
            onTouchEnd={() => handleVirtualDir('down', false)}
            className={`p-2.5 rounded-xl border flex items-center justify-center transition active:scale-95 ${
              activeKeys.down ? 'bg-cyan-500 text-black font-black' : 'bg-black/40 text-gray-300 border-white/10'
            }`}
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            onMouseDown={() => handleVirtualDir('right', true)}
            onMouseUp={() => handleVirtualDir('right', false)}
            onTouchStart={() => handleVirtualDir('right', true)}
            onTouchEnd={() => handleVirtualDir('right', false)}
            className={`p-2.5 rounded-xl border flex items-center justify-center transition active:scale-95 ${
              activeKeys.right ? 'bg-cyan-500 text-black font-black' : 'bg-black/40 text-gray-300 border-white/10'
            }`}
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        {/* Center Guide */}
        <div className="hidden sm:block text-center text-xs text-gray-400">
          <div className="font-bold text-gray-300">🎮 Keyboard Controls:</div>
          <div><b>W A S D</b> or <b>Arrows</b> to Drive</div>
          <div><b>Mouse</b> to Aim • <b>Click / Space</b> to Fire</div>
        </div>

        {/* Big Fire Button */}
        <button
          onClick={handleVirtualFire}
          className="px-6 py-4 rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg flex items-center gap-2 transition hover:scale-105 active:scale-95 text-white"
          style={{
            background: 'linear-gradient(135deg, #ef4444, #dc2626)',
            boxShadow: '0 0 18px rgba(239, 68, 68, 0.45)'
          }}
        >
          <Zap className="w-5 h-5 fill-white" />
          <span>FIRE</span>
        </button>
      </div>
    </div>
  );
}
