import React, { useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { LogOut, Bot, Trophy, ArrowDown } from 'lucide-react';

export default function Connect4View() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme, gameThemes, avatarPresets } = useTheme();

  const [hoveredCol, setHoveredCol] = useState(null);

  if (!gameState || !gameState.board) return null;

  const { board, currentTurn, winner, winningLine, isBot, players } = gameState;
  const c4Theme = gameThemes.connect4;

  const isMyTurn = (currentTurn === 1 && players[1] === user?.id) ||
                   (currentTurn === 2 && players[2] === user?.id);

  const p1User = currentRoom?.players.find(p => p.playerNum === 1 || p.id === players[1]);
  const p2User = currentRoom?.players.find(p => p.playerNum === 2 || p.id === players[2]);

  const p1Preset = avatarPresets.find(a => a.id === p1User?.avatar) || avatarPresets[0];
  const p2Preset = avatarPresets.find(a => a.id === p2User?.avatar) || avatarPresets[1];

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
    <div className="max-w-4xl mx-auto p-4 sm:p-6 flex flex-col items-center">
      {/* Header Bar */}
      <div 
        className="w-full p-4 rounded-2xl border mb-6 flex items-center justify-between shadow-lg"
        style={{ backgroundColor: `${theme.bgCard}dd`, borderColor: theme.border }}
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">🔴🟡</span>
          <div>
            <h2 className="text-lg font-black font-['Chakra_Petch']">CONNECT 4 MASTER</h2>
            <p className="text-xs text-gray-400">Connect 4 discs horizontally, vertically or diagonally</p>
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

      {/* Players Matchup Cards */}
      <div className="w-full grid grid-cols-2 gap-4 mb-6">
        {/* Player 1 */}
        <div 
          className={`p-3.5 rounded-2xl border transition-all ${
            currentTurn === 1 && !winner ? 'ring-2 scale-[1.02]' : 'opacity-85'
          }`}
          style={{
            backgroundColor: `${theme.bgSecondary}90`,
            borderColor: currentTurn === 1 ? c4Theme.p1.color : theme.border
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl bg-gradient-to-br ${p1Preset.glow} shadow-md`}
              style={{ border: `2px solid ${c4Theme.p1.color}` }}
            >
              {p1Preset.emoji}
            </div>
            <div>
              <div className="font-bold text-sm flex items-center gap-1.5">
                <span>{p1User?.username || 'Player 1'}</span>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c4Theme.p1.color }} />
              </div>
              <div className="text-xs text-gray-400 mt-0.5">
                {currentTurn === 1 && !winner ? (
                  <span className="font-bold animate-pulse" style={{ color: c4Theme.p1.color }}>Thinking Move...</span>
                ) : 'Waiting'}
              </div>
            </div>
          </div>
        </div>

        {/* Player 2 */}
        <div 
          className={`p-3.5 rounded-2xl border transition-all ${
            currentTurn === 2 && !winner ? 'ring-2 scale-[1.02]' : 'opacity-85'
          }`}
          style={{
            backgroundColor: `${theme.bgSecondary}90`,
            borderColor: currentTurn === 2 ? c4Theme.p2.color : theme.border
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl bg-gradient-to-br ${p2Preset.glow} shadow-md`}
              style={{ border: `2px solid ${c4Theme.p2.color}` }}
            >
              {p2Preset.emoji}
            </div>
            <div>
              <div className="font-bold text-sm flex items-center gap-1.5">
                <span>{p2User?.username || (isBot ? 'NexusBot' : 'Player 2')}</span>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c4Theme.p2.color }} />
                {isBot && <Bot className="w-3.5 h-3.5 text-purple-400" />}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">
                {currentTurn === 2 && !winner ? (
                  <span className="font-bold animate-pulse" style={{ color: c4Theme.p2.color }}>Thinking Move...</span>
                ) : 'Waiting'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Board Column Drop Guide */}
      <div className="w-full max-w-lg grid grid-cols-7 gap-2 px-3 mb-2">
        {[0, 1, 2, 3, 4, 5, 6].map((col) => (
          <div 
            key={col} 
            className="flex justify-center cursor-pointer"
            onClick={() => handleDrop(col)}
            onMouseEnter={() => setHoveredCol(col)}
            onMouseLeave={() => setHoveredCol(null)}
          >
            {hoveredCol === col && isMyTurn && !winner ? (
              <ArrowDown 
                className="w-5 h-5 animate-bounce" 
                style={{ color: currentTurn === 1 ? c4Theme.p1.color : c4Theme.p2.color }}
              />
            ) : (
              <div className="w-5 h-5" />
            )}
          </div>
        ))}
      </div>

      {/* The 7x6 Connect 4 Grid */}
      <div 
        className="p-3.5 sm:p-5 rounded-3xl border shadow-2xl relative"
        style={{
          backgroundColor: c4Theme.boardBg,
          borderColor: c4Theme.boardBorder,
          boxShadow: c4Theme.boardGlow
        }}
      >
        <div className="grid grid-cols-7 gap-2 sm:gap-3">
          {board.map((row, r) =>
            row.map((cell, c) => {
              const isWin = isWinningCell(r, c);
              let chipBg = c4Theme.slotEmpty;
              let chipGlow = 'none';
              let chipBorder = 'border-black/50';

              if (cell === 1) {
                chipBg = c4Theme.p1.color;
                chipGlow = isWin ? c4Theme.winningGlow : c4Theme.p1.glow;
                chipBorder = 'border-rose-400';
              } else if (cell === 2) {
                chipBg = c4Theme.p2.color;
                chipGlow = isWin ? c4Theme.winningGlow : c4Theme.p2.glow;
                chipBorder = 'border-cyan-300';
              }

              return (
                <div
                  key={`${r}-${c}`}
                  onClick={() => handleDrop(c)}
                  onMouseEnter={() => setHoveredCol(c)}
                  onMouseLeave={() => setHoveredCol(null)}
                  className="w-10 h-10 sm:w-14 sm:h-14 rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-95 shadow-inner relative overflow-hidden"
                  style={{
                    backgroundColor: chipBg,
                    borderColor: isWin ? '#ffea00' : 'rgba(255, 255, 255, 0.1)',
                    boxShadow: chipGlow
                  }}
                >
                  {cell !== 0 && (
                    <div className="w-5/6 h-5/6 rounded-full border border-white/20 shadow-inner flex items-center justify-center">
                      <div className="w-1/2 h-1/2 rounded-full border border-black/20" />
                    </div>
                  )}
                  {cell === 0 && hoveredCol === c && isMyTurn && (
                    <div 
                      className="w-full h-full rounded-full opacity-20"
                      style={{ backgroundColor: currentTurn === 1 ? c4Theme.p1.color : c4Theme.p2.color }}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Status Tip */}
      <div className="mt-5 text-center text-xs font-bold text-gray-400">
        {winner ? (
          <span className="text-sm font-extrabold text-yellow-400">Match Concluded!</span>
        ) : isMyTurn ? (
          <span className="text-sm font-extrabold animate-pulse" style={{ color: theme.primary }}>
            YOUR TURN - Select a column to drop your chip!
          </span>
        ) : (
          <span>Opponent is selecting a column...</span>
        )}
      </div>
    </div>
  );
}

