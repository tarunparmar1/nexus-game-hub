import React from 'react';
import {
  WHEEL_STYLES,
  WINDOW_TINTS,
  SPOILER_STYLES,
  HEADLIGHT_COLORS,
  CALIPER_COLORS
} from './carCustomizationData';

export default function WheelSelector({ config, onChange, theme }) {
  return (
    <div className="space-y-3">
      {/* Wheel / Rim Finish */}
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Wheels &amp; Trim</div>
        <div className="grid grid-cols-2 gap-1.5">
          {WHEEL_STYLES.map((w) => {
            const active = config.wheelStyle === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onChange({ wheelStyle: w.id })}
                className="px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition hover:bg-white/5"
                style={{
                  borderColor: active ? theme.primary : theme.border,
                  backgroundColor: active ? `${theme.primary}20` : 'rgba(0,0,0,0.28)'
                }}
              >
                <span className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: w.color }} />
                <span className="truncate text-gray-200">{w.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Window Tint */}
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Window Tint</div>
        <div className="grid grid-cols-2 gap-1.5">
          {WINDOW_TINTS.map((wt) => {
            const active = config.windowTint === wt.id;
            return (
              <button
                key={wt.id}
                type="button"
                onClick={() => onChange({ windowTint: wt.id })}
                className="px-2.5 py-1.5 rounded-xl border text-xs font-bold text-left transition hover:bg-white/5"
                style={{
                  borderColor: active ? theme.primary : theme.border,
                  backgroundColor: active ? `${theme.primary}20` : 'rgba(0,0,0,0.28)',
                  color: active ? '#fff' : '#cbd5e1'
                }}
              >
                {wt.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Spoiler Attachment */}
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Spoiler Wing</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {SPOILER_STYLES.map((sp) => {
            const active = config.spoilerStyle === sp.id;
            return (
              <button
                key={sp.id}
                type="button"
                onClick={() => onChange({ spoilerStyle: sp.id })}
                className="min-w-0 w-full px-2 py-1.5 rounded-xl border text-[11px] font-bold transition hover:bg-white/5 truncate"
                style={{
                  borderColor: active ? theme.primary : theme.border,
                  backgroundColor: active ? `${theme.primary}20` : 'rgba(0,0,0,0.28)',
                  color: active ? '#fff' : '#cbd5e1'
                }}
              >
                {sp.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Headlights & Calipers */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Lights</div>
          <div className="flex gap-1.5">
            {HEADLIGHT_COLORS.map((hc) => (
              <button
                key={hc.id}
                type="button"
                title={hc.name}
                onClick={() => onChange({ headlightColor: hc.hex })}
                className={`w-6 h-6 rounded-full border ${config.headlightColor === hc.hex ? 'ring-2 ring-white scale-110' : 'border-white/25'}`}
                style={{ backgroundColor: hc.hex }}
              />
            ))}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Calipers</div>
          <div className="flex gap-1.5">
            {CALIPER_COLORS.map((cc) => (
              <button
                key={cc.id}
                type="button"
                title={cc.name}
                onClick={() => onChange({ caliperColor: cc.hex })}
                className={`w-6 h-6 rounded-full border ${config.caliperColor === cc.hex ? 'ring-2 ring-white scale-110' : 'border-white/25'}`}
                style={{ backgroundColor: cc.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
