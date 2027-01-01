import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { sound } from '../utils/audio';
import { Pencil, Check, X, UserRound } from 'lucide-react';

export default function PlayerNameBar() {
  const { user, updateProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(user?.username || '');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setNameInput(user?.username || '');
  }, [user?.username]);

  const handleSave = async (e) => {
    e?.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed || trimmed.length < 2) return;
    const finalName = trimmed.slice(0, 20);
    try {
      await updateProfile({ username: finalName });
      localStorage.setItem('nexus_player_name', finalName);
      sound.click();
      setEditing(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch {
      // keep editing state open on error
    }
  };

  return (
    <div className="relative z-40 mt-[64px] w-full border-b-2 border-cyan-500/30 bg-[#0b1020] shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="p-1.5 rounded-lg bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 shrink-0">
            <UserRound className="w-3.5 h-3.5" />
          </span>
          <span className="text-slate-400 font-semibold hidden sm:inline">Playing as:</span>

          {editing ? (
            <form onSubmit={handleSave} className="flex items-center gap-1.5">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={20}
                autoFocus
                placeholder="Enter your name"
                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-cyan-400/60 text-white text-xs font-bold focus:outline-none focus:ring-1 focus:ring-cyan-400 w-36 sm:w-44"
              />
              <button
                type="submit"
                className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 hover:bg-emerald-500/30 cursor-pointer"
                title="Save Name"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setNameInput(user?.username || '');
                  setEditing(false);
                }}
                className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-400/40 hover:bg-rose-500/30 cursor-pointer"
                title="Cancel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-white truncate max-w-[160px] sm:max-w-[220px]">
                {user?.username || 'Player'}
              </span>
              <button
                onClick={() => {
                  sound.click();
                  setEditing(true);
                }}
                className="px-2 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/15 text-cyan-300 font-semibold flex items-center gap-1 transition cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit Name</span>
              </button>
              {savedNotice && (
                <span className="text-emerald-400 font-semibold text-[11px]">Saved!</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
