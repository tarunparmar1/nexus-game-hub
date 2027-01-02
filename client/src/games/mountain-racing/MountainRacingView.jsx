// ============================================================================
// MOUNTAIN FOREST HIGHWAY — 3D CAR RACING GAME & GARAGE
// Features:
//  - 3 Selectable Cars with unique handling (Sports Racer, Off-Road Beast, Hypercar)
//  - Smooth arcade 3D physics (accel, brake, reverse, drift, obstacle hit)
//  - 3 Camera Modes (Third-Person, First-Person, Cinematic)
//  - Dynamic Weather (Sunny / Mist / Light Rain)
//  - Desktop (WASD/Arrows, Space, C, R) & Mobile Landscape Touch Controls
// ============================================================================

import React, { Suspense, useState, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF, Environment, Lightformer, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeContext';
import { sound } from '../../utils/audio';
import { RACING_CARS, RACING_TRACKS, getTrackById, ROAD_HALF_WIDTH, OFFROAD_MARGIN, SPEED_TO_KMH, buildTrackCurve } from './racingConfig';
import MountainEnvironment from './MountainEnvironment';
import { LogOut, Camera, CloudRain, Sun, Moon, CloudFog, RotateCcw, Flag, Trophy, Play } from 'lucide-react';

function StylizedOffRoadSUV({ color = '#f59e0b', braking = false }) {
  return (
    <group>
      {/* Lower rugged body — Clear Coat metallic car paint */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.08, 0.82, 4.18]} />
        <meshPhysicalMaterial
          color={color}
          metalness={0.65}
          roughness={0.22}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
        />
      </mesh>
      {/* Front bumper & skid plate */}
      <mesh position={[0, 0.45, -2.08]} castShadow>
        <boxGeometry args={[2.12, 0.34, 0.24]} />
        <meshStandardMaterial color="#1f2937" metalness={0.4} roughness={0.7} />
      </mesh>
      {/* Rear bumper */}
      <mesh position={[0, 0.46, 2.08]} castShadow>
        <boxGeometry args={[2.12, 0.34, 0.24]} />
        <meshStandardMaterial color="#1f2937" metalness={0.4} roughness={0.7} />
      </mesh>
      {/* Cabin greenhouse */}
      <mesh position={[0, 1.42, 0.18]} castShadow receiveShadow>
        <boxGeometry args={[1.82, 0.68, 2.45]} />
        <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.14} />
      </mesh>
      {/* Side mirrors */}
      <mesh position={[-1.12, 1.18, -0.65]} castShadow>
        <boxGeometry args={[0.22, 0.14, 0.24]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[1.12, 1.18, -0.65]} castShadow>
        <boxGeometry args={[0.22, 0.14, 0.24]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
      </mesh>
      {/* Roof rack */}
      <mesh position={[0, 1.82, 0.18]} castShadow>
        <boxGeometry args={[1.65, 0.1, 2.15]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Front headlights */}
      <mesh position={[-0.72, 0.84, -2.1]}>
        <boxGeometry args={[0.42, 0.16, 0.08]} />
        <meshStandardMaterial color="#f8fafc" emissive="#e0f2fe" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0.72, 0.84, -2.1]}>
        <boxGeometry args={[0.42, 0.16, 0.08]} />
        <meshStandardMaterial color="#f8fafc" emissive="#e0f2fe" emissiveIntensity={1.6} />
      </mesh>
      {/* Rear brake lights */}
      <mesh position={[-0.74, 0.86, 2.1]}>
        <boxGeometry args={[0.44, 0.16, 0.08]} />
        <meshStandardMaterial color="#7f1d1d" emissive="#ef4444" emissiveIntensity={braking ? 3.2 : 0.7} />
      </mesh>
      <mesh position={[0.74, 0.86, 2.1]}>
        <boxGeometry args={[0.44, 0.16, 0.08]} />
        <meshStandardMaterial color="#7f1d1d" emissive="#ef4444" emissiveIntensity={braking ? 3.2 : 0.7} />
      </mesh>
      {/* Tires & Alloy Rims */}
      {[
        [-1.08, 0.44, 1.32],
        [1.08, 0.44, 1.32],
        [-1.08, 0.44, -1.32],
        [1.08, 0.44, -1.32]
      ].map(([wx, wy, wz], i) => (
        <group key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.46, 0.46, 0.36, 18]} />
            <meshStandardMaterial color="#111827" roughness={0.92} metalness={0.05} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.26, 0.26, 0.38, 12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function GLBPreviewCar({ path }) {
  const { scene } = useGLTF(path);
  const root = React.useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material && child.material.isMeshStandardMaterial) {
          const orig = child.material;
          child.material = new THREE.MeshPhysicalMaterial({
            color: orig.color,
            map: orig.map || null,
            normalMap: orig.normalMap || null,
            roughnessMap: orig.roughnessMap || null,
            metalnessMap: orig.metalnessMap || null,
            metalness: Math.max(orig.metalness, 0.55),
            roughness: Math.min(orig.roughness, 0.28),
            clearcoat: 1.0,
            clearcoatRoughness: 0.08,
            envMapIntensity: 1.45
          });
        }
      }
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const wrap = new THREE.Group();
    const s = 4.2 / Math.max(size.z, size.x, 0.001);
    clone.scale.setScalar(s);
    wrap.add(clone);
    const box2 = new THREE.Box3().setFromObject(wrap);
    const c2 = new THREE.Vector3();
    box2.getCenter(c2);
    wrap.position.set(-c2.x, -box2.min.y, -c2.z);
    return wrap;
  }, [scene]);
  return <primitive object={root} />;
}

function CarVisual({ car, braking = false }) {
  const yawOffset = car.modelYawOffset || 0;
  if (!car.modelPath) {
    return (
      <group rotation={[0, yawOffset, 0]}>
        <StylizedOffRoadSUV color={car.color} braking={braking} />
      </group>
    );
  }
  return (
    <group rotation={[0, yawOffset, 0]}>
      <Suspense fallback={<StylizedOffRoadSUV color={car.color} braking={braking} />}>
        <GLBPreviewCar path={car.modelPath} />
      </Suspense>
    </group>
  );
}

function RacingSimulation({ carSpec, trackId, totalLaps, countdown, inputRef, cameraMode, timeOfDay, roomPlayers = [], selfId = null, stateRef, onHudUpdate, onFinish }) {
  const { camera } = useThree();
  const carRef = useRef();
  const bodyRef = useRef();
  const track = React.useMemo(() => getTrackById(trackId), [trackId]);
  const curve = React.useMemo(() => buildTrackCurve(track.points), [track]);
  const trackSamples = React.useMemo(() => {
    const N = 200;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const t = i / N;
      pts.push({ pt: curve.getPointAt(t), tan: curve.getTangentAt(t).normalize() });
    }
    return pts;
  }, [curve]);

  const initSample = React.useMemo(() => {
    const pt = curve.getPointAt(0.01);
    const tan = curve.getTangentAt(0.01).normalize();
    return { x: pt.x, y: Math.max(0.05, pt.y + 0.05), z: pt.z, yaw: Math.atan2(-tan.x, -tan.z) };
  }, [curve]);

  const physRef = useRef({
    x: initSample.x,
    y: initSample.y,
    z: initSample.z,
    yaw: initSample.yaw,
    speed: 0,
    steerVisual: 0,
    pitch: 0,
    roll: 0,
    lap: 1,
    passedHalfway: false,
    shake: 0,
    finished: false,
    startTime: Date.now()
  });
  const hudTimerRef = useRef(0);
  const targetCam = useRef(new THREE.Vector3());
  const lookTarget = useRef(new THREE.Vector3());

  const findNearestSample = (x, z) => {
    let best = trackSamples[0];
    let bestDist = Infinity;
    for (let i = 0; i < trackSamples.length; i++) {
      const s = trackSamples[i];
      const dx = x - s.pt.x;
      const dz = z - s.pt.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDist) {
        bestDist = d2;
        best = s;
      }
    }
    return { sample: best, dist: Math.sqrt(bestDist) };
  };

  useEffect(() => {
    stateRef.current.resetCar = () => {
      const p = physRef.current;
      const { sample } = findNearestSample(p.x, p.z);
      p.x = sample.pt.x;
      p.y = Math.max(0.05, sample.pt.y + 0.05);
      p.z = sample.pt.z;
      p.yaw = Math.atan2(-sample.tan.x, -sample.tan.z);
      p.speed = 0;
    };
  }, [stateRef]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const p = physRef.current;
    const inp = inputRef.current;
    const spec = carSpec.physics;

    if (countdown > 0) {
      p.speed = 0;
      p.startTime = Date.now();
    } else if (!p.finished) {
      const { sample, dist } = findNearestSample(p.x, p.z);
      const isOffRoad = dist > ROAD_HALF_WIDTH;

      // Balanced Acceleration / Braking / Reverse
      const effMaxSpeed = isOffRoad ? spec.maxSpeed * 0.58 : spec.maxSpeed;
      if (inp.gas) {
        p.speed = Math.min(effMaxSpeed, p.speed + (isOffRoad ? spec.accel * 0.65 : spec.accel) * dt);
      } else if (inp.brake) {
        if (p.speed > 0.5) {
          p.speed = Math.max(0, p.speed - spec.brake * dt);
        } else {
          p.speed = Math.max(-spec.reverseMax, p.speed - spec.brake * 0.55 * dt);
        }
      } else {
        p.speed *= Math.pow(isOffRoad ? 0.92 : 0.97, dt * 60);
      }

      if (inp.drift) {
        p.speed *= Math.pow(0.985, dt * 60);
      }

      // Smooth progressive speed-dependent steering (less sensitive at high speed)
      const targetSteer = (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
      p.steerVisual = THREE.MathUtils.lerp(p.steerVisual, targetSteer, Math.min(1, dt * 8));
      const speedNorm = Math.min(1, Math.abs(p.speed) / spec.maxSpeed);
      const highSpeedDamp = 1.0 - speedNorm * 0.42;
      const minTurn = Math.min(1, Math.abs(p.speed) / 8);
      const dirSign = p.speed >= 0 ? 1 : -1;
      const driftBoost = inp.drift ? 1.28 : 1.0;
      p.yaw += p.steerVisual * spec.turnRate * highSpeedDamp * driftBoost * minTurn * dirSign * dt;

      // Forward movement (-Z forward at yaw = 0)
      p.x -= Math.sin(p.yaw) * p.speed * dt;
      p.z -= Math.cos(p.yaw) * p.speed * dt;

      // Smooth road elevation alignment
      const targetY = Math.max(0.05, sample.pt.y + 0.05);
      p.y = THREE.MathUtils.lerp(p.y, targetY, Math.min(1, dt * 12));

      // Guardrail boundary enforcement: smoothly slide along road & reduce speed (never stick)
      const maxDist = ROAD_HALF_WIDTH + OFFROAD_MARGIN;
      if (dist > maxDist) {
        const nx = (sample.pt.x - p.x) / dist;
        const nz = (sample.pt.z - p.z) / dist;
        p.x = sample.pt.x - nx * (maxDist - 0.15);
        p.z = sample.pt.z - nz * (maxDist - 0.15);
        // Reduce speed cleanly on wall scrape
        p.speed *= 0.84;
        // Gently align yaw toward road tangent so the car glides off the wall instead of sticking
        const roadYaw = Math.atan2(-sample.tan.x, -sample.tan.z);
        const diff = Math.atan2(Math.sin(roadYaw - p.yaw), Math.cos(roadYaw - p.yaw));
        p.yaw += diff * 0.18;
        p.shake = Math.max(p.shake, 0.22);
      }

      // Solid obstacle collision checks (cones, barriers, logs, rocks)
      for (const obs of track.obstacles) {
        const hitRadius = obs.type === 'barrier' ? 2.9 : obs.type === 'log' ? 2.7 : 2.3;
        const d = Math.hypot(p.x - obs.x, p.z - obs.z);
        if (d < hitRadius) {
          p.speed *= 0.42;
          p.shake = Math.max(p.shake, 0.45);
          sound.crash?.();
          const nx = d > 0.01 ? (p.x - obs.x) / d : 1;
          const nz = d > 0.01 ? (p.z - obs.z) / d : 0;
          p.x = obs.x + nx * (hitRadius + 0.25);
          p.z = obs.z + nz * (hitRadius + 0.25);
        }
      }

      // Real-world Car-to-Car collision physics (mutual deflection, yaw bump & bot lane reaction)
      for (let i = 0; i < aiRefs.current.length; i++) {
        const botObj = aiRefs.current[i];
        if (!botObj) continue;
        const bx = botObj.position.x;
        const bz = botObj.position.z;
        const dx = p.x - bx;
        const dz = p.z - bz;
        const d = Math.hypot(dx, dz);
        const minDist = 2.75;
        if (d < minDist && d > 0.001) {
          const nx = dx / d;
          const nz = dz / d;
          const overlap = minDist - d;
          // Separate player and push bot lane sideways for realistic two-car reaction
          p.x += nx * (overlap * 0.65 + 0.15);
          p.z += nz * (overlap * 0.65 + 0.15);
          if (aiLaneOffsetsRef.current[i] !== undefined) {
            aiLaneOffsetsRef.current[i] = THREE.MathUtils.clamp(
              aiLaneOffsetsRef.current[i] - nx * 1.4,
              -3.2,
              3.2
            );
          }
          // Subtle yaw kick based on side of impact
          const sideSign = Math.sin(p.yaw) * nz - Math.cos(p.yaw) * nx >= 0 ? 1 : -1;
          p.yaw += sideSign * 0.065;
          p.speed *= 0.82;
          p.shake = Math.max(p.shake, 0.36);
          sound.crash?.();
        }
      }

      // Track halfway & strict FULL-CAR crossing of the End Line (z = 0, full body past z = -2.1)
      if (p.z < -85) {
        p.passedHalfway = true;
      }
      const CAR_HALF_LEN = 2.1;
      if (p.passedHalfway && p.z < -CAR_HALF_LEN && p.z > -18 && Math.abs(p.x) < ROAD_HALF_WIDTH + 2) {
        p.passedHalfway = false;
        if (p.lap >= totalLaps) {
          p.finished = true;
          const sec = (Date.now() - p.startTime) / 1000;
          if (!finishOrderRef.current.some((r) => r.isSelf)) {
            finishOrderRef.current.push({ id: 'self', name: 'YOU', time: sec, isSelf: true });
          }
          const isFirst = finishOrderRef.current.length === 1;
          if (isFirst) sound.win?.(); else sound.click();
          if (finishOrderRef.current.length >= 1 + aiConfigs.length && !allFinishedFiredRef.current) {
            allFinishedFiredRef.current = true;
            onFinish([...finishOrderRef.current]);
          }
        } else {
          p.lap += 1;
          sound.click();
        }
      }
    }

    p.shake = Math.max(0, p.shake - dt * 1.8);

    // Sync car transform + realistic suspension pitch, roll & micro-bounce
    const speedRatio = Math.min(1, Math.abs(p.speed) / spec.maxSpeed);
    const targetRoll = p.steerVisual * speedRatio * (inp.drift ? 0.085 : 0.048);
    const targetPitch = inp.brake ? 0.042 : inp.gas ? -0.024 : 0;
    p.roll = THREE.MathUtils.lerp(p.roll, targetRoll, Math.min(1, dt * 8));
    p.pitch = THREE.MathUtils.lerp(p.pitch, targetPitch, Math.min(1, dt * 8));
    const bump = Math.sin(performance.now() * 0.018) * 0.01 * speedRatio;

    if (carRef.current) {
      carRef.current.position.set(p.x, p.y + bump, p.z);
      carRef.current.rotation.y = p.yaw;
    }
    if (bodyRef.current) {
      bodyRef.current.rotation.z = p.roll;
      bodyRef.current.rotation.x = p.pitch;
    }

    // Speed-dependent FOV for sense of velocity
    const targetFov = cameraMode === 'hood' ? 68 : 54 + speedRatio * 14;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 5));
      camera.updateProjectionMatrix();
    }

    // Update Camera
    const sx = (Math.random() - 0.5) * p.shake;
    const sy = (Math.random() - 0.5) * p.shake;

    if (cameraMode === 'chase') {
      targetCam.current.set(
        p.x + Math.sin(p.yaw) * 8.2 + sx,
        p.y + 3.6 + sy,
        p.z + Math.cos(p.yaw) * 8.2
      );
      lookTarget.current.set(p.x - Math.sin(p.yaw) * 10, p.y + 1.4, p.z - Math.cos(p.yaw) * 10);
    } else if (cameraMode === 'hood') {
      targetCam.current.set(
        p.x - Math.sin(p.yaw) * 0.4 + sx,
        p.y + 1.9 + sy,
        p.z - Math.cos(p.yaw) * 0.4
      );
      lookTarget.current.set(p.x - Math.sin(p.yaw) * 20, p.y + 1.4, p.z - Math.cos(p.yaw) * 20);
    } else {
      targetCam.current.set(p.x + 18, p.y + 12, p.z + 18);
      lookTarget.current.set(p.x, p.y + 1.2, p.z);
    }

    camera.position.lerp(targetCam.current, Math.min(1, dt * 8));
    camera.lookAt(lookTarget.current);

    // Update HUD at ~10 Hz (avoids React re-render lag)
    hudTimerRef.current += dt;
    if (hudTimerRef.current >= 0.1) {
      hudTimerRef.current = 0;
      const myEntry = finishOrderRef.current.find((r) => r.isSelf);
      onHudUpdate({
        speed: Math.round(Math.abs(p.speed) * SPEED_TO_KMH),
        lap: p.lap,
        elapsed: myEntry ? myEntry.time : (Date.now() - p.startTime) / 1000,
        waitingForOthers: p.finished && !allFinishedFiredRef.current,
        finishedRank: myEntry ? finishOrderRef.current.indexOf(myEntry) + 1 : null,
        totalRacers: 1 + aiConfigs.length,
        finishedCount: finishOrderRef.current.length
      });
    }
  });

  const isNight = timeOfDay === 'night';

  // Show ONLY the exact opponents/bots added in the room lobby (zero hardcoded bots)
  const aiRefs = useRef([]);
  const aiConfigs = React.useMemo(() => {
    const others = (roomPlayers || []).filter((p) => p.id !== selfId);
    const lanes = [-3.6, 3.6, -6.2, 6.2, -1.9, 1.9, 4.8];
    return others.map((p, idx) => ({
      id: p.id || `bot_${idx}`,
      name: p.username || `Bot ${idx + 1}`,
      car: RACING_CARS[(idx + 1) % RACING_CARS.length],
      t: 0.016 + idx * 0.004,
      lane: lanes[idx % lanes.length],
      speed: 0.048 + (idx % 3) * 0.005
    }));
  }, [roomPlayers, selfId]);
  const aiProgressRef = useRef([]);
  const aiFinishedRef = useRef([]);
  const aiLaneOffsetsRef = useRef([]);
  const finishOrderRef = useRef([]);
  const allFinishedFiredRef = useRef(false);

  // Sync ref arrays whenever aiConfigs length changes
  useEffect(() => {
    aiProgressRef.current = aiConfigs.map((a) => a.t);
    aiFinishedRef.current = aiConfigs.map(() => false);
    aiLaneOffsetsRef.current = aiConfigs.map(() => 0);
  }, [aiConfigs]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const p = physRef.current;
    aiConfigs.forEach((cfg, idx) => {
      const ref = aiRefs.current[idx];
      if (!ref) return;
      const tVal = aiProgressRef.current[idx] ?? cfg.t;
      if (countdown <= 0 && !aiFinishedRef.current[idx]) {
        const nextT = tVal + cfg.speed * dt;
        // Require full lap + small margin past start/finish line
        if (nextT >= totalLaps + 0.006) {
          aiProgressRef.current[idx] = totalLaps;
          aiFinishedRef.current[idx] = true;
          const sec = (Date.now() - p.startTime) / 1000;
          if (!finishOrderRef.current.some((r) => r.id === cfg.id)) {
            finishOrderRef.current.push({ id: cfg.id, name: cfg.name, time: sec, isSelf: false });
          }
          if (finishOrderRef.current.length >= 1 + aiConfigs.length && !allFinishedFiredRef.current) {
            allFinishedFiredRef.current = true;
            onFinish([...finishOrderRef.current]);
          }
        } else {
          aiProgressRef.current[idx] = nextT;
        }
      }
      const t = (aiProgressRef.current[idx] ?? cfg.t) % 1;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      // Smoothly recover bot lane offset after being bumped by player
      aiLaneOffsetsRef.current[idx] = THREE.MathUtils.lerp(
        aiLaneOffsetsRef.current[idx] || 0,
        0,
        Math.min(1, dt * 1.4)
      );
      const pos = pt.clone().addScaledVector(side, cfg.lane + (aiLaneOffsetsRef.current[idx] || 0));
      ref.position.set(pos.x, Math.max(0.05, pos.y + 0.05), pos.z);
      ref.rotation.y = Math.atan2(-tan.x, -tan.z);
    });
  });

  return (
    <group>
      <group ref={carRef} position={[initSample.x, initSample.y, initSample.z]} rotation={[0, initSample.yaw, 0]}>
        <group ref={bodyRef}>
          <CarVisual car={carSpec} />
        </group>
        {/* Functional Headlight Beam illuminating the road ahead (especially at night) */}
        <pointLight
          position={[0, 1.1, -3.2]}
          color="#e0f2fe"
          intensity={isNight ? 45 : 0}
          distance={isNight ? 36 : 1}
          decay={1.6}
        />
      </group>

      {/* Rendered Bot / Opponent Cars (positioned visibly on the starting grid from frame 0) */}
      {aiConfigs.map((cfg, idx) => {
        const pt = curve.getPointAt(cfg.t % 1);
        const tan = curve.getTangentAt(cfg.t % 1).normalize();
        const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
        const pos = pt.clone().addScaledVector(side, cfg.lane);
        const yaw = Math.atan2(-tan.x, -tan.z);
        return (
          <group
            key={cfg.id}
            ref={(el) => { aiRefs.current[idx] = el; }}
            position={[pos.x, Math.max(0.05, pos.y + 0.05), pos.z]}
            rotation={[0, yaw, 0]}
          >
            <CarVisual car={cfg.car} />
          </group>
        );
      })}
    </group>
  );
}

export default function MountainRacingView() {
  const { currentRoom, gameState, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { theme } = useTheme();

  const [mode, setMode] = useState('garage'); // 'garage' | 'race' | 'finished'
  const [selectedCarId, setSelectedCarId] = useState(RACING_CARS[0].id);
  const [selectedTrackId, setSelectedTrackId] = useState(RACING_TRACKS[0].id);
  const [selectedLaps, setSelectedLaps] = useState(1);
  const [raceCountdown, setRaceCountdown] = useState(0);
  const [weather, setWeather] = useState('sunny'); // 'sunny' | 'mist' | 'rain'
  const [timeOfDay, setTimeOfDay] = useState('day'); // 'day' | 'night'
  const [cameraMode, setCameraMode] = useState('chase'); // 'chase' | 'hood' | 'cine'
  const [hud, setHud] = useState({ speed: 0, lap: 1, elapsed: 0 });
  const [finishTime, setFinishTime] = useState(null);
  const [winnerName, setWinnerName] = useState('YOU');
  const [standings, setStandings] = useState([]);

  // 3-2-1-GO countdown when entering race mode
  useEffect(() => {
    if (mode !== 'race' || raceCountdown <= 0) return;
    const t = setTimeout(() => {
      setRaceCountdown((c) => {
        if (c > 1) sound.click();
        else sound.win?.();
        return c - 1;
      });
    }, 900);
    return () => clearTimeout(t);
  }, [mode, raceCountdown]);

  const selectedCar = RACING_CARS.find((c) => c.id === selectedCarId) || RACING_CARS[0];
  const inputRef = useRef({ gas: false, brake: false, left: false, right: false, drift: false });
  const stateRef = useRef({ resetCar: () => { } });

  // Keyboard bindings
  useEffect(() => {
    if (mode !== 'race') return;
    const down = (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (k === 'w' || k === 'arrowup') inputRef.current.gas = true;
      if (k === 's' || k === 'arrowdown') inputRef.current.brake = true;
      if (k === 'a' || k === 'arrowleft') inputRef.current.left = true;
      if (k === 'd' || k === 'arrowright') inputRef.current.right = true;
      if (k === ' ') inputRef.current.drift = true;
      if (k === 'c') setCameraMode((m) => (m === 'chase' ? 'hood' : m === 'hood' ? 'cine' : 'chase'));
      if (k === 'r') stateRef.current.resetCar?.();
    };
    const up = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') inputRef.current.gas = false;
      if (k === 's' || k === 'arrowdown') inputRef.current.brake = false;
      if (k === 'a' || k === 'arrowleft') inputRef.current.left = false;
      if (k === 'd' || k === 'arrowright') inputRef.current.right = false;
      if (k === ' ') inputRef.current.drift = false;
    };
    const clearInputs = () => {
      inputRef.current = { gas: false, brake: false, left: false, right: false, drift: false };
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clearInputs);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clearInputs);
    };
  }, [mode]);

  const cycleWeather = () => {
    sound.click();
    setWeather((w) => (w === 'sunny' ? 'mist' : w === 'mist' ? 'rain' : 'sunny'));
  };

  if (mode === 'garage') {
    return (
      <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#060913] text-white">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="font-pixel text-xs sm:text-sm text-cyan-400 tracking-wider">
            MOUNTAIN RACING GARAGE
          </div>
          <button
            onClick={() => leaveRoom(currentRoom?.code)}
            className="pixel-btn px-3 py-1.5 rounded-lg border-2 border-rose-500 bg-rose-600/85 text-white text-xs font-bold flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>
        </div>

        {/* Garage Body */}
        <div className="flex-1 min-h-0 flex flex-col landscape:flex-row md:flex-row">
          {/* 3D Rotating Preview */}
          <div className="relative flex-1 min-h-[220px] bg-[#090d1a]">
            <Canvas
              shadows
              dpr={[1, 1.5]}
              gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
              camera={{ position: [4.8, 2.2, 5.4], fov: 40 }}
            >
              <Environment resolution={128} frames={1}>
                <Lightformer intensity={2.4} position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[20, 20, 1]} color="#e0f2fe" />
                <Lightformer intensity={1.8} position={[8, 4, 8]} scale={[8, 6, 1]} color="#fef3c7" />
                <Lightformer intensity={1.2} position={[-8, 3, -6]} scale={[10, 6, 1]} color="#38bdf8" />
              </Environment>
              <ambientLight intensity={0.45} />
              <directionalLight position={[6, 10, 6]} intensity={2.0} castShadow shadow-mapSize={[1024, 1024]} />
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
                <circleGeometry args={[7.5, 48]} />
                <meshStandardMaterial color="#111827" metalness={0.65} roughness={0.28} />
              </mesh>
              <gridHelper args={[12, 16, selectedCar.color, '#1e293b']} />
              <CarVisual car={selectedCar} />
              <ContactShadows position={[0, 0.01, 0]} opacity={0.65} scale={12} blur={2.2} far={4} />
              <OrbitControls autoRotate autoRotateSpeed={1.4} enablePan={false} maxPolarAngle={Math.PI / 2 - 0.05} />
            </Canvas>
          </div>

          {/* Car Specs & Selection */}
          <div className="w-full landscape:w-[300px] md:w-80 p-3 sm:p-4 border-t landscape:border-t-0 landscape:border-l md:border-t-0 md:border-l border-slate-800 flex flex-col justify-between gap-3 overflow-y-auto shrink-0">
            <div className="space-y-3">
              <div className="grid grid-cols-3 landscape:grid-cols-1 gap-2">
                {RACING_CARS.map((c) => {
                  const active = c.id === selectedCarId;
                  return (
                    <button
                      key={c.id}
                      onClick={() => { sound.click(); setSelectedCarId(c.id); }}
                      className={`p-2.5 rounded-xl border-2 text-left transition ${active ? 'scale-[1.02]' : 'opacity-75 hover:opacity-100'}`}
                      style={{
                        borderColor: active ? c.color : '#1e293b',
                        backgroundColor: active ? `${c.color}18` : '#0b1020'
                      }}
                    >
                      <div className="text-xs font-bold text-white truncate">{c.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{c.subtitle}</div>
                    </button>
                  );
                })}
              </div>

              {/* Stat Bars */}
              <div className="p-3 rounded-xl bg-black/40 border border-slate-800 space-y-2 text-[11px]">
                {Object.entries(selectedCar.stats).map(([k, v]) => (
                  <div key={k}>
                    <div className="flex justify-between uppercase font-bold text-slate-300 mb-0.5">
                      <span>{k}</span>
                      <span>{v}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${v}%`, backgroundColor: selectedCar.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {/* Track Selector (4 Distinct Maps) */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Track</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {RACING_TRACKS.map((t) => {
                    const active = t.id === selectedTrackId;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => { sound.click(); setSelectedTrackId(t.id); }}
                        className={`p-2 rounded-lg border text-left transition ${active ? 'scale-[1.01]' : 'opacity-75 hover:opacity-100'}`}
                        style={{
                          borderColor: active ? t.accent : '#1e293b',
                          backgroundColor: active ? `${t.accent}20` : '#0b1020'
                        }}
                      >
                        <div className="text-[10px] font-bold text-white truncate">{t.name}</div>
                        <div className="text-[9px] text-slate-400 truncate">{t.subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Lap Count Selector */}
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="font-bold uppercase tracking-wider text-slate-400">Laps</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => { sound.click(); setSelectedLaps(n); }}
                      className={`px-2.5 py-1 rounded-md border font-bold ${
                        selectedLaps === n
                          ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                          : 'bg-slate-900 text-slate-300 border-slate-700'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => { sound.win?.(); setRaceCountdown(3); setMode('race'); }}
              className="pixel-btn w-full py-3 rounded-xl font-pixel text-xs font-bold uppercase text-slate-950 flex items-center justify-center gap-2"
              style={{ background: `linear-gradient(135deg, ${selectedCar.color}, ${theme.primary})` }}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Race</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] w-full overflow-hidden relative bg-black select-none touch-none">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08
        }}
        camera={{ fov: 56, near: 0.4, far: 360 }}
      >
        <MountainEnvironment key={selectedTrackId} weather={weather} timeOfDay={timeOfDay} trackId={selectedTrackId} />
        <RacingSimulation
          carSpec={selectedCar}
          trackId={selectedTrackId}
          totalLaps={selectedLaps}
          countdown={raceCountdown}
          inputRef={inputRef}
          cameraMode={cameraMode}
          timeOfDay={timeOfDay}
          roomPlayers={gameState?.players?.length ? gameState.players : (currentRoom?.players || [])}
          selfId={user?.id || null}
          stateRef={stateRef}
          onHudUpdate={setHud}
          onFinish={(order = []) => {
            const sorted = [...order].sort((a, b) => a.time - b.time);
            const winner = sorted[0];
            setFinishTime(winner?.time || 0);
            setWinnerName(winner?.isSelf ? 'YOU' : (winner?.name || 'Winner'));
            setStandings(
              sorted.map((r, idx) => ({
                name: r.isSelf ? (user?.username || 'You') : r.name,
                time: `${r.time.toFixed(2)}s`,
                isWinner: idx === 0
              }))
            );
            setMode('finished');
          }}
        />
      </Canvas>

      {/* Waiting for Remaining Racers Banner */}
      {mode === 'race' && hud.waitingForOthers && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-black/80 border border-amber-400/60 text-amber-300 text-xs font-bold flex items-center gap-2 pointer-events-none">
          <Trophy className="w-4 h-4" />
          <span>
            Finished #{hud.finishedRank} ({hud.elapsed.toFixed(2)}s) • Waiting for racers ({hud.finishedCount}/{hud.totalRacers})
          </span>
        </div>
      )}

      {/* Pre-Race 3-2-1-GO Countdown Overlay */}
      {mode === 'race' && raceCountdown > 0 && (
        <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
          <div className="font-pixel text-6xl sm:text-8xl text-amber-400 drop-shadow-[0_0_24px_rgba(245,158,11,0.9)] animate-pulse">
            {raceCountdown}
          </div>
        </div>
      )}

      {/* Top HUD */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="px-3 py-1.5 rounded-xl bg-black/75 border border-white/15 flex items-center gap-3 font-mono text-xs font-bold text-white pointer-events-auto">
          <span className="flex items-center gap-1 text-cyan-300">
            <Flag className="w-3.5 h-3.5" /> LAP {hud.lap}/{selectedLaps}
          </span>
          <span>{hud.elapsed.toFixed(1)}s</span>
          <span className="text-amber-300">{hud.speed} KM/H</span>
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            onClick={() => { sound.click(); setTimeOfDay((t) => (t === 'day' ? 'night' : 'day')); }}
            className="p-2 rounded-lg bg-black/75 border border-white/15 text-amber-300"
            title="Toggle Day / Night"
          >
            {timeOfDay === 'night' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            onClick={cycleWeather}
            className="p-2 rounded-lg bg-black/75 border border-white/15 text-cyan-300"
            title="Weather"
          >
            {weather === 'rain' ? <CloudRain className="w-4 h-4" /> : weather === 'mist' ? <CloudFog className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setCameraMode((m) => (m === 'chase' ? 'hood' : m === 'hood' ? 'cine' : 'chase'))}
            className="p-2 rounded-lg bg-black/75 border border-white/15 text-white"
            title="Switch Camera (C)"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            onClick={() => stateRef.current.resetCar?.()}
            className="p-2 rounded-lg bg-black/75 border border-white/15 text-white"
            title="Reset Car (R)"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => leaveRoom(currentRoom?.code)}
            className="pixel-btn px-2.5 py-1.5 rounded-lg border-2 border-rose-500 bg-rose-600/85 text-white text-[11px] font-bold flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Leave</span>
          </button>
        </div>
      </div>

      {/* Mobile Touch Controls (Landscape Ready) */}
      <div className="lg:hidden absolute bottom-4 left-4 z-20 flex items-center gap-2.5">
        <button
          onPointerDown={(e) => { e.preventDefault(); inputRef.current.left = true; }}
          onPointerUp={() => { inputRef.current.left = false; }}
          onPointerCancel={() => { inputRef.current.left = false; }}
          className="w-16 h-16 rounded-full border-2 border-cyan-400/80 bg-black/60 text-white font-black text-xl active:scale-90"
        >
          ◀
        </button>
        <button
          onPointerDown={(e) => { e.preventDefault(); inputRef.current.right = true; }}
          onPointerUp={() => { inputRef.current.right = false; }}
          onPointerCancel={() => { inputRef.current.right = false; }}
          className="w-16 h-16 rounded-full border-2 border-cyan-400/80 bg-black/60 text-white font-black text-xl active:scale-90"
        >
          ▶
        </button>
      </div>

      <div className="lg:hidden absolute bottom-4 right-4 z-20 flex items-end gap-2.5">
        <button
          onPointerDown={(e) => { e.preventDefault(); inputRef.current.drift = true; }}
          onPointerUp={() => { inputRef.current.drift = false; }}
          onPointerCancel={() => { inputRef.current.drift = false; }}
          className="w-14 h-14 rounded-full border-2 border-purple-400/80 bg-black/60 text-purple-200 font-bold text-[10px] active:scale-90"
        >
          DRIFT
        </button>
        <button
          onPointerDown={(e) => { e.preventDefault(); inputRef.current.brake = true; }}
          onPointerUp={() => { inputRef.current.brake = false; }}
          onPointerCancel={() => { inputRef.current.brake = false; }}
          className="w-16 h-16 rounded-full border-2 border-rose-400/80 bg-black/60 text-rose-200 font-bold text-[10px] active:scale-90"
        >
          BRAKE
        </button>
        <button
          onPointerDown={(e) => { e.preventDefault(); inputRef.current.gas = true; }}
          onPointerUp={() => { inputRef.current.gas = false; }}
          onPointerCancel={() => { inputRef.current.gas = false; }}
          className="w-20 h-20 rounded-full border-2 border-emerald-400 bg-emerald-600/50 text-white font-black text-xs active:scale-90"
        >
          GAS
        </button>
      </div>

      {/* Race Results Overlay */}
      {mode === 'finished' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-cyan-400/60 bg-[#0b1020] p-6 text-center space-y-4">
            <Trophy className="w-12 h-12 text-amber-400 mx-auto" />
            <h2 className="font-pixel text-xl text-white">{winnerName === 'YOU' ? 'YOU WIN!' : `${winnerName} WINS!`}</h2>
            <div className="text-xs text-slate-300">
              {selectedCar.name} • <span className="font-mono font-bold text-cyan-300">{finishTime?.toFixed(2)}s</span>
            </div>
            {/* Race Standings Table */}
            <div className="w-full rounded-xl border border-slate-700 bg-black/40 overflow-hidden text-left text-xs">
              <div className="grid grid-cols-12 px-3 py-1.5 bg-slate-900 text-[10px] font-bold uppercase text-slate-400">
                <span className="col-span-2">#</span>
                <span className="col-span-7">Driver</span>
                <span className="col-span-3 text-right">Time</span>
              </div>
              {standings.map((row, idx) => (
                <div
                  key={`${row.name}_${idx}`}
                  className={`grid grid-cols-12 px-3 py-2 border-t border-slate-800 ${row.isWinner ? 'text-amber-300 font-bold bg-amber-500/10' : 'text-slate-200'}`}
                >
                  <span className="col-span-2">{idx + 1}</span>
                  <span className="col-span-7 truncate">{row.name}</span>
                  <span className="col-span-3 text-right font-mono">{row.time}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2.5">
              <button
                onClick={() => { setFinishTime(null); setMode('garage'); }}
                className="pixel-btn flex-1 py-2.5 rounded-xl bg-cyan-400 text-slate-950 font-bold text-xs uppercase"
              >
                Play Again
              </button>
              <button
                onClick={() => leaveRoom(currentRoom?.code)}
                className="flex-1 py-2.5 rounded-xl border border-white/20 text-white font-bold text-xs uppercase"
              >
                Return to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
