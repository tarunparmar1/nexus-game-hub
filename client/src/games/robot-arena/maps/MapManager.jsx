// ============================================================================
// ROBOT ARENA FPS — MAP MANAGER
// Dynamically mounts ONLY the active map, applies per-map lighting & fog,
// and cleanly disposes geometries/materials when switching maps.
// ============================================================================

import React, { useEffect, useRef } from 'react';
import { getMapById, DEFAULT_MAP_ID } from './mapConfig';
import AbandonedCityMap from './AbandonedCityMap';
import DesertMilitaryBaseMap from './DesertMilitaryBaseMap';
import FuturisticArenaMap from './FuturisticArenaMap';

function disposeObjectResources(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        if (mat && typeof mat.dispose === 'function') {
          mat.dispose();
        }
      });
    }
  });
}

function ActiveMapRenderer({ mapId, quality }) {
  const groupRef = useRef();

  // Dispose GPU geometries & materials when this map is unloaded
  useEffect(() => {
    const node = groupRef.current;
    return () => {
      disposeObjectResources(node);
    };
  }, []);

  let MapComponent = AbandonedCityMap;
  if (mapId === 'desert_military_base') {
    MapComponent = DesertMilitaryBaseMap;
  } else if (mapId === 'futuristic_arena') {
    MapComponent = FuturisticArenaMap;
  }

  return (
    <group ref={groupRef} name={`active_map_${mapId}`}>
      <MapComponent quality={quality} />
    </group>
  );
}

function MapManager({ mapId = DEFAULT_MAP_ID, quality = 'medium' }) {
  const mapConfig = getMapById(mapId);
  const L = mapConfig.lighting;
  const isLow = quality === 'low';

  return (
    <>
      {/* Per-map Sky Background & Atmospheric Distance Fog */}
      <color attach="background" args={[L.bg]} />
      <fog attach="fog" args={[L.fogColor, L.fogNear, L.fogFar]} />

      {/* Per-map Lighting Rig (Ultra-fast single ambient + directional path on low quality) */}
      <ambientLight color={L.ambientColor} intensity={isLow ? Math.min(1.15, L.ambientIntensity + 0.35) : L.ambientIntensity} />
      {!isLow && (
        <hemisphereLight
          args={[L.hemiSky, L.hemiGround, L.hemiIntensity]}
        />
      )}
      <directionalLight
        position={L.dirPos}
        color={L.dirColor}
        intensity={L.dirIntensity}
        castShadow={!isLow}
        shadow-mapSize={quality === 'high' ? [1024, 1024] : [512, 512]}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-camera-near={5}
        shadow-camera-far={160}
      />

      {quality === 'high' && (
        <>
          <pointLight
            position={L.pointA.pos}
            color={L.pointA.color}
            intensity={L.pointA.intensity}
            distance={L.pointA.distance}
          />
          <pointLight
            position={L.pointB.pos}
            color={L.pointB.color}
            intensity={L.pointB.intensity}
            distance={L.pointB.distance}
          />
        </>
      )}

      {/* Keyed by mapConfig.id so previous map fully unmounts before new one mounts */}
      <ActiveMapRenderer key={mapConfig.id} mapId={mapConfig.id} quality={quality} />
    </>
  );
}

export default React.memo(MapManager);
