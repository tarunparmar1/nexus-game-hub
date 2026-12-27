import React, { Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { validateModelPath } from './modelsConfig';

// Preload primary car model for zero-hitch match entry
try {
  useGLTF.preload('/models/cars/blue_car.glb');
} catch {}

class ModelErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err) {
    console.warn('3D Model load failed, falling back:', err?.message || err);
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

function NormalizedGLB({
  path,
  targetLength = 4.3,
  scale = 1,
  rotation = [0, 0, 0],
  offset = [0, 0, 0],
  groundOffset = -0.7,
  tintColor = null,
  castShadow = true
}) {
  const gltf = useGLTF(path);

  const alignedRoot = useMemo(() => {
    const clone = gltf.scene.clone(true);
    let meshCount = 0;

    clone.traverse((child) => {
      if (child.isMesh) {
        meshCount++;
        child.castShadow = castShadow;
        child.receiveShadow = true;
        if (!child.material) {
          child.material = new THREE.MeshStandardMaterial({ color: tintColor || '#00e5ff', metalness: 0.7, roughness: 0.25 });
        } else if (tintColor) {
          const mat = child.material.clone();
          if (mat.emissive) {
            mat.emissive = new THREE.Color(tintColor);
            mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 0, 0.14);
          }
          child.material = mat;
        }
      }
    });

    if (meshCount === 0) {
      throw new Error(`Invalid GLB model at ${path}: no meshes found`);
    }

    // Wrap in pivot so rotation is applied BEFORE bounding-box centering & scaling
    const pivot = new THREE.Group();
    clone.rotation.set(rotation[0] || 0, rotation[1] || 0, rotation[2] || 0);
    pivot.add(clone);
    pivot.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(pivot);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxHoriz = Math.max(size.z, size.x, 0.001);
    const s = (targetLength / maxHoriz) * scale;

    pivot.scale.setScalar(s);
    pivot.position.set(
      -center.x * s + (offset[0] || 0),
      -box.min.y * s + groundOffset + (offset[1] || 0),
      -center.z * s + (offset[2] || 0)
    );

    const root = new THREE.Group();
    root.add(pivot);
    return root;
  }, [gltf.scene, path, targetLength, scale, rotation, offset, groundOffset, tintColor, castShadow]);

  return <primitive object={alignedRoot} />;
}

export function CustomGLBModel({
  config,
  tintColor = null,
  groundOffset = -0.7,
  fallback = null,
  castShadow = true
}) {
  if (!config || !config.path || !validateModelPath(config.path)) {
    return fallback;
  }

  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <NormalizedGLB
          path={config.path}
          targetLength={config.targetLength || 4.3}
          scale={config.scale || 1}
          rotation={config.rotation || [0, 0, 0]}
          offset={config.offset || [0, 0, 0]}
          groundOffset={groundOffset}
          tintColor={config.supportsTint ? tintColor : null}
          castShadow={castShadow}
        />
      </Suspense>
    </ModelErrorBoundary>
  );
}
