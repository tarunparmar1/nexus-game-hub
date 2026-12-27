import React, { useMemo, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MAP_HALF, OBSTACLES } from './mapConfig';
import { createFuturisticArenaTextures, disposeTextureBundle } from './mapTextures';

// Central rotating holographic core suspended high above the central platform
function HolographicCore() {
  const outerRingRef = useRef();
  const innerRingRef = useRef();
  const coreRef = useRef();

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.65;
      coreRef.current.rotation.x += delta * 0.35;
      coreRef.current.position.y = 8.4 + Math.sin(t * 1.8) * 0.4;
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * 0.45;
      outerRingRef.current.rotation.x = Math.PI / 3 + Math.sin(t * 0.6) * 0.15;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z -= delta * 0.7;
      innerRingRef.current.rotation.y += delta * 0.4;
    }
  });

  return (
    <group>
      {/* Vertical holographic emitter beam from center platform */}
      <mesh position={[0, 5.5, 0]}>
        <cylinderGeometry args={[2.1, 2.8, 5.6, 24, 1, true]} />
        <meshBasicMaterial color="#00d4ff" transparent opacity={0.12} side={2} depthWrite={false} />
      </mesh>
      {/* Floating hologram core */}
      <mesh ref={coreRef} position={[0, 8.4, 0]}>
        <icosahedronGeometry args={[1.65, 1]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#00d4ff"
          emissiveIntensity={1.6}
          wireframe
        />
      </mesh>
      {/* Counter-rotating data rings */}
      <mesh ref={outerRingRef} position={[0, 8.4, 0]}>
        <torusGeometry args={[3.1, 0.08, 12, 48]} />
        <meshStandardMaterial color="#a855f7" emissive="#a855f7" emissiveIntensity={2.0} />
      </mesh>
      <mesh ref={innerRingRef} position={[0, 8.4, 0]}>
        <torusGeometry args={[2.35, 0.06, 12, 40]} />
        <meshStandardMaterial color="#38bdf8" emissive="#00d4ff" emissiveIntensity={2.0} />
      </mesh>
    </group>
  );
}

// Overhead glass corridor skybridge connecting laboratory towers (high above player heads)
function GlassCorridor({ position, size, horizontal = true }) {
  const [w, h, d] = size;
  return (
    <group position={position}>
      {/* Frosted blue-purple glass tube */}
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#3b82f6"
          emissiveIntensity={0.28}
          transparent
          opacity={0.28}
          roughness={0.12}
          metalness={0.85}
        />
      </mesh>
      {/* Metallic floor & ceiling rails */}
      <mesh position={[0, -h / 2, 0]}>
        <boxGeometry args={[w, 0.25, d]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[w, 0.25, d]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Neon edge strip */}
      <mesh position={[0, -h / 2 + 0.14, horizontal ? d / 2 : 0]}>
        <boxGeometry args={horizontal ? [w, 0.09, 0.09] : [0.09, 0.09, d]} />
        <meshBasicMaterial color="#00d4ff" />
      </mesh>
      <mesh position={[0, h / 2 - 0.14, horizontal ? -d / 2 : 0]}>
        <boxGeometry args={horizontal ? [w, 0.09, 0.09] : [0.09, 0.09, d]} />
        <meshBasicMaterial color="#a855f7" />
      </mesh>
    </group>
  );
}

// Distant futuristic research spire outside the arena
function SciFiSpire({ position, height = 38, width = 12, color = '#00d4ff' }) {
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width, height, width]} />
        <meshStandardMaterial color="#141830" metalness={0.85} roughness={0.28} />
      </mesh>
      {/* Glowing vertical neon spine */}
      <mesh position={[0, height / 2, width / 2 + 0.08]}>
        <boxGeometry args={[0.55, height * 0.9, 0.12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.8} />
      </mesh>
      {/* Glass lab observation bands */}
      {[height * 0.3, height * 0.55, height * 0.8].map((y, i) => (
        <mesh key={i} position={[0, y, 0]}>
          <boxGeometry args={[width + 0.35, 1.8, width + 0.35]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive={i % 2 === 0 ? '#00d4ff' : '#a855f7'}
            emissiveIntensity={0.65}
            transparent
            opacity={0.75}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function FuturisticArenaMap({ quality = 'medium' }) {
  const tex = useMemo(() => createFuturisticArenaTextures(), []);

  useEffect(() => {
    return () => {
      disposeTextureBundle(tex);
    };
  }, [tex]);

  const spires = useMemo(
    () => [
      { pos: [-34, 0, -60], height: 42, width: 12, color: '#00d4ff' },
      { pos: [0, 0, -64], height: 50, width: 14, color: '#a855f7' },
      { pos: [34, 0, -60], height: 38, width: 12, color: '#38bdf8' },
      { pos: [-34, 0, 60], height: 40, width: 12, color: '#a855f7' },
      { pos: [0, 0, 64], height: 46, width: 14, color: '#00d4ff' },
      { pos: [34, 0, 60], height: 36, width: 12, color: '#a855f7' },
      { pos: [-62, 0, -24], height: 44, width: 13, color: '#38bdf8' },
      { pos: [-62, 0, 24], height: 40, width: 13, color: '#a855f7' },
      { pos: [62, 0, -24], height: 42, width: 13, color: '#a855f7' },
      { pos: [62, 0, 24], height: 46, width: 13, color: '#00d4ff' }
    ],
    []
  );

  return (
    <group name="map_futuristic_arena">
      {/* Sleek Metallic Hex/Circuit Research Facility Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial map={tex.techFloor} metalness={0.72} roughness={0.28} />
      </mesh>

      {/* Concentric Glowing Neon Energy Rings on Floor */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[10.5, 10.9, 64]} />
        <meshBasicMaterial color="#00d4ff" />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[24, 24.3, 64]} />
        <meshBasicMaterial color="#a855f7" transparent opacity={0.75} />
      </mesh>

      {/* Connecting Neon Pathway Strips */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.45, 86]} />
        <meshBasicMaterial color="#00d4ff" transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[86, 0.45]} />
        <meshBasicMaterial color="#a855f7" transparent opacity={0.75} />
      </mesh>

      {/* Outer Metallic Research Facility Perimeter Walls (exact MAP_HALF = 44 boundary) */}
      {[
        { pos: [0, 8, -MAP_HALF], size: [88, 16, 1.2], horiz: true, neon: '#00d4ff' },
        { pos: [0, 8, MAP_HALF], size: [88, 16, 1.2], horiz: true, neon: '#a855f7' },
        { pos: [-MAP_HALF, 8, 0], size: [1.2, 16, 88], horiz: false, neon: '#38bdf8' },
        { pos: [MAP_HALF, 8, 0], size: [1.2, 16, 88], horiz: false, neon: '#a855f7' }
      ].map((w, i) => (
        <group key={`fwall_${i}`} position={w.pos}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={w.size} />
            <meshStandardMaterial map={tex.techWall} metalness={0.82} roughness={0.28} />
          </mesh>
          {/* Upper & lower neon light strips */}
          <mesh position={[0, 6.2, 0]}>
            <boxGeometry args={w.horiz ? [88, 0.25, 1.42] : [1.42, 0.25, 88]} />
            <meshBasicMaterial color={w.neon} />
          </mesh>
          <mesh position={[0, -5.8, 0]}>
            <boxGeometry args={w.horiz ? [88, 0.2, 1.42] : [1.42, 0.2, 88]} />
            <meshBasicMaterial color={w.neon === '#a855f7' ? '#00d4ff' : '#a855f7'} />
          </mesh>
          {/* Vertical glowing lab window bays */}
          {[-28, -14, 0, 14, 28].map((off) => (
            <mesh
              key={off}
              position={w.horiz ? [off, 1.5, 0] : [0, 1.5, off]}
            >
              <boxGeometry args={w.horiz ? [8, 5.2, 1.32] : [1.32, 5.2, 8]} />
              <meshStandardMaterial
                color="#1e293b"
                emissive={w.neon}
                emissiveIntensity={0.35}
                metalness={0.9}
                roughness={0.12}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Exact Shared OBSTACLES Dressed as Metallic Lab Modules, Shields & Central Core Dais */}
      {OBSTACLES.map((o) => {
        const isCenter = o.id === 'center_plat';
        const isTower = o.id.startsWith('tower_');
        const isWall = o.id.startsWith('wall_');
        const isBunk = o.id.startsWith('bunk_');
        const neonAccent =
          o.x + o.z < 0 ? '#00d4ff' : '#a855f7';

        return (
          <group key={o.id} position={[o.x, o.y + o.h / 2, o.z]}>
            {/* Core Solid Collision Structure */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[o.w, o.h, o.d]} />
              <meshStandardMaterial
                map={tex.techWall}
                color={isCenter ? '#1e2749' : isTower ? '#192140' : '#1f2947'}
                metalness={0.82}
                roughness={0.26}
              />
            </mesh>

            {/* Glowing Neon Top Edge Trim */}
            <mesh position={[0, o.h / 2 + 0.06, 0]}>
              <boxGeometry args={[o.w + 0.14, 0.12, o.d + 0.14]} />
              <meshStandardMaterial
                color={neonAccent}
                emissive={neonAccent}
                emissiveIntensity={0.9}
                metalness={0.6}
                roughness={0.2}
              />
            </mesh>

            {/* Laboratory Observation Tower Details */}
            {isTower && (
              <>
                <mesh position={[0, 1.0, 0]}>
                  <boxGeometry args={[o.w + 0.16, 2.8, o.d + 0.16]} />
                  <meshStandardMaterial
                    color="#0ea5e9"
                    emissive={neonAccent}
                    emissiveIntensity={0.45}
                    transparent
                    opacity={0.72}
                    metalness={0.9}
                    roughness={0.1}
                  />
                </mesh>
                {/* Rooftop energy relay pylon */}
                <mesh position={[0, o.h / 2 + 1.6, 0]}>
                  <cylinderGeometry args={[0.35, 0.65, 3.0, 8]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.2} />
                </mesh>
                <mesh position={[0, o.h / 2 + 3.2, 0]}>
                  <octahedronGeometry args={[0.55, 0]} />
                  <meshStandardMaterial
                    color={neonAccent}
                    emissive={neonAccent}
                    emissiveIntensity={2.0}
                  />
                </mesh>
              </>
            )}

            {/* Central Dais Glow Ring */}
            {isCenter && (
              <mesh position={[0, o.h / 2 + 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[3.2, 3.6, 48]} />
                <meshBasicMaterial color="#00d4ff" />
              </mesh>
            )}

            {/* Glass Frosted Viewport on Mid Barriers & Bunkers */}
            {(isWall || isBunk) && (
              <mesh position={[0, 0.45, 0]}>
                <boxGeometry args={[o.w + 0.08, 0.55, o.d + 0.08]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive={neonAccent}
                  emissiveIntensity={0.65}
                  transparent
                  opacity={0.75}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Floating Rotating Holographic Core */}
      <HolographicCore />

      {/* Interconnected Overhead Glass Corridors between the 4 Lab Towers (y = 10.2, well above players) */}
      {quality !== 'low' && (
        <>
          <GlassCorridor position={[0, 10.2, -20]} size={[33, 2.8, 3.2]} horizontal />
          <GlassCorridor position={[0, 10.2, 20]} size={[33, 2.8, 3.2]} horizontal />
          <GlassCorridor position={[-20, 10.2, 0]} size={[3.2, 2.8, 33]} horizontal={false} />
          <GlassCorridor position={[20, 10.2, 0]} size={[3.2, 2.8, 33]} horizontal={false} />
        </>
      )}

      {/* Distant Futuristic Research Facility Spires */}
      {spires.map((s, i) => (
        <SciFiSpire
          key={`spire_${i}`}
          position={s.pos}
          height={s.height}
          width={s.width}
          color={s.color}
        />
      ))}
    </group>
  );
}
