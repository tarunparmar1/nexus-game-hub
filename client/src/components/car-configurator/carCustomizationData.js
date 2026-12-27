// ============================================================================
// NEXUS 3D CAR CONFIGURATOR - CENTRALIZED CUSTOMIZATION DATA
// ============================================================================

export const DEFAULT_CAR_CONFIG = {
  bodyColor: '#0066FF',
  paintFinish: 'metallic',
  texture: 'none',
  wheelStyle: 'cyber',
  windowTint: 'dark',
  spoilerStyle: 'none',
  headlightColor: '#e0f2fe',
  caliperColor: '#e80d08'
};

export const BODY_COLOR_PRESETS = [
  { id: 'racing_red', name: 'Racing Red', hex: '#D71920' },
  { id: 'midnight_black', name: 'Midnight Black', hex: '#111318' },
  { id: 'pearl_white', name: 'Pearl White', hex: '#F4F6F9' },
  { id: 'electric_blue', name: 'Electric Blue', hex: '#0066FF' },
  { id: 'metallic_silver', name: 'Metallic Silver', hex: '#A9B2BC' },
  { id: 'racing_yellow', name: 'Racing Yellow', hex: '#F5C518' },
  { id: 'dark_green', name: 'Dark Green', hex: '#0E4D2E' },
  { id: 'orange', name: 'Orange', hex: '#FF6A00' }
];

export const PAINT_FINISHES = [
  { id: 'glossy', name: 'Glossy', metalness: 0.15, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.05 },
  { id: 'matte', name: 'Matte', metalness: 0.05, roughness: 0.85, clearcoat: 0.0, clearcoatRoughness: 0.8 },
  { id: 'metallic', name: 'Metallic', metalness: 0.72, roughness: 0.25, clearcoat: 0.85, clearcoatRoughness: 0.12 },
  { id: 'chrome', name: 'Chrome', metalness: 0.98, roughness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.03 },
  { id: 'pearl', name: 'Pearl', metalness: 0.45, roughness: 0.18, clearcoat: 1.0, clearcoatRoughness: 0.06, sheen: 0.8 }
];

export const TEXTURE_PRESETS = [
  { id: 'none', name: 'Solid Paint', badge: '🎨' },
  { id: 'carbon-fiber', name: 'Carbon Fibre', badge: '🕸️' },
  { id: 'racing-stripes', name: 'Racing Stripes', badge: '🏁' },
  { id: 'camouflage', name: 'Camouflage', badge: '🪖' },
  { id: 'brushed-metal', name: 'Brushed Metal', badge: '🔩' },
  { id: 'cyber-decal', name: 'Cyber Decal', badge: '⚡' }
];

export const WHEEL_STYLES = [
  { id: 'cyber', name: 'Cyber Gunmetal', color: '#304757', metalness: 0.75, roughness: 0.28 },
  { id: 'chrome', name: 'Chrome Alloy', color: '#d8e0e8', metalness: 0.95, roughness: 0.1 },
  { id: 'obsidian', name: 'Obsidian Matte', color: '#14171f', metalness: 0.25, roughness: 0.75 },
  { id: 'gold', name: 'Championship Gold', color: '#e5b83b', metalness: 0.88, roughness: 0.2 },
  { id: 'neon_cyan', name: 'Neon Cyan Trim', color: '#00e5ff', metalness: 0.65, roughness: 0.22 }
];

export const WINDOW_TINTS = [
  { id: 'clear', name: 'Clear Glass', color: '#d4e3df', opacity: 0.35 },
  { id: 'dark', name: 'Dark Smoke', color: '#1b242c', opacity: 0.72 },
  { id: 'limo', name: 'Limo Black', color: '#07090e', opacity: 0.92 },
  { id: 'cyber_blue', name: 'Cyber Tint', color: '#0d4a6e', opacity: 0.65 }
];

export const SPOILER_STYLES = [
  { id: 'none', name: 'Stock Wing' },
  { id: 'gt_wing', name: 'GT Carbon Wing' },
  { id: 'cyber_lip', name: 'Aero Lip Spoiler' }
];

export const HEADLIGHT_COLORS = [
  { id: 'xenon', name: 'Xenon White', hex: '#e0f2fe' },
  { id: 'cyber', name: 'Cyber Cyan', hex: '#00f0ff' },
  { id: 'amber', name: 'GT Amber', hex: '#ffaa00' },
  { id: 'crimson', name: 'Crimson', hex: '#ff2d55' }
];

export const CALIPER_COLORS = [
  { id: 'red', name: 'Brembo Red', hex: '#e80d08' },
  { id: 'yellow', name: 'Racing Yellow', hex: '#f5c518' },
  { id: 'cyan', name: 'Electric Cyan', hex: '#00e5ff' },
  { id: 'green', name: 'Neon Lime', hex: '#00ff88' }
];
