// ============================================================================
// ROBOT ARENA FPS — CENTRALIZED MAP CONFIGURATION
// Single source of truth for map metadata, lighting, atmosphere & shared bounds.
// Shared OBSTACLES & MAP_HALF match server/games/robotArena.js RA_MAP exactly
// so multiplayer collisions stay 100% synchronized.
// ============================================================================

export const MAP_HALF = 44;
export const MAP_HEIGHT = 16;

// Exact match with server/games/robotArena.js -> RA_MAP.obstacles
export const OBSTACLES = [
  { id: 'center_plat', x: 0, y: 0, z: 0, w: 12, h: 2.6, d: 12 },
  { id: 'ramp_n', x: 0, y: 0, z: -8, w: 5, h: 1.3, d: 4 },
  { id: 'ramp_s', x: 0, y: 0, z: 8, w: 5, h: 1.3, d: 4 },
  { id: 'ramp_w', x: -8, y: 0, z: 0, w: 4, h: 1.3, d: 5 },
  { id: 'ramp_e', x: 8, y: 0, z: 0, w: 4, h: 1.3, d: 5 },
  { id: 'tower_nw', x: -20, y: 0, z: -20, w: 7, h: 8, d: 7 },
  { id: 'tower_ne', x: 20, y: 0, z: -20, w: 7, h: 8, d: 7 },
  { id: 'tower_sw', x: -20, y: 0, z: 20, w: 7, h: 8, d: 7 },
  { id: 'tower_se', x: 20, y: 0, z: 20, w: 7, h: 8, d: 7 },
  { id: 'wall_n', x: 0, y: 0, z: -18, w: 14, h: 3.2, d: 1.8 },
  { id: 'wall_s', x: 0, y: 0, z: 18, w: 14, h: 3.2, d: 1.8 },
  { id: 'wall_w', x: -18, y: 0, z: 0, w: 1.8, h: 3.2, d: 14 },
  { id: 'wall_e', x: 18, y: 0, z: 0, w: 1.8, h: 3.2, d: 14 },
  { id: 'bunk_nw', x: -34, y: 0, z: -8, w: 4, h: 3.5, d: 8 },
  { id: 'bunk_ne', x: 34, y: 0, z: 8, w: 4, h: 3.5, d: 8 },
  { id: 'bunk_sw', x: -8, y: 0, z: 34, w: 8, h: 3.5, d: 4 },
  { id: 'bunk_se', x: 8, y: 0, z: -34, w: 8, h: 3.5, d: 4 }
];

// Exact match with server/games/robotArena.js -> RA_MAP.spawnPoints
export const SPAWN_POINTS = [
  { x: -32, y: 1.2, z: -32 },
  { x: 32, y: 1.2, z: -32 },
  { x: -32, y: 1.2, z: 32 },
  { x: 32, y: 1.2, z: 32 },
  { x: 0, y: 1.2, z: -34 },
  { x: 0, y: 1.2, z: 34 },
  { x: -34, y: 1.2, z: 0 },
  { x: 34, y: 1.2, z: 0 }
];

export const DEFAULT_MAP_ID = 'abandoned_city';

export const FPS_MAPS = [
  {
    id: 'abandoned_city',
    name: 'Abandoned City',
    shortName: 'City',
    icon: '🏚️',
    badge: 'URBAN RUINS',
    description:
      'Battle through crumbling city streets lined with ruined high-rises, shattered storefronts, concrete barriers, abandoned cars, and rooftop sightlines.',
    features: ['Destroyed Buildings', 'Abandoned Cars', 'Concrete Barriers', 'Multiple Pathways'],
    previewImage: '/images/maps/abandoned_city.jpg',
    accentColor: '#f59e0b',
    accentSecondary: '#94a3b8',
    lighting: {
      bg: '#4b5563',
      fogColor: '#56606b',
      fogNear: 28,
      fogFar: 130,
      ambientIntensity: 0.65,
      ambientColor: '#d1d5db',
      hemiSky: '#9ca3af',
      hemiGround: '#373532',
      hemiIntensity: 0.6,
      dirColor: '#fde68a',
      dirIntensity: 1.15,
      dirPos: [38, 56, 26],
      pointA: { color: '#f59e0b', intensity: 1.2, distance: 45, pos: [-20, 10, -20] },
      pointB: { color: '#cbd5e1', intensity: 0.9, distance: 45, pos: [20, 10, 20] }
    },
    loadingSteps: [
      'Loading ruined street geometry...',
      'Generating asphalt & concrete textures...',
      'Placing abandoned vehicles & debris...',
      'Syncing urban collision boundaries...'
    ]
  },
  {
    id: 'desert_military_base',
    name: 'Desert Military Base',
    shortName: 'Desert',
    icon: '🏜️',
    badge: 'OUTPOST',
    description:
      'Fight across a sun-baked desert compound featuring fortified watchtowers, corrugated shipping containers, sandbag barricades, hangars, and spinning radar towers.',
    features: ['Watchtowers', 'Shipping Containers', 'Military Vehicles', 'Radar & Hangars'],
    previewImage: '/images/maps/desert_military_base.jpg',
    accentColor: '#eab308',
    accentSecondary: '#d97706',
    lighting: {
      bg: '#c89b6e',
      fogColor: '#cfa378',
      fogNear: 36,
      fogFar: 150,
      ambientIntensity: 0.7,
      ambientColor: '#fdecc8',
      hemiSky: '#f6d5a4',
      hemiGround: '#8b6239',
      hemiIntensity: 0.7,
      dirColor: '#fff1d0',
      dirIntensity: 1.45,
      dirPos: [50, 62, 32],
      pointA: { color: '#f59e0b', intensity: 1.1, distance: 42, pos: [0, 11, 0] },
      pointB: { color: '#fb923c', intensity: 0.85, distance: 40, pos: [-22, 9, 22] }
    },
    loadingSteps: [
      'Sculpting desert dunes & rock mesas...',
      'Deploying watchtowers & radar array...',
      'Positioning containers & armored vehicles...',
      'Syncing compound collision boundaries...'
    ]
  },
  {
    id: 'futuristic_arena',
    name: 'Futuristic Arena',
    shortName: 'Arena',
    icon: '🌌',
    badge: 'SCI-FI LAB',
    description:
      'Compete inside an advanced research facility filled with metallic architecture, glass corridors, glowing laboratories, rotating holograms, and neon blue-purple lighting.',
    features: ['Holographic Core', 'Glass Corridors', 'Advanced Labs', 'Neon Lighting'],
    previewImage: '/images/maps/futuristic_arena.jpg',
    accentColor: '#38bdf8',
    accentSecondary: '#a855f7',
    lighting: {
      bg: '#090b1d',
      fogColor: '#0e1029',
      fogNear: 26,
      fogFar: 135,
      ambientIntensity: 0.55,
      ambientColor: '#818cf8',
      hemiSky: '#3b82f6',
      hemiGround: '#1e1038',
      hemiIntensity: 0.55,
      dirColor: '#c4b5fd',
      dirIntensity: 1.0,
      dirPos: [28, 52, 24],
      pointA: { color: '#00d4ff', intensity: 2.2, distance: 55, pos: [-20, 10, -20] },
      pointB: { color: '#a855f7', intensity: 2.2, distance: 55, pos: [20, 10, 20] }
    },
    loadingSteps: [
      'Initializing titanium facility modules...',
      'Powering glass corridors & holo projectors...',
      'Calibrating blue & purple neon grid...',
      'Syncing arena collision boundaries...'
    ]
  }
];

export function getMapById(mapId) {
  return FPS_MAPS.find((m) => m.id === mapId) || FPS_MAPS[0];
}

export function isValidMapId(mapId) {
  return FPS_MAPS.some((m) => m.id === mapId);
}
