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
    <div className="max-w-5xl mx-auto p-4 sm:p-6 flex flex-col items-center">
      {/* Header */}
      <div 
        className="w-full p-4 rounded-2xl border mb-4 flex items-center justify-between shadow-lg"
        style={{ backgroundColor: `${theme.bgCard}dd`, borderColor: theme.border }}
      >
        <div className="flex items-center gap-3">
          <Zap className="w-6 h-6 text-emerald-400 animate-pulse" />
          <div>
            <h2 className="text-lg font-black font-['Chakra_Petch']">CYBER SNAKE: ARENA DUEL</h2>
            <p className="text-xs text-gray-400">WASD or Arrow Keys • Eat orbs to grow • Cut off your rival to 3 rounds!</p>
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

      {/* Scoreboard */}
      <div 
        className="w-full max-w-4xl p-3 rounded-2xl border mb-4 flex items-center justify-around font-['Chakra_Petch']"
        style={{ backgroundColor: `${theme.bgSecondary}90`, borderColor: theme.border }}
      >
        <div className="flex items-center gap-3">
          <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: sTheme.p1.head }} />
          <div>
            <div className="text-xs text-gray-400 font-bold uppercase">Player 1</div>
            <div className="text-xl font-black text-white">{p1Score} / 3 Rounds</div>
          </div>
        </div>

        <div className="text-center">
          <div className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">First to 3 Wins</div>
          <div className="text-2xl font-black text-yellow-400 font-mono">VS</div>
        </div>

        <div className="flex items-center gap-3 text-right">
          <div>
            <div className="text-xs text-gray-400 font-bold uppercase">
              {gameState?.isBot ? 'NexusBot AI' : 'Player 2'}
            </div>
            <div className="text-xl font-black text-white">{p2Score} / 3 Rounds</div>
          </div>
          <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: gameState?.isBot ? sTheme.bot.head : sTheme.p2.head }} />
        </div>
      </div>

      {/* 2D Canvas */}
      <div 
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="rounded-3xl border-2 shadow-2xl overflow-hidden relative max-w-full touch-none"
        style={{ borderColor: theme.border }}
      >
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          className="w-full max-w-[800px] h-auto aspect-[4/3] block"
        />
      </div>

      {/* Mobile Touch D-Pad */}
      <div className="md:hidden mt-4 grid grid-cols-3 gap-2 w-44 mx-auto select-none touch-none">
        <div />
        <button
          onTouchStart={() => sendDirection({ x: 0, y: -1 })}
          onClick={() => sendDirection({ x: 0, y: -1 })}
          className="h-12 rounded-xl border bg-black/50 text-lg font-black text-white active:scale-95"
          style={{ borderColor: theme.border }}
        >▲</button>
        <div />
        <button
          onTouchStart={() => sendDirection({ x: -1, y: 0 })}
          onClick={() => sendDirection({ x: -1, y: 0 })}
          className="h-12 rounded-xl border bg-black/50 text-lg font-black text-white active:scale-95"
          style={{ borderColor: theme.border }}
        >◀</button>
        <button
          onTouchStart={() => sendDirection({ x: 0, y: 1 })}
          onClick={() => sendDirection({ x: 0, y: 1 })}
          className="h-12 rounded-xl border bg-black/50 text-lg font-black text-white active:scale-95"
          style={{ borderColor: theme.border }}
        >▼</button>
        <button
          onTouchStart={() => sendDirection({ x: 1, y: 0 })}
          onClick={() => sendDirection({ x: 1, y: 0 })}
          className="h-12 rounded-xl border bg-black/50 text-lg font-black text-white active:scale-95"
          style={{ borderColor: theme.border }}
        >▶</button>
      </div>

      {/* Instructions */}
      <div className="mt-3 text-center text-xs text-gray-400 flex flex-wrap items-center justify-center gap-4">
        <span>🕹️ <b>Controls:</b> WASD / Arrows / Swipe</span>
        <span>⚡ <b>Rule:</b> Avoid arena walls and opponent body segments!</span>
      </div>
    </div>
  );
}

