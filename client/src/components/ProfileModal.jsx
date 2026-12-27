import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { 
  X, User, Shield, Key, History, Trophy, 
  Check, AlertCircle, Sparkles, Flame, Swords 
} from 'lucide-react';

export default function ProfileModal({ isOpen, onClose }) {
  const { user, updateProfile, token } = useAuth();
  const { theme, allThemes, avatarPresets, getRankTier, setThemeId } = useTheme();

  const [activeTab, setActiveTab] = useState('profile'); // 'profile', 'edit', 'history'
  const [matchHistory, setMatchHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Edit fields
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('');
  const [selectedTheme, setSelectedTheme] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }

  useEffect(() => {
    if (user) {
      setUsername(user.username || '');
      setBio(user.bio || '');
      setSelectedAvatar(user.avatar || 'cyber-ninja');
      setSelectedTheme(user.theme || 'cyberpunk');
    }
  }, [user]);

  useEffect(() => {
    if (isOpen && activeTab === 'history' && token) {
      setLoadingHistory(true);
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.history) setMatchHistory(data.history);
        })
        .catch(() => {})
        .finally(() => setLoadingHistory(false));
    }
  }, [isOpen, activeTab, token]);

  if (!isOpen || !user) return null;

  const userTier = getRankTier(user.elo || 1200);
  const totalGames = (user.wins || 0) + (user.losses || 0) + (user.ties || 0);
  const winRate = totalGames > 0 ? Math.round(((user.wins || 0) / totalGames) * 100) : 0;
  const currentAvatarPreset = avatarPresets.find(a => a.id === (selectedAvatar || user.avatar)) || avatarPresets[0];

  // Calculate XP progress to next level
  // Level = floor(sqrt(xp/100)) + 1 -> Next level xp requirement: (level)^2 * 100
  const curLevel = user.level || 1;
  const nextLevelXp = Math.pow(curLevel, 2) * 100;
  const prevLevelXp = Math.pow(curLevel - 1, 2) * 100;
  const xpInCurrentLevel = Math.max(0, (user.xp || 0) - prevLevelXp);
  const xpNeededForLevel = Math.max(1, nextLevelXp - prevLevelXp);
  const xpProgressPercent = Math.min(100, Math.round((xpInCurrentLevel / xpNeededForLevel) * 100));

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    sound.click();

    try {
      const updates = {
        username,
        bio,
        avatar: selectedAvatar,
        theme: selectedTheme
      };
      if (newPassword) {
        updates.currentPassword = currentPassword;
        updates.newPassword = newPassword;
      }

      await updateProfile(updates);
      setThemeId(selectedTheme);
      setCurrentPassword('');
      setNewPassword('');
      setMessage({ type: 'success', text: 'Profile successfully updated!' });
      sound.win();
      setTimeout(() => setMessage(null), 3500);
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to update profile' });
      sound.lose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        style={{
          backgroundColor: theme.bgCard,
          borderColor: theme.border,
          color: theme.text
        }}
      >
        {/* Header Banner */}
        <div 
          className="p-6 border-b flex items-center justify-between relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${theme.bgSecondary}, ${theme.bgCard})`,
            borderColor: theme.border
          }}
        >
          <div className="flex items-center gap-4">
            <div 
              className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-lg border-2 bg-gradient-to-br ${currentAvatarPreset.glow}`}
              style={{ borderColor: theme.primary }}
            >
              {currentAvatarPreset.emoji}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold font-['Chakra_Petch']">{user.username}</h2>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold border ${userTier.border} ${userTier.bg} ${userTier.color}`}>
                  {userTier.icon} {userTier.name}
                </span>
              </div>
              <p className="text-sm text-gray-400 mt-0.5 italic max-w-md truncate">
                "{user.bio || 'Ready for battle!'}"
              </p>
            </div>
          </div>

          <button
            onClick={() => { sound.click(); onClose(); }}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div 
          className="flex border-b px-6 bg-black/20"
          style={{ borderColor: theme.border }}
        >
          <button
            onClick={() => { sound.click(); setActiveTab('profile'); }}
            className={`py-3 px-4 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
              activeTab === 'profile' ? 'border-b-2' : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
            style={{
              borderColor: activeTab === 'profile' ? theme.primary : 'transparent',
              color: activeTab === 'profile' ? theme.primary : undefined
            }}
          >
            <Trophy className="w-4 h-4" />
            Overview & Stats
          </button>
          <button
            onClick={() => { sound.click(); setActiveTab('edit'); }}
            className={`py-3 px-4 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
              activeTab === 'edit' ? 'border-b-2' : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
            style={{
              borderColor: activeTab === 'edit' ? theme.primary : 'transparent',
              color: activeTab === 'edit' ? theme.primary : undefined
            }}
          >
            <User className="w-4 h-4" />
            Edit Profile & Avatar
          </button>
          <button
            onClick={() => { sound.click(); setActiveTab('history'); }}
            className={`py-3 px-4 font-bold text-sm border-b-2 transition flex items-center gap-2 ${
              activeTab === 'history' ? 'border-b-2' : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
            style={{
              borderColor: activeTab === 'history' ? theme.primary : 'transparent',
              color: activeTab === 'history' ? theme.primary : undefined
            }}
          >
            <History className="w-4 h-4" />
            Match History
          </button>
        </div>

        {/* Feedback Alert */}
        {message && (
          <div className={`mx-6 mt-4 p-3 rounded-xl flex items-center gap-2 text-sm font-medium ${
            message.type === 'success' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
          }`}>
            {message.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{message.text}</span>
          </div>
        )}

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {/* TAB 1: OVERVIEW & STATS */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* Level & XP Progression */}
              <div 
                className="p-4 rounded-xl border"
                style={{ backgroundColor: `${theme.bgSecondary}80`, borderColor: theme.border }}
              >
                <div className="flex items-center justify-between text-sm font-bold mb-2">
                  <div className="flex items-center gap-2">
                    <Flame className="w-4 h-4 text-orange-400" />
                    <span>Level {user.level || 1} Combatant</span>
                  </div>
                  <span className="text-gray-400 text-xs">{user.xp || 0} XP Total</span>
                </div>
                <div className="w-full h-3 rounded-full bg-black/40 overflow-hidden border border-white/10">
                  <div 
                    className="h-full transition-all duration-500 rounded-full"
                    style={{
                      width: `${xpProgressPercent}%`,
                      background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`
                    }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-gray-400 mt-1">
                  <span>{xpInCurrentLevel} / {xpNeededForLevel} XP</span>
                  <span>{xpProgressPercent}% to Lv.{(user.level || 1) + 1}</span>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div 
                  className="p-4 rounded-xl border text-center"
                  style={{ backgroundColor: `${theme.bgSecondary}60`, borderColor: theme.border }}
                >
                  <div className="text-2xl font-black font-['Chakra_Petch']" style={{ color: theme.primary }}>
                    {user.elo || 1200}
                  </div>
                  <div className="text-xs text-gray-400 font-semibold mt-1">ELO Rating</div>
                </div>

                <div 
                  className="p-4 rounded-xl border text-center"
                  style={{ backgroundColor: `${theme.bgSecondary}60`, borderColor: theme.border }}
                >
                  <div className="text-2xl font-black font-['Chakra_Petch'] text-emerald-400">
                    {user.wins || 0}
                  </div>
                  <div className="text-xs text-gray-400 font-semibold mt-1">Wins</div>
                </div>

                <div 
                  className="p-4 rounded-xl border text-center"
                  style={{ backgroundColor: `${theme.bgSecondary}60`, borderColor: theme.border }}
                >
                  <div className="text-2xl font-black font-['Chakra_Petch'] text-rose-400">
                    {user.losses || 0}
                  </div>
                  <div className="text-xs text-gray-400 font-semibold mt-1">Losses</div>
                </div>

                <div 
                  className="p-4 rounded-xl border text-center"
                  style={{ backgroundColor: `${theme.bgSecondary}60`, borderColor: theme.border }}
                >
                  <div className="text-2xl font-black font-['Chakra_Petch'] text-yellow-400">
                    {winRate}%
                  </div>
                  <div className="text-xs text-gray-400 font-semibold mt-1">Win Rate</div>
                </div>
              </div>

              {/* Rank Tier Information Card */}
              <div 
                className="p-4 rounded-xl border flex items-center justify-between"
                style={{ backgroundColor: `${theme.bgSecondary}60`, borderColor: theme.border }}
              >
                <div>
                  <div className="text-xs uppercase font-bold text-gray-400 tracking-wider">Competitive Tier</div>
                  <div className={`text-lg font-bold mt-0.5 flex items-center gap-1.5 ${userTier.color}`}>
                    <span>{userTier.icon}</span>
                    <span>{userTier.name} Division</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-gray-400">Matches Played</div>
                  <div className="text-base font-bold text-gray-200 mt-0.5">{totalGames} Games</div>
                </div>
              </div>

              {/* 3D Game-Specific Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(() => {
                  const rl = user.gameStats?.rocket_league || { matches: 0, wins: 0, goals: 0, assists: 0, saves: 0, mvps: 0, elo: 1200 };
                  const ra = user.gameStats?.robot_arena || { matches: 0, wins: 0, kills: 0, deaths: 0, bestStreak: 0, elo: 1200 };
                  const kd = ra.deaths > 0 ? (ra.kills / ra.deaths).toFixed(2) : ra.kills;
                  return (
                    <>
                      <div className="p-3.5 rounded-xl border space-y-1.5" style={{ backgroundColor: `${theme.bgSecondary}60`, borderColor: theme.border }}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black uppercase text-cyan-400">⚽ Rocket League</span>
                          <span className="text-xs font-black font-['Chakra_Petch']" style={{ color: theme.primary }}>{rl.elo || 1200} ELO</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 text-[11px] text-gray-300">
                          <div><b>{rl.goals || 0}</b> Goals</div>
                          <div><b>{rl.assists || 0}</b> Assists</div>
                          <div><b>{rl.saves || 0}</b> Saves</div>
                          <div><b>{rl.wins || 0}</b> Wins</div>
                          <div><b>{rl.mvps || 0}</b> MVPs</div>
                          <div><b>{rl.matches || 0}</b> Played</div>
                        </div>
                      </div>
                      <div className="p-3.5 rounded-xl border space-y-1.5" style={{ backgroundColor: `${theme.bgSecondary}60`, borderColor: theme.border }}>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black uppercase text-rose-400">🤖 Robot Arena</span>
                          <span className="text-xs font-black font-['Chakra_Petch']" style={{ color: theme.secondary }}>{ra.elo || 1200} ELO</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 text-[11px] text-gray-300">
                          <div><b>{ra.kills || 0}</b> Kills</div>
                          <div><b>{ra.deaths || 0}</b> Deaths</div>
                          <div><b>{kd}</b> K/D</div>
                          <div><b>{ra.wins || 0}</b> Wins</div>
                          <div><b>{ra.bestStreak || 0}</b> Streak</div>
                          <div><b>{ra.matches || 0}</b> Played</div>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          )}

          {/* TAB 2: EDIT PROFILE */}
          {activeTab === 'edit' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              {/* Username & Bio */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
                    Username
                  </label>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    maxLength={16}
                    minLength={3}
                    className="w-full px-4 py-2.5 rounded-xl border bg-black/30 text-white focus:outline-none focus:ring-2 transition"
                    style={{ borderColor: theme.border }}
                  />
                  <p className="text-[11px] text-gray-400 mt-1">3-16 alphanumeric characters.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
                    Bio / Status Message
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={160}
                    rows={2}
                    placeholder="Tell your opponents what you're made of..."
                    className="w-full px-4 py-2 rounded-xl border bg-black/30 text-white focus:outline-none focus:ring-2 transition resize-none"
                    style={{ borderColor: theme.border }}
                  />
                  <div className="text-right text-[11px] text-gray-400">{bio.length}/160</div>
                </div>
              </div>

              {/* Avatar Preset Picker */}
              <div>
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                  Choose Avatar Preset
                </label>
                <div className="grid grid-cols-5 gap-2.5">
                  {avatarPresets.map((preset) => {
                    const isSelected = selectedAvatar === preset.id;
                    return (
                      <button
                        type="button"
                        key={preset.id}
                        onClick={() => { sound.click(); setSelectedAvatar(preset.id); }}
                        className={`p-2.5 rounded-xl border flex flex-col items-center justify-center transition hover:scale-105 relative ${
                          isSelected ? 'ring-2' : 'border-white/10 hover:border-white/30'
                        }`}
                        style={{
                          backgroundColor: `${theme.bgSecondary}90`,
                          borderColor: isSelected ? theme.primary : undefined
                        }}
                      >
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-2xl bg-gradient-to-br ${preset.glow}`}>
                          {preset.emoji}
                        </div>
                        <span className="text-[10px] font-bold text-gray-300 mt-1 truncate max-w-full">
                          {preset.name}
                        </span>
                        {isSelected && (
                          <div 
                            className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[10px] text-black font-black"
                            style={{ backgroundColor: theme.primary }}
                          >
                            ✓
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme Preference Selection */}
              <div>
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-2">
                  Default Game Hub Theme & Color Palette
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {Object.values(allThemes).map((t) => {
                    const isSelected = selectedTheme === t.id;
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => { sound.click(); setSelectedTheme(t.id); }}
                        className={`p-3 rounded-xl border text-left transition flex items-center justify-between ${
                          isSelected ? 'ring-2' : 'border-white/10'
                        }`}
                        style={{
                          backgroundColor: `${theme.bgSecondary}90`,
                          borderColor: isSelected ? t.primary : undefined
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span 
                            className="w-4 h-4 rounded-full shadow-sm"
                            style={{ backgroundColor: t.primary, boxShadow: `0 0 10px ${t.primaryGlow}` }}
                          />
                          <span className="text-xs font-bold">{t.name}</span>
                        </div>
                        {isSelected && <Sparkles className="w-3.5 h-3.5" style={{ color: t.primary }} />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Change Password (Optional) */}
              <div 
                className="p-4 rounded-xl border space-y-3"
                style={{ backgroundColor: `${theme.bgSecondary}40`, borderColor: theme.border }}
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-300">
                  <Key className="w-3.5 h-3.5 text-yellow-400" />
                  <span>Change Password (Leave blank to keep current)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    placeholder="Current Password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="px-3 py-2 rounded-lg border bg-black/30 text-sm text-white focus:outline-none"
                    style={{ borderColor: theme.border }}
                  />
                  <input
                    type="password"
                    placeholder="New Password (min 6 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={6}
                    className="px-3 py-2 rounded-lg border bg-black/30 text-sm text-white focus:outline-none"
                    style={{ borderColor: theme.border }}
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl font-bold text-black text-sm uppercase tracking-wider shadow-lg transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
                style={{
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  boxShadow: `0 0 20px ${theme.primaryGlow}`
                }}
              >
                {saving ? 'Saving Updates...' : 'Save Profile Changes'}
              </button>
            </form>
          )}

          {/* TAB 3: MATCH HISTORY */}
          {activeTab === 'history' && (
            <div>
              {loadingHistory ? (
                <div className="py-12 text-center text-gray-400 text-sm">
                  Loading match records...
                </div>
              ) : matchHistory.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <Swords className="w-8 h-8 text-gray-500 mx-auto" />
                  <p className="text-gray-400 text-sm font-semibold">No matches recorded yet</p>
                  <p className="text-gray-500 text-xs">Jump into matchmaking or an arena to start building your record!</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {matchHistory.map((match) => {
                    const isP1 = match.player1.id === user.id;
                    const opponent = isP1 ? match.player2 : match.player1;
                    const myChange = isP1 ? match.player1.eloChange : match.player2.eloChange;
                    const isWin = match.winnerId === user.id;
                    const isDraw = match.isDraw;

                    let resultLabel = 'Defeat';
                    let resultColor = 'text-rose-400 bg-rose-500/10 border-rose-500/30';
                    if (isDraw) {
                      resultLabel = 'Draw';
                      resultColor = 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30';
                    } else if (isWin) {
                      resultLabel = 'Victory';
                      resultColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
                    }

                    const oppPreset = avatarPresets.find(a => a.id === opponent.avatar) || avatarPresets[0];

                    return (
                      <div
                        key={match.id}
                        className="p-3.5 rounded-xl border flex items-center justify-between transition hover:border-white/20"
                        style={{ backgroundColor: `${theme.bgSecondary}60`, borderColor: theme.border }}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-wider border ${resultColor}`}>
                            {resultLabel}
                          </span>
                          <div>
                            <div className="font-bold text-sm capitalize flex items-center gap-2">
                              <span>{match.gameType.replace('connect4', 'Connect 4').replace('battleship', 'Find Diamond').replace('rocket_league', 'Rocket League').replace('robot_arena', 'Robot Arena').replace('snake', 'Cyber Snake')}</span>
                              <span className="text-xs text-gray-400 font-normal">vs</span>
                              <span className="text-xs text-gray-200 font-semibold flex items-center gap-1">
                                <span>{oppPreset.emoji}</span>
                                <span>{opponent.username}</span>
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-400 mt-0.5">
                              {new Date(match.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className={`font-black text-sm ${myChange >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {myChange > 0 ? `+${myChange}` : myChange} ELO
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

