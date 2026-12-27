// ============================================================================
// HOVERBOARD COMPONENT WITH REALISTIC THRUSTER & JUMP EFFECTS
// Loads /models/characters/Hoverboard.glb, auto-normalizes scale/orientation,
// and renders optimized glowing repulsor jets + jump shockwave ring.
// ============================================================================

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

export const HOVERBOARD_GLB = '/models/characters/Hoverboard.glb';
export const HOVER_CLEARANCE = 0.16; // Visible clearance between ground (y=0) and board bottom

try {
  useGLTF.preload(HOVERBOARD_GLB);
} catch {}

// Shared lightweight geometries (allocated once across all players)
const SHARED_DISC_GEO = new THREE.CircleGeometry(0.22, 16);
const SHARED_CONE_GEO = new THREE.ConeGeometry(0.16, 0.42, 12, 1, true);
const SHARED_RING_GEO = new THREE.RingGeometry(0.32, 0.48, 24);
const SHARED_SHADOW_GEO = new THREE.CircleGeometry(0.85, 16);

export default function Hoverboard({
  accentColor = '#00f0ff',
  isMoving = false,
  isJumping = false,
  targetLength = 1.9,
  hoverClearance = HOVER_CLEARANCE,
  onHeightMeasured = null,
  opacity = 1,
  wireframe = false
}) {
  const gltf = useGLTF(HOVERBOARD_GLB);
  const groupRef = useRef();
  const frontJetRef = useRef();
  const rearJetRef = useRef();
  const frontDiscRef = useRef();
  const rearDiscRef = useRef();
  const ringRef = useRef();
  const ringMatRef = useRef();
  const wasJumpingRef = useRef(false);
  const shockRef = useRef(0); // 0 = idle, >0 expanding shockwave
  const clonedMatsRef = useRef([]);

  // Auto-normalize Hoverboard.glb using THREE.Box3:
  // 1. Rotate clone FIRST so bounding box reflects final orientation
  // 2. Scale uniformly to targetLength
  // 3. Align BOTTOM (box.min.y * s) to local y = 0 so parent places it at +hoverClearance above ground
  const { root, boardHeight, jetOffset, longAxisIsX } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const mats = [];
    const matMap = new Map();

    clone.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      const orig = child.material;
      if (!matMap.has(orig)) {
        const m = orig ? orig.clone() : new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.3 });
        m.transparent = opacity < 1;
        m.opacity = opacity;
        m.wireframe = wireframe;
        matMap.set(orig, m);
        mats.push(m);
      }
      child.material = matMap.get(orig);
    });
    clonedMatsRef.current = mats;

    // Measure raw bounds and apply 90-degree orientation adjustment BEFORE final Box3
    const rawBox = new THREE.Box3().setFromObject(clone);
    const rawSize = new THREE.Vector3();
    rawBox.getSize(rawSize);
    clone.rotation.y = rawSize.x > rawSize.z ? 0 : Math.PI / 2;

    const pivot = new THREE.Group();
    pivot.add(clone);
    pivot.updateMatrixWorld(true);

    // Final world-aligned Box3 after rotation
    const box = new THREE.Box3().setFromObject(pivot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxHoriz = Math.max(size.z, size.x, 0.001);
    const s = targetLength / maxHoriz;
    pivot.scale.setScalar(s);

    // Align BOTTOM of hoverboard to local y = 0, centered on X and Z
    pivot.position.set(
      -center.x * s,
      -box.min.y * s,
      -center.z * s
    );

    const container = new THREE.Group();
    container.add(pivot);

    const finalHeight = Math.max(0.06, size.y * s);
    return {
      root: container,
      boardHeight: finalHeight,
      jetOffset: maxHoriz * s * 0.3,
      longAxisIsX: size.x >= size.z
    };
  }, [gltf.scene, targetLength, opacity, wireframe]);

  useEffect(() => {
    if (onHeightMeasured) onHeightMeasured(boardHeight);
  }, [boardHeight, onHeightMeasured]);

  useEffect(() => {
    return () => {
      for (const m of clonedMatsRef.current) m.dispose?.();
    };
  }, [root]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    // Detect jump takeoff to trigger expanding energy shockwave ring
    if (isJumping && !wasJumpingRef.current) {
      shockRef.current = 1.0;
    }
    wasJumpingRef.current = isJumping;

    if (shockRef.current > 0) {
      shockRef.current = Math.max(0, shockRef.current - delta * 2.1);
    }

    // Smooth board tilt & repulsor hover feel
    if (groupRef.current) {
      const targetPitch = isJumping ? 0.14 : isMoving ? -0.07 : 0;
      const targetRoll = isMoving ? Math.sin(t * 5.2) * 0.05 : Math.sin(t * 1.8) * 0.02;
      const lerpF = Math.min(1, delta * 10);
      groupRef.current.rotation.x += (targetPitch - groupRef.current.rotation.x) * lerpF;
      groupRef.current.rotation.z += (targetRoll - groupRef.current.rotation.z) * lerpF;
    }

    // Pulsing repulsor plasma thrust cones (stronger & longer while jumping)
    const flicker = 0.88 + Math.sin(t * 36) * 0.12;
    const thrustLen = (isJumping ? 2.15 : isMoving ? 1.25 : 0.78) * flicker;
    const thrustRad = (isJumping ? 1.25 : isMoving ? 1.0 : 0.82) * flicker;

    if (frontJetRef.current) frontJetRef.current.scale.set(thrustRad, thrustLen, thrustRad);
    if (rearJetRef.current) rearJetRef.current.scale.set(thrustRad, thrustLen, thrustRad);

    const discScale = (isJumping ? 1.38 : 1.0) * flicker;
    if (frontDiscRef.current) frontDiscRef.current.scale.setScalar(discScale);
    if (rearDiscRef.current) rearDiscRef.current.scale.setScalar(discScale);

    // Expanding jump shockwave ring (expands downward toward the ground)
    if (ringRef.current && ringMatRef.current) {
      if (shockRef.current > 0) {
        ringRef.current.visible = true;
        const p = 1 - shockRef.current;
        const ringScale = 0.8 + p * 3.8;
        ringRef.current.scale.setScalar(ringScale);
        ringRef.current.position.y = -0.02 - p * Math.min(hoverClearance, 0.14);
        ringMatRef.current.opacity = shockRef.current * 0.75;
      } else {
        ringRef.current.visible = false;
      }
    }
  });

  // Shadow sits directly on the world floor (world y = +0.02 when grounded)
  const shadowLocalY = -hoverClearance + 0.02;
  // Rotate thruster effects group to match the hoverboard's measured long axis
  const effectsRotY = longAxisIsX ? Math.PI / 2 : 0;

  return (
    <group ref={groupRef}>
      {/* Normalized Hoverboard.glb mesh: bottom at local y = 0, top at local y = boardHeight */}
      <primitive object={root} />

      {/* Thruster Effects & Shockwave anchored cleanly underneath the board bottom (y = 0) */}
      <group rotation={[0, effectsRotY, 0]} position={[0, 0, 0]}>
        {/* First Repulsor Disc + Thrust Jet */}
        <mesh
          ref={frontDiscRef}
          geometry={SHARED_DISC_GEO}
          position={[0, -0.005, -jetOffset]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={opacity * 0.9}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh
          ref={frontJetRef}
          geometry={SHARED_CONE_GEO}
          position={[0, -0.14, -jetOffset]}
          rotation={[Math.PI, 0, 0]}
        >
          <meshBasicMaterial
            color={accentColor}
            transparent
            opacity={opacity * (isJumping ? 0.65 : 0.4)}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Second Repulsor Disc + Thrust Jet */}
        <mesh
          ref={rearDiscRef}
          geometry={SHARED_DISC_GEO}
          position={[0, -0.005, jetOffset]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <meshBasicMaterial
            color="#ffffff"
            transparent
            opacity={opacity * 0.9}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh
          ref={rearJetRef}
          geometry={SHARED_CONE_GEO}
          position={[0, -0.14, jetOffset]}
          rotation={[Math.PI, 0, 0]}
        >
          <meshBasicMaterial
            color={accentColor}
            transparent
            opacity={opacity * (isJumping ? 0.65 : 0.4)}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Jump Shockwave Energy Ring */}
        <mesh
          ref={ringRef}
          geometry={SHARED_RING_GEO}
          position={[0, -0.02, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}
        >
          <meshBasicMaterial
            ref={ringMatRef}
            color={accentColor}
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Ground Shadow directly on floor beneath hoverboard */}
        <mesh
          geometry={SHARED_SHADOW_GEO}
          position={[0, shadowLocalY, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[0.85, 1.35, 1]}
        >
          <meshBasicMaterial
            color="#000000"
            transparent
            opacity={isJumping ? 0.16 : 0.34}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
