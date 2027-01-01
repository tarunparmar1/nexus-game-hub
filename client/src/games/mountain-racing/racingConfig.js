// ============================================================================
// MOUNTAIN FOREST HIGHWAY — CAR SPECS, TRACK SPLINE & OBSTACLE DATA
// ============================================================================

export const RACING_CARS = [
  {
    id: 'sports_racer',
    name: 'Sports Racer',
    subtitle: 'Apex Coupe',
    modelPath: '/models/cars/blue_car.glb',
    color: '#00d4ff',
    stats: { speed: 84, accel: 90, handling: 72, stability: 62 },
    physics: { maxSpeed: 64, accel: 38, brake: 48, turnRate: 2.35, grip: 5.5 }
  },
  {
    id: 'offroad_beast',
    name: 'Off-Road Beast',
    subtitle: 'Alpine Rally SUV',
    modelPath: null, // Stylized rugged rally SUV
    color: '#f59e0b',
    stats: { speed: 68, accel: 74, handling: 94, stability: 96 },
    physics: { maxSpeed: 54, accel: 32, brake: 44, turnRate: 2.75, grip: 7.5 }
  },
  {
    id: 'hypercar',
    name: 'Hypercar',
    subtitle: 'V12 Stratos',
    modelPath: '/models/cars/car3.glb',
    color: '#ef4444',
    stats: { speed: 98, accel: 92, handling: 70, stability: 68 },
    physics: { maxSpeed: 74, accel: 42, brake: 52, turnRate: 2.2, grip: 5.2 }
  }
];

export const TOTAL_LAPS = 3;

// Continuous mountain circuit loop waypoints (X, Y, Z)
export const TRACK_POINTS = [
  [0, 0, 0],
  [0, 0, -60],
  [25, 1.5, -110],
  [75, 3, -130],
  [125, 2, -105],
  [145, 0, -50],
  [125, 0, 15],
  [85, 1, 55],
  [35, 0, 50],
  [5, 0, 25]
];

export const ROAD_HALF_WIDTH = 9.5;

// Strategic roadside / track obstacles (never fully blocking the road)
export const TRACK_OBSTACLES = [
  { id: 'obs_1', type: 'cones', x: -4.5, z: -32 },
  { id: 'obs_2', type: 'barrier', x: 5.2, z: -78 },
  { id: 'obs_3', type: 'rock', x: 58, z: -124 },
  { id: 'obs_4', type: 'log', x: 118, z: -92 },
  { id: 'obs_5', type: 'cones', x: 141, z: -28 },
  { id: 'obs_6', type: 'barrier', x: 112, z: 32 },
  { id: 'obs_7', type: 'rock', x: 64, z: 54 }
];
