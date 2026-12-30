import React, { useRef, useState, useCallback } from 'react';

export default function VirtualJoystick({
  size = 112,
  color = '#00f0ff',
  label = '',
  deadZone = 0.14,
  onChange,
  className = ''
}) {
  const baseRef = useRef(null);
  const activeId = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const maxR = size * 0.36;

  const emitPosition = useCallback((clientX, clientY) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;

    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;

    const dist = Math.hypot(dx, dy);

    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnob({ x: dx, y: dy });

    const normDist = Math.min(1, dist / maxR);
    if (normDist < deadZone) {
      onChange?.({ x: 0, y: 0 });
      return;
    }
    // Rescale smoothly from [deadZone..1] to [0..1]
    const scaled = (normDist - deadZone) / (1 - deadZone);
    const nx = dist > 0 ? (dx / dist) * scaled : 0;
    const ny = dist > 0 ? (dy / dist) * scaled : 0;
    onChange?.({ x: nx, y: ny });
  }, [maxR, deadZone, onChange]);

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (activeId.current !== null) return;

    activeId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);

    emitPosition(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (e.pointerId !== activeId.current) return;

    e.preventDefault();
    emitPosition(e.clientX, e.clientY);
  };

  const resetJoystick = () => {
    activeId.current = null;
    setKnob({ x: 0, y: 0 });
    onChange?.({ x: 0, y: 0 });
  };

  const handlePointerUp = (e) => {
    if (e.pointerId !== activeId.current) return;
    resetJoystick();
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`select-none touch-none relative rounded-full border-2 flex items-center justify-center backdrop-blur-sm ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: `${color}80`,
        backgroundColor: 'rgba(10, 14, 26, 0.45)',
        boxShadow: `0 0 18px ${color}25`
      }}
    >
      <div
        className="rounded-full pointer-events-none transition-transform duration-75"
        style={{
          width: size * 0.42,
          height: size * 0.42,
          transform: `translate(${knob.x}px, ${knob.y}px)`,
          backgroundColor: `${color}cc`,
          boxShadow: `0 0 14px ${color}99`
        }}
      />

      {label && (
        <span className="absolute -bottom-5 text-[9px] font-black uppercase tracking-widest text-white/70 pointer-events-none">
          {label}
        </span>
      )}
    </div>
  );
}