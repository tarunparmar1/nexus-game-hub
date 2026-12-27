// ============================================================================
// DEDICATED FPS MAP SELECTION SCREEN
// Displays 3 large map cards with preview screenshots, descriptions, selection
// state indicator, and PLAY button to launch into the selected map.
// ============================================================================

import React from 'react';
import { CheckCircle2, MapPin, Play, ShieldCheck, X } from 'lucide-react';
import { FPS_MAPS, getMapById } from '../maps/mapConfig';

export default function MapSelectionScreen({
  selectedMapId,
  onSelectMap,
  onPlay,
  onClose = null,
  isInMatch = false
}) {
  const activeMap = getMapById(selectedMapId);

  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-[#060812]/95 backdrop-blur-md p-4 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-6xl mx-auto my-auto flex flex-col gap-5 sm:gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[10px] font-black tracking-widest uppercase mb-2">
              <MapPin className="w-3 h-3" />
              Select Combat Environment
            </div>
            <h1 className="text-2xl sm:text-4xl font-black font-['Chakra_Petch'] tracking-wide text-white uppercase">
              Choose Your Map
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1">
              Select a battlefield below and deploy. All three maps feature unique terrain, lighting, architecture, and cover.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-gray-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>
                Selected:{' '}
                <strong className="text-white">{activeMap.name}</strong>
              </span>
            </div>
            {onClose && isInMatch && (
              <button
                onClick={onClose}
                aria-label="Return to match"
                className="p-2 rounded-xl border border-white/15 bg-white/5 text-gray-300 hover:bg-white/10 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* 3 Large Map Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {FPS_MAPS.map((map) => {
            const isSelected = map.id === selectedMapId;
            return (
              <div
                key={map.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectMap(map.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectMap(map.id);
                  }
                }}
                className={`group relative rounded-2xl overflow-hidden border-2 transition-all duration-200 cursor-pointer flex flex-col bg-[#0c1020] ${
                  isSelected
                    ? 'scale-[1.02] shadow-2xl'
                    : 'border-white/10 hover:border-white/30 hover:-translate-y-0.5 opacity-90 hover:opacity-100'
                }`}
                style={
                  isSelected
                    ? {
                        borderColor: map.accentColor,
                        boxShadow: `0 0 32px ${map.accentColor}38`
                      }
                    : undefined
                }
              >
                {/* Preview Screenshot */}
                <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                  <img
                    src={map.previewImage}
                    alt={`${map.name} preview`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c1020] via-transparent to-black/30" />

                  {/* Theme Badge */}
                  <span
                    className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-black tracking-widest uppercase backdrop-blur-md border"
                    style={{
                      backgroundColor: 'rgba(6, 8, 18, 0.72)',
                      borderColor: `${map.accentColor}88`,
                      color: map.accentColor
                    }}
                  >
                    {map.icon} {map.badge}
                  </span>

                  {/* Clear Selection Indicator */}
                  {isSelected && (
                    <div
                      className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider text-black shadow-lg"
                      style={{ backgroundColor: map.accentColor }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Selected
                    </div>
                  )}
                </div>

                {/* Card Body */}
                <div className="flex-1 flex flex-col p-4 sm:p-5 gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-black font-['Chakra_Petch'] text-white tracking-wide uppercase">
                      {map.name}
                    </h2>
                    <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">
                      {map.description}
                    </p>
                  </div>

                  {/* Environment Feature Chips */}
                  <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
                    {map.features.map((feat) => (
                      <span
                        key={feat}
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-white/5 border border-white/10 text-gray-300"
                      >
                        {feat}
                      </span>
                    ))}
                  </div>

                  {/* Select Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectMap(map.id);
                    }}
                    className={`mt-2 w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition flex items-center justify-center gap-2 border ${
                      isSelected
                        ? 'text-black shadow-md'
                        : 'bg-white/5 border-white/15 text-white hover:bg-white/15'
                    }`}
                    style={
                      isSelected
                        ? {
                            backgroundColor: map.accentColor,
                            borderColor: map.accentColor
                          }
                        : undefined
                    }
                  >
                    {isSelected ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Selected
                      </>
                    ) : (
                      'Select Map'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Action Bar with Prominent PLAY Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
          <div className="text-xs text-gray-400 text-center sm:text-left">
            Ready to deploy to{' '}
            <span
              className="font-bold"
              style={{ color: activeMap.accentColor }}
            >
              {activeMap.name}
            </span>
            . Click <strong className="text-white">PLAY</strong> to load the environment and spawn.
          </div>

          <button
            type="button"
            onClick={onPlay}
            className="w-full sm:w-auto min-w-[210px] px-8 py-3.5 rounded-xl font-black font-['Chakra_Petch'] text-base uppercase tracking-widest text-black flex items-center justify-center gap-2.5 transition transform hover:scale-105 active:scale-95 shadow-xl cursor-pointer"
            style={{
              background: `linear-gradient(135deg, ${activeMap.accentColor}, ${activeMap.accentSecondary})`,
              boxShadow: `0 0 28px ${activeMap.accentColor}55`
            }}
          >
            <Play className="w-5 h-5 fill-current" />
            {isInMatch ? 'Load Map' : 'Play'}
          </button>
        </div>
      </div>
    </div>
  );
}
