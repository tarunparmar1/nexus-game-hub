import React, { Suspense, useEffect, useRef, useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeContext';
import { getDynamic3DTheme } from '../../theme/themes';
import { sound } from '../../utils/audio';
import RobotArenaScene from './RobotArenaScene';
import { DEFAULT_MAP_ID, getMapById } from './maps/mapConfig';
import MapSelectionScreen from './components/MapSelectionScreen';
import MapLoadingScreen from './components/MapLoadingScreen';
import VirtualJoystick from '../../components/mobile-controls/VirtualJoystick';
import TouchActionButton from '../../components/mobile-controls/TouchActionButton';
import OrientationHint from '../../components/mobile-controls/OrientationHint';
import { LogOut, Crosshair } from 'lucide-react';

const WEAPONS = [
  { id: 'plasma', name: 'Gun', key: '1', icon: '🔫' },
  { id: 'rocket', name: 'Rocket', key: '2', icon: '🚀' }
];

const SKILLS = [
  { id: 'dash', label: 'Dash', key: 'Q', icon: '💨', color: '#00f0ff' },
  { id: 'shield', label: 'Shield', key: 'E', icon: '🛡️', color: '#00ff88' },
  { id: 'overcharge', label: 'Over', key: 'F', icon: '⚡', color: '#ffea00' },
  { id: 'stealth', label: 'Stealth', key: 'V', icon: '👻', color: '#a855f7' },
  { id: 'emp', label: 'EMP', key: 'X', icon: '🌀', color: '#3b82f6' },
  { id: 'scan', label: 'Scan', key: 'G', icon: '📡', color: '#ff3366' }
];

function formatClock(sec = 0) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function RobotArenaView() {
  const { socket, currentRoom, gameState, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { themeId } = useTheme();
  const colors = getDynamic3DTheme('robot_arena', themeId);
  const [selectedMapId, setSelectedMapId] = useState(DEFAULT_MAP_ID);
  const [activeMapId, setActiveMapId] = useState(null);
  const [showMapSelect, setShowMapSelect] = useState(true);
  const [hasDeployed, setHasDeployed] = useState(false);
  const [isLoadingMap, setIsLoadingMap] = useState(false);
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadStatus, setLoadStatus] = useState('');
  const loadTimerRef = useRef(null);
  const activeArenaObj = getMapById(activeMapId || selectedMapId);

  const loadSelectedMap = useCallback((targetMapId) => {
    const mapCfg = getMapById(targetMapId);
    if (loadTimerRef.current) clearInterval(loadTimerRef.current);
    // Unload previous map cleanly first
    setActiveMapId(null);
    setShowMapSelect(false);
    setIsLoadingMap(true);
    setLoadProgress(10);
    setLoadStatus('Unloading previous map resources...');
    document.exitPointerLock?.();

    const steps = mapCfg.loadingSteps || [
      'Loading terrain & architecture...',
      'Generating environment textures...',
      'Syncing collision boundaries...',
      'Spawning player...'
    ];
    let step = 0;
    loadTimerRef.current = setInterval(() => {
      step++;
      const pct = Math.min(100, step * 25);
      setLoadProgress(pct);
      setLoadStatus(steps[Math.min(step - 1, steps.length - 1)]);
      // Mount the newly selected map halfway through loading
      if (step === 2) {
        setActiveMapId(mapCfg.id);
      }
      if (step >= 4) {
        clearInterval(loadTimerRef.current);
        loadTimerRef.current = null;
        setTimeout(() => {
          setIsLoadingMap(false);
          setHasDeployed(true);
        }, 180);
      }
    }, 260);
  }, []);

  useEffect(() => {
    return () => {
      if (loadTimerRef.current) clearInterval(loadTimerRef.current);
    };
  }, []);

  const handleOpenMapSelect = () => {
    sound.click();
    document.exitPointerLock?.();
    setShowMapSelect(true);
  };

  const containerRef = useRef(null);
  const localLookRef = useRef({ yaw: 0, pitch: 0 });
  const lookInitialized = useRef(false);
  const touchLookId = useRef(null);
  const touchLastPos = useRef({ x: 0, y: 0 });
  const lastMouseRef = useRef(null);
  const lastAimTimeRef = useRef(0);

  const [pointerLocked, setPointerLocked] = useState(false);
  const [sensitivity, setSensitivity] = useState(1.0);
  const [aiming, setAiming] = useState(false);
  const [sprintOn, setSprintOn] = useState(false);
  const [crouchOn, setCrouchOn] = useState(false);
  const fireDragRef = useRef({ id: null, x: 0, y: 0 });
  const [quality, setQuality] = useState(() => {
    try {
      const mobile = window.innerWidth < 900 || window.matchMedia?.('(pointer: coarse)')?.matches;
      if (mobile) return 'low';
      const cores = navigator.hardwareConcurrency || 4;
      return cores >= 8 ? 'high' : 'medium';
    } catch {
      return 'low';
    }
  });
  const [hitMarker, setHitMarker] = useState(false);
  const [tracers, setTracers] = useState([]);
  const [damageFlash, setDamageFlash] = useState(false);

  const tracerTimerRef = useRef(null);
  const inputRef = useRef({
    forward: false, backward: false, left: false, right: false,
    jump: false, sprint: false, crouch: false, firing: false,
    moveX: 0, moveZ: 0
  });

  const myRobot = gameState?.robots?.find(r => r.id === user?.id);

  // Initialize look yaw/pitch from server spawn orientation once
  useEffect(() => {
    if (myRobot && !lookInitialized.current) {
      localLookRef.current.yaw = myRobot.yaw || 0;
      localLookRef.current.pitch = myRobot.pitch || 0;
      lookInitialized.current = true;
    }
  }, [myRobot]);

  // Process transient shot/damage events for tracers & hit flash
  useEffect(() => {
    if (!gameState?.events?.length) return;
    const newShots = gameState.events
      .filter(e => e.type === 'shot')
      .map(e => ({ ...e, id: `${e.ts}_${Math.random()}` }));
    if (newShots.length) {
      setTracers(prev => [...prev.slice(-8), ...newShots]);
      if (newShots.some(s => s.shooterId === user?.id)) sound.gunFire();
      if (tracerTimerRef.current) clearTimeout(tracerTimerRef.current);
      tracerTimerRef.current = setTimeout(() => setTracers([]), 100);
    }
    if (gameState.events.some(e => e.type === 'damage' && e.attackerId === user?.id)) {
      setHitMarker(true);
      sound.hit();
      setTimeout(() => setHitMarker(false), 160);
    }
    if (gameState.events.some(e => e.type === 'explosion')) {
      sound.rocketBlast();
    }
    if (gameState.events.some(e => e.type === 'damage' && e.victimId === user?.id)) {
      setDamageFlash(true);
      setTimeout(() => setDamageFlash(false), 180);
    }
  }, [gameState?.events, user?.id]);

  const emitInput = useCallback(() => {
    if (!socket || !currentRoom?.code) return;
    socket.emit('ra_input', {
      code: currentRoom.code,
      input: {
        ...inputRef.current,
        yaw: localLookRef.current.yaw,
        pitch: localLookRef.current.pitch
      }
    });
  }, [socket, currentRoom?.code]);

  const switchWeapon = useCallback((weaponId) => {
    if (!socket || !currentRoom?.code) return;
    socket.emit('ra_weapon', { code: currentRoom.code, weaponId });
  }, [socket, currentRoom?.code]);

  const triggerReload = useCallback(() => {
    if (!socket || !currentRoom?.code) return;
    sound.gunReload();
    socket.emit('ra_reload', { code: currentRoom.code });
  }, [socket, currentRoom?.code]);

  const triggerSkill = useCallback((skill) => {
    if (!socket || !currentRoom?.code) return;
    socket.emit('ra_skill', { code: currentRoom.code, skill });
  }, [socket, currentRoom?.code]);

  const cycleWeapon = useCallback(() => {
    const idx = WEAPONS.findIndex(w => w.id === (myRobot?.weapon || 'plasma'));
    const next = WEAPONS[(idx + 1) % WEAPONS.length];
    switchWeapon(next.id);
  }, [myRobot?.weapon, switchWeapon]);

  // Pointer Lock + Mouse + Keyboard (works both locked and unlocked!)
  useEffect(() => {
    const onLockChange = () => {
      setPointerLocked(document.pointerLockElement === containerRef.current);
      lastMouseRef.current = null;
    };
    const onMouseMove = (e) => {
      const sens = 0.0024 * sensitivity;
      if (document.pointerLockElement === containerRef.current) {
        localLookRef.current.yaw -= e.movementX * sens;
        localLookRef.current.pitch = Math.max(-1.25, Math.min(1.25, localLookRef.current.pitch - e.movementY * sens));
        lastAimTimeRef.current = Date.now();
        return;
      }
      // Unlocked desktop mouse look: crosshair & camera follow mouse movement on canvas
      if (containerRef.current && containerRef.current.contains(e.target)) {
        if (lastMouseRef.current) {
          const dx = e.clientX - lastMouseRef.current.x;
          const dy = e.clientY - lastMouseRef.current.y;
          localLookRef.current.yaw -= dx * sens * 1.15;
          localLookRef.current.pitch = Math.max(-1.25, Math.min(1.25, localLookRef.current.pitch - dy * sens * 1.15));
          lastAimTimeRef.current = Date.now();
        }
        lastMouseRef.current = { x: e.clientX, y: e.clientY };
      } else {
        lastMouseRef.current = null;
      }
    };
    const onMouseDown = (e) => {
      if (e.button === 2) {
        setAiming(true);
        return;
      }
      if (e.button !== 0) return;
      if (containerRef.current && containerRef.current.contains(e.target)) {
        // Ignore clicks on HUD buttons or while map selection/loading screen is open
        if (showMapSelect || isLoadingMap) return;
        if (e.target.closest('button')) return;
        inputRef.current.firing = true;
        if (document.pointerLockElement !== containerRef.current) {
          containerRef.current.requestPointerLock?.();
        }
      }
    };
    const onMouseUp = (e) => {
      if (e.button === 2) setAiming(false);
      else inputRef.current.firing = false;
    };
    const onContextMenu = (e) => e.preventDefault();
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === ' ') e.preventDefault();
      if (k === 'w') inputRef.current.forward = true;
      if (k === 's') inputRef.current.backward = true;
      if (k === 'a') inputRef.current.left = true;
      if (k === 'd') inputRef.current.right = true;
      if (k === ' ') inputRef.current.jump = true;
      if (k === 'shift') inputRef.current.sprint = true;
      if (k === 'c' || k === 'control') inputRef.current.crouch = true;
      if (k === 'r') triggerReload();
      if (k === '1') switchWeapon('plasma');
      if (k === '2') switchWeapon('rocket');
      if (k === 'q') triggerSkill('dash');
      if (k === 'e') triggerSkill('shield');
      if (k === 'f') triggerSkill('overcharge');
      if (k === 'v') triggerSkill('stealth');
      if (k === 'x') triggerSkill('emp');
      if (k === 'g') triggerSkill('scan');
    };
    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w') inputRef.current.forward = false;
      if (k === 's') inputRef.current.backward = false;
      if (k === 'a') inputRef.current.left = false;
      if (k === 'd') inputRef.current.right = false;
      if (k === ' ') inputRef.current.jump = false;
      if (k === 'shift') inputRef.current.sprint = false;
      if (k === 'c' || k === 'control') inputRef.current.crouch = false;
    };

    document.addEventListener('pointerlockchange', onLockChange);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    const interval = setInterval(() => {
      // If moving left/right on keyboard/joystick without recent mouse/touch look, turn facing direction smoothly
      const idleLook = Date.now() - lastAimTimeRef.current > 900;
      if (idleLook) {
        const turnDir = (inputRef.current.left ? 1 : 0) - (inputRef.current.right ? 1 : 0) - (Math.abs(inputRef.current.moveX) > 0.25 ? inputRef.current.moveX : 0);
        if (turnDir !== 0) {
          localLookRef.current.yaw += turnDir * 0.055;
        }
      }
      emitInput();
  }, 50); // 20 Hz input poll (smoother & lighter on mobile CPU)
  return () => {
    document.removeEventListener('pointerlockchange', onLockChange);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('contextmenu', onContextMenu);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    clearInterval(interval);
  };
}, [emitInput, sensitivity, switchWeapon, triggerReload, triggerSkill, showMapSelect, isLoadingMap]);

// Mobile Touch Look on any screen area (joystick & buttons stopPropagation)
const [isTouchDevice, setIsTouchDevice] = useState(false);

useEffect(() => {
  const checkTouch = () => {
    setIsTouchDevice(
      navigator.maxTouchPoints > 0
    );
  };

  checkTouch();

  window.addEventListener('resize', checkTouch);

  return () => {
    window.removeEventListener('resize', checkTouch);
  };
}, []);
const handleTouchLookStart = (e) => {
  // Use the right-side screen area exclusively for smooth camera & aiming
  for (const t of e.changedTouches) {
    if (t.clientX < window.innerWidth * 0.42) continue;
    if (t.target?.closest?.('button')) continue;
    if (touchLookId.current === null) {
      touchLookId.current = t.identifier;
      touchLastPos.current = { x: t.clientX, y: t.clientY };
      lastAimTimeRef.current = Date.now();
      break;
    }
  }
};
const handleTouchLookMove = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId.current) {
      const dx = t.clientX - touchLastPos.current.x;
      const dy = t.clientY - touchLastPos.current.y;
      touchLastPos.current = { x: t.clientX, y: t.clientY };
      const sens = 0.006 * sensitivity;
      localLookRef.current.yaw -= dx * sens;
      localLookRef.current.pitch = Math.max(-1.25, Math.min(1.25, localLookRef.current.pitch - dy * sens));
      lastAimTimeRef.current = Date.now();
      break;
    }
  }
};
const handleTouchLookEnd = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === touchLookId.current) {
      touchLookId.current = null;
      break;
    }
  }
};

const leaderboard = gameState?.leaderboard || [];
const killFeed = gameState?.killFeed || [];
const kd = myRobot ? (myRobot.deaths > 0 ? (myRobot.kills / myRobot.deaths).toFixed(2) : myRobot.kills) : '0.00';

return (
  <div
    ref={containerRef}
    onTouchStart={handleTouchLookStart}
    onTouchMove={handleTouchLookMove}
    onTouchEnd={handleTouchLookEnd}
    className="game-stage-fullscreen relative w-full h-[100dvh] min-h-[280px] overflow-hidden select-none touch-none bg-black"
  >
    <OrientationHint />

    {/* 3D Canvas */}
    <Canvas
      shadows={quality !== 'low'}
      dpr={quality === 'low' ? 1 : (quality === 'high' ? [1, 1.5] : 1)}
      gl={{ antialias: quality === 'high', powerPreference: 'high-performance' }}
      camera={{ fov: 75, near: 0.1, far: 180 }}
    >
      <Suspense fallback={null}>
        <RobotArenaScene
          gameState={gameState}
          myId={user?.id}
          colors={colors}
          localLookRef={localLookRef}
          tracers={tracers}
          aiming={aiming}
          quality={quality}
          mapId={activeMapId}
        />
      </Suspense>
    </Canvas>

    {/* Map Selection Screen (Shown Before Starting Match & When Switching Maps) */}
    {showMapSelect && (
      <MapSelectionScreen
        selectedMapId={selectedMapId}
        onSelectMap={(id) => {
          setSelectedMapId(id);
          sound.click();
        }}
        onPlay={() => {
          sound.click();
          loadSelectedMap(selectedMapId);
        }}
        onClose={() => setShowMapSelect(false)}
        isInMatch={hasDeployed}
      />
    )}

    {/* Map Loading Screen */}
    {isLoadingMap && (
      <MapLoadingScreen
        mapId={selectedMapId}
        progress={loadProgress}
        statusText={loadStatus}
      />
    )}

    {/* 3s Respawn Protection Banner */}
    {myRobot?.alive && myRobot.spawnProtected && (
      <div className="absolute top-16 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-cyan-500/20 border border-cyan-400/70 text-cyan-200 text-xs font-black uppercase tracking-wider backdrop-blur-sm animate-pulse pointer-events-none">
        🛡️ Spawn Protected ({Math.ceil(myRobot.spawnProtectLeft || 1)}s)
      </div>
    )}

    {/* Low-Health Warning Pulse */}
    {myRobot?.alive && myRobot.hp <= (myRobot.maxHp || 200) * 0.25 && (
      <div className="absolute inset-0 z-10 pointer-events-none border-[6px] border-rose-600/60 animate-pulse" />
    )}

    {/* Damage Vignette */}
    {damageFlash && (
      <div className="absolute inset-0 z-10 pointer-events-none border-[10px] border-rose-500/70 shadow-[inset_0_0_80px_rgba(244,63,94,0.65)]" />
    )}

    {/* Crosshair & Hit Marker */}
    {myRobot?.alive && (
      <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
        <Crosshair className={`transition-transform ${aiming ? 'w-4 h-4 scale-90' : 'w-6 h-6'} opacity-85`} style={{ color: hitMarker ? '#ffea00' : colors.hudPrimary }} />
        {hitMarker && (
          <div className="absolute text-yellow-300 font-black text-lg leading-none select-none">✕</div>
        )}
      </div>
    )}

    {/* Desktop Click-to-Aim Overlay */}
    {!showMapSelect && !isLoadingMap && !pointerLocked && myRobot?.alive && gameState?.phase === 'playing' && (
      <button
        onClick={() => containerRef.current?.requestPointerLock?.()}
        className="hidden md:flex absolute top-16 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-black/75 border text-xs font-bold text-white hover:bg-black/90 transition"
        style={{ borderColor: colors.hudPrimary }}
      >
        Click Here to Lock Aim (ESC to unlock)
      </button>
    )}

    {/* Top Center Match Timer */}
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-xl border bg-black/75 backdrop-blur-md flex items-center gap-4"
      style={{ borderColor: colors.hudBorder }}
    >
      <div className="text-lg font-mono font-black text-white">{formatClock(gameState?.timeRemaining)}</div>
      <div className="text-xs font-bold text-gray-300">
        <span className="text-emerald-400">{myRobot?.kills ?? 0}K</span> / <span className="text-rose-400">{myRobot?.deaths ?? 0}D</span> <span className="text-gray-400">({kd})</span>
      </div>
    </div>

    {/* Top Left Mini Leaderboard */}
    <div className="absolute top-3 left-3 z-20 hidden sm:block w-44 rounded-xl border bg-black/65 backdrop-blur-md p-2 text-[10px]"
      style={{ borderColor: colors.hudBorder }}
    >
      <div className="font-black uppercase tracking-wider text-gray-400 mb-1">Top Combatants</div>
      {leaderboard.slice(0, 5).map((p, idx) => (
        <div key={p.id} className={`flex justify-between py-0.5 ${p.id === user?.id ? 'text-cyan-300 font-black' : 'text-gray-200'}`}>
          <span className="truncate max-w-[100px]">#{idx + 1} {p.username}</span>
          <span className="font-mono">{p.kills}/{p.deaths}</span>
        </div>
      ))}
    </div>

    {/* Top Right Kill Feed, Arena, Quality & Leave */}
    <div className="absolute top-3 right-3 z-20 flex flex-col items-end gap-2">
      <div className="flex items-center gap-1.5">
        <button
          onClick={handleOpenMapSelect}
          title="Select Map"
          className="px-2 py-1.5 rounded-xl border bg-black/65 text-[10px] font-bold uppercase text-white hover:bg-white/10"
          style={{ borderColor: colors.hudBorder }}
        >
          {activeArenaObj.icon} <span className="hidden sm:inline">{activeArenaObj.shortName}</span>
        </button>
        <button
          onClick={() => setQuality(q => q === 'medium' ? 'high' : (q === 'high' ? 'low' : 'medium'))}
          className="px-2 py-1.5 rounded-xl border bg-black/65 text-[10px] font-bold uppercase text-cyan-300 hover:bg-white/10"
          style={{ borderColor: colors.hudBorder }}
        >
          GFX: {quality}
        </button>
        <button
          onClick={() => leaveRoom(currentRoom?.code)}
          className="pixel-btn px-3 py-1.5 rounded-lg border-2 border-rose-500 bg-rose-600/85 text-white text-[11px] font-bold flex items-center gap-1.5 hover:bg-rose-500 transition z-30"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave</span>
        </button>
      </div>

      <div className="space-y-1 max-w-[190px] pointer-events-none">
        {killFeed.slice(0, 4).map(k => (
          <div key={k.id} className="px-2 py-0.5 rounded bg-black/70 border border-white/10 text-[10px] text-white truncate">
            <span className="text-cyan-300 font-bold">{k.killerName}</span>
            <span className="text-gray-400 mx-1">▸</span>
            <span className="text-rose-300">{k.victimName}</span>
          </div>
        ))}
      </div>
    </div>

    {/* Countdown Overlay */}
    {gameState?.phase === 'countdown' && (
      <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/35 pointer-events-none">
        <div className="text-8xl font-black font-['Chakra_Petch'] text-white drop-shadow-[0_0_25px_rgba(255,0,127,0.9)]">
          {Math.ceil(gameState.phaseTimer || 1)}
        </div>
      </div>
    )}

    {/* Respawn Overlay */}
    {myRobot && !myRobot.alive && gameState?.phase === 'playing' && (
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/55 pointer-events-none">
        <div className="text-3xl font-black font-['Chakra_Petch'] text-rose-400">SYSTEM OFFLINE</div>
        <div className="text-sm text-white mt-1">Respawning in {Math.ceil(myRobot.respawnTimer || 1)}s...</div>
      </div>
    )}

    {/* Bottom Desktop HUD: Health, Shield, Weapons, Skills, Ammo (ONLY on non-touch desktop so there is never a duplicate card) */}
    {!isTouchDevice && (
      <div className="hidden md:flex absolute bottom-3 left-1/2 -translate-x-1/2 z-20 items-center gap-4 px-4 py-2 rounded-2xl border bg-black/78 backdrop-blur-md"
        style={{ borderColor: colors.hudBorder }}
      >
        {/* Health & Shield */}
        <div className="w-36 space-y-1">
          <div className="flex justify-between text-[10px] font-bold">
            <span style={{ color: colors.shieldColor }}>SHIELD</span>
            <span className="text-white">{myRobot?.shield ?? 0}</span>
          </div>
          <div className="h-1.5 rounded-full bg-black/70 overflow-hidden">
            <div className="h-full" style={{ width: `${Math.min(100, ((myRobot?.shield ?? 0) / (myRobot?.maxShield || 100)) * 100)}%`, backgroundColor: colors.shieldColor }} />
          </div>
          <div className="flex justify-between text-[10px] font-bold">
            <span style={{ color: colors.healthColor }}>HP</span>
            <span className="text-white">{myRobot?.hp ?? 0}/{myRobot?.maxHp ?? 200}</span>
          </div>
          <div className="h-2 rounded-full bg-black/70 overflow-hidden">
            <div className="h-full" style={{ width: `${Math.min(100, ((myRobot?.hp ?? 0) / (myRobot?.maxHp || 200)) * 100)}%`, backgroundColor: colors.healthColor }} />
          </div>
        </div>

        {/* Weapons */}
        <div className="flex items-center gap-1">
          {WEAPONS.map(w => {
            const active = myRobot?.weapon === w.id;
            return (
              <button
                key={w.id}
                onClick={() => switchWeapon(w.id)}
                className="px-2 py-1 rounded-lg border text-[10px] font-bold transition"
                style={{
                  borderColor: active ? colors.hudPrimary : 'rgba(255,255,255,0.12)',
                  backgroundColor: active ? `${colors.hudPrimary}25` : 'rgba(0,0,0,0.45)',
                  color: active ? '#fff' : '#94a3b8'
                }}
              >
                {w.key} {w.icon}
              </button>
            );
          })}
        </div>

        {/* Ammo */}
        <div className="text-center min-w-[60px]">
          <div className="text-lg font-mono font-black text-white leading-none">
            {myRobot?.reloading ? '...' : `${myRobot?.ammo ?? 0}/${myRobot?.maxAmmo ?? 0}`}
          </div>
          <div className="text-[8px] font-bold uppercase text-gray-400">
            {myRobot?.reloading ? 'Reloading' : 'Ammo (R)'}
          </div>
        </div>

        {/* Skills */}
        <div className="flex items-center gap-1.5">
          {SKILLS.map(sk => {
            const cd = myRobot?.cooldowns?.[sk.id] || 0;
            return (
              <button
                key={sk.id}
                onClick={() => triggerSkill(sk.id)}
                className="relative w-9 h-9 rounded-lg border flex flex-col items-center justify-center"
                style={{
                  borderColor: cd > 0 ? 'rgba(255,255,255,0.15)' : `${sk.color}88`,
                  backgroundColor: 'rgba(0,0,0,0.5)'
                }}
              >
                <span className="text-xs leading-none">{sk.icon}</span>
                <span className="text-[8px] text-gray-300 font-bold">{sk.key}</span>
                {cd > 0 && (
                  <span className="absolute inset-0 rounded-lg bg-black/75 flex items-center justify-center text-[10px] font-mono text-white">
                    {Math.ceil(cd)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    )}

    {/* Mobile Touch Controls — Pro FPS Drag-to-Aim Layout (PUBG / Free Fire / CODM Style) */}
    {isTouchDevice && (
      <>
        {/* Left Thumb: Movement Joystick + Sprint Lock + Left Secondary Fire Button */}
        <div className="absolute bottom-5 left-3 sm:left-4 z-30 flex flex-col items-center gap-2">
          <TouchActionButton
            label={sprintOn ? 'RUN ON' : 'RUN'}
            icon="»"
            color={sprintOn ? '#00ff88' : '#ffea00'}
            size={42}
            onPress={() => {
              setSprintOn((prev) => {
                const next = !prev;
                inputRef.current.sprint = next;
                return next;
              });
            }}
          />
          <div className="flex items-end gap-2.5">
            <VirtualJoystick
              size={104}
              color={colors.hudPrimary}
              label="MOVE"
              onChange={({ x, y }) => {
                inputRef.current.moveX = x;
                inputRef.current.moveZ = y;
              }}
            />
            {/* Left-Side Secondary Fire Button (Claw / 2-Thumb Support) */}
            <TouchActionButton
              label="FIRE"
              icon="◎"
              color="#ff3366"
              size={48}
              onPress={() => { inputRef.current.firing = true; }}
              onRelease={() => { inputRef.current.firing = false; }}
            />
          </div>
        </div>

        {/* Right Thumb: Pro Drag-to-Aim Primary FIRE + ADS Scope + Jump + Crouch + Reload Arc */}
        <div className="absolute bottom-4 right-3 z-30 w-[186px] h-[170px] pointer-events-none">
          {/* Scope / ADS */}
          <div className="absolute top-0 left-3 pointer-events-auto">
            <TouchActionButton
              label={aiming ? 'ADS' : 'AIM'}
              icon="⌖"
              color={aiming ? '#00ff88' : '#00f0ff'}
              size={48}
              onPress={() => setAiming(a => !a)}
            />
          </div>
          {/* Jump */}
          <div className="absolute top-0 right-1 pointer-events-auto">
            <TouchActionButton
              label="JUMP"
              icon="▲"
              color="#38bdf8"
              size={50}
              onPress={() => { inputRef.current.jump = true; }}
              onRelease={() => { inputRef.current.jump = false; }}
            />
          </div>
          {/* Reload */}
          <div className="absolute bottom-3 left-0 pointer-events-auto">
            <TouchActionButton
              label={myRobot?.reloading ? '...' : 'RLD'}
              icon="↻"
              color="#ffea00"
              size={44}
              onPress={triggerReload}
            />
          </div>
          {/* Crouch (Active Highlight) */}
          <div className="absolute bottom-14 right-0 pointer-events-auto">
            <TouchActionButton
              label={crouchOn ? 'DOWN' : 'LOW'}
              icon="▼"
              color={crouchOn ? '#00ff88' : '#94a3b8'}
              size={44}
              onPress={() => {
                setCrouchOn((prev) => {
                  const next = !prev;
                  inputRef.current.crouch = next;
                  return next;
                });
              }}
            />
          </div>
          {/* Primary Large FIRE Button — Hold to Fire AND Drag to Aim Simultaneously */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              fireDragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture?.(e.pointerId);
              inputRef.current.firing = true;
              lastAimTimeRef.current = Date.now();
            }}
            onPointerMove={(e) => {
              if (fireDragRef.current.id !== e.pointerId) return;
              e.preventDefault();
              e.stopPropagation();
              const dx = e.clientX - fireDragRef.current.x;
              const dy = e.clientY - fireDragRef.current.y;
              fireDragRef.current.x = e.clientX;
              fireDragRef.current.y = e.clientY;
              const sens = 0.0055 * sensitivity;
              localLookRef.current.yaw -= dx * sens;
              localLookRef.current.pitch = Math.max(-1.25, Math.min(1.25, localLookRef.current.pitch - dy * sens));
              lastAimTimeRef.current = Date.now();
            }}
            onPointerUp={(e) => {
              if (fireDragRef.current.id !== e.pointerId) return;
              fireDragRef.current.id = null;
              inputRef.current.firing = false;
            }}
            onPointerCancel={(e) => {
              if (fireDragRef.current.id !== e.pointerId) return;
              fireDragRef.current.id = null;
              inputRef.current.firing = false;
            }}
            className="pointer-events-auto absolute bottom-1 right-8 w-[74px] h-[74px] rounded-full border-2 border-rose-400 bg-rose-600/55 text-white font-pixel text-[11px] font-bold tracking-wider flex flex-col items-center justify-center shadow-[0_0_20px_rgba(255,51,102,0.55)] active:scale-95 select-none touch-none"
          >
            <span>FIRE</span>
            <span className="text-[7px] font-mono opacity-80">AIM+SHOOT</span>
          </button>
        </div>

        {/* Bottom-Center Compact Skill Row + Weapon Switcher + Single HP/Shield/Ammo Card */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5">
          {/* Compact Skill Chips with Live Cooldowns */}
          <div className="flex items-center gap-1">
            {[
              { id: 'dash', label: 'DASH', color: 'border-cyan-400/70 text-cyan-300' },
              { id: 'shield', label: 'SHD', color: 'border-emerald-400/70 text-emerald-300' },
              { id: 'overcharge', label: 'OVR', color: 'border-amber-400/70 text-amber-300' },
              { id: 'scan', label: 'SCAN', color: 'border-rose-400/70 text-rose-300' }
            ].map((sk) => {
              const cd = myRobot?.cooldowns?.[sk.id] || 0;
              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => triggerSkill(sk.id)}
                  className={`px-2 py-1 rounded border-2 bg-black/80 text-[9px] font-bold uppercase active:scale-95 ${cd > 0 ? 'border-white/20 text-gray-500' : sk.color}`}
                >
                  {cd > 0 ? `${Math.ceil(cd)}s` : sk.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setSensitivity(s => s === 0.6 ? 1.0 : s === 1.0 ? 1.4 : s === 1.4 ? 1.8 : 0.6)}
              className="px-2 py-1 rounded border-2 border-white/25 bg-black/80 text-[9px] font-bold text-white active:scale-95"
            >
              {sensitivity}x
            </button>
          </div>

          {/* Single Unified Weapon + HP / Shield / Ammo Card */}
          <div className="px-2.5 py-1 rounded border-2 border-white/20 bg-black/85 flex items-center gap-2 text-[10px] font-mono font-bold">
            <button
              type="button"
              onClick={cycleWeapon}
              className="px-1.5 py-0.5 rounded bg-cyan-500/25 border border-cyan-400/60 text-cyan-200 uppercase text-[9px]"
            >
              {myRobot?.weapon === 'rocket' ? 'RCK' : 'GUN'}
            </button>
            <span style={{ color: colors.healthColor }}>HP {myRobot?.hp ?? 0}</span>
            <span style={{ color: colors.shieldColor }}>SH {myRobot?.shield ?? 0}</span>
            <span className="text-white">
              {myRobot?.reloading ? 'RLD...' : `${myRobot?.ammo ?? 0}/${myRobot?.maxAmmo ?? 0}`}
            </span>
          </div>
        </div>
      </>
    )}
  </div>
);
}
