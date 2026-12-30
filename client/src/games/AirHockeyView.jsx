// ============================================================================
// NEXUS AIR HOCKEY ARENA — Futuristic 2–4 Player 2D HTML5 Canvas Game
// Supports Desktop (WASD / Arrows / Drag) & Mobile Landscape Touch Dragging
// ============================================================================

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { LogOut, Volume2, VolumeX, Disc3 } from 'lucide-react';

const ARENA_SIZE = 640;
const PUCK_RADIUS = 15;
const PADDLE_RADIUS = 28;
const GOAL_HALF_WIDTH = 105;

function formatClock(sec = 0) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function AirHockeyView() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme } = useTheme();

  const canvasRef = useRef(null);
  const stateRef = useRef(gameState);
  const trailRef = useRef([]);
  const sparksRef = useRef([]);
  const inputRef = useRef({ dx: 0, dy: 0, targetX: null, targetY: null });
  const keysRef = useRef(new Set());
  const dragActiveRef = useRef(false);
  const [muted, setMuted] = useState(() => sound.isMuted());

  stateRef.current = gameState;

  // Trigger audio & lightweight sparks on hit/goal events
  useEffect(() => {
    if (!gameState?.events?.length) return;
    for (const ev of gameState.events) {
      if (ev.type === 'hit') {
        sound.hit?.();
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 2 + Math.random() * 4;
          sparksRef.current.push({
            x: ev.x,
            y: ev.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            life: 1,
            color: ev.color || '#00f0ff'
          });
        }
      } else if (ev.type === 'goal') {
        sound.goalWin?.();
      }
    }
  }, [gameState?.events]);

  const emitInput = useCallback(() => {
    if (!socket || !currentRoom?.code) return;
    socket.emit('ah_input', { code: currentRoom.code, input: inputRef.current });
  }, [socket, currentRoom?.code]);

  // Keyboard Controls (WASD / Arrows / IJKL / TFGH all map cleanly to your local paddle)
  useEffect(() => {
    const updateKeys = () => {
      const k = keysRef.current;
      let dx = 0;
      let dy = 0;
      if (k.has('a') || k.has('arrowleft') || k.has('j') || k.has('f')) dx -= 1;
      if (k.has('d') || k.has('arrowright') || k.has('l') || k.has('h')) dx += 1;
      if (k.has('w') || k.has('arrowup') || k.has('i') || k.has('t')) dy -= 1;
      if (k.has('s') || k.has('arrowdown') || k.has('k') || k.has('g')) dy += 1;
      inputRef.current.dx = dx;
      inputRef.current.dy = dy;
      if (dx !== 0 || dy !== 0) {
        inputRef.current.targetX = null;
        inputRef.current.targetY = null;
      }
    };

    const down = (e) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
      keysRef.current.add(key);
      updateKeys();
    };
    const up = (e) => {
      keysRef.current.delete(e.key.toLowerCase());
      updateKeys();
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    const id = setInterval(emitInput, 45);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      clearInterval(id);
    };
  }, [emitInput]);

  // Pointer Events for Direct Touch / Mouse Dragging on Canvas
  const mapClientToArena = (clientX, clientY) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = ((clientX - rect.left) / rect.width) * ARENA_SIZE;
    const y = ((clientY - rect.top) / rect.height) * ARENA_SIZE;
    return { x, y };
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    dragActiveRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pos = mapClientToArena(e.clientX, e.clientY);
    if (pos) {
      inputRef.current.targetX = pos.x;
      inputRef.current.targetY = pos.y;
      emitInput();
    }
  };

  const handlePointerMove = (e) => {
    if (!dragActiveRef.current) return;
    e.preventDefault();
    const pos = mapClientToArena(e.clientX, e.clientY);
    if (pos) {
      inputRef.current.targetX = pos.x;
      inputRef.current.targetY = pos.y;
    }
  };

  const handlePointerUp = () => {
    dragActiveRef.current = false;
    inputRef.current.targetX = null;
    inputRef.current.targetY = null;
    emitInput();
  };

  // Dedicated requestAnimationFrame 2D Canvas Render Loop (Zero React re-renders per frame)
  useEffect(() => {
    let rafId = null;
    let running = true;

    const render = () => {
      if (!running) return;
      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const st = stateRef.current;
      if (!canvas || !ctx) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const S = ARENA_SIZE;
      const mid = S / 2;
      const r = 34;

      // Clear background
      ctx.fillStyle = '#070b17';
      ctx.fillRect(0, 0, S, S);

      // Arena surface rounded rect
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(8, 8, S - 16, S - 16, r);
      ctx.fillStyle = '#0c1326';
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#1e3a5f';
      ctx.stroke();
      ctx.restore();

      // Subtle arena grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.lineWidth = 1;
      for (let i = 64; i < S; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 12);
        ctx.lineTo(i, S - 12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(12, i);
        ctx.lineTo(S - 12, i);
        ctx.stroke();
      }

      // Center markings & face-off circle
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(12, mid);
      ctx.lineTo(S - 12, mid);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mid, 12);
      ctx.lineTo(mid, S - 12);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(mid, mid, 72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(mid, mid, 12, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 240, 255, 0.35)';
      ctx.fill();

      // Active Goals (only for occupied player sides)
      const paddles = st?.paddles || [];
      for (const pad of paddles) {
        ctx.save();
        ctx.lineWidth = 10;
        ctx.strokeStyle = pad.color;
        ctx.beginPath();
        if (pad.side === 'top') {
          ctx.moveTo(mid - GOAL_HALF_WIDTH, 10);
          ctx.lineTo(mid + GOAL_HALF_WIDTH, 10);
        } else if (pad.side === 'bottom') {
          ctx.moveTo(mid - GOAL_HALF_WIDTH, S - 10);
          ctx.lineTo(mid + GOAL_HALF_WIDTH, S - 10);
        } else if (pad.side === 'left') {
          ctx.moveTo(10, mid - GOAL_HALF_WIDTH);
          ctx.lineTo(10, mid + GOAL_HALF_WIDTH);
        } else if (pad.side === 'right') {
          ctx.moveTo(S - 10, mid - GOAL_HALF_WIDTH);
          ctx.lineTo(S - 10, mid + GOAL_HALF_WIDTH);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Puck trail
      const puck = st?.puck;
      if (puck) {
        trailRef.current.push({ x: puck.x, y: puck.y });
        if (trailRef.current.length > 10) trailRef.current.shift();

        for (let i = 0; i < trailRef.current.length - 1; i++) {
          const pt = trailRef.current[i];
          const alpha = (i + 1) / trailRef.current.length;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, PUCK_RADIUS * alpha * 0.85, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(0, 240, 255, ${alpha * 0.25})`;
          ctx.fill();
        }
      }

      // Collision Sparks
      const nextSparks = [];
      for (const sp of sparksRef.current) {
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.life -= 0.06;
        if (sp.life > 0) {
          ctx.fillStyle = sp.color;
          ctx.globalAlpha = sp.life;
          ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
          nextSparks.push(sp);
        }
      }
      ctx.globalAlpha = 1;
      sparksRef.current = nextSparks;

      // Draw Paddles
      for (const pad of paddles) {
        // Subtle shadow
        ctx.beginPath();
        ctx.arc(pad.x + 2, pad.y + 4, PADDLE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fill();

        // Outer neon ring
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, PADDLE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = pad.color;
        ctx.stroke();

        // Inner handle cap
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, PADDLE_RADIUS * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = pad.color;
        ctx.fill();

        // Highlight own paddle
        if (pad.id === user?.id) {
          ctx.beginPath();
          ctx.arc(pad.x, pad.y, PADDLE_RADIUS + 5, 0, Math.PI * 2);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = 'rgba(255,255,255,0.65)';
          ctx.stroke();
        }
      }

      // Draw Puck
      if (puck) {
        ctx.beginPath();
        ctx.arc(puck.x + 2, puck.y + 3, PUCK_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(puck.x, puck.y, PUCK_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#00f0ff';
        ctx.stroke();
      }

      // Countdown / Goal Overlay inside canvas
      if (st?.phase === 'countdown') {
        ctx.fillStyle = 'rgba(6, 9, 19, 0.55)';
        ctx.fillRect(0, 0, S, S);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 92px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(Math.ceil(st.phaseTimer || 1)), mid, mid);
      } else if (st?.phase === 'goal') {
        ctx.fillStyle = 'rgba(6, 9, 19, 0.5)';
        ctx.fillRect(0, mid - 55, S, 110);
        ctx.fillStyle = '#00f0ff';
        ctx.font = 'bold 54px "Chakra Petch", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GOAL!', mid, mid);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [user?.id]);

  const paddles = gameState?.paddles || [];

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#060913] px-2 sm:px-4 py-2 select-none touch-none">
      {/* Compact Top Bar: Brand, Timer, Live Scores, Sound & Leave */}
      <div
        className="w-full max-w-5xl mx-auto px-3 py-1.5 rounded-xl border-2 mb-2 flex items-center justify-between gap-2 shrink-0"
        style={{ backgroundColor: '#0b1020', borderColor: theme.border }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Disc3 className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="font-pixel text-[10px] sm:text-xs font-bold text-white truncate">
            AIR HOCKEY
          </span>
        </div>

        {/* Timer + Team or Individual Score Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="px-2 py-0.5 rounded bg-black/60 border border-white/15 font-mono text-xs font-black text-white shrink-0">
            {formatClock(gameState?.timeRemaining)}
          </span>
          {gameState?.gameMode === 'team' && gameState?.teamScore ? (
            <>
              <div className="px-2.5 py-0.5 rounded border border-cyan-400 bg-cyan-500/20 text-[11px] font-black text-cyan-200 font-mono shrink-0">
                BLUE {gameState.teamScore.blue}
              </div>
              <span className="text-[10px] text-slate-400 font-bold">VS</span>
              <div className="px-2.5 py-0.5 rounded border border-orange-400 bg-orange-500/20 text-[11px] font-black text-orange-200 font-mono shrink-0">
                {gameState.teamScore.orange} ORANGE
              </div>
            </>
          ) : (
            paddles.map((p) => (
              <div
                key={p.id}
                className="px-2 py-0.5 rounded border text-[10px] font-bold flex items-center gap-1.5 shrink-0"
                style={{
                  borderColor: p.color,
                  backgroundColor: `${p.color}20`,
                  color: '#fff'
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="hidden sm:inline truncate max-w-[68px]">{p.username}</span>
                <span className="font-mono font-black">{p.score}</span>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMuted(sound.toggleMute())}
            aria-label="Toggle sound"
            className="p-1.5 rounded-lg border border-white/15 bg-black/50 text-slate-200 hover:bg-white/10"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
          </button>
          <button
            type="button"
            onClick={() => { sound.click(); leaveRoom(currentRoom?.code); }}
            className="pixel-btn px-2.5 py-1 rounded-lg border-2 border-rose-500 bg-rose-600/85 text-white text-[10px] font-bold flex items-center gap-1 hover:bg-rose-500"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>
        </div>
      </div>

      {/* Centered Responsive Square Arena */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={ARENA_SIZE}
          height={ARENA_SIZE}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="aspect-square max-w-full max-h-full rounded-2xl shadow-2xl cursor-pointer touch-none"
          style={{
            width: 'min(calc(100dvh - 76px), calc(100dvw - 24px), 640px)',
            height: 'min(calc(100dvh - 76px), calc(100dvw - 24px), 640px)'
          }}
        />
      </div>
    </div>
  );
}
