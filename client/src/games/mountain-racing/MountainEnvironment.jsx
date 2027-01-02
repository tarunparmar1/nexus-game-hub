// ============================================================================
// MOUNTAIN FOREST HIGHWAY — REALISTIC 3D ENVIRONMENT
// Procedural PBR asphalt & terrain maps, HDR Lightformer sky, multi-tier
// instanced pine forest, metallic guardrails, rocks, snow peaks & rain.
// ============================================================================

import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sky, Stars, Clouds, Cloud } from '@react-three/drei';
import { getTrackById, buildTrackCurve, ROAD_HALF_WIDTH } from './racingConfig';

// Generate procedural PBR asphalt textures (diffuse, roughness, bump)
function createAsphaltTextures() {
  const size = 512;

  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = size;
  diffCanvas.height = size;
  const dCtx = diffCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  // Base dark asphalt
  dCtx.fillStyle = '#252930';
  dCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#d4d4d8';
  rCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle tire wear tracks (slightly darker diffuse, smoother roughness)
  [size * 0.28, size * 0.72].forEach((tx) => {
    const grad = dCtx.createLinearGradient(tx - 48, 0, tx + 48, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(12,14,18,0.45)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    dCtx.fillStyle = grad;
    dCtx.fillRect(tx - 48, 0, 96, size);

    const rGrad = rCtx.createLinearGradient(tx - 48, 0, tx + 48, 0);
    rGrad.addColorStop(0, 'rgba(255,255,255,0)');
    rGrad.addColorStop(0.5, 'rgba(90,90,95,0.65)');
    rGrad.addColorStop(1, 'rgba(255,255,255,0)');
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(tx - 48, 0, 96, size);
  });

  // Fine mineral aggregate noise
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 26 + Math.floor(Math.random() * 34);
    dCtx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
    dCtx.fillRect(x, y, 2, 2);

    const bv = 90 + Math.floor(Math.random() * 80);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bCtx.fillRect(x, y, 2, 2);
  }

  // Crisp white shoulder lines
  dCtx.fillStyle = 'rgba(226,232,240,0.88)';
  dCtx.fillRect(14, 0, 10, size);
  dCtx.fillRect(size - 24, 0, 10, size);

  // Dashed amber center line
  dCtx.fillStyle = 'rgba(234,179,8,0.92)';
  for (let y = 0; y < size; y += 128) {
    dCtx.fillRect(size / 2 - 5, y + 16, 10, 68);
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);

  [map, roughnessMap, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, 28);
    t.anisotropy = 4;
  });
  map.colorSpace = THREE.SRGBColorSpace;

  return { map, roughnessMap, bumpMap };
}

// Generate mottled forest grass/soil terrain texture
function createTerrainTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d4528';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 2 + Math.random() * 7;
    const pick = Math.random();
    if (pick < 0.45) ctx.fillStyle = 'rgba(36, 58, 30, 0.35)';
    else if (pick < 0.8) ctx.fillStyle = 'rgba(58, 82, 42, 0.28)';
    else ctx.fillStyle = 'rgba(72, 62, 44, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(36, 36);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Multi-tier Instanced Pine Forest (natural varied heights & canopy layers)
function InstancedForest({ curve, count = 170, treeColor = '#1e492a' }) {
  const trunkRef = useRef();
  const c1Ref = useRef();
  const c2Ref = useRef();
  const c3Ref = useRef();

  const placements = useMemo(() => {
    const arr = [];
    const samplePts = curve.getPoints(100);
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count * 5 && arr.length < count; i++) {
      const x = -210 + rand() * 470;
      const z = -220 + rand() * 360;
      let tooClose = false;
      for (const p of samplePts) {
        if (Math.hypot(x - p.x, z - p.z) < ROAD_HALF_WIDTH + 6.0) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        arr.push({
          x,
          z,
          s: 0.72 + rand() * 1.15,
          rotY: rand() * Math.PI * 2,
          tilt: (rand() - 0.5) * 0.08
        });
      }
    }
    return arr;
  }, [curve, count]);

  useEffect(() => {
    if (!trunkRef.current || !c1Ref.current || !c2Ref.current || !c3Ref.current) return;
    const dummy = new THREE.Object3D();
    placements.forEach((p, i) => {
      const setPart = (mesh, yOff, scaleXZ, scaleY) => {
        dummy.position.set(p.x, yOff * p.s, p.z);
        dummy.rotation.set(p.tilt, p.rotY, p.tilt * 0.5);
        dummy.scale.set(p.s * scaleXZ, p.s * scaleY, p.s * scaleXZ);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      };
      setPart(trunkRef.current, 1.8, 1, 1);
      setPart(c1Ref.current, 4.3, 1.12, 1.0);
      setPart(c2Ref.current, 6.7, 0.88, 0.95);
      setPart(c3Ref.current, 8.9, 0.62, 0.92);
    });
    [trunkRef.current, c1Ref.current, c2Ref.current, c3Ref.current].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });
  }, [placements]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[null, null, placements.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.28, 0.48, 3.8, 7]} />
        <meshStandardMaterial color="#4a3525" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={c1Ref} args={[null, null, placements.length]} castShadow>
        <coneGeometry args={[2.9, 4.4, 8]} />
        <meshStandardMaterial color="#1a3d24" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={c2Ref} args={[null, null, placements.length]} castShadow>
        <coneGeometry args={[2.5, 4.0, 8]} />
        <meshStandardMaterial color={treeColor} roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={c3Ref} args={[null, null, placements.length]} castShadow>
        <coneGeometry args={[2.0, 3.6, 8]} />
        <meshStandardMaterial color="#245732" roughness={0.85} />
      </instancedMesh>
    </group>
  );
}

// Instanced Roadside Boulders
function InstancedRocks({ curve, count = 48 }) {
  const rockRef = useRef();

  const placements = useMemo(() => {
    const arr = [];
    const samplePts = curve.getPoints(80);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const pt = samplePts[Math.floor(rand() * samplePts.length)];
      const side = rand() > 0.5 ? 1 : -1;
      const dist = ROAD_HALF_WIDTH + 3.2 + rand() * 5.0;
      arr.push({
        x: pt.x + side * dist * (rand() * 0.4 + 0.8),
        z: pt.z + (rand() - 0.5) * 6,
        sx: 0.9 + rand() * 1.6,
        sy: 0.55 + rand() * 0.9,
        sz: 0.9 + rand() * 1.5,
        ry: rand() * Math.PI * 2
      });
    }
    return arr;
  }, [curve, count]);

  useEffect(() => {
    if (!rockRef.current) return;
    const dummy = new THREE.Object3D();
    placements.forEach((p, i) => {
      dummy.position.set(p.x, p.sy * 0.4, p.z);
      dummy.rotation.set(0.1, p.ry, 0.08);
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      rockRef.current.setMatrixAt(i, dummy.matrix);
    });
    rockRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <instancedMesh ref={rockRef} args={[null, null, placements.length]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1.0, 1]} />
      <meshStandardMaterial color="#5b626b" roughness={0.92} metalness={0.05} />
    </instancedMesh>
  );
}

// Metallic Guardrail Posts along the outside/inside of the highway
function GuardrailPosts({ curve, segs = 68 }) {
  const postRef = useRef();

  useEffect(() => {
    if (!postRef.current) return;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < segs; i++) {
      const t = i / segs;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

      [-1, 1].forEach((dir) => {
        const pos = pt.clone().addScaledVector(side, dir * (ROAD_HALF_WIDTH + 0.35));
        dummy.position.set(pos.x, Math.max(0.42, pos.y + 0.42), pos.z);
        dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        postRef.current.setMatrixAt(idx++, dummy.matrix);
      });
    }
    postRef.current.instanceMatrix.needsUpdate = true;
  }, [curve, segs]);

  return (
    <instancedMesh ref={postRef} args={[null, null, segs * 2]} castShadow>
      <boxGeometry args={[0.16, 0.85, 0.16]} />
      <meshStandardMaterial color="#94a3b8" metalness={0.75} roughness={0.35} />
    </instancedMesh>
  );
}

// Surrounding Multi-Poly Peaks (guaranteed clear of ALL track roads)
function MountainPeaks({ curve, peakColor = '#48525c' }) {
  const peaks = useMemo(() => {
    const raw = [
      { pos: [-95, 28, -125], r: 52, h: 72 },
      { pos: [65, 32, -235], r: 66, h: 86 },
      { pos: [240, 30, -135], r: 58, h: 78 },
      { pos: [235, 24, 55], r: 52, h: 62 },
      { pos: [55, 26, 165], r: 60, h: 68 },
      { pos: [-105, 24, 60], r: 54, h: 60 },
      { pos: [-195, 28, -45], r: 58, h: 74 }
    ];
    const pts = curve.getPoints(80);
    return raw.filter((m) => {
      for (const p of pts) {
        if (Math.hypot(m.pos[0] - p.x, m.pos[2] - p.z) < m.r + ROAD_HALF_WIDTH + 12) {
          return false;
        }
      }
      return true;
    });
  }, [curve]);

  return (
    <group>
      {peaks.map((m, i) => (
        <group key={i} position={m.pos}>
          <mesh receiveShadow castShadow>
            <coneGeometry args={[m.r, m.h, 16]} />
            <meshStandardMaterial color={peakColor} roughness={0.92} metalness={0.05} />
          </mesh>
          <mesh position={[0, m.h * 0.31, 0]}>
            <coneGeometry args={[m.r * 0.39, m.h * 0.4, 16]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.78} metalness={0.04} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// Dynamic Rain Particle System following the camera
function RainEffect({ active }) {
  const { camera } = useThree();
  const pointsRef = useRef();
  const count = 650;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 70;
      arr[i * 3 + 1] = Math.random() * 32;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    return arr;
  }, []);

  useFrame((_, rawDelta) => {
    if (!active || !pointsRef.current) return;
    const dt = Math.min(0.05, rawDelta);
    const attr = pointsRef.current.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      let y = attr.array[i * 3 + 1] - dt * 36;
      if (y < 0) y = 32;
      attr.array[i * 3 + 1] = y;
    }
    attr.needsUpdate = true;
    pointsRef.current.position.set(camera.position.x, 0, camera.position.z);
  });

  if (!active) return null;
  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color="#cbd5e1" size={0.18} transparent opacity={0.55} depthWrite={false} />
    </points>
  );
}

function RoadObstacle({ obs, y = 0 }) {
  if (obs.type === 'cones') {
    return (
      <group position={[obs.x, y, obs.z]}>
        {[-0.9, 0, 0.9].map((dx, i) => (
          <group key={i} position={[dx, 0, 0]}>
            <mesh position={[0, 0.06, 0]} castShadow>
              <boxGeometry args={[0.72, 0.12, 0.72]} />
              <meshStandardMaterial color="#18181b" roughness={0.9} />
            </mesh>
            <mesh position={[0, 0.56, 0]} castShadow>
              <coneGeometry args={[0.34, 0.98, 12]} />
              <meshStandardMaterial color="#f97316" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  if (obs.type === 'barrier') {
    return (
      <group position={[obs.x, y, obs.z]}>
        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.5, 1.24, 0.68]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.96, 0.36]}>
          <boxGeometry args={[3.2, 0.22, 0.05]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.4} metalness={0.2} />
        </mesh>
      </group>
    );
  }
  if (obs.type === 'log') {
    return (
      <mesh position={[obs.x, y + 0.52, obs.z]} rotation={[0, 0.3, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.52, 0.56, 3.8, 10]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.95} />
      </mesh>
    );
  }
  return (
    <mesh position={[obs.x, y + 0.72, obs.z]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1.15, 1]} />
      <meshStandardMaterial color="#525a63" roughness={0.92} />
    </mesh>
  );
}

// Periodic Roadside Lamps (emissive glow at night)
function RoadsideLamps({ curve, isNight, count = 18 }) {
  const lamps = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
      const dir = i % 2 === 0 ? 1 : -1;
      const pos = pt.clone().addScaledVector(side, dir * (ROAD_HALF_WIDTH + 1.8));
      arr.push({ x: pos.x, y: Math.max(0, pos.y), z: pos.z });
    }
    return arr;
  }, [curve, count]);

  return (
    <group>
      {lamps.map((l, i) => (
        <group key={i} position={[l.x, l.y, l.z]}>
          <mesh position={[0, 3.0, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.14, 6.0, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.4} />
          </mesh>
          <mesh position={[0, 6.05, 0]}>
            <sphereGeometry args={[0.28, 8, 8]} />
            <meshStandardMaterial
              color={isNight ? '#fef08a' : '#e2e8f0'}
              emissive={isNight ? '#fde047' : '#000000'}
              emissiveIntensity={isNight ? 2.4 : 0}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function MountainEnvironment({ weather = 'sunny', timeOfDay = 'day', trackId = 'mountain_forest' }) {
  const track = useMemo(() => getTrackById(trackId), [trackId]);
  const curve = useMemo(() => buildTrackCurve(track.points), [track]);
  const asphalt = useMemo(() => createAsphaltTextures(), []);
  const terrainTex = useMemo(() => createTerrainTexture(), []);

  // Highway ribbon + solid left/right edge guardrail ribbons
  const { roadGeo, railLeftGeo, railRightGeo } = useMemo(() => {
    const segs = 160;
    const positions = [];
    const uvs = [];
    const indices = [];
    const lRailPos = [];
    const rRailPos = [];
    const railIdx = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();

      const L = pt.clone().addScaledVector(side, -ROAD_HALF_WIDTH);
      const R = pt.clone().addScaledVector(side, ROAD_HALF_WIDTH);
      positions.push(L.x, Math.max(0.05, L.y + 0.05), L.z);
      positions.push(R.x, Math.max(0.05, R.y + 0.05), R.z);

      uvs.push(0, t);
      uvs.push(1, t);

      const GL = pt.clone().addScaledVector(side, -(ROAD_HALF_WIDTH + 0.3));
      const GR = pt.clone().addScaledVector(side, ROAD_HALF_WIDTH + 0.3);
      const yBot = Math.max(0.32, pt.y + 0.32);
      const yTop = Math.max(0.92, pt.y + 0.92);
      lRailPos.push(GL.x, yBot, GL.z, GL.x, yTop, GL.z);
      rRailPos.push(GR.x, yBot, GR.z, GR.x, yTop, GR.z);

      if (i < segs) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        railIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    rGeo.setIndex(indices);
    rGeo.computeVertexNormals();

    const makeRail = (pos) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(railIdx);
      g.computeVertexNormals();
      return g;
    };

    return { roadGeo: rGeo, railLeftGeo: makeRail(lRailPos), railRightGeo: makeRail(rRailPos) };
  }, [curve]);

  useEffect(() => {
    return () => {
      roadGeo.dispose();
      railLeftGeo.dispose();
      railRightGeo.dispose();
      asphalt.map.dispose();
      asphalt.roughnessMap.dispose();
      asphalt.bumpMap.dispose();
      terrainTex.dispose();
    };
  }, [roadGeo, railLeftGeo, railRightGeo, asphalt, terrainTex]);

  const isNight = timeOfDay === 'night';
  const isRain = weather === 'rain';
  const isMist = weather === 'mist';
  const fogColor = isNight ? '#0a1122' : isRain ? '#415061' : isMist ? '#9fb1c4' : track.fogDay;
  const fogFar = isMist ? 135 : isNight ? 185 : isRain ? 175 : 260;

  return (
    <group name="mountain_forest_environment">
      <color attach="background" args={[fogColor]} />
      <fog attach="fog" args={[fogColor, isNight ? 32 : 42, fogFar]} />

      {/* Realistic Atmospheric Sky (Day) or Starry Night Sky */}
      {isNight ? (
        <Stars radius={180} depth={60} count={1800} factor={3.5} saturation={0.1} fade speed={0.5} />
      ) : (
        <Sky
          distance={450000}
          sunPosition={isRain ? [20, 12, -80] : [80, 48, 60]}
          inclination={0.48}
          azimuth={0.25}
          turbidity={isRain ? 12 : isMist ? 8 : 4.5}
          rayleigh={isRain ? 1.8 : 1.1}
        />
      )}

      {/* Drifting Volumetric-Style Clouds */}
      <Clouds material={THREE.MeshBasicMaterial}>
        <Cloud
          position={[-40, 72, -110]}
          bounds={[45, 8, 22]}
          segments={18}
          volume={16}
          opacity={isNight ? 0.14 : isRain ? 0.55 : 0.42}
          speed={0.12}
          color={isNight ? '#334155' : isRain ? '#64748b' : '#f8fafc'}
        />
        <Cloud
          position={[95, 78, -95]}
          bounds={[50, 9, 24]}
          segments={18}
          volume={18}
          opacity={isNight ? 0.14 : isRain ? 0.55 : 0.38}
          speed={0.1}
          color={isNight ? '#1e293b' : isRain ? '#475569' : '#f1f5f9'}
        />
        <Cloud
          position={[60, 68, 40]}
          bounds={[42, 7, 20]}
          segments={16}
          volume={14}
          opacity={isNight ? 0.12 : isRain ? 0.5 : 0.34}
          speed={0.08}
          color={isNight ? '#334155' : isRain ? '#64748b' : '#e2e8f0'}
        />
      </Clouds>

      {/* Local HDR Environment Lighting for Metallic Car Reflections (No Network Fetch) */}
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={isNight ? 0.65 : 2.2} position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[30, 30, 1]} color={isNight ? '#334155' : '#dbeafe'} />
        <Lightformer intensity={isNight ? 0.45 : 1.8} position={[18, 6, 12]} scale={[12, 8, 1]} color={isNight ? '#60a5fa' : '#fef3c7'} />
        <Lightformer intensity={isNight ? 0.35 : 0.9} position={[-18, 5, -12]} scale={[14, 8, 1]} color="#93c5fd" />
        <Lightformer intensity={0.25} position={[0, -5, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[40, 40, 1]} color="#1e293b" />
      </Environment>

      {/* Sky-to-Ground Hemisphere Bounce Light */}
      <hemisphereLight
        args={[isNight ? '#3b5284' : isRain ? '#94a3b8' : '#dbeafe', isNight ? '#0f172a' : '#2c3d29', isNight ? 0.55 : isRain ? 0.6 : 0.85]}
      />

      {/* Primary Natural Sunlight / Moonlight with Soft Shadows */}
      <directionalLight
        position={[90, 110, 65]}
        intensity={isNight ? 0.85 : isRain ? 1.1 : 2.35}
        color={isNight ? '#93c5fd' : isRain ? '#cbd5e1' : '#fff3db'}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-camera-near={10}
        shadow-camera-far={300}
        shadow-bias={-0.0005}
      />

      {/* Textured Forest Terrain (covers all 4 tracks cleanly) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[20, -0.04, -40]} receiveShadow>
        <planeGeometry args={[900, 900]} />
        <meshStandardMaterial map={terrainTex} color={track.groundColor} roughness={0.96} metalness={0.02} />
      </mesh>

      {/* PBR Asphalt Highway Surface (weathered bump + wet-road reflection in rain) */}
      <mesh geometry={roadGeo} receiveShadow>
        <meshPhysicalMaterial
          map={asphalt.map}
          roughnessMap={asphalt.roughnessMap}
          bumpMap={asphalt.bumpMap}
          bumpScale={0.055}
          roughness={isRain ? 0.16 : 0.78}
          metalness={isRain ? 0.62 : 0.08}
          clearcoat={isRain ? 0.9 : 0.0}
          clearcoatRoughness={isRain ? 0.12 : 0.5}
        />
      </mesh>

      {/* Checkered Start/Finish Line Strip at z = 0 */}
      <group position={[0, 0.08, 0]}>
        {Array.from({ length: 12 }).map((_, i) => {
          const w = (ROAD_HALF_WIDTH * 2) / 12;
          const x = -ROAD_HALF_WIDTH + w * (i + 0.5);
          return (
            <React.Fragment key={i}>
              <mesh position={[x, 0, 0.55]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[w, 1.1]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#f8fafc' : '#0f172a'} roughness={0.6} />
              </mesh>
              <mesh position={[x, 0, -0.55]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[w, 1.1]} />
                <meshStandardMaterial color={i % 2 === 1 ? '#f8fafc' : '#0f172a'} roughness={0.6} />
              </mesh>
            </React.Fragment>
          );
        })}
      </group>

      {/* Start / Finish Gantry Arch */}
      <group position={[0, 0, 0]}>
        <mesh position={[-ROAD_HALF_WIDTH - 0.8, 4.5, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.46, 9, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[ROAD_HALF_WIDTH + 0.8, 4.5, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.46, 9, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 8.6, 0]} castShadow>
          <boxGeometry args={[ROAD_HALF_WIDTH * 2 + 2.6, 1.35, 0.85]} />
          <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 7.9, 0]}>
          <boxGeometry args={[ROAD_HALF_WIDTH * 2 + 0.5, 0.16, 0.92]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.35} />
        </mesh>
      </group>

      {/* Guardrail Posts & Continuous Side Barrier Ribbons */}
      <GuardrailPosts curve={curve} />
      <mesh geometry={railLeftGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={railRightGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#cbd5e1" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* Roadside Lamps (glow brightly in Night mode) */}
      <RoadsideLamps curve={curve} isNight={isNight} />

      {/* Multi-tier Instanced Forest */}
      <InstancedForest curve={curve} count={170} treeColor={track.treeColor} />

      {/* Instanced Roadside Rocks */}
      <InstancedRocks curve={curve} count={48} />

      {/* Multi-Poly Peaks (cleared off all roads) */}
      <MountainPeaks curve={curve} peakColor={track.peakColor} />

      {/* Strategic Track Obstacles (locked to road elevation so always visible) */}
      {track.obstacles.map((obs) => {
        const samplePts = curve.getPoints(120);
        let bestY = 0;
        let bestD = Infinity;
        for (const p of samplePts) {
          const d = (obs.x - p.x) ** 2 + (obs.z - p.z) ** 2;
          if (d < bestD) { bestD = d; bestY = Math.max(0.05, p.y + 0.05); }
        }
        return <RoadObstacle key={obs.id} obs={obs} y={bestY} />;
      })}

      {/* Rain Particles */}
      <RainEffect active={isRain} />
    </group>
  );
}
