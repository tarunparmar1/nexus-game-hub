// ============================================================================
// PROFESSIONAL FUTURISTIC 3D FOOTBALL STADIUM (Rocket League Style)
// Supports 1v1, 2v2, 3v3, and 4v4 (8 simultaneous players) dynamically using
// the exact server-provided `arena` dimensions.
// Zero physics or gameplay modifications — purely modular visual arena.
// ============================================================================

import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { createStadiumTextures, disposeStadiumTextures } from './stadiumTextures';

// Lightweight static textured crowd planes (replaces 400+ animated 3D meshes & per-frame matrix updates)
function CrowdImagePlanes({ arena, crowdTex }) {
  const sideLen = arena.halfLength * 1.9;
  const endW = arena.halfWidth * 1.65;
  const standH = 14.5;

  return (
    <group>
      {/* Left & Right Sideline Crowd Banners */}
      {[-1, 1].map((side) => (
        <mesh
          key={`crowd_side_${side}`}
          position={[side * (arena.halfWidth + 11.2), 7.8, 0]}
          rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
        >
          <planeGeometry args={[sideLen, standH]} />
          <meshBasicMaterial map={crowdTex} side={THREE.FrontSide} />
        </mesh>
      ))}
      {/* Blue & Orange Endzone Crowd Banners */}
      {[-1, 1].map((zSide) => (
        <mesh
          key={`crowd_end_${zSide}`}
          position={[0, 7.6, zSide * (arena.halfLength + arena.goalDepth + 8.6)]}
          rotation={[0, zSide > 0 ? Math.PI : 0, 0]}
        >
          <planeGeometry args={[endW, 9.5]} />
          <meshBasicMaterial map={crowdTex} side={THREE.FrontSide} />
        </mesh>
      ))}
    </group>
  );
}

// Smooth Curved Corner Wall (matches Rocket League's iconic sweeping arena corners)
function CurvedCornerWall({ xSign, zSign, arena, radius, teamColor, glassTex, metalTex }) {
  const cx = xSign * (arena.halfWidth - radius);
  const cz = zSign * (arena.halfLength - radius);

  // Determine exact quarter-circle thetaStart for each quadrant
  let thetaStart = 0;
  if (xSign === 1 && zSign === 1) thetaStart = 0;
  if (xSign === 1 && zSign === -1) thetaStart = Math.PI / 2;
  if (xSign === -1 && zSign === -1) thetaStart = Math.PI;
  if (xSign === -1 && zSign === 1) thetaStart = (Math.PI * 3) / 2;

  const lowerH = 3.8;
  const upperH = arena.height - lowerH;

  return (
    <group position={[cx, 0, cz]}>
      {/* Lower solid metallic curved kickboard */}
      <mesh position={[0, lowerH / 2, 0]} receiveShadow>
        <cylinderGeometry args={[radius, radius, lowerH, 16, 1, true, thetaStart, Math.PI / 2]} />
        <meshStandardMaterial
          map={metalTex}
          color="#1e2533"
          metalness={0.78}
          roughness={0.32}
          side={THREE.BackSide}
        />
      </mesh>
      {/* Upper transparent hex-glass curved barrier */}
      <mesh position={[0, lowerH + upperH / 2, 0]}>
        <cylinderGeometry args={[radius, radius, upperH, 16, 1, true, thetaStart, Math.PI / 2]} />
        <meshStandardMaterial
          map={glassTex}
          color="#a5d8ff"
          transparent
          opacity={0.32}
          metalness={0.6}
          roughness={0.1}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      {/* Glowing lower & upper curved neon trim rings */}
      <mesh position={[0, 0.45, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius - 0.12, 0.18, 8, 20, Math.PI / 2]} />
        <meshBasicMaterial color={teamColor} />
      </mesh>
      <mesh position={[0, arena.height - 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius - 0.12, 0.16, 8, 20, Math.PI / 2]} />
        <meshBasicMaterial color={teamColor} />
      </mesh>
    </group>
  );
}

// Detailed Futuristic Football Goal Structure
function FuturisticGoal({ z, dir, color, arena, metalTex, quality = 'medium' }) {
  const depth = arena.goalDepth;
  const hw = arena.goalHalfWidth;
  const h = arena.goalHeight;

  return (
    <group position={[0, 0, z + dir * (depth / 2)]}>
      {/* Glowing Goal Floor Pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <planeGeometry args={[hw * 2, depth]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.85}
          transparent
          opacity={0.42}
        />
      </mesh>

      {/* Crisp White Goal Line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, -dir * (depth / 2)]}>
        <planeGeometry args={[hw * 2 + 0.8, 0.55]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Heavy Metallic Outer Goal Frame (Posts + Crossbar) */}
      <mesh position={[-hw, h / 2, -dir * (depth / 2)]} castShadow>
        <boxGeometry args={[0.85, h + 0.6, 0.85]} />
        <meshStandardMaterial map={metalTex} color="#cbd5e1" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh position={[hw, h / 2, -dir * (depth / 2)]} castShadow>
        <boxGeometry args={[0.85, h + 0.6, 0.85]} />
        <meshStandardMaterial map={metalTex} color="#cbd5e1" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh position={[0, h + 0.15, -dir * (depth / 2)]} castShadow>
        <boxGeometry args={[hw * 2 + 1.4, 0.85, 0.85]} />
        <meshStandardMaterial map={metalTex} color="#cbd5e1" metalness={0.88} roughness={0.2} />
      </mesh>

      {/* Bright Neon Inner Frame Trim */}
      <mesh position={[-hw + 0.45, h / 2, -dir * (depth / 2)]}>
        <boxGeometry args={[0.16, h, 0.25]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} />
      </mesh>
      <mesh position={[hw - 0.45, h / 2, -dir * (depth / 2)]}>
        <boxGeometry args={[0.16, h, 0.25]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} />
      </mesh>
      <mesh position={[0, h - 0.25, -dir * (depth / 2)]}>
        <boxGeometry args={[hw * 2 - 0.6, 0.18, 0.25]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.4} />
      </mesh>

      {/* Goal Interior Armored Backing & Energy Net */}
      <mesh position={[0, h / 2, dir * (depth / 2)]}>
        <boxGeometry args={[hw * 2, h, 0.35]} />
        <meshStandardMaterial
          color="#0a0f1c"
          emissive={color}
          emissiveIntensity={0.22}
          metalness={0.8}
          roughness={0.3}
        />
      </mesh>
      <mesh position={[0, h / 2, dir * (depth / 2) - dir * 0.24]}>
        <planeGeometry args={[hw * 2 - 0.4, h - 0.3]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.62} />
      </mesh>

      {/* Side & Roof Translucent Goal Panels */}
      <mesh position={[-hw, h / 2, 0]}>
        <boxGeometry args={[0.3, h, depth]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          transparent
          opacity={0.26}
        />
      </mesh>
      <mesh position={[hw, h / 2, 0]}>
        <boxGeometry args={[0.3, h, depth]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          transparent
          opacity={0.26}
        />
      </mesh>
      <mesh position={[0, h, 0]}>
        <boxGeometry args={[hw * 2, 0.32, depth]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.45}
          transparent
          opacity={0.25}
        />
      </mesh>

      {/* Goal Interior Spotlight (high quality only to keep mobile GPU fast) */}
      {quality === 'high' && (
        <pointLight
          position={[0, h * 0.72, 0]}
          color={color}
          intensity={1.6}
          distance={22}
        />
      )}
    </group>
  );
}

// Angled Spectator Stand Tier (strictly outside arena bounds)
function SpectatorStands({ arena, blueColor, orangeColor, metalTex }) {
  const standLen = arena.halfLength * 1.92;
  const rows = 5;

  return (
    <group>
      {/* Side Stands */}
      {[-1, 1].map((side) => (
        <group key={`stand_${side}`}>
          {Array.from({ length: rows }).map((_, r) => (
            <mesh
              key={r}
              position={[
                side * (arena.halfWidth + 5.6 + r * 3.4),
                1.5 + r * 1.28,
                0
              ]}
            >
              <boxGeometry args={[3.4, 2.8 + r * 2.55, standLen]} />
              <meshLambertMaterial
                map={metalTex}
                color={r % 2 === 0 ? '#151a26' : '#1b2231'}
              />
            </mesh>
          ))}
          {/* Outer Stadium Concrete Wall Backing */}
          <mesh position={[side * (arena.halfWidth + 23.5), arena.height * 0.55, 0]}>
            <boxGeometry args={[1.8, arena.height * 1.15, standLen + 14]} />
            <meshLambertMaterial map={metalTex} color="#0f1420" />
          </mesh>
        </group>
      ))}

      {/* Endzone Stands behind both Goals */}
      {[-1, 1].map((zSide) => {
        const endW = arena.halfWidth * 1.72;
        const col = zSide < 0 ? blueColor : orangeColor;
        return (
          <group key={`endstand_${zSide}`}>
            {[0, 1, 2].map((r) => (
              <mesh
                key={r}
                position={[
                  0,
                  2.4 + r * 1.35,
                  zSide * (arena.halfLength + arena.goalDepth + 5.5 + r * 3.2)
                ]}
              >
                <boxGeometry args={[endW, 4.4 + r * 2.6, 3.2]} />
                <meshStandardMaterial
                  map={metalTex}
                  color={r === 1 ? '#1c2434' : '#141925'}
                  roughness={0.78}
                  metalness={0.35}
                />
              </mesh>
            ))}
            {/* Team-colored accent fascia strip on endzone stand */}
            <mesh
              position={[
                0,
                4.2,
                zSide * (arena.halfLength + arena.goalDepth + 3.6)
              ]}
            >
              <boxGeometry args={[endW, 0.38, 0.25]} />
              <meshBasicMaterial color={col} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// Overhead Curved Stadium Roof Arch Truss & Floodlight Banks
function StadiumRoofStructure({ arena, blueColor, orangeColor, metalTex }) {
  const archZs = useMemo(
    () => [
      -arena.halfLength * 0.8,
      -arena.halfLength * 0.4,
      0,
      arena.halfLength * 0.4,
      arena.halfLength * 0.8
    ],
    [arena.halfLength]
  );

  return (
    <group>
      {archZs.map((z, i) => {
        const accent = z < 0 ? blueColor : z > 0 ? orangeColor : '#e2e8f0';
        return (
          <group key={`arch_${i}`} position={[0, 0, z]}>
            {/* Left & Right Angled Roof Support Columns */}
            {[-1, 1].map((side) => (
              <group key={side}>
                <mesh
                  position={[side * (arena.halfWidth + 20), arena.height * 0.65, 0]}
                  rotation={[0, 0, side * 0.12]}
                >
                  <boxGeometry args={[2.2, arena.height * 1.4, 2.2]} />
                  <meshStandardMaterial map={metalTex} color="#1f2735" metalness={0.8} roughness={0.28} />
                </mesh>
                {/* Floodlight Bank aimed at field */}
                <mesh
                  position={[side * (arena.halfWidth + 3.8), arena.height + 2.6, 0]}
                  rotation={[0, 0, side * 0.45]}
                >
                  <boxGeometry args={[1.4, 1.8, 5.2]} />
                  <meshStandardMaterial
                    color="#f8fafc"
                    emissive="#e0f2fe"
                    emissiveIntensity={2.2}
                  />
                </mesh>
                {/* Subtle neon rib accent */}
                <mesh
                  position={[side * (arena.halfWidth + 18.8), arena.height * 0.65, 0]}
                  rotation={[0, 0, side * 0.12]}
                >
                  <boxGeometry args={[0.28, arena.height * 1.28, 0.35]} />
                  <meshBasicMaterial color={accent} />
                </mesh>
              </group>
            ))}
            {/* Overhead Horizontal Cross-Truss Beam */}
            <mesh position={[0, arena.height + 4.2, 0]}>
              <boxGeometry args={[arena.halfWidth * 2 + 38, 1.6, 1.8]} />
              <meshStandardMaterial map={metalTex} color="#181f2c" metalness={0.82} roughness={0.25} />
            </mesh>
            {/* Glowing truss underside strip */}
            <mesh position={[0, arena.height + 3.3, 0]}>
              <boxGeometry args={[arena.halfWidth * 2 + 8, 0.22, 0.42]} />
              <meshBasicMaterial color={accent} />
            </mesh>
          </group>
        );
      })}

      {/* Outer Ring Canopy Beam */}
      {[-1, 1].map((side) => (
        <mesh
          key={`ring_${side}`}
          position={[side * (arena.halfWidth + 19), arena.height + 3.2, 0]}
        >
          <boxGeometry args={[6.5, 1.2, arena.halfLength * 2 + 28]} />
          <meshStandardMaterial map={metalTex} color="#121824" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function ProFootballStadium({ colors, scoreBlue = 0, scoreOrange = 0, arena, quality = 'medium' }) {
  const fieldW = arena.halfWidth * 2;
  const fieldL = arena.halfLength * 2;
  const lowerWallH = 3.8;
  const upperWallH = Math.max(4, arena.height - lowerWallH);
  const cornerR = Math.min(11, arena.halfWidth * 0.26);
  const sideStraightL = Math.max(10, fieldL - cornerR * 2);

  const blueCol = colors.teamBlue.primary;
  const orangeCol = colors.teamOrange.primary;

  const textures = useMemo(
    () => createStadiumTextures(colors.floor, blueCol, orangeCol),
    [colors.floor, blueCol, orangeCol]
  );

  // Subtle scrolling LED advertisement ribbon board (paused on low quality)
  useFrame((_, delta) => {
    if (quality !== 'low' && textures.ledBoard) {
      textures.ledBoard.offset.x = (textures.ledBoard.offset.x + delta * 0.05) % 1;
    }
  });

  useEffect(() => {
    return () => {
      disposeStadiumTextures(textures);
    };
  }, [textures]);

  return (
    <group name="pro_football_stadium">
      {/* ================================================================ */}
      {/* 1. PLAYING FIELD & DETAILED MARKINGS                             */}
      {/* ================================================================ */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[fieldW, fieldL]} />
        <meshStandardMaterial map={textures.turf} roughness={0.62} metalness={0.18} />
      </mesh>

      {/* Outer Stadium Concrete Apron (under stands) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 0]} receiveShadow>
        <planeGeometry args={[fieldW + 90, fieldL + 90]} />
        <meshStandardMaterial color="#0b0f18" roughness={0.92} metalness={0.1} />
      </mesh>

      {/* White Touchlines (Perimeter Field Markings) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-arena.halfWidth + 0.65, 0.03, 0]}>
        <planeGeometry args={[0.55, fieldL - 1.2]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[arena.halfWidth - 0.65, 0.03, 0]}>
        <planeGeometry args={[0.55, fieldL - 1.2]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
      </mesh>

      {/* Halfway Line & Center Circle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]}>
        <planeGeometry args={[fieldW - 1.2, 0.65]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.038, 0]}>
        <ringGeometry args={[9.4, 10.1, 64]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.038, 0]}>
        <ringGeometry args={[1.6, 2.2, 32]} />
        <meshBasicMaterial color={colors.wallGrid} transparent opacity={0.8} />
      </mesh>
      {/* Center kickoff spot */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <circleGeometry args={[0.85, 24]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Team Half Subtle Tint & Penalty / Goal Area Markings */}
      {[-1, 1].map((sign) => {
        const col = sign < 0 ? blueCol : orangeCol;
        const penW = arena.goalHalfWidth * 2 + 16;
        const penD = 18;
        const penZ = sign * (arena.halfLength - penD / 2);
        const sixW = arena.goalHalfWidth * 2 + 6;
        const sixD = 7.5;
        const sixZ = sign * (arena.halfLength - sixD / 2);

        return (
          <group key={`half_${sign}`}>
            {/* Subtle team-colored endzone glow */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, sign * (arena.halfLength - 10)]}>
              <planeGeometry args={[fieldW - 2, 20]} />
              <meshBasicMaterial color={col} transparent opacity={0.08} />
            </mesh>
            {/* Penalty box outline */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.032, sign * (arena.halfLength - penD)]}>
              <planeGeometry args={[penW, 0.5]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.82} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-penW / 2, 0.032, penZ]}>
              <planeGeometry args={[0.5, penD]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.82} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[penW / 2, 0.032, penZ]}>
              <planeGeometry args={[0.5, penD]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={0.82} />
            </mesh>
            {/* Inner 6-yard goal area box */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.034, sign * (arena.halfLength - sixD)]}>
              <planeGeometry args={[sixW, 0.4]} />
              <meshBasicMaterial color={col} transparent opacity={0.85} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-sixW / 2, 0.034, sixZ]}>
              <planeGeometry args={[0.4, sixD]} />
              <meshBasicMaterial color={col} transparent opacity={0.85} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[sixW / 2, 0.034, sixZ]}>
              <planeGeometry args={[0.4, sixD]} />
              <meshBasicMaterial color={col} transparent opacity={0.85} />
            </mesh>
            {/* Kickoff lane subtle team stripes (3v3 / 4v4 formation cues) */}
            {[-arena.halfWidth * 0.45, 0, arena.halfWidth * 0.45].map((kx, ki) => (
              <mesh
                key={ki}
                rotation={[-Math.PI / 2, 0, 0]}
                position={[kx, 0.035, sign * (arena.halfLength * 0.56)]}
              >
                <ringGeometry args={[1.3, 1.65, 24]} />
                <meshBasicMaterial color={col} transparent opacity={0.45} />
              </mesh>
            ))}
          </group>
        );
      })}

      {/* ================================================================ */}
      {/* 2. ENCLOSED SIDE WALLS, GLASS BARRIERS & LED AD BOARDS           */}
      {/* ================================================================ */}
      {[-1, 1].map((xSign) => (
        <group key={`side_${xSign}`}>
          {/* Lower armored metallic kickboard */}
          <mesh position={[xSign * arena.halfWidth, lowerWallH / 2, 0]} receiveShadow>
            <boxGeometry args={[0.7, lowerWallH, sideStraightL]} />
            <meshStandardMaterial map={textures.metalPanel} color="#1e2533" metalness={0.78} roughness={0.32} />
          </mesh>
          {/* Upper transparent protective hex-glass barrier */}
          <mesh position={[xSign * arena.halfWidth, lowerWallH + upperWallH / 2, 0]}>
            <boxGeometry args={[0.45, upperWallH, sideStraightL]} />
            <meshStandardMaterial
              map={textures.hexGlass}
              color="#a5d8ff"
              transparent
              opacity={0.34}
              metalness={0.55}
              roughness={0.12}
              depthWrite={false}
            />
          </mesh>
          {/* Scrolling LED Advertisement Ribbon Board (just outside glass) */}
          <mesh
            position={[xSign * (arena.halfWidth + 0.52), lowerWallH + 0.9, 0]}
            rotation={[0, xSign > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <planeGeometry args={[sideStraightL, 1.9]} />
            <meshBasicMaterial map={textures.ledBoard} side={THREE.DoubleSide} />
          </mesh>
          {/* Split Blue / Orange Neon Boundary Strips */}
          <mesh position={[xSign * (arena.halfWidth - 0.36), 0.42, -sideStraightL / 4]}>
            <boxGeometry args={[0.24, 0.72, sideStraightL / 2]} />
            <meshBasicMaterial color={blueCol} />
          </mesh>
          <mesh position={[xSign * (arena.halfWidth - 0.36), 0.42, sideStraightL / 4]}>
            <boxGeometry args={[0.24, 0.72, sideStraightL / 2]} />
            <meshBasicMaterial color={orangeCol} />
          </mesh>
          <mesh position={[xSign * (arena.halfWidth - 0.36), arena.height - 0.28, -sideStraightL / 4]}>
            <boxGeometry args={[0.24, 0.42, sideStraightL / 2]} />
            <meshBasicMaterial color={blueCol} />
          </mesh>
          <mesh position={[xSign * (arena.halfWidth - 0.36), arena.height - 0.28, sideStraightL / 4]}>
            <boxGeometry args={[0.24, 0.42, sideStraightL / 2]} />
            <meshBasicMaterial color={orangeCol} />
          </mesh>
        </group>
      ))}

      {/* 4 Smooth Curved Corner Walls */}
      <CurvedCornerWall xSign={-1} zSign={-1} arena={arena} radius={cornerR} teamColor={blueCol} glassTex={textures.hexGlass} metalTex={textures.metalPanel} />
      <CurvedCornerWall xSign={1} zSign={-1} arena={arena} radius={cornerR} teamColor={blueCol} glassTex={textures.hexGlass} metalTex={textures.metalPanel} />
      <CurvedCornerWall xSign={-1} zSign={1} arena={arena} radius={cornerR} teamColor={orangeCol} glassTex={textures.hexGlass} metalTex={textures.metalPanel} />
      <CurvedCornerWall xSign={1} zSign={1} arena={arena} radius={cornerR} teamColor={orangeCol} glassTex={textures.hexGlass} metalTex={textures.metalPanel} />

      {/* ================================================================ */}
      {/* 3. BACK WALLS AROUND GOAL OPENINGS                               */}
      {/* ================================================================ */}
      {[-1, 1].map((zSign) => {
        const zPos = zSign * arena.halfLength;
        const sideW = Math.max(1, arena.halfWidth - arena.goalHalfWidth - cornerR * 0.4);
        const col = zSign < 0 ? blueCol : orangeCol;
        return (
          <group key={`back_${zSign}`}>
            {/* Left & Right Glass Wall Segments */}
            {[-1, 1].map((sx) => (
              <group key={sx} position={[sx * (arena.goalHalfWidth + sideW / 2), 0, zPos]}>
                <mesh position={[0, lowerWallH / 2, 0]}>
                  <boxGeometry args={[sideW, lowerWallH, 0.65]} />
                  <meshStandardMaterial map={textures.metalPanel} color="#1e2533" metalness={0.78} roughness={0.32} />
                </mesh>
                <mesh position={[0, lowerWallH + upperWallH / 2, 0]}>
                  <boxGeometry args={[sideW, upperWallH, 0.45]} />
                  <meshStandardMaterial
                    map={textures.hexGlass}
                    color="#a5d8ff"
                    transparent
                    opacity={0.32}
                    depthWrite={false}
                  />
                </mesh>
              </group>
            ))}
            {/* Transparent Wall Above Goal Opening */}
            <mesh position={[0, arena.goalHeight + (arena.height - arena.goalHeight) / 2, zPos]}>
              <boxGeometry args={[arena.goalHalfWidth * 2, arena.height - arena.goalHeight, 0.45]} />
              <meshStandardMaterial
                map={textures.hexGlass}
                color="#a5d8ff"
                transparent
                opacity={0.28}
                depthWrite={false}
              />
            </mesh>
            {/* Glowing Crossbar Accent Beam */}
            <mesh position={[0, arena.goalHeight + 0.55, zPos - zSign * 0.2]}>
              <boxGeometry args={[arena.goalHalfWidth * 2 + 1.4, 0.35, 0.35]} />
              <meshBasicMaterial color={col} />
            </mesh>
          </group>
        );
      })}

      {/* ================================================================ */}
      {/* 4. TWO FUTURISTIC GOALS (BLUE & ORANGE)                          */}
      {/* ================================================================ */}
      <FuturisticGoal z={-arena.halfLength} dir={-1} color={blueCol} arena={arena} metalTex={textures.metalPanel} quality={quality} />
      <FuturisticGoal z={arena.halfLength} dir={1} color={orangeCol} arena={arena} metalTex={textures.metalPanel} quality={quality} />

      {/* ================================================================ */}
      {/* 5. SPECTATOR STANDS, CROWD, ROOF TRUSSES & SCOREBOARD            */}
      {/* ================================================================ */}
      <SpectatorStands arena={arena} blueColor={blueCol} orangeColor={orangeCol} metalTex={textures.metalPanel} />
      <CrowdImagePlanes arena={arena} crowdTex={textures.crowdTex} />
      {quality !== 'low' && (
        <StadiumRoofStructure arena={arena} blueColor={blueCol} orangeColor={orangeCol} metalTex={textures.metalPanel} />
      )}

      {/* Suspended 4-Sided Overhead Jumbotron Scoreboard */}
      <group position={[0, arena.height + 0.2, 0]}>
        <mesh>
          <boxGeometry args={[17, 4.4, 3.2]} />
          <meshStandardMaterial map={textures.metalPanel} color="#0b1020" metalness={0.88} roughness={0.2} />
        </mesh>
        {/* Top & bottom neon rims */}
        <mesh position={[0, 2.3, 0]}>
          <boxGeometry args={[17.4, 0.22, 3.5]} />
          <meshBasicMaterial color={blueCol} />
        </mesh>
        <mesh position={[0, -2.3, 0]}>
          <boxGeometry args={[17.4, 0.22, 3.5]} />
          <meshBasicMaterial color={orangeCol} />
        </mesh>
        {/* Live Blue vs Orange Scores (both faces) */}
        {[1, -1].map((face) => (
          <group key={face} position={[0, 0, face * 1.66]} rotation={[0, face === 1 ? 0 : Math.PI, 0]}>
            <Text position={[-4.6, 0.1, 0]} fontSize={2.1} color={blueCol} anchorX="center" anchorY="middle">
              {String(scoreBlue)}
            </Text>
            <Text position={[-4.6, -1.45, 0]} fontSize={0.55} color="#cbd5e1" anchorX="center" anchorY="middle">
              BLUE
            </Text>
            <Text position={[0, 0.1, 0]} fontSize={1.1} color="#ffffff" anchorX="center" anchorY="middle">
              VS
            </Text>
            <Text position={[4.6, 0.1, 0]} fontSize={2.1} color={orangeCol} anchorX="center" anchorY="middle">
              {String(scoreOrange)}
            </Text>
            <Text position={[4.6, -1.45, 0]} fontSize={0.55} color="#cbd5e1" anchorX="center" anchorY="middle">
              ORANGE
            </Text>
          </group>
        ))}
      </group>
    </group>
  );
}

export default React.memo(ProFootballStadium);
