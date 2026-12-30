import React, { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import {
  DEFAULT_CAR_CONFIG,
  PAINT_FINISHES,
  WHEEL_STYLES,
  WINDOW_TINTS
} from './carCustomizationData';
import { getCarBodyTexture } from './carTextures';
import { getModelConfig } from '../../models/modelsConfig';

// Load car GLBs on demand instead of eagerly downloading all 2.5 MB on startup.
// Only the active player's chosen model is fetched when a match or garage opens.

function SpoilerAttachment({ style, color }) {
  if (!style || style === 'none') return null;

  if (style === 'gt_wing') {
    return (
      <group position={[0, 0.42, -1.78]}>
        <mesh castShadow position={[0, 0.24, 0]}>
          <boxGeometry args={[2.15, 0.08, 0.42]} />
          <meshStandardMaterial color="#181c24" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh castShadow position={[-1.08, 0.24, 0]}>
          <boxGeometry args={[0.06, 0.22, 0.48]} />
          <meshStandardMaterial color={color} metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh castShadow position={[1.08, 0.24, 0]}>
          <boxGeometry args={[0.06, 0.22, 0.48]} />
          <meshStandardMaterial color={color} metalness={0.7} roughness={0.2} />
        </mesh>
        <mesh position={[-0.48, 0.08, 0.06]}>
          <boxGeometry args={[0.08, 0.28, 0.16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.48, 0.08, 0.06]}>
          <boxGeometry args={[0.08, 0.28, 0.16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[0, 0.36, -1.92]}>
      <mesh castShadow>
        <boxGeometry args={[1.9, 0.09, 0.22]} />
        <meshStandardMaterial color={color} metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
}

function ProceduralHoloCar({ config, groundOffset }) {
  const merged = { ...DEFAULT_CAR_CONFIG, ...config };
  const finish = PAINT_FINISHES.find(f => f.id === merged.paintFinish) || PAINT_FINISHES[2];
  const wheel = WHEEL_STYLES.find(w => w.id === merged.wheelStyle) || WHEEL_STYLES[0];
  const tint = WINDOW_TINTS.find(t => t.id === merged.windowTint) || WINDOW_TINTS[1];
  const tex = getCarBodyTexture(merged.texture, merged.bodyColor);
  const yBase = groundOffset + 0.35;

  return (
    <group position={[0, yBase, 0]}>
      <mesh castShadow position={[0, 0.34, 0]}>
        <boxGeometry args={[2.25, 0.68, 4.15]} />
        <meshPhysicalMaterial
          color={tex ? '#ffffff' : merged.bodyColor}
          map={tex}
          metalness={finish.metalness}
          roughness={finish.roughness}
          clearcoat={finish.clearcoat}
          clearcoatRoughness={finish.clearcoatRoughness}
        />
      </mesh>
      <mesh castShadow position={[0, 0.24, 2.2]}>
        <boxGeometry args={[1.95, 0.38, 0.75]} />
        <meshPhysicalMaterial color={merged.bodyColor} metalness={finish.metalness} roughness={finish.roughness} clearcoat={finish.clearcoat} />
      </mesh>
      <mesh position={[0, 0.85, -0.2]}>
        <boxGeometry args={[1.65, 0.55, 2.05]} />
        <meshPhysicalMaterial color={tint.color} transparent opacity={tint.opacity} roughness={0.08} clearcoat={1} />
      </mesh>
      <mesh position={[0, 1.12, -1.85]}>
        <boxGeometry args={[2.3, 0.12, 0.55]} />
        <meshStandardMaterial color={merged.bodyColor} metalness={0.8} roughness={0.2} />
      </mesh>
      {[[-1.22, 0.16, 1.32], [1.22, 0.16, 1.32], [-1.22, 0.16, -1.32], [1.22, 0.16, -1.32]].map(([wx, wy, wz], i) => (
        <group key={i} position={[wx, wy, wz]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.5, 0.5, 0.44, 18]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.3, 0.3, 0.46, 12]} />
            <meshStandardMaterial color={wheel.color} metalness={wheel.metalness} roughness={wheel.roughness} />
          </mesh>
        </group>
      ))}
      <SpoilerAttachment style={merged.spoilerStyle} color={merged.bodyColor} />
    </group>
  );
}

function GLBCarInstance({ modelCfg, config, targetLength, groundOffset, quality = 'medium' }) {
  const gltf = useGLTF(modelCfg.path);
  const isLow = quality === 'low';
  const matsRef = useRef({
    body: [],
    glass: [],
    trim: [],
    lights: [],
    calipers: [],
    allCloned: []
  });

  const { alignedRoot } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const body = [];
    const glass = [];
    const trim = [];
    const lights = [];
    const calipers = [];
    const allCloned = [];
    const matMap = new Map();

    clone.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = !isLow;
      child.receiveShadow = !isLow;

      const origMat = child.material;
      const matName = origMat?.name || '';

      if (!matMap.has(origMat)) {
        let clonedMat;
        if (matName === 'mat5' || /body/i.test(matName) || matName === 'Mat') {
          // Use fast MeshStandardMaterial on low/medium; MeshPhysicalMaterial clearcoat on high only
          clonedMat = quality === 'high'
            ? new THREE.MeshPhysicalMaterial({
                name: `${matName}_custom_body`,
                color: new THREE.Color('#0066FF'),
                map: origMat?.map || null,
                metalness: 0.72,
                roughness: 0.25,
                clearcoat: 0.85,
                clearcoatRoughness: 0.12
              })
            : new THREE.MeshStandardMaterial({
                name: `${matName}_custom_body`,
                color: new THREE.Color('#0066FF'),
                map: origMat?.map || null,
                metalness: 0.65,
                roughness: 0.3
              });
          clonedMat.userData.origMap = origMat?.map || null;
          body.push(clonedMat);
        } else if (matName === 'mat25' || /glass|window/i.test(matName)) {
          clonedMat = new THREE.MeshStandardMaterial({
            name: `${matName}_custom_glass`,
            color: new THREE.Color('#1b242c'),
            transparent: true,
            opacity: 0.72,
            roughness: 0.12,
            metalness: 0.2
          });
          glass.push(clonedMat);
        } else if (matName === 'mat16' || matName === 'mat22' || /wheel|rim/i.test(matName)) {
          clonedMat = origMat.clone();
          trim.push(clonedMat);
        } else if (matName === 'mat14' || matName === 'mat12' || matName === 'mat13') {
          clonedMat = origMat.clone();
          lights.push(clonedMat);
        } else if (matName === 'mat8') {
          clonedMat = origMat.clone();
          calipers.push(clonedMat);
        } else {
          clonedMat = origMat ? origMat.clone() : new THREE.MeshStandardMaterial({ color: '#111111' });
        }
        matMap.set(origMat, clonedMat);
        allCloned.push(clonedMat);
      }

      child.material = matMap.get(origMat);
    });

    matsRef.current = { body, glass, trim, lights, calipers, allCloned };

    const rot = modelCfg.rotation || [0, 0, 0];
    const pivot = new THREE.Group();
    clone.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    pivot.add(clone);
    pivot.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(pivot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const len = modelCfg.targetLength || targetLength;
    const maxHoriz = Math.max(size.z, size.x, 0.001);
    const s = (len / maxHoriz) * (modelCfg.scale || 1);
    pivot.scale.setScalar(s);
    pivot.position.set(
      -center.x * s,
      -box.min.y * s + groundOffset,
      -center.z * s
    );

    const root = new THREE.Group();
    root.add(pivot);
    return { alignedRoot: root };
  }, [gltf.scene, modelCfg.path, modelCfg.rotation, modelCfg.scale, modelCfg.targetLength, targetLength, groundOffset, isLow, quality]);

  useEffect(() => {
    return () => {
      for (const m of matsRef.current.allCloned) {
        m.dispose?.();
      }
    };
  }, [alignedRoot]);

  const merged = { ...DEFAULT_CAR_CONFIG, ...config };

  // Depend on primitive values so new object references never trigger redundant GPU updates
  useEffect(() => {
    const finish = PAINT_FINISHES.find(f => f.id === merged.paintFinish) || PAINT_FINISHES[2];
    const wheel = WHEEL_STYLES.find(w => w.id === merged.wheelStyle) || WHEEL_STYLES[0];
    const tint = WINDOW_TINTS.find(t => t.id === merged.windowTint) || WINDOW_TINTS[1];
    const tex = getCarBodyTexture(merged.texture, merged.bodyColor);

    for (const m of matsRef.current.body) {
      const nextMap = tex || m.userData?.origMap || null;
      const mapChanged = m.map !== nextMap;
      if (mapChanged) m.map = nextMap;
      m.color.set(tex ? '#ffffff' : merged.bodyColor);
      m.metalness = finish.metalness;
      m.roughness = finish.roughness;
      if ('clearcoat' in m) {
        m.clearcoat = finish.clearcoat;
        m.clearcoatRoughness = finish.clearcoatRoughness;
        m.sheen = finish.sheen || 0;
      }
      if (mapChanged) m.needsUpdate = true;
    }

    for (const m of matsRef.current.glass) {
      m.color.set(tint.color);
      m.opacity = tint.opacity;
    }

    for (const m of matsRef.current.trim) {
      m.color.set(wheel.color);
      m.metalness = wheel.metalness;
      m.roughness = wheel.roughness;
    }

    for (const m of matsRef.current.lights) {
      m.color.set(merged.headlightColor);
      if (m.emissive) {
        m.emissive.set(merged.headlightColor);
        m.emissiveIntensity = 1.1;
      }
    }

    for (const m of matsRef.current.calipers) {
      m.color.set(merged.caliperColor);
      if (m.emissive) {
        m.emissive.set(merged.caliperColor);
        m.emissiveIntensity = 0.65;
      }
    }
  }, [
    alignedRoot,
    merged.bodyColor,
    merged.paintFinish,
    merged.texture,
    merged.wheelStyle,
    merged.windowTint,
    merged.headlightColor,
    merged.caliperColor
  ]);

  return (
    <group>
      <primitive object={alignedRoot} />
      <SpoilerAttachment style={merged.spoilerStyle} color={merged.bodyColor} />
    </group>
  );
}

const CarModel = React.memo(function CarModel({
  modelId = 'cyber_blue_car',
  config = DEFAULT_CAR_CONFIG,
  targetLength = 4.3,
  groundOffset = -0.45,
  quality = 'medium'
}) {
  const modelCfg = getModelConfig('cars', modelId);

  if (!modelCfg || !modelCfg.path) {
    return <ProceduralHoloCar config={config} groundOffset={groundOffset} />;
  }

  return (
    <GLBCarInstance
      modelCfg={modelCfg}
      config={config}
      targetLength={targetLength}
      groundOffset={groundOffset}
      quality={quality}
    />
  );
});

export default CarModel;
