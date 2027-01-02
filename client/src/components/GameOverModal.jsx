import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { Trophy, Swords, ArrowRight, RotateCcw } from 'lucide-react';

export default function GameOverModal() {
  const { gameOverData, dismissGameOver, currentRoom, startGame, gameType } = useSocket();
  const { user } = useAuth();
  const { theme } = useTheme();

  useEffect(() => {
    if (gameOverData) {
      const wonTeam = gameOverData.mode === 'team' &&
        gameOverData.participants?.some(p => p.id === user?.id && p.team === gameOverData.winningTeam);
      const isWinner = gameOverData.winnerId === user?.id || wonTeam;
      if (isWinner) {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    }
  }, [gameOverData, user]);

  // Mountain Racing 3D manages its own complete Summary Table & Victory/Defeat screen
  // after ALL racers finish, so never interrupt an active 3D race with the legacy modal.
  if (!gameOverData || gameType === 'racing') return null;

  const isTeam = gameOverData.mode === 'team';
  const isFFA = gameOverData.mode === 'ffa';
  const myParticipant = gameOverData.participants?.find(p => p.id === user?.id);
  const isWinner = isTeam
    ? myParticipant?.team === gameOverData.winningTeam
    : gameOverData.winnerId === user?.id;
  const isDraw = gameOverData.isDraw;
  const match = gameOverData.matchRecord;

  let title = 'VICTORY!';
  let titleColor = 'text-emerald-400';
  let bannerBg = 'from-emerald-500/20 to-teal-500/10 border-emerald-500/40';

  if (isDraw) {
    title = 'MATCH DRAW!';
    titleColor = 'text-yellow-400';
    bannerBg = 'from-yellow-500/20 to-amber-500/10 border-yellow-500/40';
  } else if (!isWinner) {
    title = 'DEFEAT!';
    titleColor = 'text-rose-400';
    bannerBg = 'from-rose-500/20 to-red-500/10 border-rose-500/40';
  }

  // Determine ELO change for current user
  let userEloChange = 0;
  if (myParticipant) {
    userEloChange = myParticipant.eloChange || 0;
  } else if (match) {
    if (match.player1?.id === user?.id) {
      userEloChange = match.player1.eloChange;
    } else if (match.player2?.id === user?.id) {
      userEloChange = match.player2.eloChange;
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in zoom-in-95 duration-200">
      <div 
        className="modal-landscape-fit relative w-full max-w-lg landscape:max-w-2xl rounded-2xl sm:rounded-3xl border shadow-2xl overflow-hidden p-4 sm:p-6 text-center space-y-4 max-h-[calc(100dvh-16px)] overflow-y-auto"
        style={{
          backgroundColor: theme.bgCard,
          borderColor: theme.border,
          color: theme.text
        }}
      >
        <div className={`p-5 rounded-2xl border bg-gradient-to-b ${bannerBg}`}>
          <div className="w-14 h-14 rounded-2xl bg-black/40 border border-white/10 mx-auto flex items-center justify-center text-3xl mb-2 shadow-inner">
            {isWinner ? '🏆' : (isDraw ? '🤝' : '💀')}
          </div>
          <h2 className={`text-3xl font-black font-['Chakra_Petch'] tracking-wider ${titleColor}`}>
            {title}
          </h2>
          {isTeam && gameOverData.score && (
            <div className="mt-2 flex items-center justify-center gap-4 text-xl font-black font-['Chakra_Petch']">
              <span className="text-cyan-400">BLUE {gameOverData.score.blue ?? 0}</span>
              <span className="text-gray-500">—</span>
              <span className="text-orange-400">{gameOverData.score.orange ?? 0} ORANGE</span>
            </div>
          )}
          <p className="text-xs text-gray-300 mt-1 uppercase tracking-widest font-bold">
            Combat Resolution
          </p>
        </div>

        {/* Team / FFA Match Scoreboard */}
        {(isTeam || isFFA) && Array.isArray(gameOverData.participants) && (
          <div className="rounded-xl border overflow-hidden text-left text-xs" style={{ borderColor: theme.border, backgroundColor: `${theme.bgSecondary}60` }}>
            {gameOverData.participants.map((p, idx) => (
              <div key={p.id || idx} className="px-3 py-2 border-b last:border-b-0 flex items-center justify-between" style={{ borderColor: theme.border }}>
                <div className="flex items-center gap-2">
                  <span className="font-black text-gray-400 w-5">{isFFA ? `#${p.rank || idx + 1}` : (p.team === 'blue' ? '🔵' : '🟠')}</span>
                  <span className={`font-bold ${p.id === user?.id ? 'text-cyan-300' : 'text-white'}`}>
                    {p.username} {p.isMvp && <span className="text-amber-400 ml-1">★MVP</span>}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-gray-300">
                  {isTeam ? (
                    <span>{p.goals}G • {p.assists}A • {p.saves}S</span>
                  ) : (
                    <span>{p.kills}K / {p.deaths}D</span>
                  )}
                  <span className={`font-black w-10 text-right ${p.eloChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {p.eloChange > 0 ? `+${p.eloChange}` : p.eloChange}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ELO Delta */}
        {userEloChange !== 0 && (
          <div 
            className="p-4 rounded-xl border flex items-center justify-around"
            style={{ backgroundColor: `${theme.bgSecondary}80`, borderColor: theme.border }}
          >
            <div>
              <div className="text-xs text-gray-400 font-semibold">Rank Rating Delta</div>
              <div className={`text-2xl font-black font-['Chakra_Petch'] ${userEloChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {userEloChange > 0 ? `+${userEloChange}` : userEloChange} ELO
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-400 font-semibold">Experience Gained</div>
              <div className="text-2xl font-black font-['Chakra_Petch']" style={{ color: theme.primary }}>
                +{isWinner ? 120 : (isDraw ? 50 : 30)} XP
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => { sound.click(); dismissGameOver(); }}
            className="flex-1 py-3 rounded-xl border font-bold text-sm uppercase tracking-wider transition hover:bg-white/10 flex items-center justify-center gap-2"
            style={{ borderColor: theme.border }}
          >
            <span>Hub Lobby</span>
          </button>

          {currentRoom && (
            <button
              onClick={() => {
                sound.click();
                dismissGameOver();
                startGame(currentRoom.code);
              }}
              className="flex-1 py-3 rounded-xl font-bold text-black text-sm uppercase tracking-wider shadow-lg transition hover:scale-105 flex items-center justify-center gap-2"
              style={{
                background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                boxShadow: `0 0 15px ${theme.primaryGlow}`
              }}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Rematch</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

