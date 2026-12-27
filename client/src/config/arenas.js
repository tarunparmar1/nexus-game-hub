// ============================================================================
// NEXUS 3D ARENA THEMES REGISTRY
// Multiple selectable arenas for Rocket League & Robot Arena FPS
// ============================================================================

export const ROCKET_LEAGUE_ARENAS = [
  {
    id: 'cyber_stadium',
    name: 'Cyber Neon Stadium',
    icon: '🌃',
    description: 'Classic dark cyberpunk arena with electric cyan & neon orange goals.',
    overrideColors: null // Follows player's active NEXUS hub theme
  },
  {
    id: 'sunset_synthwave',
    name: 'Solar Synthwave Bowl',
    icon: '🌅',
    description: 'Retro sunset horizon with magenta & golden amber stadium lights.',
    overrideColors: {
      stadiumBg: '#12071d',
      floor: '#1f1035',
      wallColor: '#311a54',
      wallGrid: '#ff388e',
      ballGlow: '#ffb020',
      boostPad: '#ffea00',
      teamBlue: { name: 'ALPHA', primary: '#ff388e', secondary: '#a855f7', goalGlow: '#ff388e', accent: '#ff5c9f' },
      teamOrange: { name: 'OMEGA', primary: '#ffb020', secondary: '#f97316', goalGlow: '#ffb020', accent: '#fcd34d' }
    }
  },
  {
    id: 'frost_dome',
    name: 'Arctic Frost Dome',
    icon: '❄️',
    description: 'Glacial ice-blue pitch with crisp white floodlights and crimson opposing net.',
    overrideColors: {
      stadiumBg: '#06131f',
      floor: '#0d2236',
      wallColor: '#193a58',
      wallGrid: '#7dd3fc',
      ballGlow: '#e0f2fe',
      boostPad: '#38bdf8',
      teamBlue: { name: 'FROST', primary: '#38bdf8', secondary: '#0ea5e9', goalGlow: '#38bdf8', accent: '#bae6fd' },
      teamOrange: { name: 'FLARE', primary: '#fb7185', secondary: '#f43f5e', goalGlow: '#fb7185', accent: '#fda4af' }
    }
  },
  {
    id: 'inferno_colosseum',
    name: 'Inferno Colosseum',
    icon: '🌋',
    description: 'Volcanic dark obsidian pitch with molten ember lighting.',
    overrideColors: {
      stadiumBg: '#140606',
      floor: '#240c0c',
      wallColor: '#3d1515',
      wallGrid: '#ff5500',
      ballGlow: '#ff8800',
      boostPad: '#ffea00',
      teamBlue: { name: 'EMBER', primary: '#ff8800', secondary: '#ea580c', goalGlow: '#ff8800', accent: '#fdba74' },
      teamOrange: { name: 'CRIMSON', primary: '#ff2244', secondary: '#be123c', goalGlow: '#ff2244', accent: '#fda4af' }
    }
  },
  {
    id: 'emerald_grid',
    name: 'Emerald Matrix Grid',
    icon: '🟩',
    description: 'Hacker terminal green pitch inside a deep obsidian cyber vault.',
    overrideColors: {
      stadiumBg: '#030d06',
      floor: '#071c0e',
      wallColor: '#0f331c',
      wallGrid: '#00ff66',
      ballGlow: '#84cc16',
      boostPad: '#a3e635',
      teamBlue: { name: 'MATRIX', primary: '#00ff66', secondary: '#10b981', goalGlow: '#00ff66', accent: '#6ee7b7' },
      teamOrange: { name: 'PULSE', primary: '#facc15', secondary: '#eab308', goalGlow: '#facc15', accent: '#fef08a' }
    }
  }
];

export const ROBOT_ARENA_MAPS = [
  {
    id: 'cyber_facility',
    name: 'Cyber Military Facility',
    icon: '🌃',
    description: 'High-contrast neon arena following your active NEXUS theme.',
    overrideColors: null
  },
  {
    id: 'desert_outpost',
    name: 'Solar Desert Outpost',
    icon: '🏜️',
    description: 'Warm sandstone bunkers under a hazy amber sky.',
    overrideColors: {
      arenaBg: '#1c1209',
      fogColor: '#1c1209',
      floor: '#2e1f12',
      wall: '#4a331e',
      platform: '#5e4228',
      trim: '#ffb020',
      trimAlt: '#ff6a00'
    }
  },
  {
    id: 'arctic_lab',
    name: 'Arctic Research Lab',
    icon: '❄️',
    description: 'Frozen steel facility with glacial cyan & frost-white lighting.',
    overrideColors: {
      arenaBg: '#06131f',
      fogColor: '#06131f',
      floor: '#0e2438',
      wall: '#1a3c5c',
      platform: '#265178',
      trim: '#7dd3fc',
      trimAlt: '#38bdf8'
    }
  },
  {
    id: 'crimson_foundry',
    name: 'Crimson Foundry',
    icon: '🔥',
    description: 'Volcanic industrial forge lit by ruby red & ember orange trims.',
    overrideColors: {
      arenaBg: '#140608',
      fogColor: '#140608',
      floor: '#240b0f',
      wall: '#3d151b',
      platform: '#571e26',
      trim: '#ff3344',
      trimAlt: '#ff8800'
    }
  },
  {
    id: 'matrix_core',
    name: 'Matrix Mainframe Core',
    icon: '🟩',
    description: 'Pitch-black simulation grid lit with emerald terminal neon.',
    overrideColors: {
      arenaBg: '#030c06',
      fogColor: '#030c06',
      floor: '#081b0e',
      wall: '#11331c',
      platform: '#194a28',
      trim: '#00ff66',
      trimAlt: '#84cc16'
    }
  }
];

export function resolveArenaColors(gameType, arenaId, baseThemeColors) {
  const list = gameType === 'rocket_league' ? ROCKET_LEAGUE_ARENAS : ROBOT_ARENA_MAPS;
  const found = list.find(a => a.id === arenaId);
  if (!found || !found.overrideColors) return baseThemeColors;
  return { ...baseThemeColors, ...found.overrideColors };
}
