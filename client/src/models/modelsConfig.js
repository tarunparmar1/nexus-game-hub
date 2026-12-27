// ============================================================================
// NEXUS CENTRALIZED 3D MODEL REGISTRY & CONFIGURATION
// Add new GLB/GLTF models here without rewriting game components.
// ============================================================================

export const MODEL_CATEGORIES = [
  'cars',
  'robots',
  'weapons',
  'characters',
  'buildings',
  'maps',
  'environment',
  'decorations'
];

export const MODELS_CONFIG = {
  cars: [
    {
      id: 'cyber_blue_car',
      name: 'Cyber Interceptor',
      category: 'cars',
      path: '/models/cars/blue_car.glb',
      previewImage: '🏎️',
      scale: 1,
      rotation: [0, -0.6076, 0],
      offset: [0, 0, 0],
      targetLength: 4.3,
      animations: ['wheels', 'boost'],
      available: true,
      supportsTint: true,
      defaultColor: '#00e5ff'
    },
    {
      id: 'car3_aventador',
      name: 'Cyber Aventador',
      category: 'cars',
      path: '/models/cars/car3.glb',
      previewImage: '⚡',
      scale: 1,
      rotation: [0, 0, 0],
      offset: [0, 0, 0],
      targetLength: 4.5,
      animations: ['wheels', 'boost'],
      available: true,
      supportsTint: true,
      defaultColor: '#D71920'
    },
    {
      id: 'nexus_viper_procedural',
      name: 'Neon Viper (Holo)',
      category: 'cars',
      path: null, // Uses built-in procedural cyber supercar
      previewImage: '🛸',
      scale: 1,
      rotation: [0, 0, 0],
      offset: [0, 0, 0],
      animations: ['wheels', 'boost'],
      available: true,
      supportsTint: true,
      defaultColor: '#ff6a00'
    }
  ],
  robots: [
    {
      id: 'nexus_striker_bot',
      name: 'Cyber Trooper',
      category: 'robots',
      path: '/models/characters/character.glb',
      previewImage: '🤖',
      scale: 1,
      rotation: [0, 0, 0],
      offset: [0, 0, 0],
      targetHeight: 2.2,
      animations: ['idle'],
      available: true,
      supportsTint: true,
      defaultColor: '#00f0ff'
    }
  ],
  weapons: [
    { id: 'plasma', name: 'Gun (Rifle)', category: 'weapons', path: '/models/weapons/gun.glb', scale: 1, rotation: [0, Math.PI / 2, 0], offset: [0, 0, 0], targetLength: 1.15, animations: ['shoot', 'reload'], available: true },
    { id: 'rocket', name: 'Rocket Launcher', category: 'weapons', path: '/models/weapons/rocket_launcher.glb', scale: 1, rotation: [0, Math.PI / 2, 0], offset: [0, 0, 0], targetLength: 1.32, animations: ['shoot', 'reload'], available: true }
  ],
  characters: [
    {
      id: 'cyber_trooper',
      name: 'Cyber Trooper',
      category: 'characters',
      path: '/models/characters/character.glb',
      previewImage: '🤖',
      scale: 1,
      rotation: [0, 0, 0],
      offset: [0, 0, 0],
      targetHeight: 2.2,
      animations: ['idle', 'walk', 'run', 'jump', 'shoot', 'reload'],
      available: true
    }
  ],
  buildings: [],
  maps: [],
  environment: [],
  decorations: []
};

export const CAR_COLOR_PRESETS = [
  '#00e5ff', '#ff6a00', '#ff007f', '#00ff88', '#a855f7', '#ffea00', '#38bdf8', '#f43f5e'
];

export function getModelsByCategory(category) {
  return (MODELS_CONFIG[category] || []).filter(m => m.available);
}

export function getModelConfig(category, modelId) {
  const list = MODELS_CONFIG[category] || [];
  return list.find(m => m.id === modelId && m.available) || list[0] || null;
}

export function isValidModelId(category, modelId) {
  return (MODELS_CONFIG[category] || []).some(m => m.id === modelId && m.available);
}

export function validateModelPath(path) {
  if (!path) return true;
  return typeof path === 'string' && path.startsWith('/models/') && /\.(glb|gltf)$/i.test(path);
}
