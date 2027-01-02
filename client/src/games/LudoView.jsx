// ============================================================================
// NEXUS LUDO — Responsive Traditional 15×15 Indian Ludo Board & UI
// Features:
//  - Exact final home registration (progress 56 enters center immediately)
//  - Smooth cell-by-cell clockwise token movement animation
//  - Impact capture effect & return-to-home animation
//  - Realistic tumbling dice animation with roll/land SFX
//  - Victory confetti overlay & Play Again / Return to Lobby
// ============================================================================

import React, { useState, useMemo, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { LogOut, Dices, Star, Shield, Crown, Bot, UserRound, Check } from 'lucide-react';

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

// 5 colored home-stretch cells (progress 51..55). Progress 56 = center FINISHED!
const HOME_PATHS = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]]
};

// Center finishing coordinates inside the black 3x3 home area
const CENTER_SLOTS = {
  red: [7, 6],
  green: [6, 7],
  yellow: [7, 8],
  blue: [8, 7]
};

const MAX_PROGRESS = 56;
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
  if (token.status === 'HOME' || token.progress < 0) {
    return YARD_SLOTS[token.color]?.[token.id] || [0, 0];
  }
  if (token.status === 'FINISHED' || token.progress >= MAX_PROGRESS) {
    return CENTER_SLOTS[token.color] || [7, 7];
  }
  if (token.progress <= 50) {
    const gIdx = (START_INDEX[token.color] + token.progress) % 52;
    return MAIN_PATH[gIdx];
  }
  const hIdx = token.progress - 51;
  return HOME_PATHS[token.color]?.[hIdx] || CENTER_SLOTS[token.color] || [7, 7];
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

const FACE_ROTATIONS = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(0deg) rotateY(-90deg)',
  3: 'rotateX(-90deg) rotateY(0deg)',
  4: 'rotateX(90deg) rotateY(0deg)',
  5: 'rotateX(0deg) rotateY(90deg)',
  6: 'rotateX(0deg) rotateY(180deg)'
};

function DiceFace({ value, rolling, landed }) {
  const faceNum = value && value >= 1 && value <= 6 ? value : 1;
  const renderPips = (n) => {
    const pips = DICE_PIPS[n] || [];
    return (
      <div className="w-full h-full grid grid-cols-3 grid-rows-3 p-1.5 gap-0.5">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="flex items-center justify-center">
            {pips.includes(i) && (
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-slate-900 shadow-inner" />
            )}
          </div>
        ))}
      </div>
    );
  };

  const size = 56;
  const half = size / 2;
  const faceBase =
    'absolute inset-0 rounded-xl bg-gradient-to-br from-white to-slate-200 border-2 border-slate-300 shadow-inner flex items-center justify-center backface-hidden';

  return (
    <div style={{ width: size, height: size, perspective: 420 }}>
      <div
        className="w-full h-full relative"
        style={{
          transformStyle: 'preserve-3d',
          transition: rolling ? 'transform 0.14s linear' : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
          transform: rolling
            ? `rotateX(${faceNum * 135 + 180}deg) rotateY(${faceNum * 95 + 240}deg) scale(1.12)`
            : `${FACE_ROTATIONS[faceNum]} scale(${landed ? 1.06 : 1})`
        }}
      >
        <div className={faceBase} style={{ transform: `translateZ(${half}px)` }}>{renderPips(1)}</div>
        <div className={faceBase} style={{ transform: `rotateY(90deg) translateZ(${half}px)` }}>{renderPips(2)}</div>
        <div className={faceBase} style={{ transform: `rotateX(90deg) translateZ(${half}px)` }}>{renderPips(3)}</div>
        <div className={faceBase} style={{ transform: `rotateX(-90deg) translateZ(${half}px)` }}>{renderPips(4)}</div>
        <div className={faceBase} style={{ transform: `rotateY(-90deg) translateZ(${half}px)` }}>{renderPips(5)}</div>
        <div className={faceBase} style={{ transform: `rotateY(180deg) translateZ(${half}px)` }}>{renderPips(6)}</div>
      </div>
    </div>
  );
}

export default function LudoView() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme } = useTheme();

  const [rollingAnim, setRollingAnim] = useState(false);
  const [displayDice, setDisplayDice] = useState(null);
  const [diceLanded, setDiceLanded] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [movingTokenKey, setMovingTokenKey] = useState(null);
  const [impactCell, setImpactCell] = useState(null);
  // Visual progress override map: key `${ownerId}_${tokenId}` -> { progress, status }
  const [animOverrides, setAnimOverrides] = useState({});

  const prevPlayersRef = useRef(null);
  const lastEventTsRef = useRef(0);
  const timersRef = useRef([]);
  const winnerCelebratedRef = useRef(false);

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  // Animate dice rolls, step-by-step token moves, captures, and wins from server events
  useEffect(() => {
    const ev = gameState?.lastEvent;
    const players = gameState?.players || [];

    if (ev && ev.ts && ev.ts !== lastEventTsRef.current) {
      lastEventTsRef.current = ev.ts;

      // Dice roll animation
      if (ev.type === 'rolled' || ev.type === 'no_moves' || ev.type === 'three_sixes') {
        sound.diceRoll?.();
        setRollingAnim(true);
        setDiceLanded(false);
        const target = ev.dice || gameState?.diceValue || 1;
        let ticks = 0;
        const cycle = () => {
          ticks += 1;
          if (ticks < 5) {
            setDisplayDice(((ticks * 2 + Math.floor(Math.random() * 5)) % 6) + 1);
            const t = setTimeout(cycle, 55);
            timersRef.current.push(t);
          } else {
            setDisplayDice(target);
            setRollingAnim(false);
            setDiceLanded(true);
            sound.diceLand?.();
            const t2 = setTimeout(() => setDiceLanded(false), 180);
            timersRef.current.push(t2);
          }
        };
        cycle();
      }

      // Step-by-step movement / capture / home animation
      if ((ev.type === 'move' || ev.type === 'capture' || ev.type === 'home') && prevPlayersRef.current) {
        const prevOwner = prevPlayersRef.current.find((p) => p.id === ev.playerId);
        const nextOwner = players.find((p) => p.id === ev.playerId);
        const prevTok = prevOwner?.tokens?.find((t) => t.id === ev.tokenId);
        const nextTok = nextOwner?.tokens?.find((t) => t.id === ev.tokenId);

        if (prevTok && nextTok) {
          const tokenKey = `${ev.playerId}_${ev.tokenId}`;
          const startProg = prevTok.progress;
          const endProg = nextTok.progress;

          if (startProg !== endProg) {
            setIsAnimating(true);
            setMovingTokenKey(tokenKey);

            // Build cell-by-cell step list
            const steps = [];
            if (startProg === -1 && endProg === 0) {
              steps.push(0);
            } else {
              for (let p = startProg + 1; p <= endProg; p++) {
                steps.push(p);
              }
            }

            // Hold captured victim at its old position until attacker arrives
            let victimKey = null;
            let victimOldProg = null;
            if (ev.type === 'capture' && ev.captured) {
              victimKey = `${ev.captured.victimId}_${ev.captured.tokenId}`;
              const prevVictimOwner = prevPlayersRef.current.find((p) => p.id === ev.captured.victimId);
              const prevVictimTok = prevVictimOwner?.tokens?.find((t) => t.id === ev.captured.tokenId);
              if (prevVictimTok) victimOldProg = prevVictimTok.progress;
            }

            const stepDelay = 110;
            steps.forEach((prog, idx) => {
              const tid = setTimeout(() => {
                sound.ludoStep?.();
                setAnimOverrides((prev) => {
                  const next = {
                    ...prev,
                    [tokenKey]: {
                      progress: prog,
                      status: prog >= MAX_PROGRESS ? 'FINISHED' : 'ACTIVE'
                    }
                  };
                  if (victimKey && victimOldProg !== null && idx < steps.length - 1) {
                    next[victimKey] = { progress: victimOldProg, status: 'ACTIVE' };
                  }
                  return next;
                });

                // Final arrival effects
                if (idx === steps.length - 1) {
                  if (ev.type === 'capture' && ev.captured) {
                    const [ir, ic] = getTokenCoord({ color: nextOwner.color, id: nextTok.id, progress: endProg, status: 'ACTIVE' });
                    setImpactCell(`${ir}_${ic}`);
                    sound.ludoCapture?.();
                    const tCap = setTimeout(() => {
                      setImpactCell(null);
                      setAnimOverrides({});
                      setMovingTokenKey(null);
                      setIsAnimating(false);
                    }, 340);
                    timersRef.current.push(tCap);
                  } else if (ev.type === 'home') {
                    sound.ludoHome?.();
                    const tHome = setTimeout(() => {
                      setAnimOverrides({});
                      setMovingTokenKey(null);
                      setIsAnimating(false);
                    }, 220);
                    timersRef.current.push(tHome);
                  } else {
                    const tDone = setTimeout(() => {
                      setAnimOverrides({});
                      setMovingTokenKey(null);
                      setIsAnimating(false);
                    }, 80);
                    timersRef.current.push(tDone);
                  }
                }
              }, idx * stepDelay);
              timersRef.current.push(tid);
            });
          }
        }
      }
    } else if (!rollingAnim && gameState?.diceValue !== undefined && gameState?.diceValue !== null) {
      setDisplayDice(gameState.diceValue);
    }

    prevPlayersRef.current = players;
  }, [gameState]);

  // Victory confetti & fanfare
  useEffect(() => {
    if (gameState?.winnerId && !winnerCelebratedRef.current) {
      winnerCelebratedRef.current = true;
      sound.win?.();
      try {
        confetti({ particleCount: 95, spread: 75, origin: { y: 0.6 } });
      } catch {}
    } else if (!gameState?.winnerId) {
      winnerCelebratedRef.current = false;
    }
  }, [gameState?.winnerId]);

  const players = gameState?.players || [];
  const currentPlayer = players.find(p => p.id === gameState?.currentPlayerId);
  const winnerPlayer = players.find(p => p.id === gameState?.winnerId);
  const isMyTurn = gameState?.currentPlayerId === user?.id;
  const canRoll = isMyTurn && gameState?.phase === 'roll' && !rollingAnim && !isAnimating;
  const validMoves = gameState?.validMoves || [];

  // Auto-move when the player has exactly one valid token choice
  useEffect(() => {
    if (!isMyTurn || gameState?.phase !== 'move' || isAnimating || rollingAnim) return;
    if (validMoves.length !== 1 || !socket || !currentRoom?.code) return;
    const onlyTokenId = validMoves[0];
    const t = setTimeout(() => {
      socket.emit('ludo_move', { code: currentRoom.code, tokenId: onlyTokenId });
    }, 350);
    return () => clearTimeout(t);
  }, [isMyTurn, gameState?.phase, isAnimating, rollingAnim, validMoves, socket, currentRoom?.code]);

  const tokensByCell = useMemo(() => {
    const map = new Map();
    for (const p of players) {
      for (const t of p.tokens || []) {
        const keyId = `${p.id}_${t.id}`;
        const override = animOverrides[keyId];
        const visualTok = override ? { ...t, progress: override.progress, status: override.status } : t;
        const [r, c] = getTokenCoord(visualTok);
        const cellKey = `${r}_${c}`;
        if (!map.has(cellKey)) map.set(cellKey, []);
        map.get(cellKey).push({ ...visualTok, ownerId: p.id, keyId });
      }
    }
    return map;
  }, [players, animOverrides]);

  const handleRoll = () => {
    if (!canRoll || !socket || !currentRoom?.code) return;
    sound.click();
    socket.emit('ludo_roll', { code: currentRoom.code });
  };

  const handleTokenClick = (token) => {
    if (!isMyTurn || gameState?.phase !== 'move' || isAnimating || rollingAnim) return;
    if (token.ownerId !== user?.id) return;
    if (!validMoves.includes(token.id)) return;
    socket.emit('ludo_move', { code: currentRoom.code, tokenId: token.id });
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#060913] px-2 sm:px-4 py-2 select-none relative">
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
          {winnerPlayer ? (
            <span className="text-amber-400">{winnerPlayer.username} WINS!</span>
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
          className="aspect-square rounded-xl border-2 border-slate-700 bg-white overflow-hidden shadow-2xl grid shrink-0"
          style={{
            width: 'min(calc(100dvh - 108px), calc(100dvw - 20px), 640px)',
            height: 'min(calc(100dvh - 108px), calc(100dvw - 20px), 640px)',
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
              const isImpact = impactCell === key;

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
                // Distinct colored entry triangles inside the black center home
                if (r === 7 && c === 6) bg = '#7f1d1d';
                else if (r === 6 && c === 7) bg = '#14532d';
                else if (r === 7 && c === 8) bg = '#713f12';
                else if (r === 8 && c === 7) bg = '#1e3a8a';
                else bg = '#0f172a';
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
                  className={`relative flex items-center justify-center ${isImpact ? 'ring-2 ring-inset ring-amber-300 bg-rose-500/80 animate-ping' : ''}`}
                  style={{ backgroundColor: isImpact ? undefined : bg, border }}
                >
                  {isSafe && cellTokens.length === 0 && (
                    <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-600/70" />
                  )}

                  {r === 7 && c === 7 && cellTokens.length === 0 && (
                    <Crown className="w-3 h-3 sm:w-4 sm:h-4 text-amber-400" />
                  )}

                  {/* Render Tokens (dynamically sized to fit cleanly inside one square) */}
                  {cellTokens.length > 0 && (
                    <div
                      className={`absolute inset-0 z-10 p-[1px] ${
                        cellTokens.length === 1
                          ? 'flex items-center justify-center'
                          : cellTokens.length <= 4
                            ? 'grid grid-cols-2 place-items-center'
                            : 'grid grid-cols-3 place-items-center'
                      }`}
                    >
                      {cellTokens.map((t, ti) => {
                        const isMoving = movingTokenKey === t.keyId;
                        const isFinished = t.status === 'FINISHED' || t.progress >= MAX_PROGRESS;
                        const selectable =
                          isMyTurn &&
                          gameState?.phase === 'move' &&
                          !isAnimating &&
                          !rollingAnim &&
                          t.ownerId === user?.id &&
                          validMoves.includes(t.id);

                        const sizeClass =
                          cellTokens.length === 1
                            ? 'w-[84%] h-[84%]'
                            : cellTokens.length <= 4
                              ? 'w-[86%] h-[86%]'
                              : 'w-[90%] h-[90%]';

                        return (
                          <button
                            key={`${t.keyId}_${ti}`}
                            type="button"
                            onClick={() => handleTokenClick(t)}
                            disabled={!selectable}
                            aria-label={`${t.color} token ${t.id + 1}`}
                            className={`relative rounded-full border border-white flex items-center justify-center transition-all duration-150 ${sizeClass} ${
                              isMoving
                                ? 'scale-125 ring-2 ring-white z-20'
                                : selectable
                                  ? 'ring-2 ring-amber-300 animate-bounce cursor-pointer scale-110 z-20'
                                  : 'cursor-default'
                            }`}
                            style={{
                              background: `radial-gradient(circle at 32% 30%, #ffffff99 0%, ${COLOR_HEX[t.color]} 42%, #0f172a 125%)`,
                              boxShadow: selectable
                                ? `0 0 10px ${COLOR_HEX[t.color]}, 0 3px 5px rgba(0,0,0,0.55)`
                                : '0 2px 4px rgba(0,0,0,0.45)'
                            }}
                          >
                            {/* Glossy inner pawn crown cap */}
                            {isFinished && cellTokens.length === 1 ? (
                              <Check className="w-2.5 h-2.5 text-white stroke-[3] drop-shadow" />
                            ) : (
                              <span className="w-2/5 h-2/5 rounded-full bg-white/80 shadow-inner border border-black/15" />
                            )}
                          </button>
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
          <DiceFace value={displayDice ?? gameState?.diceValue} rolling={rollingAnim} landed={diceLanded} />
          <button
            type="button"
            onClick={handleRoll}
            disabled={!canRoll}
            className={`pixel-btn px-4 py-2.5 rounded-xl font-pixel text-[11px] font-bold uppercase tracking-wider disabled:opacity-40 disabled:cursor-not-allowed ${canRoll ? 'animate-pulse' : ''}`}
            style={{
              background: canRoll
                ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`
                : '#334155',
              color: canRoll ? '#060913' : '#94a3b8'
            }}
          >
            {rollingAnim ? 'Rolling...' : canRoll ? 'Roll Dice' : 'Wait'}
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
