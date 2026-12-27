import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, MeshReflectorMaterial } from '@react-three/drei';
import CarModel from './CarModel';

function StudioEnvironment({ carModelId, carConfig, accentColor = '#00f0ff', autoRotate = true }) {
  return (
    <>
      <color attach="background" args={['#060911']} />
      <fog attach="fog" args={['#060911', 10, 26]} />

      <ambientLight intensity={0.75} />
      <directionalLight position={[6, 10, 7]} intensity={1.8} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-6, 6, -5]} intensity={0.9} color={accentColor} />
      <pointLight position={[0, 4.5, 0]} intensity={1.2} color="#ffffff" />

      <CarModel modelId={carModelId} config={carConfig} targetLength={4.4} groundOffset={-0.45} />

      {/* Reflective Showroom Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]} receiveShadow>
        <circleGeometry args={[9, 64]} />
        <MeshReflectorMaterial
          blur={[260, 80]}
          resolution={512}
          mixBlur={0.9}
          mixStrength={30}
          roughness={0.35}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#0c1220"
          metalness={0.65}
          mirror={0.45}
        />
      </mesh>

      {/* Showroom Neon Ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.44, 0]}>
        <ringGeometry args={[3.05, 3.16, 64]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.7} />
      </mesh>

      <OrbitControls
        enablePan={false}
        minDistance={3.2}
        maxDistance={9.5}
        maxPolarAngle={Math.PI / 2 - 0.05}
        autoRotate={autoRotate}
        autoRotateSpeed={0.9}
        enableDamping
        dampingFactor={0.07}
      />
    </>
  );
}

export default function CarViewer({ carModelId = 'cyber_blue_car', carConfig, accentColor = '#00f0ff', autoRotate = true }) {
  return (
    <Canvas shadows dpr={[1, 1.5]} camera={{ position: [4.2, 2.2, 4.8], fov: 44 }}>
      <Suspense fallback={null}>
        <StudioEnvironment carModelId={carModelId} carConfig={carConfig} accentColor={accentColor} autoRotate={autoRotate} />
      </Suspense>
    </Canvas>
  );
}
