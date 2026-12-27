// ============================================================================
// LIGHTWEIGHT PERFORMANCE MONITOR (Dev-only by default, toggle with F3)
// Tracks real FPS, Frame Time (ms), Draw Calls, Triangles, Players, Net Hz, Mem
// ============================================================================

import React, { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

// Inside <Canvas>: samples real WebGL draw calls, triangles & frame delta
export function PerfStatsSampler({ statsRef }) {
  const { gl } = useThree();
  const accRef = useRef({ frames: 0, time: 0 });

  useFrame((_, delta) => {
    const a = accRef.current;
    a.frames += 1;
    a.time += delta;
    if (a.time >= 0.5) {
      const fps = Math.round(a.frames / a.time);
      const frameMs = Number(((a.time / a.frames) * 1000).toFixed(1));
      const info = gl.info?.render;
      const mem = performance.memory
        ? Math.round(performance.memory.usedJSHeapSize / (1024 * 1024))
        : null;

      statsRef.current = {
        ...statsRef.current,
        fps,
        frameMs,
        calls: info?.calls ?? 0,
        triangles: info?.triangles ?? 0,
        memMb: mem
      };
      a.frames = 0;
      a.time = 0;
    }
  });

  return null;
}

// Outside <Canvas>: renders lightweight HUD overlay reading statsRef on a 500ms timer
export function PerfMonitorOverlay({ statsRef, activePlayers = 0, netHz = 0, visible = false }) {
  const [snap, setSnap] = useState({ fps: 0, frameMs: 0, calls: 0, triangles: 0, memMb: null });

  useEffect(() => {
    if (!visible) return;
    const id = setInterval(() => {
      setSnap({ ...statsRef.current });
    }, 500);
    return () => clearInterval(id);
  }, [visible, statsRef]);

  if (!visible) return null;

  const fpsColor = snap.fps >= 50 ? 'text-emerald-400' : snap.fps >= 30 ? 'text-amber-400' : 'text-rose-400';

  return (
    <div className="pointer-events-none absolute top-16 left-3 z-30 w-44 rounded-xl border border-white/15 bg-black/80 backdrop-blur-md p-2.5 text-[10px] font-mono text-gray-200 space-y-1">
      <div className="text-[9px] font-black uppercase tracking-widest text-cyan-400 border-b border-white/10 pb-1">
        Perf Monitor (F3)
      </div>
      <div className="flex justify-between">
        <span className="text-gray-400">FPS</span>
        <span className={`font-bold ${fpsColor}`}>{snap.fps}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-400">Frame</span>
        <span>{snap.frameMs} ms</span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-400">Players</span>
        <span>{activePlayers}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-400">Draw Calls</span>
        <span>{snap.calls}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-400">Triangles</span>
        <span>{snap.triangles.toLocaleString()}</span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-400">Net Sync</span>
        <span>{netHz} Hz</span>
      </div>
      {snap.memMb !== null && (
        <div className="flex justify-between">
          <span className="text-gray-400">Heap</span>
          <span>{snap.memMb} MB</span>
        </div>
      )}
    </div>
  );
}
