import React from 'react';
import { PAINT_FINISHES } from './carCustomizationData';

export default function PaintSelector({ value, onChange, theme }) {
  return (
    <div className="space-y-2">
      <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Paint Finish</div>
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-3 gap-1.5">
        {PAINT_FINISHES.map((f) => {
          const active = value === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onChange(f.id)}
              className={`px-2.5 py-2 rounded-xl border text-xs font-bold transition ${
                active ? 'text-black shadow-md' : 'text-gray-300 hover:bg-white/5'
              }`}
              style={{
                borderColor: active ? theme.primary : theme.border,
                background: active ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` : 'rgba(0,0,0,0.28)'
              }}
            >
              {f.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
