import React, { useMemo, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MAP_HALF, OBSTACLES } from './mapConfig';
import { createDesertMilitaryTextures, disposeTextureBundle } from './mapTextures';

// Spinning military radar tower placed around perimeter
function RadarTower({ position, height = 14 }) {
  const dishRef = useRef();

  useFrame((_, delta) => {
    if (dishRef.current) {
      dishRef.current.rotation.y += delta * 0.7;
    }
  });

  return (
    <group position={position}>
      {/* Steel lattice mast */}
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.95, height, 6]} />
        <meshStandardMaterial color="#57534e" metalness={0.65} roughness={0.55} wireframe />
      </mesh>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.2, 0.45, height, 6]} />
        <meshStandardMaterial color="#6b6559" metalness={0.55} roughness={0.6} />
      </mesh>
      {/* Top rotating radar dish */}
      <group ref={dishRef} position={[0, height + 0.8, 0]}>
        <mesh rotation={[0.45, 0, 0]} castShadow>
          <boxGeometry args={[4.4, 2.2, 0.28]} />
          <meshStandardMaterial color="#d6c5a7" metalness={0.4} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.2, 0.9]}>
          <boxGeometry args={[0.3, 0.3, 1.4]} />
          <meshStandardMaterial color="#3f3f46" metalness={0.7} roughness={0.4} />
        </mesh>
        {/* Red aviation beacon */}
        <mesh position={[0, 1.4, 0]}>
          <sphereGeometry args={[0.22, 8, 8]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.0} />
        </mesh>
      </group>
    </group>
  );
}

// Desert aircraft hangar / warehouse outside the compound wall
function MilitaryHangar({ position, rotationY = 0, tex }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base walls */}
      <mesh position={[0, 4.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[22, 8.4, 14]} />
        <meshStandardMaterial map={tex.corrugated} color="#b59d78" roughness={0.85} metalness={0.25} />
      </mesh>
      {/* Curved Quonset-style hangar roof */}
      <mesh position={[0, 8.4, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[7.1, 7.1, 22.4, 12, 1, false, 0, Math.PI]} />
        <meshStandardMaterial map={tex.corrugated} color="#8c7a5b" roughness={0.8} metalness={0.3} />
      </mesh>
      {/* Hangar bay dark door */}
      <mesh position={[0, 3.2, 7.08]}>
        <boxGeometry args={[12, 6.4, 0.2]} />
        <meshStandardMaterial color="#2c2924" roughness={0.9} />
      </mesh>
      {/* Warning stripe over bay */}
      <mesh position={[0, 6.65, 7.14]}>
        <boxGeometry args={[12.6, 0.45, 0.1]} />
        <meshBasicMaterial color="#eab308" />
      </mesh>
    </group>
  );
}

// Low-poly armored military vehicle (Humvee / desert truck)
function MilitaryVehicle({ position, rotationY = 0, variant = 'humvee' }) {
  const isTruck = variant === 'truck';
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Chassis */}
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[isTruck ? 2.6 : 2.3, 0.85, isTruck ? 6.2 : 4.4]} />
        <meshStandardMaterial color="#7d7253" roughness={0.85} metalness={0.2} />
      </mesh>
      {/* Armored Cabin */}
      <mesh position={[0, 1.55, isTruck ? 1.4 : -0.3]} castShadow>
        <boxGeometry args={[isTruck ? 2.4 : 2.1, 0.9, isTruck ? 2.2 : 2.4]} />
        <meshStandardMaterial color="#6e654a" roughness={0.82} metalness={0.25} />
      </mesh>
      {/* Tinted Windshield */}
      <mesh position={[0, 1.58, isTruck ? 2.52 : 0.92]}>
        <boxGeometry args={[1.8, 0.55, 0.08]} />
        <meshStandardMaterial color="#1f2937" roughness={0.25} metalness={0.8} />
      </mesh>
      {/* Canvas cargo bed for truck */}
      {isTruck && (
        <mesh position={[0, 1.85, -1.35]} castShadow>
          <boxGeometry args={[2.45, 1.4, 3.2]} />
          <meshStandardMaterial color="#8f7f5a" roughness={0.95} />
        </mesh>
      )}
      {/* 4 Wheels */}
      {[
        [-1.18, 0.45, isTruck ? 1.9 : 1.35],
        [1.18, 0.45, isTruck ? 1.9 : 1.35],
        [-1.18, 0.45, isTruck ? -1.9 : -1.35],
        [1.18, 0.45, isTruck ? -1.9 : -1.35]
      ].map(([wx, wy, wz], i) => (
        <mesh key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.48, 0.48, 0.36, 10]} />
          <meshStandardMaterial color="#1c1917" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

// Desert rock / mesa hill formation outside perimeter
function DesertHill({ position, scale = [1, 1, 1], color = '#b08457' }) {
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={color} roughness={0.98} metalness={0.02} />
    </mesh>
  );
}

// Stacked sandbag row decoration
function SandbagRow({ position, rotationY = 0, count = 4, tex }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {Array.from({ length: count }).map((_, i) => (
        <React.Fragment key={i}>
          <mesh position={[-((count - 1) * 0.9) / 2 + i * 0.9, 0.22, 0]} castShadow>
            <boxGeometry args={[0.84, 0.42, 0.56]} />
            <meshStandardMaterial map={tex.sandbag} roughness={0.98} />
          </mesh>
          <mesh position={[-((count - 1) * 0.9) / 2 + i * 0.9, 0.6, 0]} castShadow>
            <boxGeometry args={[0.8, 0.38, 0.52]} />
            <meshStandardMaterial map={tex.sandbag} roughness={0.98} />
          </mesh>
        </React.Fragment>
      ))}
    </group>
  );
}

export default function DesertMilitaryBaseMap({ quality = 'medium' }) {
  const tex = useMemo(() => createDesertMilitaryTextures(), []);

  useEffect(() => {
    return () => {
      disposeTextureBundle(tex);
    };
  }, [tex]);

  const desertHills = useMemo(
    () => [
      { pos: [-78, 8, -76], scale: [28, 16, 22], color: '#a87d52' },
      { pos: [0, 12, -92], scale: [40, 22, 24], color: '#b58a5e' },
      { pos: [82, 10, -72], scale: [30, 18, 22], color: '#9c7249' },
      { pos: [-88, 9, 10], scale: [26, 17, 36], color: '#ab7f55' },
      { pos: [88, 11, 14], scale: [28, 20, 38], color: '#a3774e' },
      { pos: [-72, 7, 82], scale: [32, 15, 24], color: '#b88d61' },
      { pos: [12, 10, 92], scale: [38, 19, 24], color: '#a57950' },
      { pos: [78, 8, 78], scale: [28, 16, 26], color: '#9e734b' }
    ],
    []
  );

  return (
    <group name="map_desert_military_base">
      {/* Expansive Desert Terrain */}
      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[280, 280]} />
        <meshStandardMaterial map={tex.sand} roughness={0.98} metalness={0.0} />
      </mesh>

      {/* Sun-Baked Military Compound Tarmac */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[88, 88]} />
        <meshStandardMaterial map={tex.tarmac} roughness={0.94} metalness={0.04} />
      </mesh>

      {/* Tactical Compound Markings / Runway Lanes */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[10.5, 11.1, 48]} />
        <meshBasicMaterial color="#eab308" transparent opacity={0.7} />
      </mesh>
      {[-30, -18, 18, 30].map((x) => (
        <mesh key={`mk_${x}`} position={[x, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.45, 72]} />
          <meshBasicMaterial color="#f5d07a" transparent opacity={0.28} />
        </mesh>
      ))}

      {/* Fortified Concrete Blast Perimeter Walls (exact MAP_HALF = 44 boundary) */}
      {[
        { pos: [0, 8, -MAP_HALF], size: [88, 16, 1.2], horiz: true },
        { pos: [0, 8, MAP_HALF], size: [88, 16, 1.2], horiz: true },
        { pos: [-MAP_HALF, 8, 0], size: [1.2, 16, 88], horiz: false },
        { pos: [MAP_HALF, 8, 0], size: [1.2, 16, 88], horiz: false }
      ].map((w, i) => (
        <group key={`dwall_${i}`} position={w.pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={w.size} />
            <meshStandardMaterial map={tex.tarmac} color="#a99474" roughness={0.95} />
          </mesh>
          {/* Hazard top stripe */}
          <mesh position={[0, 7.2, 0]}>
            <boxGeometry args={w.horiz ? [88, 0.65, 1.45] : [1.45, 0.65, 88]} />
            <meshStandardMaterial color="#b48a3e" roughness={0.8} />
          </mesh>
          {/* Concrete parapet cap */}
          <mesh position={[0, 8.0, 0]}>
            <boxGeometry args={w.horiz ? [88, 0.5, 1.6] : [1.6, 0.5, 88]} />
            <meshStandardMaterial color="#7d6e58" roughness={0.92} />
          </mesh>
        </group>
      ))}

      {/* Exact Shared OBSTACLES Dressed as Watchtowers, Shipping Containers, Sandbags & Command Pad */}
      {OBSTACLES.map((o, idx) => {
        const isCenter = o.id === 'center_plat';
        const isRamp = o.id.startsWith('ramp_');
        const isTower = o.id.startsWith('tower_');
        const isWall = o.id.startsWith('wall_');
        const isBunk = o.id.startsWith('bunk_');

        const containerPalette = ['#4f5d42', '#9e7c52', '#7c3f2c', '#5b6652'];
        const containerColor = containerPalette[idx % containerPalette.length];

        return (
          <group key={o.id} position={[o.x, o.y + o.h / 2, o.z]}>
            {/* Main Solid Collision Geometry */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[o.w, o.h, o.d]} />
              <meshStandardMaterial
                map={isWall || isBunk ? tex.corrugated : isTower ? tex.tarmac : tex.tarmac}
                color={
                  isCenter
                    ? '#8d795b'
                    : isRamp
                      ? '#9a8464'
                      : isTower
                        ? '#6f6652'
                        : isWall || isBunk
                          ? containerColor
                          : '#a08866'
                }
                roughness={isWall || isBunk ? 0.72 : 0.92}
                metalness={isWall || isBunk ? 0.3 : 0.08}
              />
            </mesh>

            {/* Central Helipad Command Platform */}
            {isCenter && (
              <>
                <mesh position={[0, o.h / 2 + 0.05, 0]}>
                  <boxGeometry args={[o.w + 0.2, 0.12, o.d + 0.2]} />
                  <meshStandardMaterial color="#5c5346" roughness={0.9} />
                </mesh>
                <mesh position={[0, o.h / 2 + 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[3.8, 4.3, 36]} />
                  <meshBasicMaterial color="#eab308" />
                </mesh>
                {/* 'H' Helipad stripes */}
                <mesh position={[-1.4, o.h / 2 + 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.7, 4.0]} />
                  <meshBasicMaterial color="#eab308" />
                </mesh>
                <mesh position={[1.4, o.h / 2 + 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[0.7, 4.0]} />
                  <meshBasicMaterial color="#eab308" />
                </mesh>
                <mesh position={[0, o.h / 2 + 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[2.8, 0.7]} />
                  <meshBasicMaterial color="#eab308" />
                </mesh>
              </>
            )}

            {/* Stepped Desert Ramps */}
            {isRamp && (
              <mesh position={[0, o.h / 2 + 0.04, 0]}>
                <boxGeometry args={[o.w, 0.1, o.d]} />
                <meshStandardMaterial color="#756651" roughness={0.95} />
              </mesh>
            )}

            {/* 4 Fortified Military Watchtowers */}
            {isTower && (
              <>
                {/* Observation deck overhang */}
                <mesh position={[0, o.h / 2 + 0.25, 0]} castShadow>
                  <boxGeometry args={[o.w + 1.1, 0.5, o.d + 1.1]} />
                  <meshStandardMaterial color="#4a4538" roughness={0.85} metalness={0.35} />
                </mesh>
                {/* Angled watchtower roof canopy supported by 4 corner posts */}
                {[
                  [-3.1, -3.1],
                  [3.1, -3.1],
                  [-3.1, 3.1],
                  [3.1, 3.1]
                ].map(([px, pz], pi) => (
                  <mesh key={pi} position={[px, o.h / 2 + 1.9, pz]} castShadow>
                    <boxGeometry args={[0.35, 3.0, 0.35]} />
                    <meshStandardMaterial color="#3f3a30" roughness={0.8} metalness={0.4} />
                  </mesh>
                ))}
                <mesh position={[0, o.h / 2 + 3.5, 0]} castShadow>
                  <boxGeometry args={[o.w + 1.4, 0.35, o.d + 1.4]} />
                  <meshStandardMaterial color="#575340" roughness={0.88} />
                </mesh>
                {/* Watchtower warning light */}
                <mesh position={[0, o.h / 2 + 3.85, 0]}>
                  <sphereGeometry args={[0.25, 8, 8]} />
                  <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.6} />
                </mesh>
                {/* Camo sandbag rim along deck */}
                <mesh position={[0, o.h / 2 + 0.9, -o.d / 2 - 0.35]}>
                  <boxGeometry args={[o.w + 0.8, 0.8, 0.32]} />
                  <meshStandardMaterial map={tex.sandbag} roughness={0.98} />
                </mesh>
                <mesh position={[0, o.h / 2 + 0.9, o.d / 2 + 0.35]}>
                  <boxGeometry args={[o.w + 0.8, 0.8, 0.32]} />
                  <meshStandardMaterial map={tex.sandbag} roughness={0.98} />
                </mesh>
              </>
            )}

            {/* Shipping Container Trim + Sandbags on Top */}
            {(isWall || isBunk) && (
              <>
                <mesh position={[0, o.h / 2 + 0.08, 0]}>
                  <boxGeometry args={[o.w + 0.14, 0.16, o.d + 0.14]} />
                  <meshStandardMaterial color="#3a3630" roughness={0.8} metalness={0.45} />
                </mesh>
                <mesh position={[0, -o.h / 2 + 0.32, 0]}>
                  <boxGeometry args={[o.w + 0.12, 0.25, o.d + 0.12]} />
                  <meshStandardMaterial color="#d97706" roughness={0.8} />
                </mesh>
                {isBunk && (
                  <SandbagRow
                    position={[0, o.h / 2 + 0.12, 0]}
                    rotationY={o.w < o.d ? Math.PI / 2 : 0}
                    count={5}
                    tex={tex}
                  />
                )}
              </>
            )}
          </group>
        );
      })}

      {/* Aircraft Hangars & Warehouses Outside the Compound */}
      <MilitaryHangar position={[-18, 0, -60]} rotationY={0} tex={tex} />
      <MilitaryHangar position={[20, 0, -60]} rotationY={0} tex={tex} />
      <MilitaryHangar position={[0, 0, 62]} rotationY={Math.PI} tex={tex} />
      <MilitaryHangar position={[-62, 0, 0]} rotationY={Math.PI / 2} tex={tex} />

      {/* Spinning Radar Towers */}
      <RadarTower position={[54, 0, -48]} height={18} />
      <RadarTower position={[-54, 0, 48]} height={15} />
      {quality !== 'low' && <RadarTower position={[58, 0, 26]} height={16} />}

      {/* Parked Military Vehicles (atop flat bunkers & outer staging area so zero hitbox desync) */}
      <MilitaryVehicle position={[-34, 3.6, -8]} rotationY={0} variant="humvee" />
      <MilitaryVehicle position={[34, 3.6, 8]} rotationY={Math.PI} variant="humvee" />
      <MilitaryVehicle position={[8, 3.6, -34]} rotationY={Math.PI / 2} variant="truck" />
      {quality !== 'low' && (
        <MilitaryVehicle position={[58, 0, -12]} rotationY={0.4} variant="truck" />
      )}

      {/* Surrounding Desert Hills, Dunes & Rock Mesas */}
      {desertHills.map((h, i) => (
        <DesertHill key={`hill_${i}`} position={h.pos} scale={h.scale} color={h.color} />
      ))}
    </group>
  );
}
