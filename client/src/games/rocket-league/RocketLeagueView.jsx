import React, { Suspense, useEffect, useRef, useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeContext';
import { getDynamic3DTheme } from '../../theme/themes';
import { ROCKET_LEAGUE_ARENAS, resolveArenaColors } from '../../config/arenas';
import RocketLeagueScene from './RocketLeagueScene';
import { PerfMonitorOverlay } from '../../components/PerformanceMonitor';
import VirtualJoystick from '../../components/mobile-controls/VirtualJoystick';
import TouchActionButton from '../../components/mobile-controls/TouchActionButton';
import OrientationHint from '../../components/mobile-controls/OrientationHint';
import { sound } from '../../utils/audio';
import { LogOut, RotateCcw, Video, ListOrdered } from 'lucide-react';

const SKILLS = [
  { id: 'nitro', label: 'Nitro', key: '1', icon: '🔥', color: '#ffea00' },
  { id: 'magnet', label: 'Magnet', key: '2', icon: '🧲', color: '#a855f7' },
  { id: 'powerShot', label: 'Power', key: '3', icon: '💥', color: '#ff3366' },
  { id: 'airDash', label: 'Dash', key: '4', icon: '⚡', color: '#00f0ff' },
  { id: 'shield', label: 'Shield', key: '5', icon: '🛡️', color: '#00ff88' }
];

function formatClock(sec = 0) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#060a14] text-white p-6 text-center">
          <div className="text-xl font-black text-rose-400 mb-2">3D Renderer Error</div>
          <div className="text-xs text-gray-400 max-w-md">{this.state.error.message}</div>
        </div>
      );
    }
    return this.props.children;
  }
}

function detectRecommendedQuality() {
  try {
    const isMobile = window.innerWidth < 900 || window.matchMedia?.('(pointer: coarse)')?.matches;
    if (isMobile) return 'low';
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 4;
    if (cores <= 2 || mem <= 2) return 'low';
    if (cores >= 8 && mem >= 8) return 'high';
  } catch { }
  return 'medium';
}

export default function RocketLeagueView() {
  const { socket, currentRoom, gameState, leaveRoom } = useSocket();
  const { user } = useAuth();
  const { themeId } = useTheme();
  const baseColors = getDynamic3DTheme('rocket_league', themeId);
  const [localArenaId, setLocalArenaId] = useState(null);
  const arenaId = localArenaId || gameState?.arenaId || currentRoom?.settings?.arenaId || 'cyber_stadium';
  const colors = resolveArenaColors('rocket_league', arenaId, baseColors);
  const activeArenaObj = ROCKET_LEAGUE_ARENAS.find(a => a.id === arenaId) || ROCKET_LEAGUE_ARENAS[0];
  const cycleArena = () => {
    const idx = ROCKET_LEAGUE_ARENAS.findIndex(a => a.id === arenaId);
    const next = ROCKET_LEAGUE_ARENAS[(idx + 1) % ROCKET_LEAGUE_ARENAS.length];
    setLocalArenaId(next.id);
    sound.click();
  };

  const [ballCam, setBallCam] = useState(true);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [steerSens, setSteerSens] = useState(1.0);
  const [quality, setQuality] = useState(detectRecommendedQuality);
  const [showPerf, setShowPerf] = useState(false);
  const [netHz, setNetHz] = useState(0);
  const [tabVisible, setTabVisible] = useState(() => (typeof document !== 'undefined' ? !document.hidden : true));
  const statsRef = useRef({ fps: 0, frameMs: 0, calls: 0, triangles: 0, memMb: null });
  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  // Pause 3D WebGL rendering when browser tab is hidden
  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  const netCountRef = useRef(0);
  const lastInputJsonRef = useRef('');
  const lastInputSentAtRef = useRef(0);
  const inputRef = useRef({
    forward: false, backward: false, left: false, right: false,
    jump: false, boost: false, drift: false, steer: 0, throttle: 0
  });

  // Measure actual incoming rl_snapshot update rate (Hz)
  useEffect(() => {
    netCountRef.current += 1;
  }, [gameState]);

  useEffect(() => {
    if (!showPerf) return;
    const id = setInterval(() => {
      setNetHz(netCountRef.current);
      netCountRef.current = 0;
    }, 1000);
    return () => clearInterval(id);
  }, [showPerf]);

  // Emit input only when changed or every 250ms heartbeat (cuts redundant Socket.IO traffic)
  const emitInput = useCallback((force = false) => {
    if (!socket || !currentRoom?.code) return;
    const now = Date.now();
    const serialized = JSON.stringify(inputRef.current);
    const changed = serialized !== lastInputJsonRef.current;
    if (!force && !changed && now - lastInputSentAtRef.current < 250) return;
    lastInputJsonRef.current = serialized;
    lastInputSentAtRef.current = now;
    socket.emit('rl_input', { code: currentRoom.code, input: inputRef.current });
  }, [socket, currentRoom?.code]);

  const triggerSkill = useCallback((skillId) => {
    if (!socket || !currentRoom?.code) return;
    socket.emit('rl_skill', { code: currentRoom.code, skill: skillId });
  }, [socket, currentRoom?.code]);

  const triggerRespawn = useCallback(() => {
    if (!socket || !currentRoom?.code) return;
    socket.emit('rl_respawn', { code: currentRoom.code });
  }, [socket, currentRoom?.code]);

  // Keyboard bindings
  useEffect(() => {
    const down = (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (k === 'w' || k === 'arrowup') inputRef.current.forward = true;
      if (k === 's' || k === 'arrowdown') inputRef.current.backward = true;
      if (k === 'a' || k === 'arrowleft') inputRef.current.left = true;
      if (k === 'd' || k === 'arrowright') inputRef.current.right = true;
      if (k === ' ') inputRef.current.jump = true;
      if (k === 'shift') inputRef.current.boost = true;
      if (k === 'control') inputRef.current.drift = true;
      if (k === 'e') triggerSkill('powerShot');
      if (k === 'tab') { e.preventDefault(); setShowScoreboard(true); }
      if (k === 'c') setBallCam(v => !v);
      if (k === 'f3') { e.preventDefault(); setShowPerf(v => !v); }
      if (k === 'r') triggerRespawn();
      if (k === '1') triggerSkill('nitro');
      if (k === '2') triggerSkill('magnet');
      if (k === '3') triggerSkill('powerShot');
      if (k === '4') triggerSkill('airDash');
      if (k === '5') triggerSkill('shield');
    };
    const up = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') inputRef.current.forward = false;
      if (k === 's' || k === 'arrowdown') inputRef.current.backward = false;
      if (k === 'a' || k === 'arrowleft') inputRef.current.left = false;
      if (k === 'd' || k === 'arrowright') inputRef.current.right = false;
      if (k === ' ') inputRef.current.jump = false;
      if (k === 'shift') inputRef.current.boost = false;
      if (k === 'control') inputRef.current.drift = false;
      if (k === 'tab') setShowScoreboard(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    const interval = setInterval(() => emitInput(false), 50); // 20 Hz input poll (unchanged inputs deduplicated)
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      clearInterval(interval);
    };
  }, [emitInput, triggerSkill, triggerRespawn]);

  const myCar = gameState?.cars?.find(c => c.id === user?.id);
  const score = gameState?.score || { blue: 0, orange: 0 };
  const goalPlayedRef = useRef(false);

  // Play goal celebration WAV once per goal
  useEffect(() => {
    if (gameState?.phase === 'goal' && !goalPlayedRef.current) {
      goalPlayedRef.current = true;
      sound.goalWin();
    } else if (gameState?.phase !== 'goal') {
      goalPlayedRef.current = false;
    }
  }, [gameState?.phase]);

  // Update looping car engine WAV dynamically with speed & boost
  useEffect(() => {
    const isPlaying = gameState?.phase === 'playing';
    const isBoosting = Boolean(myCar?.activeSkills?.includes('nitro') || inputRef.current.boost);
    sound.updateCarEngine(myCar?.speed || 0, isBoosting, isPlaying);
  }, [myCar?.speed, myCar?.activeSkills, gameState?.phase]);

  useEffect(() => {
    return () => {
      sound.stopCarEngine();
    };
  }, []);
  const [isTouchDevice] = useState(() =>
    typeof window !== 'undefined' &&
    (navigator.maxTouchPoints > 0 || 'ontouchstart' in window)
  );

  return (
    <div className="game-stage-fullscreen relative w-full h-[100dvh] min-h-[280px] overflow-hidden select-none touch-none bg-black">
      <OrientationHint />

      {/* 3D Canvas */}
      <CanvasErrorBoundary>
        <Canvas
          frameloop={tabVisible ? 'always' : 'never'}
          shadows={quality !== 'low'}
          dpr={quality === 'low' ? 1 : (quality === 'high' ? [1, 1.5] : [1, 1.25])}
          gl={{ antialias: quality === 'high', powerPreference: 'high-performance' }}
          camera={{ fov: 62, near: 0.5, far: 280, position: [0, 20, -45] }}
        >
          <Suspense fallback={null}>
            <RocketLeagueScene
              gameState={gameState}
              stateRef={stateRef}
              myId={user?.id}
              colors={colors}
              ballCam={ballCam}
              quality={quality}
              statsRef={showPerf ? statsRef : null}
            />
          </Suspense>
        </Canvas>
      </CanvasErrorBoundary>

      <PerfMonitorOverlay
        statsRef={statsRef}
        activePlayers={gameState?.cars?.length || 0}
        netHz={netHz}
        visible={showPerf}
      />

      {/* Top Scoreboard HUD */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2 rounded-2xl border backdrop-blur-md shadow-2xl"
        style={{ backgroundColor: 'rgba(8, 12, 24, 0.78)', borderColor: colors.hudBorder }}
      >
        <div className="text-right">
          <div className="text-[9px] font-black uppercase tracking-wider" style={{ color: colors.teamBlue.primary }}>{colors.teamBlue.name}</div>
          <div className="text-2xl font-black font-['Chakra_Petch'] text-white leading-none">{score.blue}</div>
        </div>

        <div className="px-3 py-1 rounded-xl bg-black/50 border border-white/10 text-center min-w-[72px]">
          <div className={`text-lg font-mono font-black leading-none ${gameState?.overtime ? 'text-amber-400 animate-pulse' : 'text-white'}`}>
            {gameState?.overtime ? `+${formatClock(gameState.timeRemaining)}` : formatClock(gameState?.timeRemaining)}
          </div>
          {gameState?.overtime && <div className="text-[8px] font-black text-amber-400 uppercase tracking-widest">Overtime</div>}
        </div>

        <div className="text-left">
          <div className="text-[9px] font-black uppercase tracking-wider" style={{ color: colors.teamOrange.primary }}>{colors.teamOrange.name}</div>
          <div className="text-2xl font-black font-['Chakra_Petch'] text-white leading-none">{score.orange}</div>
        </div>
      </div>

      {/* Top Right Quick Actions */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
        <button
          onClick={() => setQuality(q => q === 'medium' ? 'high' : (q === 'high' ? 'low' : 'medium'))}
          title="Cycle Graphics Quality"
          className="px-2 py-1.5 rounded-xl border bg-black/65 text-[10px] font-bold uppercase text-cyan-300 hover:bg-white/10"
          style={{ borderColor: colors.hudBorder }}
        >
          GFX: {quality}
        </button>
        <button
          onClick={cycleArena}
          title="Switch Arena Theme"
          className="px-2.5 py-1.5 rounded-xl border bg-black/65 text-[11px] font-bold text-white flex items-center gap-1 hover:bg-white/10"
          style={{ borderColor: colors.hudBorder }}
        >
          <span>{activeArenaObj.icon}</span>
          <span className="hidden sm:inline">{activeArenaObj.name.split(' ')[0]}</span>
        </button>
        <button
          onClick={() => setShowScoreboard(v => !v)}
          title="Scoreboard (TAB)"
          className="px-2.5 py-1.5 rounded-xl border bg-black/65 text-[11px] font-bold text-white flex items-center gap-1 hover:bg-white/10"
          style={{ borderColor: colors.hudBorder }}
        >
          <ListOrdered className="w-3.5 h-3.5" style={{ color: colors.hudPrimary }} />
          <span className="hidden sm:inline">Stats</span>
        </button>
        <button
          onClick={() => setBallCam(v => !v)}
          className="px-2.5 py-1.5 rounded-xl border bg-black/65 text-[11px] font-bold text-white flex items-center gap-1 hover:bg-white/10"
          style={{ borderColor: colors.hudBorder }}
        >
          <Video className="w-3.5 h-3.5" style={{ color: colors.hudPrimary }} />
          <span className="hidden sm:inline">{ballCam ? 'Ball Cam' : 'Car Cam'}</span>
        </button>
        <button
          onClick={triggerRespawn}
          title="Respawn (R)"
          className="p-2 rounded-xl border bg-black/65 text-gray-200 hover:bg-white/10"
          style={{ borderColor: colors.hudBorder }}
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => leaveRoom(currentRoom?.code)}
          className="pixel-btn px-3 py-1.5 rounded-lg border-2 border-rose-500 bg-rose-600/85 text-white text-[11px] font-bold flex items-center gap-1.5 hover:bg-rose-500 transition z-30"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave</span>
        </button>
      </div>

      {/* Live Player Scoreboard Overlay (TAB or Stats button) */}
      {showScoreboard && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" onClick={() => setShowScoreboard(false)}>
          <div className="w-full max-w-lg rounded-2xl border bg-[#0b1020]/95 p-4 space-y-2 text-xs" style={{ borderColor: colors.hudBorder }} onClick={e => e.stopPropagation()}>
            <div className="flex justify-between font-black uppercase text-gray-400 border-b border-white/10 pb-2">
              <span>Player</span>
              <span>Team • G / A / S</span>
            </div>
            {(gameState?.cars || []).map(c => (
              <div key={c.id} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-b-0">
                <span className={`font-bold ${c.id === user?.id ? 'text-cyan-300' : 'text-white'}`}>
                  {c.username} {c.isBot ? '🤖' : ''}
                </span>
                <div className="flex items-center gap-3">
                  <span className="uppercase font-black text-[10px]" style={{ color: c.team === 'blue' ? colors.teamBlue.primary : colors.teamOrange.primary }}>
                    {c.team}
                  </span>
                  <span className="font-mono text-gray-200">{c.goals} / {c.assists} / {c.saves}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Kickoff Countdown Overlay */}
      {gameState?.phase === 'kickoff' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
          <div className="text-7xl font-black font-['Chakra_Petch'] text-white drop-shadow-[0_0_25px_rgba(0,240,255,0.9)]">
            {Math.ceil(gameState.phaseTimer || 1)}
          </div>
        </div>
      )}

      {/* Goal Celebration Banner */}
      {gameState?.phase === 'goal' && gameState.lastGoal && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center pointer-events-none bg-black/25">
          <div
            className="text-5xl sm:text-7xl font-black font-['Chakra_Petch'] tracking-wider animate-bounce"
            style={{ color: gameState.lastGoal.team === 'blue' ? colors.teamBlue.primary : colors.teamOrange.primary }}
          >
            GOAL!
          </div>
          <div className="text-sm sm:text-lg font-bold text-white mt-2 px-4 py-1 rounded-full bg-black/65 border border-white/20">
            Scored by {gameState.lastGoal.scorerName}
          </div>
        </div>
      )}

      {/* Bottom Desktop HUD: Skills + Boost & Speed (only on non-touch desktop) */}
      {!isTouchDevice && (
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 hidden md:flex items-center gap-3 px-4 py-2 rounded-2xl border backdrop-blur-md"
        style={{ backgroundColor: 'rgba(8, 12, 24, 0.78)', borderColor: colors.hudBorder }}
      >
        <div className="flex items-center gap-2">
          {SKILLS.map(sk => {
            const cd = myCar?.cooldowns?.[sk.id] || 0;
            return (
              <button
                key={sk.id}
                onClick={() => triggerSkill(sk.id)}
                className="relative w-11 h-11 rounded-xl border flex flex-col items-center justify-center transition hover:scale-105"
                style={{
                  borderColor: cd > 0 ? 'rgba(255,255,255,0.15)' : `${sk.color}88`,
                  backgroundColor: 'rgba(0,0,0,0.5)'
                }}
              >
                <span className="text-sm leading-none">{sk.icon}</span>
                <span className="text-[8px] font-bold text-gray-300 mt-0.5">{sk.key}</span>
                {cd > 0 && (
                  <span className="absolute inset-0 rounded-xl bg-black/70 flex items-center justify-center text-xs font-mono font-bold text-white">
                    {Math.ceil(cd)}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="h-8 w-px bg-white/10" />

        <div className="w-32 space-y-1">
          <div className="flex justify-between text-[10px] font-bold">
            <span className="text-amber-300">BOOST</span>
            <span className="text-white">{myCar?.boost ?? 0}%</span>
          </div>
          <div className="h-2 rounded-full bg-black/60 overflow-hidden">
            <div className="h-full transition-all duration-100" style={{ width: `${myCar?.boost ?? 0}%`, backgroundColor: colors.boostPad }} />
          </div>
          <div className="flex justify-between text-[10px] font-bold">
            <span className="text-cyan-300">ENERGY</span>
            <span className="text-white">{myCar?.energy ?? 0}%</span>
          </div>
        </div>

        <div className="text-center pl-1">
          <div className="text-xl font-black font-mono text-white leading-none">{myCar?.speed ?? 0}</div>
          <div className="text-[8px] text-gray-400 font-bold">KM/H</div>
        </div>
      </div>
      )}

      {/* Mobile Touch Controls — Pro Landscape Car Layout */}
      {isTouchDevice && (
        <div className="absolute bottom-4 left-4 z-30 flex flex-col items-center gap-2">
          <VirtualJoystick
            size={122}
            deadZone={0.12}
            color={colors.hudPrimary}
            label="DRIVE"
            onChange={({ x, y }) => {
              inputRef.current.steer = Math.max(-1, Math.min(1, x * steerSens));
              inputRef.current.throttle = -y;
              inputRef.current.forward = y < -0.22;
              inputRef.current.backward = y > 0.22;
            }}
          />
          <button
            type="button"
            onClick={() => setSteerSens(s => s === 1 ? 1.4 : (s === 1.4 ? 0.7 : 1))}
            className="px-2.5 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-bold text-cyan-300"
          >
            Sens {steerSens}x
          </button>
        </div>
      )}

      {isTouchDevice && (
        <div className="absolute bottom-3 right-3 z-30 flex flex-col items-end gap-2">
          {/* Secondary Aerial / Skill Row */}
          <div className="flex items-center gap-2">
            <TouchActionButton
              label="Air Dash"
              icon="⚡"
              color="#00f0ff"
              size={46}
              cooldown={myCar?.cooldowns?.airDash || 0}
              onPress={() => triggerSkill('airDash')}
            />
            <TouchActionButton
              label="Power"
              icon="💥"
              color="#ff3366"
              size={46}
              cooldown={myCar?.cooldowns?.powerShot || 0}
              onPress={() => triggerSkill('powerShot')}
            />
            <TouchActionButton
              label="Drift"
              icon="🌀"
              color="#a855f7"
              size={46}
              onPress={() => { inputRef.current.drift = true; }}
              onRelease={() => { inputRef.current.drift = false; }}
            />
          </div>

          {/* Primary BOOST (with live %) + Extra-Large JUMP Button */}
          <div className="flex items-end gap-3">
            <TouchActionButton
              label={`${myCar?.boost ?? 0}%`}
              icon="🚀"
              color="#ffea00"
              size={64}
              onPress={() => { inputRef.current.boost = true; }}
              onRelease={() => { inputRef.current.boost = false; }}
            />
            <TouchActionButton
              label="JUMP"
              icon="⬆"
              color="#00ff88"
              size={82}
              onPress={() => { inputRef.current.jump = true; }}
              onRelease={() => { inputRef.current.jump = false; }}
            />
          </div>
        </div>
      )}

      {/* Controls Hint */}
      <div className="hidden md:block absolute bottom-3 left-3 z-20 text-[10px] text-gray-400 bg-black/55 px-2.5 py-1.5 rounded-lg border border-white/10">
        WASD Drive • SPACE Jump • SHIFT Nitro • CTRL Drift • E PowerShot • 1-5 Skills • TAB Stats
      </div>
    </div>
  );
}
