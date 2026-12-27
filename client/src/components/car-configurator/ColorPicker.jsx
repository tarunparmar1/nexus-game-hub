import React from 'react';
import { BODY_COLOR_PRESETS } from './carCustomizationData';

export default function ColorPicker({ value, onChange, theme }) {
  return (
    <div className="space-y-2.5">
      <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Body Color</div>
      <div className="grid grid-cols-4 gap-2">
        {BODY_COLOR_PRESETS.map((preset) => {
          const active = value?.toLowerCase() === preset.hex.toLowerCase();
          return (
            <button
              key={preset.id}
              type="button"
              title={preset.name}
              onClick={() => onChange(preset.hex)}
              className={`group flex flex-col items-center gap-1 p-1.5 rounded-xl border transition ${
                active ? 'ring-2 ring-white bg-white/10' : 'border-white/10 hover:bg-white/5'
              }`}
              style={{ borderColor: active ? theme.primary : undefined }}
            >
              <span
                className="w-7 h-7 rounded-full border border-white/25 shadow-sm"
                style={{ backgroundColor: preset.hex }}
              />
              <span className="text-[9px] font-semibold text-gray-300 truncate max-w-full">
                {preset.name.split(' ').pop()}
              </span>
            </button>
          );
        })}
      </div>

      <label className="flex items-center justify-between px-3 py-2 rounded-xl border bg-black/30 cursor-pointer" style={{ borderColor: theme.border }}>
        <span className="text-xs font-bold text-gray-300">Custom Color Picker</span>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-gray-400 uppercase">{value}</span>
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-7 h-7 rounded cursor-pointer bg-transparent border-0 p-0"
          />
        </div>
      </label>
    </div>
  );
}
