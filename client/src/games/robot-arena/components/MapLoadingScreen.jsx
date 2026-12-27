// ============================================================================
// MAP LOADING SCREEN
// Shown when PLAY is clicked or when switching between maps.
// ============================================================================

import React from 'react';
import { getMapById } from '../maps/mapConfig';

export default function MapLoadingScreen({ mapId, progress = 0, statusText = '' }) {
  const map = getMapById(mapId);
  const clampedProgress = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#050710] overflow-hidden">
      {/* Blurred Map Preview Background */}
      <img
        src={map.previewImage}
        alt={map.name}
        className="absolute inset-0 w-full h-full object-cover opacity-30 scale-105 blur-[2px]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050710] via-[#050710]/75 to-[#050710]/85" />

      <div className="relative z-10 w-full max-w-md px-6 text-center flex flex-col items-center gap-5">
        <div
          className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border"
          style={{
            borderColor: `${map.accentColor}80`,
            color: map.accentColor,
            backgroundColor: `${map.accentColor}15`
          }}
        >
          {map.icon} Deploying to {map.badge}
        </div>

        <h2 className="text-3xl sm:text-4xl font-black font-['Chakra_Petch'] text-white uppercase tracking-wider drop-shadow-lg">
          {map.name}
        </h2>

        {/* Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden border border-white/15">
          <div
            className="h-full rounded-full transition-all duration-150"
            style={{
              width: `${clampedProgress}%`,
              background: `linear-gradient(90deg, ${map.accentColor}, ${map.accentSecondary})`,
              boxShadow: `0 0 18px ${map.accentColor}aa`
            }}
          />
        </div>

        <div className="w-full flex items-center justify-between text-xs font-mono">
          <span className="text-gray-300 truncate pr-2">
            {statusText || 'Loading 3D environment...'}
          </span>
          <span className="font-bold" style={{ color: map.accentColor }}>
            {clampedProgress}%
          </span>
        </div>
      </div>
    </div>
  );
}
