import React, { createContext, useContext, useState, useEffect } from 'react';
import { HUB_THEMES, GAME_THEMES, AVATAR_PRESETS, RANK_TIERS, getRankTier } from './themes.js';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(() => {
    return localStorage.getItem('nexus_theme') || 'cyberpunk';
  });

  const activeTheme = HUB_THEMES[themeId] || HUB_THEMES.cyberpunk;

  useEffect(() => {
    localStorage.setItem('nexus_theme', themeId);
    // Apply CSS variables to root
    const root = document.documentElement;
    root.style.setProperty('--theme-bg', activeTheme.bg);
    root.style.setProperty('--theme-bg-secondary', activeTheme.bgSecondary);
    root.style.setProperty('--theme-card', activeTheme.bgCard);
    root.style.setProperty('--theme-border', activeTheme.border);
    root.style.setProperty('--theme-primary', activeTheme.primary);
    root.style.setProperty('--theme-secondary', activeTheme.secondary);
    root.style.setProperty('--theme-accent', activeTheme.accent);
  }, [themeId, activeTheme]);

  return (
    <ThemeContext.Provider value={{
      themeId,
      setThemeId,
      theme: activeTheme,
      allThemes: HUB_THEMES,
      gameThemes: GAME_THEMES,
      avatarPresets: AVATAR_PRESETS,
      rankTiers: RANK_TIERS,
      getRankTier
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

