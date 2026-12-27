import React, { useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { 
  Crosshair, RotateCw, Shuffle, CheckCircle, 
  LogOut, Shield, Flame, Radio 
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
  const [placedShips, setPlacedShips] = useState([]); // [{ id, r, c, isHorizontal, size }]

  if (!gameState) return null;

  const { phase, currentTurn, myFleet, myShots, opponentShotsOnMe, ready } = gameState;
  const bsTheme = gameThemes.battleship;

  const playerNum = currentRoom?.players[0]?.id === user?.id ? 1 : 2;
  const isMyTurn = currentTurn === playerNum;

  // Placement Helper: Randomize placement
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

    // Check bounds
    const maxR = isHorizontal ? r : r + curShipDef.size - 1;
    const maxC = isHorizontal ? c + curShipDef.size - 1 : c;
    if (maxR >= BOARD_SIZE || maxC >= BOARD_SIZE) {
      sound.lose();
      return;
    }

    // Check overlaps with already placed ships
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
    if (myShots[r][c] !== 0) return; // already targeted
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
    <div className="max-w-5xl mx-auto p-4 sm:p-6 flex flex-col items-center">
      {/* Header */}
      <div 
        className="w-full p-4 rounded-2xl border mb-6 flex items-center justify-between shadow-lg"
        style={{ backgroundColor: `${theme.bgCard}dd`, borderColor: theme.border }}
      >
        <div className="flex items-center gap-3">
          <Radio className="w-6 h-6 text-emerald-400 animate-pulse" />
          <div>
            <h2 className="text-lg font-black font-['Chakra_Petch']">FIND DIAMOND</h2>
            <p className="text-xs text-gray-400">
              {phase === 'placement' ? 'Place Your Hidden Diamonds' : 'Scan Opponent Grid to Find Diamonds'}
            </p>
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

      {/* PHASE 1: SHIP PLACEMENT */}
      {phase === 'placement' && (
        <div className="w-full flex flex-col lg:flex-row items-center gap-8 justify-center">
          {/* 10x10 Placement Grid */}
          <div 
            className="p-4 rounded-3xl border shadow-2xl relative"
            style={{ backgroundColor: bsTheme.oceanGrid, borderColor: bsTheme.oceanGridLine }}
          >
            <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
              {Array(BOARD_SIZE).fill(null).map((_, r) =>
                Array(BOARD_SIZE).fill(null).map((_, c) => {
                  const occupied = isCellOccupiedInPlacement(r, c);
                  return (
                    <button
                      key={`${r}-${c}`}
                      onClick={() => handleCellClickPlacement(r, c)}
                      className={`w-7 h-7 sm:w-9 sm:h-9 rounded-md border text-[10px] font-mono transition-transform hover:scale-105 flex items-center justify-center ${
                        occupied ? 'bg-cyan-500 border-cyan-300 shadow-glow-cyan text-black font-black' : 'bg-black/30 border-white/5 hover:border-cyan-400/60'
                      }`}
                    >
                      {occupied ? '⚓' : ''}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Controls & Ships Fleet Checklist */}
          <div 
            className="w-full max-w-sm p-6 rounded-3xl border space-y-5"
            style={{ backgroundColor: `${theme.bgSecondary}90`, borderColor: theme.border }}
          >
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-300 mb-2">Fleet Assembly</h3>
              <p className="text-xs text-gray-400">Select a ship and click the grid to position, or click Randomize for instant placement.</p>
            </div>

            <div className="space-y-2">
              {SHIP_TYPES.map((ship, idx) => {
                const isPlaced = placedShips.some(s => s.id === ship.id);
                const isSel = selectedShipIndex === idx;
                return (
                  <button
                    key={ship.id}
                    onClick={() => { sound.click(); setSelectedShipIndex(idx); }}
                    className={`w-full p-2.5 rounded-xl border flex items-center justify-between text-xs font-bold transition ${
                      isSel ? 'ring-2' : 'border-white/10'
                    } ${isPlaced ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' : 'bg-black/20 text-gray-300'}`}
                    style={{ borderColor: isSel ? theme.primary : undefined }}
                  >
                    <div className="flex items-center gap-2">
                      <span>{ship.name} ({ship.size} cells)</span>
                    </div>
                    {isPlaced ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <span className="text-[10px] text-gray-500">Unplaced</span>}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => { sound.click(); setIsHorizontal(!isHorizontal); }}
                className="flex-1 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition hover:bg-white/5"
                style={{ borderColor: theme.border }}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>{isHorizontal ? 'Horizontal' : 'Vertical'}</span>
              </button>

              <button
                onClick={handleRandomizeFleet}
                className="flex-1 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition hover:bg-white/5"
                style={{ borderColor: theme.border }}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Randomize</span>
              </button>
            </div>

            <button
              onClick={handleConfirmFleet}
              disabled={placedShips.length < SHIP_TYPES.length || ready?.[playerNum]}
              className="w-full py-3 rounded-xl font-bold text-black text-xs uppercase tracking-wider shadow-lg transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
              style={{
                background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                boxShadow: `0 0 15px ${theme.primaryGlow}`
              }}
            >
              {ready?.[playerNum] ? 'Fleet Deployed - Waiting for Opponent...' : 'Lock Fleet & Engage'}
            </button>
          </div>
        </div>
      )}

      {/* PHASE 2: ACTIVE COMBAT RADARS */}
      {phase === 'battle' && (
        <div className="w-full flex flex-col lg:flex-row items-center gap-8 justify-center">
          {/* Enemy Radar (Targeting Grid) */}
          <div className="flex flex-col items-center">
            <div className="flex items-center justify-between w-full mb-2 px-1">
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5" />
                <span>Enemy Waters (Target Grid)</span>
              </span>
              {isMyTurn ? (
                <span className="text-xs font-extrabold text-emerald-400 animate-pulse">YOUR TURN TO FIRE</span>
              ) : (
                <span className="text-xs text-gray-400 font-semibold">Incoming Salvo...</span>
              )}
            </div>

            <div 
              className={`p-3.5 rounded-3xl border shadow-2xl relative transition ${
                isMyTurn ? 'ring-2 ring-cyan-400' : ''
              }`}
              style={{ backgroundColor: bsTheme.oceanGrid, borderColor: bsTheme.oceanGridLine }}
            >
              <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
                {myShots?.map((row, r) =>
                  row.map((cell, c) => {
                    // cell: 0 = unshot, 1 = miss, 2 = hit
                    let cellBg = 'bg-black/30 border-white/5 hover:border-cyan-400/80 cursor-pointer';
                    let content = null;

                    if (cell === 1) {
                      cellBg = 'bg-slate-800 border-slate-700 cursor-default';
                      content = <span className="w-2 h-2 rounded-full bg-slate-400" />;
                    } else if (cell === 2) {
                      cellBg = 'bg-rose-600 border-rose-400 shadow-glow-pink cursor-default';
                      content = <Flame className="w-4 h-4 text-yellow-300 animate-bounce" />;
                    }

                    return (
                      <button
                        key={`enemy-${r}-${c}`}
                        onClick={() => handleFireTorpedo(r, c)}
                        disabled={!isMyTurn || cell !== 0}
                        className={`w-7 h-7 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center transition-transform hover:scale-105 ${cellBg}`}
                      >
                        {content}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* My Fleet Radar (Defense Grid) */}
          <div className="flex flex-col items-center">
            <div className="w-full mb-2 px-1 text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-blue-400" />
              <span>Friendly Fleet (Status)</span>
            </div>

            <div 
              className="p-3.5 rounded-3xl border shadow-2xl relative"
              style={{ backgroundColor: bsTheme.oceanGrid, borderColor: bsTheme.oceanGridLine }}
            >
              <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
                {Array(BOARD_SIZE).fill(null).map((_, r) =>
                  Array(BOARD_SIZE).fill(null).map((_, c) => {
                    const hasMyShip = myFleet?.some(s => s.coords.some(coord => coord.r === r && coord.c === c));
                    const isHitOnMe = opponentShotsOnMe?.[r]?.[c] === 2;
                    const isMissOnMe = opponentShotsOnMe?.[r]?.[c] === 1;

                    let bg = 'bg-black/20 border-white/5';
                    let content = null;

                    if (isHitOnMe) {
                      bg = 'bg-rose-600 border-rose-400';
                      content = <Flame className="w-3.5 h-3.5 text-yellow-200" />;
                    } else if (isMissOnMe) {
                      bg = 'bg-slate-800 border-slate-700';
                      content = <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />;
                    } else if (hasMyShip) {
                      bg = 'bg-cyan-500/80 border-cyan-400';
                    }

                    return (
                      <div
                        key={`friendly-${r}-${c}`}
                        className={`w-7 h-7 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center ${bg}`}
                      >
                        {content}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
