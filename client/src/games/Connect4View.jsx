import React, { useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { LogOut, Bot, ArrowDown, Grid3X3, UserRound } from 'lucide-react';

export default function Connect4View() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme, gameThemes } = useTheme();

  const [hoveredCol, setHoveredCol] = useState(null);

  if (!gameState || !gameState.board) return null;

  const { board, currentTurn, winner, winningLine, isBot, players } = gameState;
  const c4Theme = gameThemes.connect4;

  const isMyTurn = (currentTurn === 1 && players[1] === user?.id) ||
                   (currentTurn === 2 && players[2] === user?.id);

  const p1User = currentRoom?.players.find(p => p.playerNum === 1 || p.id === players[1]);
  const p2User = currentRoom?.players.find(p => p.playerNum === 2 || p.id === players[2]);

  const handleDrop = (col) => {
    if (!isMyTurn || winner) return;
    sound.click();
    socket.emit('c4_drop_chip', { code: currentRoom.code, col });
  };

  const isWinningCell = (r, c) => {
    if (!winningLine) return false;
    return winningLine.some(pt => pt.r === r && pt.c === c);
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#060913] px-2 sm:px-4 py-2 select-none">
      {/* Compact Single-Row Header */}
      <div
        className="w-full max-w-5xl mx-auto px-3 py-1.5 rounded-xl border-2 mb-2 flex items-center justify-between gap-2 shrink-0"
        style={{ backgroundColor: '#0b1020', borderColor: theme.border }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Grid3X3 className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="font-pixel text-[10px] sm:text-xs font-bold text-white truncate">
            CONNECT 4
          </span>
        </div>

        <div className="text-[10px] sm:text-xs font-bold truncate">
          {winner ? (
            <span className="text-amber-400">Match Concluded</span>
          ) : isMyTurn ? (
            <span className="animate-pulse" style={{ color: theme.primary }}>YOUR TURN</span>
          ) : (
            <span className="text-slate-400">Opponent Turn...</span>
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

      {/* Portrait Player Row */}
      <div className="landscape:hidden grid grid-cols-2 gap-2 w-full max-w-md mx-auto mb-2 shrink-0">
        <div
          className={`px-2.5 py-1.5 rounded-xl border-2 flex items-center gap-2 ${currentTurn === 1 && !winner ? 'opacity-100' : 'opacity-70'}`}
          style={{ backgroundColor: '#0b1020', borderColor: currentTurn === 1 && !winner ? c4Theme.p1.color : theme.border }}
        >
          <UserRound className="w-4 h-4 shrink-0" style={{ color: c4Theme.p1.color }} />
          <span className="text-xs font-bold text-white truncate flex-1">{p1User?.username || 'Player 1'}</span>
          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: c4Theme.p1.color }} />
        </div>
        <div
          className={`px-2.5 py-1.5 rounded-xl border-2 flex items-center gap-2 ${currentTurn === 2 && !winner ? 'opacity-100' : 'opacity-70'}`}
          style={{ backgroundColor: '#0b1020', borderColor: currentTurn === 2 && !winner ? c4Theme.p2.color : theme.border }}
        >
          {isBot ? <Bot className="w-4 h-4 shrink-0" style={{ color: c4Theme.p2.color }} /> : <UserRound className="w-4 h-4 shrink-0" style={{ color: c4Theme.p2.color }} />}
          <span className="text-xs font-bold text-white truncate flex-1">{p2User?.username || (isBot ? 'NexusBot' : 'Player 2')}</span>
          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: c4Theme.p2.color }} />
        </div>
      </div>

      {/* Main Arena Area: Side-by-Side in Landscape, Centered in Portrait */}
      <div className="flex-1 min-h-0 w-full max-w-5xl mx-auto flex items-center justify-center gap-2 sm:gap-5">
        {/* Landscape Player 1 Card */}
        <div
          className={`hidden landscape:flex w-[104px] sm:w-[132px] p-2.5 rounded-xl border-2 flex-col items-center text-center gap-1.5 transition-all shrink-0 ${
            currentTurn === 1 && !winner ? 'scale-[1.03]' : 'opacity-75'
          }`}
          style={{
            backgroundColor: '#0b1020',
            borderColor: currentTurn === 1 && !winner ? c4Theme.p1.color : theme.border
          }}
        >
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center border-2"
            style={{ borderColor: c4Theme.p1.color, backgroundColor: `${c4Theme.p1.color}22` }}
          >
            <UserRound className="w-5 h-5" style={{ color: c4Theme.p1.color }} />
          </div>
          <div className="font-bold text-[11px] sm:text-xs text-white truncate max-w-full">
            {p1User?.username || 'Player 1'}
          </div>
          <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c4Theme.p1.color }} />
          <div className="text-[9px] font-bold uppercase text-slate-400">
            {currentTurn === 1 && !winner ? 'Moving' : 'Ready'}
          </div>
        </div>

        {/* Dynamically Scaled 7x6 Board — zero overflow at any resolution */}
        <div className="flex flex-col items-center justify-center min-w-0 min-h-0">
          <div className="c4-board-frame grid grid-cols-7 gap-1 sm:gap-1.5 px-2.5 mb-1">
            {[0, 1, 2, 3, 4, 5, 6].map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => handleDrop(col)}
                onMouseEnter={() => setHoveredCol(col)}
                onMouseLeave={() => setHoveredCol(null)}
                aria-label={`Select column ${col + 1}`}
                className="flex justify-center h-4 items-center"
              >
                {hoveredCol === col && isMyTurn && !winner && (
                  <ArrowDown
                    className="w-3.5 h-3.5 animate-bounce"
                    style={{ color: currentTurn === 1 ? c4Theme.p1.color : c4Theme.p2.color }}
                  />
                )}
              </button>
            ))}
          </div>

          <div
            className="c4-board-frame aspect-[7/6] p-2 sm:p-3 rounded-2xl border-2 shadow-2xl"
            style={{
              backgroundColor: c4Theme.boardBg,
              borderColor: c4Theme.boardBorder,
              boxShadow: c4Theme.boardGlow
            }}
          >
            <div className="grid grid-cols-7 grid-rows-6 gap-1.5 sm:gap-2 w-full h-full">
              {board.map((row, r) =>
                row.map((cell, c) => {
                  const isWin = isWinningCell(r, c);
                  let chipBg = c4Theme.slotEmpty;
                  let chipGlow = 'none';
                  if (cell === 1) {
                    chipBg = c4Theme.p1.color;
                    chipGlow = isWin ? c4Theme.winningGlow : c4Theme.p1.glow;
                  } else if (cell === 2) {
                    chipBg = c4Theme.p2.color;
                    chipGlow = isWin ? c4Theme.winningGlow : c4Theme.p2.glow;
                  }

                  return (
                    <button
                      type="button"
                      key={`${r}-${c}`}
                      onClick={() => handleDrop(c)}
                      onMouseEnter={() => setHoveredCol(c)}
                      onMouseLeave={() => setHoveredCol(null)}
                      aria-label={`Drop in column ${c + 1}`}
                      className="w-full h-full aspect-square rounded-full border-2 flex items-center justify-center transition-transform active:scale-90"
                      style={{
                        backgroundColor: chipBg,
                        borderColor: isWin ? '#ffea00' : 'rgba(255, 255, 255, 0.14)',
                        boxShadow: chipGlow
                      }}
                    />
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Landscape Player 2 / Bot Card */}
        <div
          className={`hidden landscape:flex w-[104px] sm:w-[132px] p-2.5 rounded-xl border-2 flex-col items-center text-center gap-1.5 transition-all shrink-0 ${
            currentTurn === 2 && !winner ? 'scale-[1.03]' : 'opacity-75'
          }`}
          style={{
            backgroundColor: '#0b1020',
            borderColor: currentTurn === 2 && !winner ? c4Theme.p2.color : theme.border
          }}
        >
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center border-2"
            style={{ borderColor: c4Theme.p2.color, backgroundColor: `${c4Theme.p2.color}22` }}
          >
            {isBot ? (
              <Bot className="w-5 h-5" style={{ color: c4Theme.p2.color }} />
            ) : (
              <UserRound className="w-5 h-5" style={{ color: c4Theme.p2.color }} />
            )}
          </div>
          <div className="font-bold text-[11px] sm:text-xs text-white truncate max-w-full">
            {p2User?.username || (isBot ? 'NexusBot' : 'Player 2')}
          </div>
          <div className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: c4Theme.p2.color }} />
          <div className="text-[9px] font-bold uppercase text-slate-400">
            {currentTurn === 2 && !winner ? 'Moving' : 'Ready'}
          </div>
        </div>
      </div>
    </div>
  );
}
