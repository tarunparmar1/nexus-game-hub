import React from 'react';
import { TEXTURE_PRESETS } from './carCustomizationData';

export default function TextureSelector({ value, onChange, theme }) {
  return (
    <div className="space-y-2 min-w-0">
      <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Body Texture &amp; Livery</div>
      <div className="grid grid-cols-2 gap-1.5">
        {TEXTURE_PRESETS.map((t) => {
          const active = value === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              className="min-w-0 w-full px-2 py-2 rounded-xl border text-left text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition hover:bg-white/5"
              style={{
                borderColor: active ? theme.primary : theme.border,
                backgroundColor: active ? `${theme.primary}20` : 'rgba(0,0,0,0.28)',
                color: active ? '#fff' : '#cbd5e1'
              }}
            >
              <span className="shrink-0">{t.badge}</span>
              <span className="truncate min-w-0">{t.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
