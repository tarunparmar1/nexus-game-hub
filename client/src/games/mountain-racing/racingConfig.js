// ============================================================================
// MOUNTAIN FOREST HIGHWAY — CAR SPECS, SHARED TRACK SPLINE & OBSTACLE DATA
// ============================================================================
import * as THREE from 'three';

// Display speed multiplier: world units/sec * SPEED_TO_KMH = km/h
// So maxSpeed 44 => ~158 km/h, accel 6.2 => 0-100 km/h in ~7.5s
export const SPEED_TO_KMH = 3.6;

export const RACING_CARS = [
  {
    id: 'sports_racer',
    name: 'Sports Racer',
    subtitle: 'Apex Coupe',
    modelPath: '/models/cars/blue_car.glb',
    modelYawOffset: -0.6076 + Math.PI, // Verified offset + 180° forward
    color: '#00d4ff',
    stats: { speed: 86, accel: 88, handling: 76, stability: 72 },
    physics: { maxSpeed: 44.5, accel: 11.2, brake: 24, reverseMax: 7.5, turnRate: 1.65, grip: 6.2 }
  },
  {
    id: 'offroad_beast',
    name: 'Off-Road Beast',
    subtitle: 'Alpine Rally SUV',
    modelPath: null, // Upgraded detailed rally SUV
    modelYawOffset: 0,
    color: '#f59e0b',
    stats: { speed: 74, accel: 76, handling: 94, stability: 96 },
    physics: { maxSpeed: 39.0, accel: 9.8, brake: 22, reverseMax: 7.0, turnRate: 1.85, grip: 8.2 }
  },
  {
    id: 'hypercar',
    name: 'Hypercar',
    subtitle: 'V12 Stratos',
    modelPath: '/models/cars/car3.glb',
    modelYawOffset: Math.PI, // Verified offset + 180° forward
    color: '#ef4444',
    stats: { speed: 96, accel: 92, handling: 74, stability: 70 },
    physics: { maxSpeed: 47.0, accel: 12.6, brake: 26, reverseMax: 7.5, turnRate: 1.55, grip: 5.8 }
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
export const OFFROAD_MARGIN = -1.25; // Keep full car width strictly inside edge guardrails

// Shared spline builder used by BOTH environment rendering & physics boundary checks
export function buildTrackCurve() {
  return new THREE.CatmullRomCurve3(
    TRACK_POINTS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    true,
    'catmullrom',
    0.5
  );
}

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
