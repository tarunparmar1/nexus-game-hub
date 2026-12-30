import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { getModelConfig } from '../../models/modelsConfig';
import { CustomGLBModel } from '../../models/ModelLoader';
import CarModel from '../../components/car-configurator/CarModel';
import ProFootballStadium from './stadium/ProFootballStadium';
import { PerfStatsSampler } from '../../components/PerformanceMonitor';

const DEFAULT_ARENA = {
  halfLength: 68,   // 136m long (medium-to-large default for 3v3/4v4)
  halfWidth: 45,    // 90m wide
  height: 26,       // 26m high
  goalHalfWidth: 14,
  goalHeight: 8.5,
  goalDepth: 7,
  ballRadius: 2.35
};

function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

const BoostPad = React.memo(function BoostPad({ x, z, active, big, color, animate = true }) {
  const ringRef = useRef();
  useFrame((_, delta) => {
    if (animate && ringRef.current && active) {
      ringRef.current.rotation.z += delta * 2.2;
    }
  });
  return (
    <group position={[x, 0.08, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[big ? 1.65 : 1.05, 16]} />
        <meshBasicMaterial color={active ? color : '#1f2937'} transparent opacity={active ? 0.85 : 0.3} />
      </mesh>
      {active && (
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, 0]}>
          <ringGeometry args={[big ? 1.2 : 0.7, big ? 1.6 : 1.0, 6]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  );
});

const CyberBall = React.memo(function CyberBall({ stateRef, glowColor, ballRadius, castShadow = true }) {
  const ref = useRef();
  const shadowRef = useRef();
  const targetVec = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const ball = stateRef.current?.ball;
    if (!ball) return;
    const lerpF = Math.min(1, delta * 22);
    if (ref.current) {
      targetVec.current.set(ball.x, ball.y, ball.z);
      ref.current.position.lerp(targetVec.current, lerpF);
      ref.current.rotation.x = ball.rx || 0;
      ref.current.rotation.z = ball.rz || 0;
    }
    if (shadowRef.current) {
      shadowRef.current.position.set(ball.x, 0.06, ball.z);
      const scale = Math.max(0.32, 1 - (ball.y - ballRadius) / 28);
      shadowRef.current.scale.set(scale, scale, 1);
    }
  });

  return (
    <>
      <group ref={ref} position={[0, ballRadius, 0]}>
        <mesh castShadow={castShadow}>
          <icosahedronGeometry args={[ballRadius, 1]} />
          <meshStandardMaterial
            color="#f8fafc"
            emissive={glowColor}
            emissiveIntensity={0.42}
            metalness={0.65}
            roughness={0.18}
          />
        </mesh>
        <mesh>
          <icosahedronGeometry args={[ballRadius * 1.02, 1]} />
          <meshBasicMaterial color={glowColor} wireframe transparent opacity={0.55} />
        </mesh>
      </group>
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <circleGeometry args={[ballRadius * 1.15, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.52} />
      </mesh>
    </>
  );
});

function NitroExhaustPlume({ active, teamCol, quality = 'medium' }) {
  const puffCount = 12; // 6 per exhaust pipe
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.elapsedTime;
    const boostScale = active ? 1.35 : 0.9;
    const baseColor = active ? '#ffaa00' : teamCol;

    for (let i = 0; i < puffCount; i++) {
      const side = i < 6 ? -0.46 : 0.46;
      const idx = i % 6;
      // Seamless looping progress 0 (at pipe) -> 1 (tail end)
      const phase = ((t * (active ? 7.5 : 5.2) + idx / 6) % 1);
      const jitterX = Math.sin(t * 28 + i * 3.1) * 0.04 * phase;
      const jitterY = Math.cos(t * 32 + i * 2.7) * 0.035 * phase;
      const z = -2.15 - phase * (active ? 2.8 : 1.75);
      const s = (1 - phase * 0.72) * (0.24 + phase * 0.14) * boostScale;

      dummy.position.set(side + jitterX, -0.18 + jitterY, z);
      dummy.scale.set(s, s * 0.85, s * (1.6 + phase * 0.6));
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);

      // Shift from white-hot core at nozzle to orange/gold or team neon at tail
      if (phase < 0.25) {
        colorObj.set('#ffffff');
      } else if (phase < 0.6) {
        colorObj.set(active ? '#ffea00' : '#7dd3fc');
      } else {
        colorObj.set(baseColor);
      }
      meshRef.current.setColorAt(i, colorObj);
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={meshRef} args={[null, null, puffCount]}>
        <sphereGeometry args={[0.75, 10, 10]} />
        <meshBasicMaterial
          transparent
          opacity={active ? 0.78 : 0.58}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </instancedMesh>
      {/* Dynamic rear glow light (high quality only to keep 6-8 car matches smooth) */}
      {quality === 'high' && (
        <pointLight
          position={[0, -0.15, -2.55]}
          color={active ? '#ffaa00' : teamCol}
          intensity={active ? 2.8 : 1.4}
          distance={7.5}
          decay={2}
        />
      )}
    </group>
  );
}

function ProceduralCarBody({ car, teamCol, wheelRefs }) {
  return (
    <>
      {/* Main Lower Chassis */}
      <mesh castShadow position={[0, 0.34, 0]}>
        <boxGeometry args={[2.25, 0.68, 4.15]} />
        <meshStandardMaterial color={car.color || teamCol} metalness={0.75} roughness={0.2} />
      </mesh>
      {/* Aerodynamic Front Nose */}
      <mesh castShadow position={[0, 0.24, 2.2]}>
        <boxGeometry args={[1.95, 0.38, 0.75]} />
        <meshStandardMaterial color={car.color || teamCol} metalness={0.8} roughness={0.18} />
      </mesh>
      {/* Sidepods */}
      <mesh position={[-1.12, 0.32, 0]}>
        <boxGeometry args={[0.32, 0.42, 2.3]} />
        <meshStandardMaterial color="#0f172a" emissive={teamCol} emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[1.12, 0.32, 0]}>
        <boxGeometry args={[0.32, 0.42, 2.3]} />
        <meshStandardMaterial color="#0f172a" emissive={teamCol} emissiveIntensity={0.45} />
      </mesh>
      {/* Tinted Cyber Canopy */}
      <mesh position={[0, 0.85, -0.2]}>
        <boxGeometry args={[1.65, 0.55, 2.05]} />
        <meshStandardMaterial color="#090d1a" emissive={teamCol} emissiveIntensity={0.4} metalness={0.95} roughness={0.08} />
      </mesh>
      {/* Rear Spoiler Wing */}
      <mesh position={[0, 1.12, -1.85]}>
        <boxGeometry args={[2.3, 0.12, 0.55]} />
        <meshStandardMaterial color={teamCol} emissive={teamCol} emissiveIntensity={1.1} />
      </mesh>
      {/* LED Headlights */}
      <mesh position={[-0.65, 0.32, 2.58]}>
        <boxGeometry args={[0.42, 0.14, 0.08]} />
        <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={2.5} />
      </mesh>
      <mesh position={[0.65, 0.32, 2.58]}>
        <boxGeometry args={[0.42, 0.14, 0.08]} />
        <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={2.5} />
      </mesh>
      {/* LED Taillights */}
      <mesh position={[0, 0.45, -2.08]}>
        <boxGeometry args={[1.6, 0.12, 0.08]} />
        <meshStandardMaterial color="#ff2d55" emissive="#ff2d55" emissiveIntensity={2.0} />
      </mesh>
      {/* 4 Glowing Wheels */}
      {[[-1.22, 0.16, 1.32], [1.22, 0.16, 1.32], [-1.22, 0.16, -1.32], [1.22, 0.16, -1.32]].map(([wx, wy, wz], i) => (
        <group key={i} ref={el => { if (wheelRefs?.current) wheelRefs.current[i] = el; }} position={[wx, wy, wz]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.5, 0.5, 0.44, 18]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.3, 0.3, 0.46, 12]} />
            <meshStandardMaterial color={teamCol} emissive={teamCol} emissiveIntensity={1.1} />
          </mesh>
        </group>
      ))}
    </>
  );
}

const CarMesh = React.memo(function CarMesh({ car, stateRef, isMe, colors, quality = 'medium' }) {
  const groupRef = useRef();
  const bodyRef = useRef();
  const wheelRefs = useRef([]);
  const spinRef = useRef(0);
  const smoothYaw = useRef(car.yaw || 0);
  const targetVec = useRef(new THREE.Vector3());
  const teamCol = car.team === 'blue' ? colors.teamBlue.primary : colors.teamOrange.primary;
  const hasShield = car.activeSkills?.includes('shield');
  const hasMagnet = car.activeSkills?.includes('magnet');
  const hasNitro = car.activeSkills?.includes('nitro');
  const modelCfg = getModelConfig('cars', car.modelId || 'cyber_blue_car');

  // Stable memoized config so CarModel never re-runs material setup on snapshot ticks
  const stableCarConfig = useMemo(() => ({
    ...(car.carConfig || {}),
    bodyColor: car.carConfig?.bodyColor || car.color || teamCol
  }), [car.carConfig, car.color, teamCol]);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    // Read latest server snapshot directly from ref for smooth 60fps interpolation without React re-renders
    const liveCar = stateRef?.current?.cars?.find(c => c.id === car.id) || car;
    const lerpF = Math.min(1, delta * 18);
    targetVec.current.set(liveCar.x, liveCar.y, liveCar.z);
    groupRef.current.position.lerp(targetVec.current, lerpF);
    smoothYaw.current = lerpAngle(smoothYaw.current, liveCar.yaw || 0, lerpF);
    groupRef.current.rotation.y = smoothYaw.current;
    groupRef.current.rotation.x = liveCar.pitch || 0;
    groupRef.current.rotation.z = liveCar.roll || 0;

    spinRef.current += (liveCar.speed || 0) * 0.16 * delta;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(spinRef.current * 0.65) * 0.03;
    }
    wheelRefs.current.forEach((w, i) => {
      if (!w) return;
      w.rotation.x = spinRef.current;
      if (i < 2) {
        w.rotation.y = liveCar.drifting ? 0.32 : 0;
      }
    });
  });

  const fallbackCar = <ProceduralCarBody car={car} teamCol={teamCol} wheelRefs={wheelRefs} />;

  return (
    <group ref={groupRef} position={[car.x, car.y, car.z]}>
      <group ref={bodyRef}>
        {modelCfg?.path ? (
          <CarModel
            modelId={modelCfg.id}
            config={stableCarConfig}
            targetLength={modelCfg.targetLength || 4.3}
            groundOffset={-0.7}
            quality={quality}
          />
        ) : (
          fallbackCar
        )}
      </group>

      {/* Team Neon Underglow Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.66, 0]}>
        <ringGeometry args={[1.65, 2.05, 24]} />
        <meshBasicMaterial color={teamCol} transparent opacity={0.45} />
      </mesh>

      {/* Realistic Dual-Pipe Nitro Flame & Particle Plume */}
      {quality !== 'low' && (hasNitro || car.speed > 65) && (
        <NitroExhaustPlume active={hasNitro} teamCol={teamCol} quality={quality} />
      )}

      {/* Shield Dome */}
      {hasShield && (
        <mesh>
          <sphereGeometry args={[2.8, 16, 16]} />
          <meshBasicMaterial color={colors.shieldColor} transparent opacity={0.28} wireframe />
        </mesh>
      )}

      {/* Magnet Aura */}
      {hasMagnet && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.2, 0]}>
          <ringGeometry args={[3.2, 3.8, 24]} />
          <meshBasicMaterial color="#a855f7" transparent opacity={0.65} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Username Tag (skip heavy Troika SDF outline on low quality) */}
      {!isMe && quality !== 'low' && (
        <Text position={[0, 2.35, 0]} fontSize={0.72} color={teamCol} anchorX="center" anchorY="middle" outlineWidth={0.05} outlineColor="#000">
          {car.username}
        </Text>
      )}
      {!isMe && quality === 'low' && (
        <mesh position={[0, 2.2, 0]}>
          <planeGeometry args={[1.6, 0.24]} />
          <meshBasicMaterial color={teamCol} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
});

function FollowCamera({ stateRef, myId, ballCam, arena }) {
  const { camera } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const lookAtVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const smooth = Math.min(1, delta * 8.5);
    const live = stateRef.current;
    const cars = live?.cars || [];
    const myCar = cars.find(c => c.id === myId) || cars[0];
    const ball = live?.ball;

    if (!myCar) {
      targetPos.set(0, arena.height + 8, -arena.halfLength - 6);
      camera.position.lerp(targetPos, smooth);
      camera.lookAt(0, 2, 0);
      return;
    }

    if (ballCam && ball) {
      const dx = ball.x - myCar.x;
      const dz = ball.z - myCar.z;
      const len = Math.hypot(dx, dz) || 1;
      const dirX = dx / len;
      const dirZ = dz / len;
      targetPos.set(myCar.x - dirX * 13.5, Math.max(4.6, myCar.y + 6.4), myCar.z - dirZ * 13.5);
      lookAtVec.set(ball.x * 0.65 + myCar.x * 0.35, Math.max(1.8, ball.y * 0.55 + 1), ball.z * 0.65 + myCar.z * 0.35);
    } else {
      const fwdX = Math.sin(myCar.yaw);
      const fwdZ = Math.cos(myCar.yaw);
      targetPos.set(myCar.x - fwdX * 13, myCar.y + 5.8, myCar.z - fwdZ * 13);
      lookAtVec.set(myCar.x + fwdX * 10, myCar.y + 1.8, myCar.z + fwdZ * 10);
    }

    camera.position.lerp(targetPos, smooth);
    camera.lookAt(lookAtVec);
  });

  return null;
}

export default function RocketLeagueScene({ gameState, stateRef, myId, colors, ballCam, quality = 'medium', statsRef = null }) {
  const arena = gameState?.arena || DEFAULT_ARENA;
  const cars = gameState?.cars || [];
  const pads = gameState?.boostPads || [];
  const scoreBlue = gameState?.score?.blue ?? 0;
  const scoreOrange = gameState?.score?.orange ?? 0;

  return (
    <>
      <color attach="background" args={[colors.stadiumBg]} />
      <fog attach="fog" args={[colors.stadiumBg, 100, 290]} />

      <ambientLight intensity={quality === 'low' ? 0.95 : 0.78} />
      {quality !== 'low' && (
        <hemisphereLight args={['#c7d2fe', '#0f172a', 0.55]} />
      )}
      <directionalLight
        position={[35, 65, 30]}
        intensity={1.35}
        castShadow={quality !== 'low'}
        shadow-mapSize={quality === 'high' ? [1024, 1024] : [512, 512]}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
      />
      {quality !== 'low' && (
        <>
          <pointLight position={[0, arena.height + 2, -arena.halfLength * 0.65]} intensity={1.8} distance={120} color={colors.teamBlue.primary} />
          <pointLight position={[0, arena.height + 2, arena.halfLength * 0.65]} intensity={1.8} distance={120} color={colors.teamOrange.primary} />
        </>
      )}

      <ProFootballStadium colors={colors} scoreBlue={scoreBlue} scoreOrange={scoreOrange} arena={arena} quality={quality} />
      <CyberBall stateRef={stateRef} glowColor={colors.ballGlow} ballRadius={arena.ballRadius} castShadow={quality !== 'low'} />

      {pads.map(p => (
        <BoostPad key={p.id} x={p.x} z={p.z} active={p.active} big={p.big} color={colors.boostPad} animate={quality !== 'low'} />
      ))}

      {cars.map(car => (
        <CarMesh key={car.id} car={car} stateRef={stateRef} isMe={car.id === myId} colors={colors} quality={quality} />
      ))}

      <FollowCamera stateRef={stateRef} myId={myId} ballCam={ballCam} arena={arena} />
      {statsRef && <PerfStatsSampler statsRef={statsRef} />}
    </>
  );
}
