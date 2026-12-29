import React, { useState } from 'react';
import CarViewer from './CarViewer';
import ColorPicker from './ColorPicker';
import PaintSelector from './PaintSelector';
import TextureSelector from './TextureSelector';
import WheelSelector from './WheelSelector';
import {
  DEFAULT_CAR_CONFIG,
  BODY_COLOR_PRESETS,
  PAINT_FINISHES,
  TEXTURE_PRESETS,
  WHEEL_STYLES,
  WINDOW_TINTS,
  SPOILER_STYLES
} from './carCustomizationData';
import { getModelsByCategory } from '../../models/modelsConfig';
import { RotateCcw, Save, Check, RotateCw } from 'lucide-react';

export default function CustomizationPanel({
  carModelId = 'cyber_blue_car',
  onChangeModel,
  carConfig,
  onChangeConfig,
  onReset,
  onSave,
  saving = false,
  savedMsg = '',
  theme
}) {
  const [autoRotate, setAutoRotate] = useState(true);
  const [leftTab, setLeftTab] = useState('car'); // 'car' | 'paint' | 'texture' | 'parts'

  const carModels = getModelsByCategory('cars');
  const activeCarName = carModels.find(m => m.id === carModelId)?.name || carModelId;

  const cfg = { ...DEFAULT_CAR_CONFIG, ...carConfig };
  const colorName = BODY_COLOR_PRESETS.find(c => c.hex.toLowerCase() === cfg.bodyColor?.toLowerCase())?.name || cfg.bodyColor;
  const finishName = PAINT_FINISHES.find(f => f.id === cfg.paintFinish)?.name || cfg.paintFinish;
  const textureName = TEXTURE_PRESETS.find(t => t.id === cfg.texture)?.name || cfg.texture;
  const wheelName = WHEEL_STYLES.find(w => w.id === cfg.wheelStyle)?.name || cfg.wheelStyle;
  const tintName = WINDOW_TINTS.find(t => t.id === cfg.windowTint)?.name || cfg.windowTint;
  const spoilerName = SPOILER_STYLES.find(s => s.id === cfg.spoilerStyle)?.name || cfg.spoilerStyle;

  return (
    <div className="flex-1 flex flex-row overflow-hidden min-h-0">
      {/* LEFT PANEL: Model, Color, Paint, Texture, Components (compact width for landscape phones) */}
      <div className="w-[240px] sm:w-[270px] lg:w-80 p-2.5 sm:p-3.5 border-r-2 overflow-y-auto space-y-3 shrink-0" style={{ borderColor: theme.border }}>
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-black/35 border" style={{ borderColor: theme.border }}>
          {[
            { id: 'car', label: 'Car' },
            { id: 'paint', label: 'Paint' },
            { id: 'texture', label: 'Livery' },
            { id: 'parts', label: 'Parts' }
          ].map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setLeftTab(t.id)}
              className={`py-1.5 rounded-lg text-xs font-bold transition ${leftTab === t.id ? 'text-black' : 'text-gray-400 hover:text-white'}`}
              style={{ background: leftTab === t.id ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` : 'transparent' }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {leftTab === 'car' && (
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Select Car Chassis</div>
            <div className="grid grid-cols-1 gap-2">
              {carModels.map(m => {
                const selected = m.id === carModelId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeModel?.(m.id)}
                    className="p-3 rounded-xl border text-left flex items-center gap-3 transition hover:bg-white/5"
                    style={{
                      borderColor: selected ? theme.primary : theme.border,
                      backgroundColor: selected ? `${theme.primary}18` : 'rgba(0,0,0,0.28)'
                    }}
                  >
                    <span className="text-2xl">{m.previewImage}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{m.name}</div>
                      <div className="text-[10px] text-gray-400">{m.path ? 'Custom 3D GLB' : 'Procedural Cyber'}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {leftTab === 'paint' && (
          <div className="space-y-4">
            <ColorPicker value={cfg.bodyColor} onChange={(bodyColor) => onChangeConfig({ bodyColor })} theme={theme} />
            <PaintSelector value={cfg.paintFinish} onChange={(paintFinish) => onChangeConfig({ paintFinish })} theme={theme} />
          </div>
        )}

        {leftTab === 'texture' && (
          <TextureSelector value={cfg.texture} onChange={(texture) => onChangeConfig({ texture })} theme={theme} />
        )}

        {leftTab === 'parts' && (
          <WheelSelector config={cfg} onChange={onChangeConfig} theme={theme} />
        )}
      </div>

      {/* CENTER: Interactive 3D Car Viewer */}
      <div className="relative flex-1 min-h-[280px] sm:min-h-[360px] lg:min-h-[440px] bg-[#060911]">
        <CarViewer carModelId={carModelId} carConfig={cfg} accentColor={theme.primary} autoRotate={autoRotate} />

        <button
          type="button"
          onClick={() => setAutoRotate(v => !v)}
          className="absolute top-3 right-3 px-2.5 py-1.5 rounded-xl bg-black/70 border border-white/15 text-[11px] font-bold text-gray-200 flex items-center gap-1 hover:bg-black/90"
        >
          <RotateCw className={`w-3.5 h-3.5 ${autoRotate ? 'animate-spin' : ''}`} style={{ color: theme.primary, animationDuration: '6s' }} />
          <span>{autoRotate ? 'Turntable On' : 'Turntable Off'}</span>
        </button>

        <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 border border-white/10 text-[10px] text-gray-300 pointer-events-none">
          Drag to rotate • Scroll/Pinch to zoom
        </div>
      </div>

      {/* RIGHT PANEL: Spec Summary, Reset & Save */}
      <div className="w-full lg:w-64 p-4 border-t lg:border-t-0 lg:border-l flex flex-col justify-between gap-4 bg-black/20" style={{ borderColor: theme.border }}>
        <div className="space-y-3">
          <div className="text-xs font-black uppercase tracking-wider font-['Chakra_Petch']" style={{ color: theme.primary }}>
            Current Configuration
          </div>

          <div className="space-y-2 text-xs rounded-2xl border p-3 bg-black/30" style={{ borderColor: theme.border }}>
            <div className="flex justify-between gap-2">
              <span className="text-gray-400">Car Model</span>
              <span className="font-bold text-white truncate max-w-[130px]">{activeCarName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-400">Body Color</span>
              <span className="font-bold text-white flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: cfg.bodyColor }} />
                {colorName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-400">Finish</span>
              <span className="font-bold text-white">{finishName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-400">Texture</span>
              <span className="font-bold text-white">{textureName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-400">Wheels</span>
              <span className="font-bold text-white">{wheelName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-400">Windows</span>
              <span className="font-bold text-white">{tintName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-gray-400">Spoiler</span>
              <span className="font-bold text-white">{spoilerName}</span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {savedMsg && (
            <div className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1">
              <Check className="w-3.5 h-3.5" /> {savedMsg}
            </div>
          )}

          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="w-full py-2.5 rounded-xl font-bold text-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-1.5 transition hover:scale-[1.02] disabled:opacity-50"
            style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="w-full py-2 rounded-xl border text-xs font-bold text-gray-300 hover:bg-white/10 flex items-center justify-center gap-1.5 transition"
            style={{ borderColor: theme.border }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Default</span>
          </button>
        </div>
      </div>
    </div>
  );
}
