// ============================================================================
// GAME HUB THEME CONFIGURATION
// Colors, palettes, neon glows, gradients, and game-specific styles
// ============================================================================

export const HUB_THEMES = {
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    description: 'High contrast neon cyan and hot pink cyber aesthetic',
    bg: '#0a0b10',
    bgSecondary: '#121422',
    bgCard: '#16192b',
    border: '#242b47',
    primary: '#00f0ff',
    primaryHover: '#38f3ff',
    primaryGlow: 'rgba(0, 240, 255, 0.45)',
    secondary: '#ff007f',
    secondaryHover: '#ff3399',
    secondaryGlow: 'rgba(255, 0, 127, 0.45)',
    accent: '#a855f7',
    accentGlow: 'rgba(168, 85, 247, 0.45)',
    success: '#00ff88',
    warning: '#ffea00',
    danger: '#ff3366',
    text: '#f1f5f9',
    textMuted: '#94a3b8',
    headerGradient: 'from-cyan-400 via-fuchsia-500 to-indigo-500',
    badge: 'border-cyan-500/50 text-cyan-400 bg-cyan-500/10'
  },
  synthwave: {
    id: 'synthwave',
    name: 'Sunset Synthwave',
    description: 'Warm retro sunset vibes with magenta and golden amber',
    bg: '#0f0b1a',
    bgSecondary: '#18122b',
    bgCard: '#21193d',
    border: '#3b2d6a',
    primary: '#ff388e',
    primaryHover: '#ff5c9f',
    primaryGlow: 'rgba(255, 56, 142, 0.45)',
    secondary: '#ffb020',
    secondaryHover: '#ffc14d',
    secondaryGlow: 'rgba(255, 176, 32, 0.45)',
    accent: '#8b5cf6',
    accentGlow: 'rgba(139, 92, 246, 0.45)',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    text: '#faf5ff',
    textMuted: '#c4b5fd',
    headerGradient: 'from-pink-500 via-purple-500 to-amber-400',
    badge: 'border-pink-500/50 text-pink-400 bg-pink-500/10'
  },
  matrix: {
    id: 'matrix',
    name: 'Emerald Matrix',
    description: 'Hacker terminal green with pitch black depths',
    bg: '#050c07',
    bgSecondary: '#09180d',
    bgCard: '#0f2615',
    border: '#174022',
    primary: '#00ff66',
    primaryHover: '#33ff85',
    primaryGlow: 'rgba(0, 255, 102, 0.45)',
    secondary: '#10b981',
    secondaryHover: '#34d399',
    secondaryGlow: 'rgba(16, 185, 129, 0.45)',
    accent: '#84cc16',
    accentGlow: 'rgba(132, 204, 22, 0.45)',
    success: '#00ff66',
    warning: '#eab308',
    danger: '#f43f5e',
    text: '#ecfdf5',
    textMuted: '#6ee7b7',
    headerGradient: 'from-green-400 via-emerald-400 to-lime-400',
    badge: 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10'
  },
  nebula: {
    id: 'nebula',
    name: 'Cosmic Nebula',
    description: 'Deep galaxy purple with ethereal star-blue highlights',
    bg: '#0a0915',
    bgSecondary: '#121028',
    bgCard: '#1a173b',
    border: '#2e2863',
    primary: '#a855f7',
    primaryHover: '#be78fa',
    primaryGlow: 'rgba(168, 85, 247, 0.45)',
    secondary: '#3b82f6',
    secondaryHover: '#60a5fa',
    secondaryGlow: 'rgba(59, 130, 246, 0.45)',
    accent: '#ec4899',
    accentGlow: 'rgba(236, 72, 153, 0.45)',
    success: '#10b981',
    warning: '#fbbf24',
    danger: '#f43f5e',
    text: '#f8fafc',
    textMuted: '#cbd5e1',
    headerGradient: 'from-purple-400 via-violet-400 to-blue-400',
    badge: 'border-purple-500/50 text-purple-400 bg-purple-500/10'
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson Abyss',
    description: 'Aggressive ruby red with volcanic ember glow',
    bg: '#0e0708',
    bgSecondary: '#1c0f11',
    bgCard: '#2b1417',
    border: '#4a2025',
    primary: '#ff3344',
    primaryHover: '#ff5c6a',
    primaryGlow: 'rgba(255, 51, 68, 0.45)',
    secondary: '#ff8800',
    secondaryHover: '#ffa333',
    secondaryGlow: 'rgba(255, 136, 0, 0.45)',
    accent: '#e11d48',
    accentGlow: 'rgba(225, 29, 72, 0.45)',
    success: '#10b981',
    warning: '#f59e0b',
    danger: '#ef4444',
    text: '#fff1f2',
    textMuted: '#fda4af',
    headerGradient: 'from-red-500 via-rose-500 to-orange-400',
    badge: 'border-red-500/50 text-red-400 bg-red-500/10'
  }
};

// ============================================================================
// GAME-SPECIFIC COLOR PALETTES
// ============================================================================

export const GAME_THEMES = {
  // CONNECT 4
  connect4: {
    boardBg: '#131b2e',
    boardBorder: '#1e293b',
    boardGlow: '0 0 30px rgba(0, 240, 255, 0.25)',
    slotEmpty: '#0a0d18',
    p1: {
      color: '#ff2d55',
      name: 'Ruby (Player 1)',
      glow: '0 0 16px rgba(255, 45, 85, 0.8)',
      gradient: 'from-rose-500 to-red-600',
      shadow: '#991b1b'
    },
    p2: {
      color: '#00f0ff',
      name: 'Cyan (Player 2 / Bot)',
      glow: '0 0 16px rgba(0, 240, 255, 0.8)',
      gradient: 'from-cyan-400 to-blue-500',
      shadow: '#075985'
    },
    winningGlow: '0 0 25px #ffea00, 0 0 50px #ffea00',
    indicatorDrop: 'rgba(255, 255, 255, 0.15)'
  },

  // BATTLESHIP
  battleship: {
    oceanGrid: '#091522',
    oceanGridLine: '#13283f',
    radarGreen: '#00ff88',
    radarSweep: 'rgba(0, 255, 136, 0.2)',
    shipPlaced: '#38bdf8',
    shipBorder: '#0284c7',
    hitCell: {
      bg: '#ff2d55',
      border: '#f43f5e',
      glow: '0 0 14px rgba(255, 45, 85, 0.9)'
    },
    missCell: {
      bg: '#1e293b',
      border: '#334155',
      dot: '#64748b'
    },
    sunkGlow: '0 0 20px rgba(239, 68, 68, 0.9)'
  },

  // SPEED WORD DUEL (WORDLE CLASH)
  wordle: {
    tileEmpty: {
      bg: '#0f1422',
      border: '#1e293b',
      text: '#f8fafc'
    },
    tileActive: {
      bg: '#172036',
      border: '#38bdf8',
      glow: '0 0 12px rgba(56, 189, 248, 0.4)'
    },
    tileCorrect: { // Green: Correct letter & position
      bg: '#15803d',
      border: '#22c55e',
      text: '#ffffff',
      glow: '0 0 14px rgba(34, 197, 94, 0.6)'
    },
    tilePresent: { // Yellow: In word, wrong position
      bg: '#a16207',
      border: '#eab308',
      text: '#ffffff',
      glow: '0 0 14px rgba(234, 179, 8, 0.6)'
    },
    tileAbsent: { // Dark Gray: Not in word
      bg: '#1e293b',
      border: '#334155',
      text: '#94a3b8'
    },
    opponentPreview: {
      bg: '#121626',
      border: '#1f293d'
    }
  },

  // NEON TANKS BATTLE ARENA
  tanks: {
    canvasBg: '#090b14',
    gridLines: '#131728',
    wallColor: '#1e293b',
    wallBorder: '#38bdf8',
    wallGlow: 'rgba(56, 189, 248, 0.4)',
    p1: {
      body: '#00f0ff',
      turret: '#38bdf8',
      laser: '#00f0ff',
      trail: 'rgba(0, 240, 255, 0.4)'
    },
    p2: {
      body: '#ff007f',
      turret: '#ff3399',
      laser: '#ff007f',
      trail: 'rgba(255, 0, 127, 0.4)'
    },
    bot: {
      body: '#ff3344',
      turret: '#ff6677',
      laser: '#ff3344',
      trail: 'rgba(255, 51, 68, 0.4)'
    },
    powerupShield: '#00ff88',
    powerupSpeed: '#ffea00',
    powerupTriple: '#a855f7'
  },

  // CYBER SNAKE DUEL
  snake: {
    canvasBg: '#090b14',
    gridLines: '#121626',
    border: '#242b47',
    borderGlow: '0 0 25px rgba(0, 240, 255, 0.25)',
    p1: {
      head: '#00f0ff',
      body: '#0284c7',
      glow: '0 0 12px #00f0ff'
    },
    p2: {
      head: '#ff007f',
      body: '#be185d',
      glow: '0 0 12px #ff007f'
    },
    bot: {
      head: '#a855f7',
      body: '#7e22ce',
      glow: '0 0 12px #a855f7'
    },
    food: {
      normal: '#00ff88',
      bonus: '#ffea00',
      glow: '0 0 14px #00ff88'
    }
  },

  // CYBER RACERS: NEON CIRCUIT
  racing: {
    trackAsphalt: '#0d111a',
    trackKerb1: '#ff0055',
    trackKerb2: '#ffffff',
    trackBorder: '#242b47',
    offroad: '#07090e',
    boostPad: '#00f0ff',
    boostGlow: '0 0 18px rgba(0, 240, 255, 0.8)',
    p1: {
      body: '#00f0ff',
      spoiler: '#38bdf8',
      trail: 'rgba(0, 240, 255, 0.6)'
    },
    p2: {
      body: '#ff007f',
      spoiler: '#ff3399',
      trail: 'rgba(255, 0, 127, 0.6)'
    },
    bot: {
      body: '#a855f7',
      spoiler: '#be78fa',
      trail: 'rgba(168, 85, 247, 0.6)'
    }
  },

  // NEXUS ROCKET LEAGUE: CYBERBALL ARENA (3D)
  rocket_league: {
    floor: '#0d1424',
    floorLine: '#1e3a5f',
    wallColor: '#132038',
    wallGrid: '#00f0ff',
    stadiumBg: '#060a14',
    ballCore: '#ffffff',
    ballGlow: '#00f0ff',
    teamBlue: {
      name: 'BLUE',
      primary: '#00d4ff',
      secondary: '#0066ff',
      goalGlow: '#00d4ff',
      accent: '#38bdf8'
    },
    teamOrange: {
      name: 'ORANGE',
      primary: '#ff6a00',
      secondary: '#ff0055',
      goalGlow: '#ff6a00',
      accent: '#fb923c'
    },
    boostPad: '#ffea00',
    shieldColor: '#00ff88'
  },

  // NEXUS ROBOT ARENA: CYBER WARFARE FPS (3D)
  robot_arena: {
    arenaBg: '#070912',
    floor: '#111626',
    wall: '#1b233a',
    platform: '#232e4c',
    trim: '#00f0ff',
    trimAlt: '#ff007f',
    fogColor: '#070912',
    fogNear: 28,
    fogFar: 95,
    healthColor: '#00ff88',
    shieldColor: '#00d4ff',
    overchargeColor: '#ffea00',
    empColor: '#a855f7',
    enemyGlow: '#ff3366',
    weaponAccent: '#00f0ff'
  }
};

// Dynamic theme-aware colors for the 3D games so all 5 hub themes apply seamlessly
export function getDynamic3DTheme(gameId, hubThemeId = 'cyberpunk') {
  const hub = HUB_THEMES[hubThemeId] || HUB_THEMES.cyberpunk;
  if (gameId === 'rocket_league') {
    return {
      ...GAME_THEMES.rocket_league,
      floor: hub.bgSecondary,
      stadiumBg: hub.bg,
      wallColor: hub.bgCard,
      wallGrid: hub.primary,
      ballGlow: hub.primary,
      teamBlue: {
        name: 'ALPHA',
        primary: hub.primary,
        secondary: '#0ea5e9',
        goalGlow: hub.primary,
        accent: hub.primaryHover
      },
      teamOrange: {
        name: 'OMEGA',
        primary: hub.secondary,
        secondary: hub.accent,
        goalGlow: hub.secondary,
        accent: hub.secondaryHover
      },
      boostPad: hub.warning,
      shieldColor: hub.success,
      hudPrimary: hub.primary,
      hudSecondary: hub.secondary,
      hudCard: hub.bgCard,
      hudBorder: hub.border
    };
  }
  if (gameId === 'robot_arena') {
    return {
      ...GAME_THEMES.robot_arena,
      arenaBg: hub.bg,
      fogColor: hub.bg,
      floor: hub.bgSecondary,
      wall: hub.bgCard,
      platform: hub.border,
      trim: hub.primary,
      trimAlt: hub.secondary,
      healthColor: hub.success,
      shieldColor: hub.primary,
      overchargeColor: hub.warning,
      empColor: hub.accent,
      enemyGlow: hub.danger,
      weaponAccent: hub.primary,
      hudPrimary: hub.primary,
      hudSecondary: hub.secondary,
      hudCard: hub.bgCard,
      hudBorder: hub.border
    };
  }
  return GAME_THEMES[gameId] || hub;
}

// ============================================================================
// PLAYER AVATAR PRESETS & TIERS
// ============================================================================

export const AVATAR_PRESETS = [
  { id: 'cyber-ninja', name: 'Cyber Ninja', emoji: '🥷', glow: 'from-cyan-500 to-blue-600', ring: 'ring-cyan-400' },
  { id: 'neon-wizard', name: 'Neon Mage', emoji: '🧙‍♂️', glow: 'from-purple-500 to-indigo-600', ring: 'ring-purple-400' },
  { id: 'arcade-robot', name: 'Robo Striker', emoji: '🤖', glow: 'from-emerald-400 to-teal-600', ring: 'ring-emerald-400' },
  { id: 'cosmic-pilot', name: 'Astro Ace', emoji: '🧑‍🚀', glow: 'from-amber-400 to-orange-600', ring: 'ring-amber-400' },
  { id: 'shadow-assassin', name: 'Shadow Ops', emoji: '👤', glow: 'from-rose-500 to-red-700', ring: 'ring-rose-400' },
  { id: 'pixel-dragon', name: 'Mecha Dragon', emoji: '🐉', glow: 'from-pink-500 to-rose-600', ring: 'ring-pink-400' },
  { id: 'synth-skull', name: 'Ghost Hacker', emoji: '💀', glow: 'from-teal-400 to-cyan-600', ring: 'ring-teal-400' },
  { id: 'hyper-alien', name: 'Xeno Warlord', emoji: '👽', glow: 'from-lime-400 to-green-600', ring: 'ring-lime-400' },
  { id: 'phoenix', name: 'Sun Phoenix', emoji: '🦅', glow: 'from-yellow-400 to-red-600', ring: 'ring-yellow-400' },
  { id: 'glitch-cat', name: 'Glitch Cat', emoji: '😼', glow: 'from-fuchsia-400 to-pink-600', ring: 'ring-fuchsia-400' }
];

export const RANK_TIERS = [
  { name: 'Bronze', minElo: 0, color: 'text-amber-600', border: 'border-amber-700', bg: 'bg-amber-950/40', icon: '🥉' },
  { name: 'Silver', minElo: 1100, color: 'text-slate-300', border: 'border-slate-400', bg: 'bg-slate-800/40', icon: '🥈' },
  { name: 'Gold', minElo: 1300, color: 'text-yellow-400', border: 'border-yellow-500', bg: 'bg-yellow-950/40', icon: '🥇' },
  { name: 'Platinum', minElo: 1500, color: 'text-cyan-300', border: 'border-cyan-400', bg: 'bg-cyan-950/40', icon: '💠' },
  { name: 'Diamond', minElo: 1750, color: 'text-indigo-300', border: 'border-indigo-400', bg: 'bg-indigo-950/40', icon: '💎' },
  { name: 'Master', minElo: 2000, color: 'text-purple-300', border: 'border-purple-400', bg: 'bg-purple-950/40', icon: '👑' },
  { name: 'Grandmaster', minElo: 2300, color: 'text-rose-400', border: 'border-rose-500', bg: 'bg-rose-950/40', icon: '⚡' }
];

export function getRankTier(elo = 1200) {
  for (let i = RANK_TIERS.length - 1; i >= 0; i--) {
    if (elo >= RANK_TIERS[i].minElo) {
      return RANK_TIERS[i];
    }
  }
  return RANK_TIERS[0];
}

