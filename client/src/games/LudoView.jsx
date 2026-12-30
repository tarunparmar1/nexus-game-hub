// ============================================================================
// NEXUS LUDO — Responsive Traditional 15×15 Indian Ludo Board & UI
// Supports 2–4 Players (Online, Bots, & Full Mobile Landscape/Portrait Fit)
// ============================================================================

import React, { useState, useMemo } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { LogOut, Dices, Star, Shield, Crown, Bot, UserRound } from 'lucide-react';

// 52-cell clockwise outer track mapped to (row, col) on the 15x15 grid
const MAIN_PATH = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0]
];

const HOME_PATHS = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]]
};

const START_INDEX = { red: 0, green: 13, yellow: 26, blue: 39 };
const SAFE_CELLS = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

const YARD_SLOTS = {
  red: [[2, 2], [2, 3], [3, 2], [3, 3]],
  green: [[2, 11], [2, 12], [3, 11], [3, 12]],
  blue: [[11, 2], [11, 3], [12, 2], [12, 3]],
  yellow: [[11, 11], [11, 12], [12, 11], [12, 12]]
};

const COLOR_HEX = {
  red: '#ef4444',
  green: '#22c55e',
  yellow: '#eab308',
  blue: '#3b82f6'
};

function getTokenCoord(token) {
  if (token.status === 'HOME') {
    const slot = YARD_SLOTS[token.color]?.[token.id] || [0, 0];
    return slot;
  }
  if (token.status === 'FINISHED') {
    return [7, 7];
  }
  if (token.progress <= 50) {
    const gIdx = (START_INDEX[token.color] + token.progress) % 52;
    return MAIN_PATH[gIdx];
  }
  const hIdx = token.progress - 51;
  return HOME_PATHS[token.color]?.[hIdx] || [7, 7];
}

// Fast lookup maps for path cells
const PATH_LOOKUP = new Map();
MAIN_PATH.forEach(([r, c], idx) => PATH_LOOKUP.set(`${r}_${c}`, idx));

const HOME_LOOKUP = new Map();
Object.entries(HOME_PATHS).forEach(([color, arr]) => {
  arr.forEach(([r, c]) => HOME_LOOKUP.set(`${r}_${c}`, color));
});

const DICE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

function DiceFace({ value, rolling }) {
  const pips = value ? (DICE_PIPS[value] || []) : [];
  return (
    <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white border-2 border-slate-300 shadow-lg grid grid-cols-3 grid-rows-3 p-1.5 gap-0.5 ${rolling ? 'animate-spin' : ''}`}>
      {Array.from({ length: 9 }).map((_, i) => (
        <div key={i} className="flex items-center justify-center">
          {pips.includes(i) && (
            <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-slate-900" />
          )}
        </div>
      ))}
    </div>
  );
}

export default function LudoView() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme } = useTheme();
  const [rollingAnim, setRollingAnim] = useState(false);

  const players = gameState?.players || [];
  const currentPlayer = players.find(p => p.id === gameState?.currentPlayerId);
  const isMyTurn = gameState?.currentPlayerId === user?.id;
  const canRoll = isMyTurn && gameState?.phase === 'roll';
  const validMoves = gameState?.validMoves || [];

  const tokensByCell = useMemo(() => {
    const map = new Map();
    for (const p of players) {
      for (const t of p.tokens || []) {
        const [r, c] = getTokenCoord(t);
        const key = `${r}_${c}`;
        if (!map.has(key)) map.set(key, []);
        map.get(key).push({ ...t, ownerId: p.id });
      }
    }
    return map;
  }, [players]);

  const handleRoll = () => {
    if (!canRoll || !socket || !currentRoom?.code) return;
    sound.click();
    setRollingAnim(true);
    socket.emit('ludo_roll', { code: currentRoom.code });
    setTimeout(() => setRollingAnim(false), 320);
  };

  const handleTokenClick = (token) => {
    if (!isMyTurn || gameState?.phase !== 'move') return;
    if (token.ownerId !== user?.id) return;
    if (!validMoves.includes(token.id)) return;
    sound.chipDrop?.();
    socket.emit('ludo_move', { code: currentRoom.code, tokenId: token.id });
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#060913] px-2 sm:px-4 py-2 select-none">
      {/* Compact Header Bar */}
      <div
        className="w-full max-w-6xl mx-auto px-3 py-1.5 rounded-xl border-2 mb-2 flex items-center justify-between gap-2 shrink-0"
        style={{ backgroundColor: '#0b1020', borderColor: theme.border }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Dices className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-pixel text-[10px] sm:text-xs font-bold text-white truncate">
            LUDO ARENA
          </span>
        </div>

        <div className="text-[10px] sm:text-xs font-bold truncate">
          {gameState?.winnerId ? (
            <span className="text-amber-400">Winner Crowned!</span>
          ) : isMyTurn ? (
            <span className="animate-pulse text-emerald-400">
              {gameState?.phase === 'roll' ? 'YOUR TURN — ROLL DICE' : 'TAP A GLOWING TOKEN'}
            </span>
          ) : (
            <span style={{ color: COLOR_HEX[currentPlayer?.color] || '#94a3b8' }}>
              {currentPlayer?.username || 'Opponent'}&apos;s Turn
            </span>
          )}
        </div>

        <button
          onClick={() => { sound.click(); leaveRoom(currentRoom?.code); }}
          className="pixel-btn px-2.5 py-1 rounded-lg border-2 border-rose-500 bg-rose-600/85 text-white text-[10px] font-bold flex items-center gap-1 shrink-0 hover:bg-rose-500"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave</span>
        </button>
      </div>

      {/* Main Arena: Side Panels + Centered 15×15 Board */}
      <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto flex flex-col landscape:flex-row lg:flex-row items-center justify-center gap-2 sm:gap-4">
        {/* Player Cards Panel */}
        <div className="w-full landscape:w-[155px] lg:w-[210px] grid grid-cols-2 landscape:grid-cols-1 lg:grid-cols-1 gap-1.5 shrink-0">
          {players.map((p) => {
            const active = p.id === gameState?.currentPlayerId;
            const hex = COLOR_HEX[p.color] || '#00f0ff';
            return (
              <div
                key={p.id}
                className={`px-2.5 py-2 rounded-xl border-2 flex items-center justify-between gap-2 transition ${active ? 'scale-[1.02]' : 'opacity-75'}`}
                style={{
                  backgroundColor: '#0b1020',
                  borderColor: active ? hex : '#1e293b'
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${hex}28`, border: `1px solid ${hex}` }}
                  >
                    {p.isBot ? <Bot className="w-3.5 h-3.5" style={{ color: hex }} /> : <UserRound className="w-3.5 h-3.5" style={{ color: hex }} />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-white truncate">{p.username}</div>
                    <div className="text-[9px] font-mono text-slate-400">
                      {p.finishedCount}/4 Home
                    </div>
                  </div>
                </div>
                {gameState?.winnerId === p.id && <Crown className="w-4 h-4 text-amber-400 shrink-0" />}
              </div>
            );
          })}
        </div>

        {/* Traditional 15×15 Ludo Board */}
        <div
          className="aspect-square rounded-xl border-2 border-slate-700 bg-white overflow-hidden shadow-2xl grid grid-cols-15 grid-rows-15 shrink-0"
          style={{
            width: 'min(calc(100dvh - 150px), calc(100dvw - 24px), 520px)',
            height: 'min(calc(100dvh - 150px), calc(100dvw - 24px), 520px)',
            gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(15, minmax(0, 1fr))'
          }}
        >
          {Array.from({ length: 15 }).map((_, r) =>
            Array.from({ length: 15 }).map((__, c) => {
              const key = `${r}_${c}`;
              const pathIdx = PATH_LOOKUP.get(key);
              const homeColor = HOME_LOOKUP.get(key);
              const isSafe = pathIdx !== undefined && SAFE_CELLS.has(pathIdx);
              const cellTokens = tokensByCell.get(key) || [];

              // Determine cell background
              let bg = '#f8fafc';
              let border = '1px solid #cbd5e1';

              if (r < 6 && c < 6) {
                bg = (r >= 1 && r <= 4 && c >= 1 && c <= 4) ? '#ffffff' : COLOR_HEX.red;
                border = 'none';
              } else if (r < 6 && c > 8) {
                bg = (r >= 1 && r <= 4 && c >= 10 && c <= 13) ? '#ffffff' : COLOR_HEX.green;
                border = 'none';
              } else if (r > 8 && c < 6) {
                bg = (r >= 10 && r <= 13 && c >= 1 && c <= 4) ? '#ffffff' : COLOR_HEX.blue;
                border = 'none';
              } else if (r > 8 && c > 8) {
                bg = (r >= 10 && r <= 13 && c >= 10 && c <= 13) ? '#ffffff' : COLOR_HEX.yellow;
                border = 'none';
              } else if (r >= 6 && r <= 8 && c >= 6 && c <= 8) {
                bg = '#0f172a';
                border = 'none';
              } else if (homeColor) {
                bg = COLOR_HEX[homeColor];
              } else if (pathIdx === START_INDEX.red) {
                bg = '#fecaca';
              } else if (pathIdx === START_INDEX.green) {
                bg = '#bbf7d0';
              } else if (pathIdx === START_INDEX.yellow) {
                bg = '#fef08a';
              } else if (pathIdx === START_INDEX.blue) {
                bg = '#bfdbfe';
              }

              return (
                <div
                  key={key}
                  className="relative flex items-center justify-center"
                  style={{ backgroundColor: bg, border }}
                >
                  {isSafe && cellTokens.length === 0 && (
                    <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-600/70" />
                  )}

                  {r === 7 && c === 7 && cellTokens.length === 0 && (
                    <Crown className="w-3 h-3 sm:w-4 sm:h-4 text-amber-400" />
                  )}

                  {/* Render Tokens */}
                  {cellTokens.length > 0 && (
                    <div className="absolute inset-0 flex flex-wrap items-center justify-center p-0.5 z-10">
                      {cellTokens.map((t, ti) => {
                        const selectable = isMyTurn && gameState?.phase === 'move' && t.ownerId === user?.id && validMoves.includes(t.id);
                        return (
                          <button
                            key={`${t.ownerId}_${t.id}_${ti}`}
                            type="button"
                            onClick={() => handleTokenClick(t)}
                            disabled={!selectable}
                            aria-label={`${t.color} token ${t.id + 1}`}
                            className={`rounded-full border-2 border-white shadow-md transition-transform ${
                              cellTokens.length > 1 ? 'w-3 h-3 sm:w-3.5 sm:h-3.5' : 'w-4/5 h-4/5'
                            } ${selectable ? 'ring-2 ring-amber-300 animate-bounce cursor-pointer scale-110' : 'cursor-default'}`}
                            style={{ backgroundColor: COLOR_HEX[t.color] }}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Dice Control Panel */}
        <div
          className="w-full landscape:w-[140px] lg:w-[170px] p-3 rounded-2xl border-2 flex flex-row landscape:flex-col lg:flex-col items-center justify-center gap-3 shrink-0"
          style={{ backgroundColor: '#0b1020', borderColor: theme.border }}
        >
          <DiceFace value={gameState?.diceValue} rolling={rollingAnim} />
          <button
            type="button"
            onClick={handleRoll}
            disabled={!canRoll}
            className="pixel-btn px-4 py-2.5 rounded-xl font-pixel text-[11px] font-bold uppercase tracking-wider text-slate-950 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: canRoll
                ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`
                : '#334155',
              color: canRoll ? '#060913' : '#94a3b8'
            }}
          >
            {canRoll ? 'Roll Dice' : 'Wait'}
          </button>
          <div className="hidden landscape:flex lg:flex items-center gap-1 text-[10px] text-slate-400">
            <Shield className="w-3 h-3 text-emerald-400" />
            <span>3×6 forfeits</span>
          </div>
        </div>
      </div>
    </div>
  );
}
