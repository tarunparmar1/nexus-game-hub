import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import {
  Gamepad2,
  Trophy,
  Volume2,
  VolumeX,
  Palette,
  LogIn,
  LogOut,
  Sparkles,
  UserRound,
  Medal,
  CircleDot
} from 'lucide-react';

export default function Navbar({ onOpenProfile, onOpenLeaderboard, onOpenAuth }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { connected, publicRooms } = useSocket();
  const { themeId, setThemeId, allThemes, theme, avatarPresets, getRankTier } = useTheme();
  const [muted, setMuted] = useState(() => sound.isMuted());
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  const handleToggleSound = () => {
    const isMuted = sound.toggleMute();
    setMuted(isMuted);
    if (!isMuted) sound.click();
  };

  const handleSelectTheme = (id) => {
    setThemeId(id);
    setShowThemeMenu(false);
    sound.click();
  };

  const userAvatarPreset = avatarPresets.find((a) => a.id === user?.avatar) || avatarPresets[0];
  const userTier = getRankTier(user?.elo || 1200);
  const activePlayersCount = (publicRooms || []).reduce((acc, r) => acc + (r.playersCount || 0), 0);

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-[100] border-b backdrop-blur-xl px-4 sm:px-6 py-3 transition-colors duration-300"
      style={{
        backgroundColor: 'rgba(6, 9, 19, 0.86)',
        borderColor: 'rgba(148, 163, 184, 0.12)'
      }}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => sound.click()}>
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg transition-transform hover:scale-105"
            style={{
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              boxShadow: `0 0 18px ${theme.primaryGlow}`
            }}
          >
            <Gamepad2 className="w-5 h-5 text-slate-950" strokeWidth={2.4} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg sm:text-xl tracking-wider uppercase font-['Chakra_Petch'] text-white">
                NEXUS
              </span>
              <span
                className="text-[10px] px-2 py-0.5 rounded-md font-bold uppercase tracking-widest border"
                style={{
                  backgroundColor: `${theme.primary}18`,
                  color: theme.primary,
                  borderColor: `${theme.primary}45`
                }}
              >
                ARCADE
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
              <CircleDot
                className={`w-3 h-3 ${connected ? 'text-emerald-400 animate-pulse' : 'text-rose-500'}`}
                strokeWidth={2.5}
              />
              <span>
                {connected
                  ? activePlayersCount > 0
                    ? `${activePlayersCount} In Arenas`
                    : 'Servers Online'
                  : 'Connecting...'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Leaderboard Button */}
          {/* <button
            onClick={() => { sound.click(); onOpenLeaderboard(); }}
            aria-label="Open leaderboard"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition border border-slate-700/60 bg-slate-900/70 text-slate-100 hover:border-cyan-400/50 hover:bg-slate-800/80"
          >
            <Trophy className="w-4 h-4 text-amber-400" strokeWidth={2} />
            <span className="hidden sm:inline">Leaderboard</span> */}
          {/* </button> */}

          {/* Theme Dropdown */}
          <div className="relative">
            <button
              onClick={() => { sound.click(); setShowThemeMenu(!showThemeMenu); }}
              aria-label="Change arcade theme"
              className="p-2 rounded-xl transition border border-slate-700/60 bg-slate-900/70 hover:border-cyan-400/50 hover:bg-slate-800/80 flex items-center"
              style={{ color: theme.primary }}
            >
              <Palette className="w-4 h-4" strokeWidth={2} />
            </button>

            {showThemeMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-700/70 bg-[#0d1324] p-2 shadow-2xl z-50">
                <div className="text-[10px] font-bold text-slate-400 px-3 py-1.5 uppercase tracking-widest">
                  Arcade Themes
                </div>
                {Object.values(allThemes).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handleSelectTheme(t.id)}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between transition hover:bg-white/5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: t.primary, boxShadow: `0 0 8px ${t.primaryGlow}` }}
                      />
                      <span style={{ color: themeId === t.id ? theme.primary : '#e2e8f0' }}>
                        {t.name}
                      </span>
                    </div>
                    {themeId === t.id && <Sparkles className="w-3.5 h-3.5" style={{ color: theme.primary }} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sound Toggle */}
          <button
            onClick={handleToggleSound}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-xl transition border border-slate-700/60 bg-slate-900/70 hover:border-cyan-400/50 hover:bg-slate-800/80"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" strokeWidth={2} />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" strokeWidth={2} />
            )}
          </button>

          {/* Profile / Auth
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => { sound.click(); onOpenProfile(); }}
                aria-label="Open player profile"
                className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-slate-700/60 bg-slate-900/80 transition hover:border-cyan-400/50 hover:bg-slate-800/80"
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center bg-gradient-to-br ${userAvatarPreset.glow}`}>
                  <UserRound className="w-4 h-4 text-white" strokeWidth={2.2} />
                </div>
                <div className="text-left hidden md:block">
                  <div className="text-xs font-bold leading-none flex items-center gap-1.5 text-white">
                    <span>{user.username}</span>
                    <Medal className="w-3.5 h-3.5 text-amber-400" strokeWidth={2} />
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5 font-mono">
                    Lv.{user.level || 1} • {user.elo || 1200} ELO
                  </div>
                </div>
              </button>

              <button
                onClick={() => { sound.click(); logout(); }}
                aria-label="Log out"
                className="p-2 rounded-xl border border-slate-700/60 bg-slate-900/70 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition"
              >
                <LogOut className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => { sound.click(); onOpenAuth(); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-950 shadow-lg transition hover:scale-105"
              style={{
                background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                boxShadow: `0 0 18px ${theme.primaryGlow}`
              }}
            >
              <LogIn className="w-4 h-4" strokeWidth={2.2} />
              <span>Sign In</span>
            </button>
          )} */}
        </div>
      </div>
    </nav>
  );
}
