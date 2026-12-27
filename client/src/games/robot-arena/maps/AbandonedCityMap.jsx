import React, { useMemo, useEffect, Suspense } from 'react';
import { useGLTF } from '@react-three/drei';
import { MAP_HALF, OBSTACLES } from './mapConfig';
import { createAbandonedCityTextures, disposeTextureBundle } from './mapTextures';

// Optional abandoned car prop using existing GLB models (purely decorative)
function AbandonedCar({ modelPath, position, rotation = [0, 0, 0], scale = 1.0 }) {
  const { scene } = useGLTF(modelPath);
  const cloned = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material) {
          const mat = child.material.clone();
          mat.roughness = Math.min(1, (mat.roughness ?? 0.5) + 0.35);
          mat.metalness = Math.max(0.1, (mat.metalness ?? 0.5) * 0.5);
          if (mat.color) mat.color.multiplyScalar(0.68);
          child.material = mat;
        }
      }
    });
    return c;
  }, [scene]);

  useEffect(() => {
    return () => {
      cloned.traverse((child) => {
        if (child.isMesh && child.material) {
          if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose?.());
          else child.material.dispose?.();
        }
      });
    };
  }, [cloned]);

  return (
    <primitive
      object={cloned}
      position={position}
      rotation={rotation}
      scale={scale}
    />
  );
}

// Destroyed skyline building placed outside the playable perimeter
function RuinedSkyscraper({ position, size, tex, accent = '#474c52' }) {
  const [w, h, d] = size;
  return (
    <group position={position}>
      {/* Main building body */}
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial map={tex.facade} roughness={0.92} metalness={0.08} />
      </mesh>
      {/* Crumbling roofline parapet */}
      <mesh position={[-w * 0.2, h + 0.7, 0]} castShadow>
        <boxGeometry args={[w * 0.55, 1.4, d * 0.85]} />
        <meshStandardMaterial map={tex.concrete} color={accent} roughness={0.95} />
      </mesh>
      {/* Ground-level shop awning */}
      <mesh position={[0, 3.6, d / 2 + 0.7]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[w * 0.72, 0.2, 1.6]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.85} />
      </mesh>
      {/* Rooftop AC / antenna */}
      <mesh position={[w * 0.2, h + 0.6, -d * 0.15]}>
        <boxGeometry args={[1.8, 1.1, 1.5]} />
        <meshStandardMaterial color="#3f4347" roughness={0.8} metalness={0.4} />
      </mesh>
    </group>
  );
}

// Street lamp (leaning slightly or intact for abandoned atmosphere)
function StreetLamp({ position, rotationY = 0, tilt = 0, lit = false }) {
  return (
    <group position={position} rotation={[0, rotationY, tilt]}>
      <mesh position={[0, 4.5, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.18, 9, 8]} />
        <meshStandardMaterial color="#2f353b" metalness={0.7} roughness={0.5} />
      </mesh>
      <mesh position={[0.9, 8.9, 0]}>
        <boxGeometry args={[2.0, 0.18, 0.22]} />
        <meshStandardMaterial color="#2f353b" metalness={0.7} roughness={0.5} />
      </mesh>
      <mesh position={[1.7, 8.75, 0]}>
        <boxGeometry args={[0.55, 0.14, 0.35]} />
        <meshStandardMaterial
          color={lit ? '#fde68a' : '#4b5563'}
          emissive={lit ? '#f59e0b' : '#000000'}
          emissiveIntensity={lit ? 1.8 : 0}
        />
      </mesh>
    </group>
  );
}

// Rooftop water tower decoration on flanking ruined buildings
function WaterTower({ position }) {
  return (
    <group position={position}>
      {[
        [-0.9, -0.9],
        [0.9, -0.9],
        [-0.9, 0.9],
        [0.9, 0.9]
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.1, z]}>
          <boxGeometry args={[0.18, 2.2, 0.18]} />
          <meshStandardMaterial color="#3c3a37" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 3.0, 0]} castShadow>
        <cylinderGeometry args={[1.35, 1.35, 2.0, 10]} />
        <meshStandardMaterial color="#5c4b3c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 4.45, 0]} castShadow>
        <coneGeometry args={[1.55, 1.1, 10]} />
        <meshStandardMaterial color="#3b3733" roughness={0.95} />
      </mesh>
    </group>
  );
}

export default function AbandonedCityMap({ quality = 'medium' }) {
  const tex = useMemo(() => createAbandonedCityTextures(), []);

  useEffect(() => {
    return () => {
      disposeTextureBundle(tex);
    };
  }, [tex]);

  const skylineBuildings = useMemo(
    () => [
      // North side ruined buildings
      { pos: [-34, 0, -56], size: [18, 28, 14] },
      { pos: [-12, 0, -58], size: [16, 22, 16] },
      { pos: [12, 0, -56], size: [18, 34, 15] },
      { pos: [35, 0, -58], size: [16, 24, 14] },
      // South side ruined buildings
      { pos: [-32, 0, 58], size: [18, 26, 15] },
      { pos: [-8, 0, 57], size: [15, 20, 14] },
      { pos: [14, 0, 58], size: [18, 32, 16] },
      { pos: [36, 0, 56], size: [15, 25, 14] },
      // West side ruined buildings
      { pos: [-57, 0, -32], size: [15, 30, 18] },
      { pos: [-58, 0, -6], size: [16, 22, 16] },
      { pos: [-57, 0, 18], size: [14, 27, 16] },
      { pos: [-56, 0, 38], size: [15, 19, 14] },
      // East side ruined buildings
      { pos: [57, 0, -34], size: [16, 24, 16] },
      { pos: [58, 0, -8], size: [15, 33, 18] },
      { pos: [57, 0, 18], size: [16, 21, 16] },
      { pos: [56, 0, 38], size: [14, 26, 14] }
    ],
    []
  );

  // Rubble pieces placed strictly around obstacle bases / perimeter
  const rubbleClusters = useMemo(
    () => [
      [-14, 0.25, -18, 1.3, 0.5, 0.9],
      [14, 0.25, -17, 1.1, 0.45, 0.8],
      [-15, 0.25, 17, 1.2, 0.5, 1.0],
      [15, 0.25, 18, 1.4, 0.5, 0.9],
      [-40, 0.3, -40, 2.2, 0.6, 1.8],
      [40, 0.3, -40, 2.0, 0.6, 1.7],
      [-40, 0.3, 40, 2.4, 0.65, 1.8],
      [40, 0.3, 40, 2.1, 0.6, 1.6]
    ],
    []
  );

  return (
    <group name="map_abandoned_city">
      {/* Extended Urban Ground & Asphalt Streets */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial map={tex.asphalt} roughness={0.95} metalness={0.05} />
      </mesh>

      {/* Main Crossroad Asphalt Strips */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 88]} />
        <meshStandardMaterial map={tex.asphalt} color="#2c2f33" roughness={0.96} />
      </mesh>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[88, 14]} />
        <meshStandardMaterial map={tex.asphalt} color="#2c2f33" roughness={0.96} />
      </mesh>

      {/* Cracked Yellow Dashed Lane Markings */}
      {[-36, -28, -20, 20, 28, 36].map((z) => (
        <mesh key={`ly_${z}`} position={[0, 0.035, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.38, 3.6]} />
          <meshBasicMaterial color="#c99a2e" transparent opacity={0.78} />
        </mesh>
      ))}
      {[-36, -28, -20, 20, 28, 36].map((x) => (
        <mesh key={`lx_${x}`} position={[x, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.6, 0.38]} />
          <meshBasicMaterial color="#c99a2e" transparent opacity={0.78} />
        </mesh>
      ))}

      {/* Faded White Crosswalk Stripes */}
      {[-4.5, -2.5, -0.5, 1.5, 3.5].map((off) => (
        <React.Fragment key={`cw_${off}`}>
          <mesh position={[off, 0.035, -13]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.0, 2.8]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.42} />
          </mesh>
          <mesh position={[off, 0.035, 13]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.0, 2.8]} />
            <meshBasicMaterial color="#cbd5e1" transparent opacity={0.42} />
          </mesh>
        </React.Fragment>
      ))}

      {/* Outer Perimeter Concrete Walls & Broken Windows (exact MAP_HALF = 44 boundary) */}
      {[
        { pos: [0, 8, -MAP_HALF], size: [88, 16, 1.2], horiz: true },
        { pos: [0, 8, MAP_HALF], size: [88, 16, 1.2], horiz: true },
        { pos: [-MAP_HALF, 8, 0], size: [1.2, 16, 88], horiz: false },
        { pos: [MAP_HALF, 8, 0], size: [1.2, 16, 88], horiz: false }
      ].map((w, i) => (
        <group key={`perim_${i}`} position={w.pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={w.size} />
            <meshStandardMaterial map={tex.brick} roughness={0.95} metalness={0.05} />
          </mesh>
          {/* Concrete upper ledge */}
          <mesh position={[0, 7.6, 0]}>
            <boxGeometry args={w.horiz ? [88, 0.9, 1.5] : [1.5, 0.9, 88]} />
            <meshStandardMaterial map={tex.concrete} roughness={0.92} />
          </mesh>
          {/* Faded concrete curb trim along base */}
          <mesh position={[0, -7.2, 0]}>
            <boxGeometry args={w.horiz ? [88, 1.6, 1.5] : [1.5, 1.6, 88]} />
            <meshStandardMaterial map={tex.concrete} color="#585a57" roughness={0.95} />
          </mesh>
        </group>
      ))}

      {/* Exact Shared OBSTACLES Dressed as Urban Ruins, Concrete Barriers, Shops & Rooftops */}
      {OBSTACLES.map((o) => {
        const isCenter = o.id === 'center_plat';
        const isRamp = o.id.startsWith('ramp_');
        const isTower = o.id.startsWith('tower_');
        const isWall = o.id.startsWith('wall_');
        const isBunk = o.id.startsWith('bunk_');

        return (
          <group key={o.id} position={[o.x, o.y + o.h / 2, o.z]}>
            {/* Core Solid Collision Mesh */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[o.w, o.h, o.d]} />
              <meshStandardMaterial
                map={isTower ? tex.facade : isBunk ? tex.brick : tex.concrete}
                color={isCenter ? '#686b66' : isRamp ? '#5a5c59' : isWall ? '#767872' : '#d6d3d1'}
                roughness={0.92}
                metalness={0.08}
              />
            </mesh>

            {/* Central Overpass Plaza Details */}
            {isCenter && (
              <>
                <mesh position={[0, o.h / 2 + 0.06, 0]}>
                  <boxGeometry args={[o.w + 0.2, 0.14, o.d + 0.2]} />
                  <meshStandardMaterial map={tex.concrete} color="#52555a" roughness={0.9} />
                </mesh>
                {/* Painted rooftop/plaza yellow safety border */}
                <mesh position={[0, o.h / 2 + 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[3.4, 3.7, 32]} />
                  <meshBasicMaterial color="#d97706" transparent opacity={0.75} />
                </mesh>
              </>
            )}

            {/* Stepped Urban Ramps with Curb Edges */}
            {isRamp && (
              <mesh position={[0, o.h / 2 + 0.05, 0]}>
                <boxGeometry args={[o.w + 0.1, 0.1, o.d + 0.1]} />
                <meshStandardMaterial color="#4b4d4f" roughness={0.95} />
              </mesh>
            )}

            {/* 4 Flanking Ruined Multi-Story Buildings / Rooftops */}
            {isTower && (
              <>
                {/* Concrete roof slab */}
                <mesh position={[0, o.h / 2 + 0.2, 0]} castShadow>
                  <boxGeometry args={[o.w + 0.4, 0.4, o.d + 0.4]} />
                  <meshStandardMaterial map={tex.concrete} color="#4e5154" roughness={0.92} />
                </mesh>
                {/* Rooftop AC unit */}
                <mesh position={[-1.4, o.h / 2 + 0.9, 1.3]} castShadow>
                  <boxGeometry args={[1.6, 1.0, 1.2]} />
                  <meshStandardMaterial color="#52585e" roughness={0.8} metalness={0.3} />
                </mesh>
                {/* Rooftop water tower on two diagonal buildings */}
                {(o.id === 'tower_nw' || o.id === 'tower_se') && (
                  <WaterTower position={[1.1, o.h / 2 + 0.4, -1.0]} />
                )}
                {/* Ground-floor broken shop awning */}
                <mesh position={[0, -o.h / 2 + 3.2, o.d / 2 + 0.55]} rotation={[0.2, 0, 0]}>
                  <boxGeometry args={[o.w * 0.85, 0.16, 1.2]} />
                  <meshStandardMaterial
                    color={o.id === 'tower_ne' || o.id === 'tower_sw' ? '#1e3a5f' : '#7f1d1d'}
                    roughness={0.85}
                  />
                </mesh>
              </>
            )}

            {/* Concrete Jersey Barriers (Mid Cover Walls) */}
            {isWall && (
              <>
                <mesh position={[0, o.h / 2 + 0.08, 0]}>
                  <boxGeometry args={[o.w + 0.16, 0.18, o.d + 0.16]} />
                  <meshStandardMaterial color="#5c5e5b" roughness={0.95} />
                </mesh>
                {/* Hazard stripe on barrier */}
                <mesh
                  position={[
                    0,
                    0.4,
                    o.w > o.d ? o.d / 2 + 0.04 : 0
                  ]}
                >
                  <boxGeometry args={o.w > o.d ? [o.w * 0.82, 0.22, 0.05] : [o.w + 0.08, 0.22, o.d * 0.82]} />
                  <meshBasicMaterial color="#d97706" />
                </mesh>
              </>
            )}

            {/* Small Abandoned Roadside Shops / Kiosks */}
            {isBunk && (
              <>
                <mesh position={[0, o.h / 2 + 0.18, 0]} castShadow>
                  <boxGeometry args={[o.w + 0.35, 0.35, o.d + 0.35]} />
                  <meshStandardMaterial color="#3c3f42" roughness={0.9} />
                </mesh>
                {/* Faded storefront sign strip */}
                <mesh position={[0, o.h / 2 + 0.58, 0]}>
                  <boxGeometry args={[o.w * 0.78, 0.45, o.d * 0.78]} />
                  <meshStandardMaterial
                    color={o.id === 'bunk_nw' || o.id === 'bunk_se' ? '#9a3412' : '#334155'}
                    roughness={0.85}
                  />
                </mesh>
              </>
            )}
          </group>
        );
      })}

      {/* Distant Destroyed City Skyline Buildings */}
      {skylineBuildings.map((b, i) => (
        <RuinedSkyscraper key={`sky_${i}`} position={b.pos} size={b.size} tex={tex} />
      ))}

      {/* Street Lamps along the crossroad avenue */}
      {quality !== 'low' && (
        <>
          <StreetLamp position={[-8.5, 0, -28]} rotationY={0} lit />
          <StreetLamp position={[8.5, 0, -28]} rotationY={Math.PI} tilt={0.07} />
          <StreetLamp position={[-8.5, 0, 28]} rotationY={0} tilt={-0.06} />
          <StreetLamp position={[8.5, 0, 28]} rotationY={Math.PI} lit />
        </>
      )}

      {/* Rubble & Concrete Debris */}
      {rubbleClusters.map(([x, y, z, w, h, d], i) => (
        <mesh key={`rub_${i}`} position={[x, y, z]} rotation={[0.08 * i, i * 0.7, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial map={tex.concrete} color="#575955" roughness={0.98} />
        </mesh>
      ))}

      {/* Abandoned Cars (existing GLB models placed decoratively atop outer corner ledges / streets beyond collision walls) */}
      {quality !== 'low' && (
        <Suspense fallback={null}>
          <AbandonedCar
            modelPath="/models/cars/blue_car.glb"
            position={[-34, 3.65, -8]}
            rotation={[0, 0.25, 0.04]}
            scale={0.78}
          />
          <AbandonedCar
            modelPath="/models/cars/car3.glb"
            position={[-8, 3.65, 34]}
            rotation={[0, Math.PI / 2 + 0.14, 0.03]}
            scale={0.78}
          />
        </Suspense>
      )}
    </group>
  );
}
