import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import CarModel from './CarModel';

function StudioEnvironment({ carModelId, carConfig, accentColor = '#00f0ff', autoRotate = true }) {
  const isMobile = typeof window !== 'undefined' && (window.innerWidth < 900 || window.matchMedia?.('(pointer: coarse)')?.matches);

  return (
    <>
      <color attach="background" args={['#080c18']} />
      <fog attach="fog" args={['#080c18', 11, 28]} />

      <ambientLight intensity={0.9} />
      <hemisphereLight args={['#c7d2fe', '#0f172a', 0.6]} />
      <directionalLight
        position={[6, 10, 7]}
        intensity={1.7}
        castShadow={!isMobile}
        shadow-mapSize={[512, 512]}
      />
      <directionalLight position={[-6, 6, -5]} intensity={1.0} color={accentColor} />

      <CarModel modelId={carModelId} config={carConfig} targetLength={4.2} groundOffset={-0.45} />

      {/* Universal Zero-Lag Showroom Floor (Replaces MeshReflectorMaterial which blanks on mobile GPUs) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]} receiveShadow>
        <circleGeometry args={[9, 48]} />
        <meshStandardMaterial color="#0d1424" metalness={0.55} roughness={0.35} />
      </mesh>
      <gridHelper args={[12, 16, accentColor, '#1e293b']} position={[0, -0.44, 0]} />

      {/* Showroom Neon Turntable Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.43, 0]}>
        <ringGeometry args={[2.85, 3.0, 48]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.78} />
      </mesh>

      <OrbitControls
        enablePan={false}
        minDistance={3.0}
        maxDistance={9.5}
        maxPolarAngle={Math.PI / 2 - 0.06}
        autoRotate={autoRotate}
        autoRotateSpeed={1.1}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  );
}

export default function CarViewer({ carModelId = 'cyber_blue_car', carConfig, accentColor = '#00f0ff', autoRotate = true }) {
  const isMobile = typeof window !== 'undefined' && (window.innerWidth < 900 || window.matchMedia?.('(pointer: coarse)')?.matches);

  return (
    <Canvas
      shadows={!isMobile}
      dpr={isMobile ? 1 : [1, 1.5]}
      gl={{ antialias: !isMobile, powerPreference: 'high-performance' }}
      camera={{ position: [4.1, 2.0, 4.6], fov: 44 }}
      style={{ width: '100%', height: '100%', display: 'block' }}
    >
      <Suspense fallback={null}>
        <StudioEnvironment carModelId={carModelId} carConfig={carConfig} accentColor={accentColor} autoRotate={autoRotate} />
      </Suspense>
    </Canvas>
  );
}
