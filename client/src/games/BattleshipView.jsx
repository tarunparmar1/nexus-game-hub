import React, { useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import {
  Crosshair, RotateCw, Shuffle, CheckCircle,
  LogOut, Shield, Flame, Gem
} from 'lucide-react';

export const BOARD_SIZE = 10;
export const SHIP_TYPES = [
  { name: 'Carrier', size: 5, id: 'carrier' },
  { name: 'Battleship', size: 4, id: 'battleship' },
  { name: 'Cruiser', size: 3, id: 'cruiser' },
  { name: 'Submarine', size: 3, id: 'submarine' },
  { name: 'Destroyer', size: 2, id: 'destroyer' }
];

export default function BattleshipView() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme, gameThemes } = useTheme();

  const [selectedShipIndex, setSelectedShipIndex] = useState(0);
  const [isHorizontal, setIsHorizontal] = useState(true);
  const [placedShips, setPlacedShips] = useState([]);

  if (!gameState) return null;

  const { phase, currentTurn, myFleet, myShots, opponentShotsOnMe, ready } = gameState;
  const bsTheme = gameThemes.battleship;

  const playerNum = currentRoom?.players[0]?.id === user?.id ? 1 : 2;
  const isMyTurn = currentTurn === playerNum;

  const myHitsCount = myShots ? myShots.flat().filter((c) => c === 2).length : 0;
  const enemyHitsOnMe = opponentShotsOnMe ? opponentShotsOnMe.flat().filter((c) => c === 2).length : 0;
  const totalDiamondCells = SHIP_TYPES.reduce((s, x) => s + x.size, 0);

  const handleRandomizeFleet = () => {
    sound.click();
    const grid = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(false));
    const newPlaced = [];

    for (const shipDef of SHIP_TYPES) {
      let placed = false;
      let attempts = 0;
      while (!placed && attempts < 200) {
        attempts++;
        const horiz = Math.random() < 0.5;
        const maxR = horiz ? BOARD_SIZE - 1 : BOARD_SIZE - shipDef.size;
        const maxC = horiz ? BOARD_SIZE - shipDef.size : BOARD_SIZE - 1;
        const r = Math.floor(Math.random() * (maxR + 1));
        const c = Math.floor(Math.random() * (maxC + 1));

        let conflict = false;
        for (let i = 0; i < shipDef.size; i++) {
          const cr = horiz ? r : r + i;
          const cc = horiz ? c + i : c;
          if (grid[cr][cc]) {
            conflict = true;
            break;
          }
        }

        if (!conflict) {
          for (let i = 0; i < shipDef.size; i++) {
            const cr = horiz ? r : r + i;
            const cc = horiz ? c + i : c;
            grid[cr][cc] = true;
          }
          newPlaced.push({
            id: shipDef.id,
            name: shipDef.name,
            size: shipDef.size,
            isHorizontal: horiz,
            r,
            c
          });
          placed = true;
        }
      }
    }

    setPlacedShips(newPlaced);
  };

  const handleCellClickPlacement = (r, c) => {
    if (phase !== 'placement') return;
    const curShipDef = SHIP_TYPES[selectedShipIndex];
    if (!curShipDef) return;

    const maxR = isHorizontal ? r : r + curShipDef.size - 1;
    const maxC = isHorizontal ? c + curShipDef.size - 1 : c;
    if (maxR >= BOARD_SIZE || maxC >= BOARD_SIZE) {
      sound.lose();
      return;
    }

    const newCoords = [];
    for (let i = 0; i < curShipDef.size; i++) {
      newCoords.push({ r: isHorizontal ? r : r + i, c: isHorizontal ? c + i : c });
    }

    const filtered = placedShips.filter(s => s.id !== curShipDef.id);
    const existingCoords = [];
    for (const s of filtered) {
      for (let i = 0; i < s.size; i++) {
        existingCoords.push({ r: s.isHorizontal ? s.r : s.r + i, c: s.isHorizontal ? s.c + i : s.c });
      }
    }

    const hasCollision = newCoords.some(nc => existingCoords.some(ec => ec.r === nc.r && ec.c === nc.c));
    if (hasCollision) {
      sound.lose();
      return;
    }

    sound.click();
    setPlacedShips([...filtered, {
      id: curShipDef.id,
      name: curShipDef.name,
      size: curShipDef.size,
      isHorizontal,
      r,
      c
    }]);

    if (selectedShipIndex < SHIP_TYPES.length - 1) {
      setSelectedShipIndex(selectedShipIndex + 1);
    }
  };

  const handleConfirmFleet = () => {
    if (placedShips.length < SHIP_TYPES.length) return;
    sound.win();
    socket.emit('bs_place_fleet', { code: currentRoom.code, ships: placedShips });
  };

  const handleFireTorpedo = (r, c) => {
    if (phase !== 'battle' || !isMyTurn) return;
    if (myShots[r][c] !== 0) return;
    sound.click();
    socket.emit('bs_fire', { code: currentRoom.code, r, c });
  };

  const isCellOccupiedInPlacement = (r, c) => {
    return placedShips.some(s => {
      for (let i = 0; i < s.size; i++) {
        const cr = s.isHorizontal ? s.r : s.r + i;
        const cc = s.isHorizontal ? s.c + i : s.c;
        if (cr === r && cc === c) return true;
      }
      return false;
    });
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#060913] px-2 sm:px-4 py-2 select-none">
      {/* Compact Single-Row Top Header */}
      <div
        className="w-full max-w-6xl mx-auto px-3 py-1.5 rounded-xl border-2 mb-2 flex items-center justify-between gap-2 shrink-0"
        style={{ backgroundColor: '#0b1020', borderColor: theme.border }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Gem className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-pixel text-[10px] sm:text-xs font-bold text-white truncate">
            FIND DIAMOND
          </span>
        </div>

        <div className="text-[10px] sm:text-xs font-bold truncate">
          {phase === 'placement' ? (
            <span className="text-cyan-300">Place {SHIP_TYPES.length} Diamonds ({placedShips.length}/{SHIP_TYPES.length})</span>
          ) : isMyTurn ? (
            <span className="text-emerald-400 animate-pulse">YOUR TURN TO SCAN</span>
          ) : (
            <span className="text-slate-400">Opponent Scanning...</span>
          )}
        </div>

        <button
          onClick={() => { sound.click(); leaveRoom(currentRoom.code); }}
          className="pixel-btn px-2.5 py-1 rounded-lg border-2 border-rose-500 bg-rose-600/85 text-white text-[10px] font-bold flex items-center gap-1 shrink-0 hover:bg-rose-500"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave</span>
        </button>
      </div>

      {/* PHASE 1: PLACEMENT — Horizontal Split in Landscape, Vertical in Portrait */}
      {phase === 'placement' && (
        <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto flex flex-col landscape:flex-row md:flex-row items-center justify-center gap-3 sm:gap-6">
          {/* Dynamic 10x10 Placement Grid */}
          <div
            className="diamond-grid-frame aspect-square p-2 sm:p-3 rounded-2xl border-2 shadow-2xl shrink-0"
            style={{ backgroundColor: bsTheme.oceanGrid, borderColor: bsTheme.oceanGridLine }}
          >
            <div className="grid grid-cols-10 grid-rows-10 gap-0.5 sm:gap-1 w-full h-full">
              {Array(BOARD_SIZE).fill(null).map((_, r) =>
                Array(BOARD_SIZE).fill(null).map((_, c) => {
                  const occupied = isCellOccupiedInPlacement(r, c);
                  return (
                    <button
                      type="button"
                      key={`${r}-${c}`}
                      onClick={() => handleCellClickPlacement(r, c)}
                      className={`w-full h-full rounded border flex items-center justify-center transition-transform active:scale-90 ${
                        occupied ? 'bg-cyan-500 border-cyan-300 shadow-glow-cyan text-slate-950' : 'bg-black/35 border-white/10 hover:border-cyan-400/60'
                      }`}
                    >
                      {occupied && <Gem className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Compact Controls & Checklist Panel */}
          <div
            className="w-full max-w-sm landscape:max-w-[270px] sm:landscape:max-w-[300px] max-h-full overflow-y-auto p-3 rounded-2xl border-2 space-y-2.5 shrink-0"
            style={{ backgroundColor: '#0b1020', borderColor: theme.border }}
          >
            <div className="grid grid-cols-2 landscape:grid-cols-1 gap-1.5">
              {SHIP_TYPES.map((ship, idx) => {
                const isPlaced = placedShips.some(s => s.id === ship.id);
                const isSel = selectedShipIndex === idx;
                return (
                  <button
                    type="button"
                    key={ship.id}
                    onClick={() => { sound.click(); setSelectedShipIndex(idx); }}
                    className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between text-[11px] font-bold transition ${
                      isSel ? 'ring-2' : 'border-white/10'
                    } ${isPlaced ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' : 'bg-black/30 text-gray-300'}`}
                    style={{ borderColor: isSel ? theme.primary : undefined }}
                  >
                    <span className="truncate">{ship.name} ({ship.size})</span>
                    {isPlaced && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => { sound.click(); setIsHorizontal(!isHorizontal); }}
                className="flex-1 py-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 hover:bg-white/5"
                style={{ borderColor: theme.border }}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{isHorizontal ? 'Horiz' : 'Vert'}</span>
              </button>

              <button
                type="button"
                onClick={handleRandomizeFleet}
                className="flex-1 py-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 hover:bg-white/5"
                style={{ borderColor: theme.border }}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Random</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirmFleet}
              disabled={placedShips.length < SHIP_TYPES.length || ready?.[playerNum]}
              className="pixel-btn w-full py-2.5 rounded-lg font-bold text-black text-xs uppercase tracking-wider disabled:opacity-50"
              style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}
            >
              {ready?.[playerNum] ? 'Waiting for Opponent...' : 'Lock Grid & Play'}
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: BATTLE — Side-by-Side Grids + Compact Stats Panel in Landscape */}
      {phase === 'battle' && (
        <div className="flex-1 min-h-0 w-full max-w-6xl mx-auto flex flex-col landscape:flex-row lg:flex-row items-center justify-center gap-2 sm:gap-4">
          {/* Enemy Target Grid */}
          <div className="flex flex-col items-center shrink-0">
            <div className="w-full flex items-center justify-between mb-1 px-1 text-[10px] font-bold uppercase tracking-wider">
              <span className="text-cyan-400 flex items-center gap-1">
                <Crosshair className="w-3 h-3" /> Target Grid
              </span>
              <span className="text-emerald-400 font-mono">{myHitsCount}/{totalDiamondCells}</span>
            </div>
            <div
              className={`diamond-grid-battle aspect-square p-1.5 sm:p-2.5 rounded-2xl border-2 shadow-2xl ${
                isMyTurn ? 'ring-2 ring-cyan-400' : ''
              }`}
              style={{ backgroundColor: bsTheme.oceanGrid, borderColor: bsTheme.oceanGridLine }}
            >
              <div className="grid grid-cols-10 grid-rows-10 gap-0.5 sm:gap-1 w-full h-full">
                {myShots?.map((row, r) =>
                  row.map((cell, c) => {
                    let cellBg = 'bg-black/35 border-white/10 hover:border-cyan-400/80 cursor-pointer';
                    let content = null;
                    if (cell === 1) {
                      cellBg = 'bg-slate-800 border-slate-700 cursor-default';
                      content = <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />;
                    } else if (cell === 2) {
                      cellBg = 'bg-rose-600 border-rose-400 cursor-default';
                      content = <Flame className="w-3 h-3 text-yellow-300" />;
                    }

                    return (
                      <button
                        type="button"
                        key={`enemy-${r}-${c}`}
                        onClick={() => handleFireTorpedo(r, c)}
                        disabled={!isMyTurn || cell !== 0}
                        className={`w-full h-full rounded border flex items-center justify-center transition-transform active:scale-90 ${cellBg}`}
                      >
                        {content}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Friendly Defense Grid */}
          <div className="flex flex-col items-center shrink-0">
            <div className="w-full flex items-center justify-between mb-1 px-1 text-[10px] font-bold uppercase tracking-wider">
              <span className="text-blue-400 flex items-center gap-1">
                <Shield className="w-3 h-3" /> Your Grid
              </span>
              <span className="text-rose-400 font-mono">{enemyHitsOnMe}/{totalDiamondCells}</span>
            </div>
            <div
              className="diamond-grid-battle aspect-square p-1.5 sm:p-2.5 rounded-2xl border-2 shadow-2xl"
              style={{ backgroundColor: bsTheme.oceanGrid, borderColor: bsTheme.oceanGridLine }}
            >
              <div className="grid grid-cols-10 grid-rows-10 gap-0.5 sm:gap-1 w-full h-full">
                {Array(BOARD_SIZE).fill(null).map((_, r) =>
                  Array(BOARD_SIZE).fill(null).map((_, c) => {
                    const hasMyShip = myFleet?.some(s => s.coords.some(coord => coord.r === r && coord.c === c));
                    const isHitOnMe = opponentShotsOnMe?.[r]?.[c] === 2;
                    const isMissOnMe = opponentShotsOnMe?.[r]?.[c] === 1;

                    let bg = 'bg-black/25 border-white/10';
                    let content = null;
                    if (isHitOnMe) {
                      bg = 'bg-rose-600 border-rose-400';
                      content = <Flame className="w-3 h-3 text-yellow-200" />;
                    } else if (isMissOnMe) {
                      bg = 'bg-slate-800 border-slate-700';
                      content = <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />;
                    } else if (hasMyShip) {
                      bg = 'bg-cyan-500/80 border-cyan-400';
                    }

                    return (
                      <div
                        key={`friendly-${r}-${c}`}
                        className={`w-full h-full rounded border flex items-center justify-center ${bg}`}
                      >
                        {content}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Compact Landscape Match Info Panel */}
          <div
            className="hidden landscape:flex w-[140px] lg:w-[170px] p-3 rounded-2xl border-2 flex-col gap-2.5 shrink-0"
            style={{ backgroundColor: '#0b1020', borderColor: theme.border }}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Match Intel</div>
            <div className="p-2 rounded-xl bg-black/40 border border-white/10 text-center">
              <div className="text-[10px] text-slate-400">Diamonds Found</div>
              <div className="text-lg font-black font-mono text-emerald-400">{myHitsCount} / {totalDiamondCells}</div>
            </div>
            <div className="p-2 rounded-xl bg-black/40 border border-white/10 text-center">
              <div className="text-[10px] text-slate-400">Hits Taken</div>
              <div className="text-lg font-black font-mono text-rose-400">{enemyHitsOnMe} / {totalDiamondCells}</div>
            </div>
            <div className={`p-2 rounded-xl border text-center text-[11px] font-bold ${isMyTurn ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300' : 'border-white/10 bg-black/30 text-slate-400'}`}>
              {isMyTurn ? 'Tap Target Grid' : 'Enemy Turn'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
