import React from 'react';
import { PAINT_FINISHES } from './carCustomizationData';

export default function PaintSelector({ value, onChange, theme }) {
  return (
    <div className="space-y-2 min-w-0">
      <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Paint Finish</div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {PAINT_FINISHES.map((f) => {
          const active = value === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onChange(f.id)}
              className={`min-w-0 w-full px-2 py-2 rounded-xl border text-[11px] sm:text-xs font-bold text-center leading-tight break-words transition ${
                active ? 'text-black shadow-md' : 'text-gray-300 hover:bg-white/5'
              }`}
              style={{
                borderColor: active ? theme.primary : theme.border,
                background: active ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` : 'rgba(0,0,0,0.28)'
              }}
            >
              <span className="block truncate">{f.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
