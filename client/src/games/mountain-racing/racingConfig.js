// ============================================================================
// RACING ARENA — CAR SPECS, 4 DISTINCT TRACKS, OBSTACLES & SHARED SPLINE
// ============================================================================
import * as THREE from 'three';

export const SPEED_TO_KMH = 3.6;
export const TOTAL_LAPS = 1;
export const ROAD_HALF_WIDTH = 9.5;
export const OFFROAD_MARGIN = -1.25; // Keep full car width strictly inside edge guardrails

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
    modelPath: null,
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
    modelYawOffset: Math.PI,
    color: '#ef4444',
    stats: { speed: 96, accel: 92, handling: 74, stability: 70 },
    physics: { maxSpeed: 47.0, accel: 12.6, brake: 26, reverseMax: 7.5, turnRate: 1.55, grip: 5.8 }
  }
];

export const RACING_TRACKS = [
  {
    id: 'mountain_forest',
    name: 'Mountain Forest',
    subtitle: 'Alpine pines & peaks',
    accent: '#10b981',
    groundColor: '#2d4528',
    treeColor: '#1e492a',
    peakColor: '#48525c',
    fogDay: '#b8d4e8',
    points: [
      [0, 0, 0], [0, 0, -60], [25, 1.5, -110], [75, 3, -130], [125, 2, -105],
      [145, 0, -50], [125, 0, 15], [85, 1, 55], [35, 0, 50], [5, 0, 25]
    ],
    obstacles: [
      { id: 'mf_1', type: 'cones', x: -4.5, z: -32 },
      { id: 'mf_2', type: 'barrier', x: 5.2, z: -78 },
      { id: 'mf_3', type: 'rock', x: 58, z: -124 },
      { id: 'mf_4', type: 'log', x: 118, z: -92 },
      { id: 'mf_5', type: 'cones', x: 141, z: -28 },
      { id: 'mf_6', type: 'barrier', x: 112, z: 32 },
      { id: 'mf_7', type: 'rock', x: 64, z: 54 }
    ]
  },
  {
    id: 'desert_canyon',
    name: 'Desert Canyon',
    subtitle: 'Dunes & terracotta mesas',
    accent: '#f59e0b',
    groundColor: '#b58450',
    treeColor: '#4d7c0f',
    peakColor: '#9a4f2d',
    fogDay: '#f3d2a4',
    points: [
      [0, 0, 0], [0, 0, -70], [45, 2, -125], [115, 1, -120], [160, 0, -65],
      [135, 1.5, 5], [75, 0, 45], [20, 0, 35]
    ],
    obstacles: [
      { id: 'dc_1', type: 'barrier', x: -4.0, z: -40 },
      { id: 'dc_2', type: 'rock', x: 35, z: -118 },
      { id: 'dc_3', type: 'cones', x: 105, z: -122 },
      { id: 'dc_4', type: 'barrier', x: 152, z: -45 },
      { id: 'dc_5', type: 'rock', x: 88, z: 38 }
    ]
  },
  {
    id: 'coastal_sunset',
    name: 'Coastal Sunset',
    subtitle: 'Golden ocean boulevard',
    accent: '#f97316',
    groundColor: '#c29b61',
    treeColor: '#15803d',
    peakColor: '#7c6252',
    fogDay: '#f5b88a',
    points: [
      [0, 0, 0], [0, 0, -65], [-30, 0.8, -115], [-95, 1.2, -115], [-135, 0, -55],
      [-115, 0, 15], [-60, 0.5, 50], [-10, 0, 30]
    ],
    obstacles: [
      { id: 'cs_1', type: 'cones', x: 4.0, z: -38 },
      { id: 'cs_2', type: 'barrier', x: -62, z: -116 },
      { id: 'cs_3', type: 'cones', x: -130, z: -40 },
      { id: 'cs_4', type: 'log', x: -92, z: 32 },
      { id: 'cs_5', type: 'rock', x: -42, z: 46 }
    ]
  },
  {
    id: 'snow_glacier',
    name: 'Arctic Glacier',
    subtitle: 'Icy tundra & frost peaks',
    accent: '#38bdf8',
    groundColor: '#cbd5e1',
    treeColor: '#335c67',
    peakColor: '#94a3b8',
    fogDay: '#cfe8f5',
    points: [
      [0, 0, 0], [0, 0, -55], [35, 2.5, -100], [95, 1, -135], [150, 2, -85],
      [140, 0, -15], [90, 1.5, 40], [30, 0, 45], [5, 0, 22]
    ],
    obstacles: [
      { id: 'sg_1', type: 'rock', x: -4.2, z: -28 },
      { id: 'sg_2', type: 'barrier', x: 70, z: -122 },
      { id: 'sg_3', type: 'cones', x: 146, z: -60 },
      { id: 'sg_4', type: 'rock', x: 112, z: 22 },
      { id: 'sg_5', type: 'barrier', x: 52, z: 43 }
    ]
  }
];

export const TRACK_POINTS = RACING_TRACKS[0].points;
export const TRACK_OBSTACLES = RACING_TRACKS[0].obstacles;

export function getTrackById(trackId) {
  return RACING_TRACKS.find((t) => t.id === trackId) || RACING_TRACKS[0];
}

export function buildTrackCurve(points = TRACK_POINTS) {
  return new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    true,
    'catmullrom',
    0.5
  );
}
