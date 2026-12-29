import React, { Suspense, useRef, useMemo, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import CharacterWithGun, { FirstPersonGun } from '../../components/CharacterWithGun';
import MapManager from './maps/MapManager';
import { DEFAULT_MAP_ID } from './maps/mapConfig';

const WEAPON_COLORS = {
  plasma: '#00f0ff',
  sniper: '#ffea00',
  blaster: '#a855f7',
  rocket: '#ff6a00',
  shotgun: '#ff3366'
};


const RobotModel = React.memo(function RobotModel({ robot, revealed, isShooting, quality = 'medium' }) {
  const ref = useRef();
  const prevXRef = useRef(robot.x);
  const prevZRef = useRef(robot.z);
  const targetVec = useRef(new THREE.Vector3());
  const isStealth = robot.activeSkills?.includes('stealth');
  const hasShield = robot.activeSkills?.includes('shield');
  const isOvercharge = robot.activeSkills?.includes('overcharge');

  useFrame(() => {
    if (ref.current) {
      targetVec.current.set(robot.x, robot.y, robot.z);
      ref.current.position.lerp(targetVec.current, 0.45);
      ref.current.rotation.y = robot.yaw;
    }
    prevXRef.current = robot.x;
    prevZRef.current = robot.z;
  });

  if (!robot.alive) return null;
  const opacity = isStealth && !revealed ? 0.2 : 1;
  const isMoving = Math.abs(robot.x - prevXRef.current) + Math.abs(robot.z - prevZRef.current) > 0.025;

  return (
    <group ref={ref} position={[robot.x, robot.y, robot.z]}>
      <Suspense fallback={null}>
        <CharacterWithGun
          accentColor={isOvercharge ? '#ffea00' : robot.color}
          weaponType={robot.weapon === 'rocket' ? 'rocket' : 'plasma'}
          targetHeight={2.2}
          groundOffset={-1.2}
          gunLength={1.15}
          isMoving={isMoving}
          isJumping={robot.y > 1.4}
          isShooting={isShooting}
          isReloading={Boolean(robot.reloading)}
          isCrouching={Boolean(robot.crouching)}
          opacity={opacity}
          wireframe={Boolean(revealed && isStealth)}
        />
      </Suspense>
      {/* Shield Bubble or 3s Respawn Spawn Protection */}
      {(hasShield || robot.spawnProtected) && (
        <mesh>
          <sphereGeometry args={[1.4, 12, 12]} />
          <meshBasicMaterial color={robot.spawnProtected ? '#38bdf8' : '#00d4ff'} transparent opacity={robot.spawnProtected ? 0.35 : 0.28} wireframe />
        </mesh>
      )}
      {/* Username & Health Label (skip heavy Troika SDF outline on low quality) */}
      {quality !== 'low' ? (
        <Text position={[0, 1.72, 0]} fontSize={0.42} color={revealed ? '#ffea00' : '#ffffff'} anchorX="center" anchorY="middle" outlineWidth={0.04} outlineColor="#000">
          {`${robot.username} (${robot.hp})`}
        </Text>
      ) : (
        <mesh position={[0, 1.65, 0]}>
          <planeGeometry args={[1.2 * Math.max(0.05, (robot.hp || 0) / (robot.maxHp || 200)), 0.14]} />
          <meshBasicMaterial color={revealed ? '#ffea00' : '#22c55e'} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
});

function FirstPersonCamera({ myRobot, localLookRef, activeWeapon, aiming, isShooting }) {
  const { camera } = useThree();
  const gunRef = useRef();
  const recoilRef = useRef(0);
  const targetPosRef = useRef(new THREE.Vector3());

  useEffect(() => {
    if (isShooting) recoilRef.current = 0.12;
  }, [isShooting]);

  useEffect(() => {
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    camera.rotation.order = 'YXZ';
    return () => { camera.rotation.copy(euler); };
  }, [camera]);

  useFrame((state, delta) => {
    if (!myRobot) return;
    const eyeY = myRobot.y + (myRobot.crouching ? 0.3 : 0.7);
    targetPosRef.current.set(myRobot.x, eyeY, myRobot.z);
    camera.position.lerp(targetPosRef.current, 0.55);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = localLookRef.current.yaw;
    camera.rotation.x = localLookRef.current.pitch;

    // Smooth ADS FOV zoom
    const targetFov = aiming ? 52 : 75;
    if (Math.abs(camera.fov - targetFov) > 0.2) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, delta * 12);
      camera.updateProjectionMatrix();
    }

    // Position gun.glb viewmodel relative to camera
    if (gunRef.current) {
      const bob = Math.sin(state.clock.elapsedTime * 7) * 0.012;
      recoilRef.current = Math.max(0, recoilRef.current - delta * 0.75);
      gunRef.current.position.copy(camera.position);
      gunRef.current.quaternion.copy(camera.quaternion);
      gunRef.current.translateX(aiming ? 0.12 : 0.32);
      gunRef.current.translateY((aiming ? -0.18 : -0.24) + bob);
      gunRef.current.translateZ(-0.52 + recoilRef.current);
    }
  });

  const wCol = WEAPON_COLORS[activeWeapon] || '#00f0ff';

  return (
    <group ref={gunRef}>
      <Suspense fallback={null}>
        <FirstPersonGun
          weaponType={activeWeapon === 'rocket' ? 'rocket' : 'plasma'}
          isReloading={Boolean(myRobot?.reloading)}
          recoil={recoilRef.current}
          isShooting={isShooting}
        />
      </Suspense>
    </group>
  );
}

function TracerLine({ event }) {
  const { line, geo, mat } = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(event.ox, event.oy, event.oz),
      new THREE.Vector3(event.ex, event.ey, event.ez)
    ]);
    const m = new THREE.LineBasicMaterial({
      color: event.hit ? '#ffea00' : (WEAPON_COLORS[event.weapon] || '#00f0ff'),
      transparent: true,
      opacity: 0.9
    });
    return { line: new THREE.Line(g, m), geo: g, mat: m };
  }, [event]);

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat]);

  return <primitive object={line} />;
}

export default function RobotArenaScene({ gameState, myId, colors, localLookRef, tracers, aiming = false, quality = 'medium', mapId = DEFAULT_MAP_ID }) {
  const robots = gameState?.robots || [];
  const projectiles = gameState?.projectiles || [];
  const myRobot = robots.find(r => r.id === myId);
  const scanActive = myRobot?.activeSkills?.includes('scan');

  return (
    <>
      {mapId && <MapManager mapId={mapId} quality={quality} />}

      {robots.filter(r => r.id !== myId).map(r => (
        <RobotModel
          key={r.id}
          robot={r}
          revealed={Boolean(scanActive)}
          isShooting={tracers.some(t => t.shooterId === r.id)}
          quality={quality}
        />
      ))}

      {projectiles.map(p => (
        <mesh key={p.id} position={[p.x, p.y, p.z]}>
          <sphereGeometry args={[0.35, 10, 10]} />
          <meshBasicMaterial color="#ff6a00" />
        </mesh>
      ))}

      {tracers.map((t, idx) => (
        <TracerLine key={t.id || idx} event={t} />
      ))}

      {myRobot && myRobot.alive && (
        <FirstPersonCamera
          myRobot={myRobot}
          localLookRef={localLookRef}
          activeWeapon={myRobot.weapon}
          aiming={aiming}
          isShooting={tracers.some(t => t.shooterId === myId)}
        />
      )}
    </>
  );
}
