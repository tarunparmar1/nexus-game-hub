import React, { useState, useRef } from 'react';

export default function TouchActionButton({
  label,
  icon = null,
  color = '#00f0ff',
  size = 54,
  cooldown = 0,
  onPress,
  onRelease,
  className = ''
}) {
  const [pressed, setPressed] = useState(false);
  const activeId = useRef(null);

  const handleStart = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (activeId.current !== null) return;

    activeId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);

    setPressed(true);
    onPress?.();
  };

  const handleEnd = (e) => {
    if (e.pointerId !== activeId.current) return;

    activeId.current = null;
    setPressed(false);
    onRelease?.();
  };

  return (
    <button
      type="button"
      onPointerDown={handleStart}
      onPointerUp={handleEnd}
      onPointerCancel={handleEnd}
      className={`select-none touch-none relative rounded-full border-2 flex flex-col items-center justify-center font-black uppercase tracking-wider backdrop-blur-sm transition-transform active:scale-90 ${className}`}
      style={{
        width: size,
        height: size,
        borderColor: cooldown > 0 ? 'rgba(255,255,255,0.2)' : `${color}bb`,
        backgroundColor: pressed ? `${color}55` : 'rgba(10, 14, 26, 0.58)',
        color: cooldown > 0 ? '#94a3b8' : '#ffffff',
        boxShadow: pressed ? `0 0 18px ${color}` : `0 0 10px ${color}33`
      }}
    >
      {icon && (
        <span className="text-base leading-none pointer-events-none">
          {icon}
        </span>
      )}

      {label && (
        <span className="text-[8px] leading-tight pointer-events-none mt-0.5">
          {label}
        </span>
      )}

      {cooldown > 0 && (
        <span className="absolute inset-0 rounded-full bg-black/65 flex items-center justify-center text-xs font-mono text-white pointer-events-none">
          {Math.ceil(cooldown)}
        </span>
      )}
    </button>
  );
}