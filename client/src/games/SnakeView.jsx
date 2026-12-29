import React, { useRef, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { LogOut, Zap, Trophy, Bot } from 'lucide-react';

export const GRID_COLS = 32;
export const GRID_ROWS = 24;

export default function SnakeView() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme, gameThemes } = useTheme();

  const canvasRef = useRef(null);
  const prevFoodRef = useRef(null);
  const prevPausedRef = useRef(false);
  const touchStartRef = useRef(null);

  const sendDirection = (dir) => {
    if (socket && currentRoom && dir) {
      socket.emit('snake_direction', { code: currentRoom.code, dir });
    }
  };

  const handleTouchStart = (e) => {
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.hypot(dx, dy) < 20) return;
    if (Math.abs(dx) > Math.abs(dy)) {
      sendDirection(dx > 0 ? { x: 1, y: 0 } : { x: -1, y: 0 });
    } else {
      sendDirection(dy > 0 ? { x: 0, y: 1 } : { x: 0, y: -1 });
    }
  };

  const playerNum = currentRoom?.players[0]?.id === user?.id ? 1 : 2;
  const sTheme = gameThemes.snake || {
    canvasBg: '#090b14',
    gridLines: '#121626',
    p1: { head: '#00f0ff', body: '#0284c7' },
    p2: { head: '#ff007f', body: '#be185d' },
    bot: { head: '#a855f7', body: '#7e22ce' },
    food: { normal: '#00ff88', bonus: '#ffea00' }
  };

  useEffect(() => {
    if (gameState?.food) {
      if (prevFoodRef.current && (prevFoodRef.current.x !== gameState.food.x || prevFoodRef.current.y !== gameState.food.y)) {
        sound.snakeEat();
      }
      prevFoodRef.current = gameState.food;
    }
    if (gameState?.isPaused && !prevPausedRef.current) {
      sound.crash();
    }
    prevPausedRef.current = Boolean(gameState?.isPaused);
  }, [gameState]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      const k = e.key.toLowerCase();
      let dir = null;

      if (k === 'w' || k === 'arrowup') dir = { x: 0, y: -1 };
      else if (k === 's' || k === 'arrowdown') dir = { x: 0, y: 1 };
      else if (k === 'a' || k === 'arrowleft') dir = { x: -1, y: 0 };
      else if (k === 'd' || k === 'arrowright') dir = { x: 1, y: 0 };

      if (dir && socket && currentRoom) {
        socket.emit('snake_direction', { code: currentRoom.code, dir });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [socket, currentRoom]);

  // Canvas render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !gameState) return;
    const ctx = canvas.getContext('2d');

    const cellW = canvas.width / GRID_COLS;
    const cellH = canvas.height / GRID_ROWS;

    // Clear background
    ctx.fillStyle = sTheme.canvasBg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Grid lines
    ctx.strokeStyle = sTheme.gridLines;
    ctx.lineWidth = 0.5;
    for (let c = 0; c <= GRID_COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cellW, 0);
      ctx.lineTo(c * cellW, canvas.height);
      ctx.stroke();
    }
    for (let r = 0; r <= GRID_ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * cellH);
      ctx.lineTo(canvas.width, r * cellH);
      ctx.stroke();
    }

    // Draw Food Orb
    if (gameState.food) {
      const isBonus = gameState.food.type === 'bonus';
      const fColor = isBonus ? sTheme.food.bonus : sTheme.food.normal;

      ctx.fillStyle = fColor;
      ctx.shadowColor = fColor;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(
        gameState.food.x * cellW + cellW / 2,
        gameState.food.y * cellH + cellH / 2,
        cellW / 2.5,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Helper to draw snake
    const drawSnake = (segments, headColor, bodyColor, isP1) => {
      if (!segments || segments.length === 0) return;

      segments.forEach((seg, idx) => {
        const isHead = idx === 0;
        ctx.fillStyle = isHead ? headColor : bodyColor;

        if (isHead) {
          ctx.shadowColor = headColor;
          ctx.shadowBlur = 10;
        }

        ctx.beginPath();
        ctx.roundRect(
          seg.x * cellW + 1,
          seg.y * cellH + 1,
          cellW - 2,
          cellH - 2,
          isHead ? 5 : 3
        );
        ctx.fill();
        ctx.shadowBlur = 0;

        // Draw eyes on head
        if (isHead) {
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.arc(seg.x * cellW + cellW / 2, seg.y * cellH + cellH / 2, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    };

    // Draw Snake 1 (P1)
    drawSnake(gameState.snake1, sTheme.p1.head, sTheme.p1.body, true);

    // Draw Snake 2 (P2 or Bot)
    const p2Head = gameState.isBot ? sTheme.bot.head : sTheme.p2.head;
    const p2Body = gameState.isBot ? sTheme.bot.body : sTheme.p2.body;
    drawSnake(gameState.snake2, p2Head, p2Body, false);

    // Round Paused / Crash Banner
    if (gameState.isPaused && gameState.roundWinner) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.fillRect(0, canvas.height / 2 - 35, canvas.width, 70);

      ctx.font = 'bold 20px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (gameState.roundWinner === 'draw') {
        ctx.fillStyle = '#ffea00';
        ctx.fillText('HEAD-ON COLLISION! ROUND DRAW', canvas.width / 2, canvas.height / 2);
      } else {
        const winnerName = gameState.roundWinner === 1 ? 'Player 1' : (gameState.isBot ? 'Bot' : 'Player 2');
        ctx.fillStyle = gameState.roundWinner === 1 ? sTheme.p1.head : p2Head;
        ctx.fillText(`${winnerName.toUpperCase()} TAKES THE ROUND!`, canvas.width / 2, canvas.height / 2);
      }
    }
  }, [gameState, sTheme]);

  const p1Score = gameState?.roundScores?.[1] || 0;
  const p2Score = gameState?.roundScores?.[2] || 0;

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#060913] px-2 sm:px-4 py-2 select-none touch-none">
      {/* Compact Single-Row Top Bar with Scoreboard & Leave Button */}
      <div
        className="w-full max-w-6xl mx-auto px-3 py-1.5 rounded-xl border-2 mb-2 flex items-center justify-between gap-2 shrink-0"
        style={{ backgroundColor: '#0b1020', borderColor: theme.border }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Zap className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-pixel text-[10px] sm:text-xs font-bold text-white truncate">
            SNAKE DUEL
          </span>
        </div>

        {/* Live Score Pill */}
        <div className="flex items-center gap-2 sm:gap-3 font-mono text-xs sm:text-sm font-black shrink-0">
          <span className="flex items-center gap-1" style={{ color: sTheme.p1.head }}>
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: sTheme.p1.head }} />
            P1 {p1Score}
          </span>
          <span className="text-amber-400 text-[10px]">FIRST TO 3</span>
          <span className="flex items-center gap-1" style={{ color: gameState?.isBot ? sTheme.bot.head : sTheme.p2.head }}>
            {p2Score} {gameState?.isBot ? 'BOT' : 'P2'}
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: gameState?.isBot ? sTheme.bot.head : sTheme.p2.head }} />
          </span>
        </div>

        <button
          onClick={() => { sound.click(); leaveRoom(currentRoom.code); }}
          className="pixel-btn px-2.5 py-1 rounded-lg border-2 border-rose-500 bg-rose-600/85 text-white text-[10px] font-bold flex items-center gap-1 shrink-0 hover:bg-rose-500"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave</span>
        </button>
      </div>

      {/* Main Horizontal Arena Area: D-Pad + Centered Board + D-Pad */}
      <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto flex items-center justify-center gap-2 sm:gap-4">
        {/* Left Thumb Mobile D-Pad */}
        <div className="lg:hidden grid grid-cols-3 gap-1.5 w-[132px] shrink-0">
          <div />
          <button
            type="button"
            onPointerDown={(e) => { e.preventDefault(); sendDirection({ x: 0, y: -1 }); }}
            className="h-11 rounded-lg border-2 border-cyan-400/60 bg-slate-900/90 text-base font-black text-cyan-200 active:scale-90 active:bg-cyan-500/30"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            onPointerDown={(e) => { e.preventDefault(); sendDirection({ x: -1, y: 0 }); }}
            className="h-11 rounded-lg border-2 border-cyan-400/60 bg-slate-900/90 text-base font-black text-cyan-200 active:scale-90 active:bg-cyan-500/30"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={(e) => { e.preventDefault(); sendDirection({ x: 0, y: 1 }); }}
            className="h-11 rounded-lg border-2 border-cyan-400/60 bg-slate-900/90 text-base font-black text-cyan-200 active:scale-90 active:bg-cyan-500/30"
          >
            ▼
          </button>
          <button
            type="button"
            onPointerDown={(e) => { e.preventDefault(); sendDirection({ x: 1, y: 0 }); }}
            className="h-11 rounded-lg border-2 border-cyan-400/60 bg-slate-900/90 text-base font-black text-cyan-200 active:scale-90 active:bg-cyan-500/30"
          >
            ▶
          </button>
        </div>

        {/* Responsive 4:3 Snake Board constrained to viewport height so full board always fits */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="h-full max-h-full aspect-[4/3] max-w-full rounded-2xl border-2 shadow-2xl overflow-hidden relative flex items-center justify-center bg-black"
          style={{ borderColor: theme.border }}
        >
          <canvas
            ref={canvasRef}
            width={800}
            height={600}
            className="w-full h-full object-contain block"
          />
        </div>

        {/* Right Thumb Secondary Touch D-Pad */}
        <div className="lg:hidden hidden sm:grid grid-cols-3 gap-1.5 w-[132px] shrink-0">
          <div />
          <button
            type="button"
            onPointerDown={(e) => { e.preventDefault(); sendDirection({ x: 0, y: -1 }); }}
            className="h-11 rounded-lg border-2 border-purple-400/60 bg-slate-900/90 text-base font-black text-purple-200 active:scale-90 active:bg-purple-500/30"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            onPointerDown={(e) => { e.preventDefault(); sendDirection({ x: -1, y: 0 }); }}
            className="h-11 rounded-lg border-2 border-purple-400/60 bg-slate-900/90 text-base font-black text-purple-200 active:scale-90 active:bg-purple-500/30"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={(e) => { e.preventDefault(); sendDirection({ x: 0, y: 1 }); }}
            className="h-11 rounded-lg border-2 border-purple-400/60 bg-slate-900/90 text-base font-black text-purple-200 active:scale-90 active:bg-purple-500/30"
          >
            ▼
          </button>
          <button
            type="button"
            onPointerDown={(e) => { e.preventDefault(); sendDirection({ x: 1, y: 0 }); }}
            className="h-11 rounded-lg border-2 border-purple-400/60 bg-slate-900/90 text-base font-black text-purple-200 active:scale-90 active:bg-purple-500/30"
          >
            ▶
          </button>
        </div>
      </div>

      {/* Desktop Hint Only */}
      <div className="hidden lg:flex mt-2 text-center text-[11px] text-gray-400 items-center justify-center gap-4 shrink-0">
        <span><b>Controls:</b> WASD / Arrows / Swipe</span>
        <span><b>Rule:</b> Avoid arena walls and opponent body segments!</span>
      </div>
    </div>
  );
}

