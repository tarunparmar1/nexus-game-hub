import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { X, LogIn, UserPlus, AlertCircle, ShieldCheck } from 'lucide-react';

export default function AuthModal({ isOpen, onClose }) {
  const { login, register } = useAuth();
  const { theme, avatarPresets, setThemeId } = useTheme();

  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState('cyber-ninja');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    sound.click();

    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        await register({
          username,
          email,
          password,
          avatar,
          theme: theme.id
        });
      }
      sound.win();
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed');
      sound.lose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden"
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
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6" style={{ color: theme.primary }} />
            <div>
              <h2 className="text-xl font-bold font-['Chakra_Petch']">
                {mode === 'login' ? 'Player Login' : 'Register Account'}
              </h2>
              <p className="text-xs text-gray-400">Save your ELO, match stats, and theme</p>
            </div>
          </div>

          <button
            onClick={() => { sound.click(); onClose(); }}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b text-sm font-bold bg-black/20" style={{ borderColor: theme.border }}>
          <button
            type="button"
            onClick={() => { sound.click(); setMode('login'); setError(''); }}
            className={`flex-1 py-3 border-b-2 transition ${
              mode === 'login' ? 'border-b-2' : 'border-transparent text-gray-400'
            }`}
            style={{
              borderColor: mode === 'login' ? theme.primary : 'transparent',
              color: mode === 'login' ? theme.primary : undefined
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { sound.click(); setMode('register'); setError(''); }}
            className={`flex-1 py-3 border-b-2 transition ${
              mode === 'register' ? 'border-b-2' : 'border-transparent text-gray-400'
            }`}
            style={{
              borderColor: mode === 'register' ? theme.primary : 'transparent',
              color: mode === 'register' ? theme.primary : undefined
            }}
          >
            Create Account
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1">
              Username
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={16}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. CyberKnight"
              className="w-full px-3.5 py-2.5 rounded-xl border bg-black/30 text-sm text-white focus:outline-none"
              style={{ borderColor: theme.border }}
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border bg-black/30 text-sm text-white focus:outline-none"
                style={{ borderColor: theme.border }}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border bg-black/30 text-sm text-white focus:outline-none"
              style={{ borderColor: theme.border }}
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
                Select Your Combat Avatar
              </label>
              <div className="grid grid-cols-5 gap-2">
                {avatarPresets.map((p) => {
                  const isSel = avatar === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => { sound.click(); setAvatar(p.id); }}
                      className={`p-2 rounded-xl border flex flex-col items-center justify-center transition ${
                        isSel ? 'ring-2' : 'border-white/10'
                      }`}
                      style={{
                        backgroundColor: `${theme.bgSecondary}80`,
                        borderColor: isSel ? theme.primary : undefined
                      }}
                    >
                      <span className="text-xl">{p.emoji}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl font-bold text-black text-sm uppercase tracking-wider shadow-lg transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 mt-2"
            style={{
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              boxShadow: `0 0 20px ${theme.primaryGlow}`
            }}
          >
            {loading ? 'Processing...' : (mode === 'login' ? 'Sign In' : 'Create Account')}
          </button>
        </form>
      </div>
    </div>
  );
}

