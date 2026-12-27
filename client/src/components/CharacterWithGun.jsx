import React, { useMemo, useRef, useEffect, useState, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import Hoverboard, { HOVERBOARD_GLB, HOVER_CLEARANCE } from './Hoverboard';

export const CHARACTER_GLB = '/models/characters/character.glb';
export const GUN_GLB = '/models/weapons/gun.glb';
export const ROCKET_GLB = '/models/weapons/rocket_launcher.glb';

try {
  useGLTF.preload(CHARACTER_GLB);
  useGLTF.preload(HOVERBOARD_GLB);
  useGLTF.preload(GUN_GLB);
  useGLTF.preload(ROCKET_GLB);
} catch {}

// Build a normalized, ground-aligned clone of character.glb
function useNormalizedCharacter(targetHeight = 2.2, groundOffset = -1.2, accentColor = '#00f0ff', opacity = 1, wireframe = false) {
  const gltf = useGLTF(CHARACTER_GLB);
  const clonedMatsRef = useRef([]);

  const root = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const mats = [];
    const matMap = new Map();

    clone.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      const orig = child.material;
      if (!matMap.has(orig)) {
        const m = orig ? orig.clone() : new THREE.MeshStandardMaterial({ color: accentColor });
        if (orig?.name === 'mat16' && accentColor) {
          // Subtle armor tint while preserving contrast
          m.color.lerp(new THREE.Color(accentColor), 0.35);
        }
        if (orig?.name === 'mat18' && accentColor) {
          m.color.set(accentColor);
          if (m.emissive) {
            m.emissive.set(accentColor);
            m.emissiveIntensity = 0.65;
          }
        }
        m.transparent = opacity < 1;
        m.opacity = opacity;
        m.wireframe = wireframe;
        matMap.set(orig, m);
        mats.push(m);
      }
      child.material = matMap.get(orig);
    });
    clonedMatsRef.current = mats;

    const pivot = new THREE.Group();
    pivot.add(clone);
    pivot.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(pivot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const s = targetHeight / Math.max(size.y, 0.001);
    pivot.scale.setScalar(s);
    pivot.position.set(
      -center.x * s,
      -box.min.y * s + groundOffset,
      -center.z * s
    );

    const container = new THREE.Group();
    container.add(pivot);
    return container;
  }, [gltf.scene, targetHeight, groundOffset, accentColor, opacity, wireframe]);

  useEffect(() => {
    return () => {
      for (const m of clonedMatsRef.current) m.dispose?.();
    };
  }, [root]);

  return root;
}

// Build a normalized weapon GLB (gun.glb or rocket_launcher.glb) oriented along -Z
// Preserves the ORIGINAL material colors from the GLB without tinting.
function useNormalizedWeapon(weaponType = 'plasma', targetLength = 1.15) {
  const path = weaponType === 'rocket' ? ROCKET_GLB : GUN_GLB;
  const gltf = useGLTF(path);

  const root = useMemo(() => {
    const clone = gltf.scene.clone(true);

    clone.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      // Keep original GLB material colors untouched
    });

    const pivot = new THREE.Group();
    // Both gun.glb and rocket_launcher.glb barrels lie along +X; +90deg Y aligns along -Z
    clone.rotation.set(0, Math.PI / 2, 0);
    pivot.add(clone);
    pivot.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(pivot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const s = targetLength / Math.max(size.z, size.x, 0.001);
    pivot.scale.setScalar(s);
    pivot.position.set(
      -center.x * s,
      -center.y * s,
      -center.z * s - targetLength * (weaponType === 'rocket' ? 0.08 : 0.18)
    );

    const container = new THREE.Group();
    container.add(pivot);
    return container;
  }, [gltf.scene, weaponType, targetLength]);

  return root;
}

function MuzzleFlash({ visible, position = [0, 0.05, -0.82], scale = 1 }) {
  const flashRef = useRef();

  useFrame((state) => {
    if (!flashRef.current || !visible) return;
    const flicker = 0.85 + Math.sin(state.clock.elapsedTime * 95) * 0.25;
    flashRef.current.rotation.z = state.clock.elapsedTime * 40;
    flashRef.current.scale.setScalar(scale * flicker);
  });

  if (!visible) return null;

  return (
    <group ref={flashRef} position={position} scale={scale}>
      {/* White-hot inner core */}
      <mesh>
        <sphereGeometry args={[0.085, 8, 8]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Crossed amber/orange fire burst */}
      <mesh rotation={[0, 0, 0]}>
        <planeGeometry args={[0.42, 0.14]} />
        <meshBasicMaterial color="#ffb020" transparent opacity={0.9} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <planeGeometry args={[0.42, 0.14]} />
        <meshBasicMaterial color="#ff6a00" transparent opacity={0.85} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0, -0.14]}>
        <planeGeometry args={[0.36, 0.13]} />
        <meshBasicMaterial color="#ffea00" transparent opacity={0.8} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <pointLight color="#ffaa33" intensity={2.2} distance={4.5} decay={2} />
    </group>
  );
}

export default function CharacterWithGun({
  accentColor = '#00f0ff',
  weaponType = 'plasma',
  targetHeight = 2.2,
  groundOffset = -1.2,
  gunLength = 1.15,
  isMoving = false,
  isRunning = false,
  isJumping = false,
  isShooting = false,
  isReloading = false,
  isCrouching = false,
  opacity = 1,
  wireframe = false
}) {
  const charRoot = useNormalizedCharacter(targetHeight, groundOffset, accentColor, opacity, wireframe);
  const wLen = weaponType === 'rocket' ? gunLength * 1.18 : gunLength;
  const gunRoot = useNormalizedWeapon(weaponType, wLen);
  const [boardHeight, setBoardHeight] = useState(0.16);
  const feetLift = HOVER_CLEARANCE + boardHeight;

  const bodyAnimRef = useRef();
  const handSocketRef = useRef();
  const recoilRef = useRef(0);
  const flashActive = isShooting || recoilRef.current > 0.06;

  useEffect(() => {
    if (isShooting) {
      recoilRef.current = 0.14;
    }
  }, [isShooting]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    recoilRef.current = Math.max(0, recoilRef.current - delta * 0.85);

    if (bodyAnimRef.current) {
      const crouchY = isCrouching ? -0.35 : 0;
      if (isJumping) {
        bodyAnimRef.current.position.y = crouchY + 0.08;
        bodyAnimRef.current.rotation.x = -0.06;
        bodyAnimRef.current.rotation.z = 0;
      } else if (isMoving) {
        const freq = isRunning ? 14 : 9.5;
        const amp = isRunning ? 0.08 : 0.045;
        bodyAnimRef.current.position.y = crouchY + Math.abs(Math.sin(t * freq)) * amp;
        bodyAnimRef.current.rotation.x = isRunning ? 0.08 : 0.04;
        bodyAnimRef.current.rotation.z = Math.sin(t * freq * 0.5) * 0.035;
      } else {
        // Breathing idle
        bodyAnimRef.current.position.y = crouchY + Math.sin(t * 2.4) * 0.018;
        bodyAnimRef.current.rotation.x = 0;
        bodyAnimRef.current.rotation.z = 0;
      }
    }

    if (handSocketRef.current) {
      const swayX = isMoving ? Math.cos(t * (isRunning ? 14 : 9.5)) * 0.025 : Math.sin(t * 2.0) * 0.008;
      const swayY = isMoving ? Math.sin(t * (isRunning ? 28 : 19)) * 0.02 : Math.cos(t * 2.4) * 0.008;
      const reloadTilt = isReloading ? -0.65 : 0;
      const reloadRoll = isReloading ? 0.45 : 0;
      const handX = targetHeight * 0.19;
      const handY = groundOffset + targetHeight * 0.54;
      const handZ = -targetHeight * 0.14;

      // Right-hand socket aligned to character.glb's right arm relative to groundOffset + feetLift
      handSocketRef.current.position.set(
        handX + swayX,
        handY + swayY - (isReloading ? 0.12 : 0),
        handZ + recoilRef.current
      );
      handSocketRef.current.rotation.set(
        reloadTilt + recoilRef.current * 1.1,
        0,
        reloadRoll
      );
    }
  });

  return (
    <group ref={bodyAnimRef}>
      {/* Hoverboard bottom sits at exact +HOVER_CLEARANCE above world ground (y=0) */}
      <group position={[0, groundOffset + HOVER_CLEARANCE, 0]}>
        <Suspense fallback={null}>
          <Hoverboard
            accentColor={accentColor}
            isMoving={isMoving}
            isJumping={isJumping}
            targetLength={1.9}
            hoverClearance={HOVER_CLEARANCE}
            onHeightMeasured={setBoardHeight}
            opacity={opacity}
            wireframe={wireframe}
          />
        </Suspense>
      </group>

      {/* Player feet lifted by exact (HOVER_CLEARANCE + measured boardHeight) onto top of deck */}
      <group position={[0, feetLift, 0]}>
        <primitive object={charRoot} />
        {/* Right-Hand Weapon Socket */}
        <group ref={handSocketRef} position={[0.38, 0.04, -0.28]}>
          <primitive object={gunRoot} />
          <MuzzleFlash visible={flashActive} position={[0, 0.05, -gunLength * 0.72]} scale={1.0} />
        </group>
      </group>
    </group>
  );
}

export function FirstPersonGun({ weaponType = 'plasma', isReloading = false, recoil = 0, isShooting = false }) {
  const wLen = weaponType === 'rocket' ? 0.85 : 0.68;
  const gunRoot = useNormalizedWeapon(weaponType, wLen);
  return (
    <group rotation={[isReloading ? -0.55 : recoil * 0.45, 0, isReloading ? 0.35 : 0]}>
      <primitive object={gunRoot} />
      <MuzzleFlash visible={isShooting || recoil > 0.05} position={[0, 0.045, weaponType === 'rocket' ? -0.52 : -0.49]} scale={weaponType === 'rocket' ? 1.05 : 0.78} />
    </group>
  );
}
