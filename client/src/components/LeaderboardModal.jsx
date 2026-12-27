import React, { useState, useEffect } from 'react';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { X, Trophy, Medal, Award, Flame, Bot } from 'lucide-react';

export default function LeaderboardModal({ isOpen, onClose }) {
  const { theme, avatarPresets, getRankTier } = useTheme();
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeGameTab, setActiveGameTab] = useState('overall');

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      fetch(`/api/auth/leaderboard?game=${activeGameTab}`)
        .then(res => res.json())
        .then(data => {
          if (data.leaderboard) setLeaderboard(data.leaderboard);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [isOpen, activeGameTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        style={{
          backgroundColor: theme.bgCard,
          borderColor: theme.border,
          color: theme.text
        }}
      >
        {/* Header */}
        <div 
          className="p-5 border-b flex items-center justify-between"
          style={{
            background: `linear-gradient(135deg, ${theme.bgSecondary}, ${theme.bgCard})`,
            borderColor: theme.border
          }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
              style={{
                background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                boxShadow: `0 0 15px ${theme.primaryGlow}`
              }}
            >
              <Trophy className="w-5 h-5 text-black" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-['Chakra_Petch']">Hall of Champions</h2>
              <p className="text-xs text-gray-400">Global Hub Elo & Win Rate Rankings</p>
            </div>
          </div>

          <button
            onClick={() => { sound.click(); onClose(); }}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Game Filter Tabs */}
        <div className="flex border-b px-4 bg-black/20 gap-1" style={{ borderColor: theme.border }}>
          {[
            { id: 'overall', label: '🏆 Overall' },
            { id: 'rocket_league', label: '⚽ Rocket League' },
            { id: 'robot_arena', label: '🤖 Robot Arena' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => { sound.click(); setActiveGameTab(tab.id); }}
              className={`py-2.5 px-3 text-xs font-bold border-b-2 transition ${activeGameTab === tab.id ? '' : 'border-transparent text-gray-400 hover:text-white'}`}
              style={{
                borderColor: activeGameTab === tab.id ? theme.primary : 'transparent',
                color: activeGameTab === tab.id ? theme.primary : undefined
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto flex-1 space-y-2">
          {loading ? (
            <div className="py-12 text-center text-gray-400 text-sm">Loading rankings...</div>
          ) : leaderboard.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">No players ranked yet.</div>
          ) : (
            leaderboard.map((player, idx) => {
              const preset = avatarPresets.find(a => a.id === player.avatar) || avatarPresets[0];
              const tier = getRankTier(player.elo || 1200);

              let rankBadge = (
                <span className="w-7 text-center font-black text-sm text-gray-400">
                  #{idx + 1}
                </span>
              );

              if (idx === 0) {
                rankBadge = <span className="w-7 text-center text-lg">🥇</span>;
              } else if (idx === 1) {
                rankBadge = <span className="w-7 text-center text-lg">🥈</span>;
              } else if (idx === 2) {
                rankBadge = <span className="w-7 text-center text-lg">🥉</span>;
              }

              return (
                <div
                  key={player.id}
                  className="p-3 rounded-xl border flex items-center justify-between transition hover:border-white/20"
                  style={{
                    backgroundColor: `${theme.bgSecondary}70`,
                    borderColor: idx === 0 ? theme.primary : theme.border
                  }}
                >
                  <div className="flex items-center gap-3">
                    {rankBadge}
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg bg-gradient-to-br ${preset.glow} shadow-sm`}>
                      {preset.emoji}
                    </div>
                    <div>
                      <div className="font-bold text-sm flex items-center gap-2">
                        <span>{player.username}</span>
                        {player.isBot && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold flex items-center gap-0.5">
                            <Bot className="w-3 h-3" /> BOT
                          </span>
                        )}
                        <span className={`text-[11px] px-2 py-0.5 rounded-full border ${tier.border} ${tier.bg} ${tier.color} font-semibold`}>
                          {tier.icon} {tier.name}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-400 mt-0.5">
                        Lv.{player.level || 1} • {player.wins || 0}W - {player.losses || 0}L ({player.winRate || 0}% WR)
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-base font-black font-['Chakra_Petch']" style={{ color: theme.primary }}>
                      {player.elo || 1200}
                    </div>
                    <div className="text-[10px] text-gray-400 font-semibold">ELO</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

