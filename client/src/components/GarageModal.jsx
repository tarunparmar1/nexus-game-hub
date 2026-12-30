import React, { Suspense, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { getModelsByCategory, CAR_COLOR_PRESETS } from '../models/modelsConfig';
import CharacterWithGun from './CharacterWithGun';
import CustomizationPanel from './car-configurator/CustomizationPanel';
import { DEFAULT_CAR_CONFIG } from './car-configurator/carCustomizationData';
import { sound } from '../utils/audio';
import { X, Check, Car, Bot, Sparkles } from 'lucide-react';

function RobotPreviewStage({ color, weaponType = 'plasma' }) {
  return (
    <>
      <color attach="background" args={['#060911']} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[6, 10, 6]} intensity={1.4} castShadow />
      <pointLight position={[-5, 4, -5]} intensity={1.1} color={color || '#ff007f'} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.45, 0]} receiveShadow>
        <circleGeometry args={[4.2, 48]} />
        <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.3} />
      </mesh>
      <gridHelper args={[10, 16, '#1e293b', '#0f172a']} position={[0, -0.44, 0]} />

      <CharacterWithGun
        accentColor={color || '#00f0ff'}
        weaponType={weaponType}
        targetHeight={2.3}
        groundOffset={-0.45}
        gunLength={1.2}
        isMoving={false}
        isRunning={false}
        isShooting={false}
        isReloading={false}
      />

      <OrbitControls target={[0, 0.65, 0]} enablePan={false} minDistance={2.4} maxDistance={8.5} autoRotate autoRotateSpeed={1.2} />
    </>
  );
}

export default function GarageModal({ isOpen, onClose }) {
  const { user, updateProfile } = useAuth();
  const { theme } = useTheme();

  const [category, setCategory] = useState('cars');
  const [carModelId, setCarModelId] = useState('cyber_blue_car');
  const [carConfig, setCarConfig] = useState({ ...DEFAULT_CAR_CONFIG });
  const [robotModelId, setRobotModelId] = useState('nexus_striker_bot');
  const [robotColor, setRobotColor] = useState('#ff007f');
  const [previewWeapon, setPreviewWeapon] = useState('plasma');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (user?.loadout) {
      if (user.loadout.carModelId) setCarModelId(user.loadout.carModelId);
      if (user.loadout.carConfig) {
        setCarConfig({ ...DEFAULT_CAR_CONFIG, ...user.loadout.carConfig });
      } else if (user.loadout.carColor) {
        setCarConfig(prev => ({ ...prev, bodyColor: user.loadout.carColor }));
      }
      if (user.loadout.robotModelId) setRobotModelId(user.loadout.robotModelId);
      if (user.loadout.robotColor) setRobotColor(user.loadout.robotColor);
    }
  }, [user, isOpen]);

  // Lock body scroll while full-screen Garage is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const robotModels = getModelsByCategory('robots');

  const handleSave = async () => {
    setSaving(true);
    sound.click();
    try {
      await updateProfile({
        loadout: {
          carModelId,
          carColor: carConfig.bodyColor,
          carConfig,
          robotModelId,
          robotColor
        }
      });
      setSavedMsg('Saved!');
      sound.win();
      setTimeout(() => setSavedMsg(''), 2500);
    } catch {
      sound.lose();
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] w-full h-[100dvh] m-0 p-0 flex flex-col overflow-hidden bg-[#060913]">
      <div
        className="w-full h-full overflow-hidden flex flex-col"
        style={{ backgroundColor: theme.bgCard, color: theme.text }}
      >
        {/* Full-Screen Header Bar */}
        <div
          className="px-3 sm:px-5 py-2 border-b-2 flex items-center justify-between gap-2 shrink-0"
          style={{
            borderColor: theme.border,
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left, 0px))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right, 0px))'
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 shrink-0" style={{ color: theme.primary }} />
            <h2 className="font-pixel text-[11px] sm:text-sm font-bold tracking-wider truncate">3D GARAGE</h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => { sound.click(); setCategory('cars'); }}
              className={`px-2.5 py-1 rounded-lg border-2 text-[10px] sm:text-xs font-bold flex items-center gap-1 transition ${category === 'cars' ? 'text-black' : 'text-gray-300 hover:bg-white/5'}`}
              style={{
                borderColor: category === 'cars' ? theme.primary : theme.border,
                background: category === 'cars' ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` : 'transparent'
              }}
            >
              <Car className="w-3.5 h-3.5" /> Cars
            </button>
            <button
              onClick={() => { sound.click(); setCategory('robots'); }}
              className={`px-2.5 py-1 rounded-lg border-2 text-[10px] sm:text-xs font-bold flex items-center gap-1 transition ${category === 'robots' ? 'text-black' : 'text-gray-300 hover:bg-white/5'}`}
              style={{
                borderColor: category === 'robots' ? theme.primary : theme.border,
                background: category === 'robots' ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` : 'transparent'
              }}
            >
              <Bot className="w-3.5 h-3.5" /> Hero
            </button>

            <button
              onClick={onClose}
              aria-label="Close garage"
              className="p-1.5 rounded-lg border border-white/15 bg-rose-500/15 text-rose-300 hover:bg-rose-500/30 ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {category === 'cars' ? (
          <CustomizationPanel
            carModelId={carModelId}
            onChangeModel={(id) => { sound.click(); setCarModelId(id); }}
            carConfig={carConfig}
            onChangeConfig={(patch) => setCarConfig(prev => ({ ...prev, ...patch }))}
            onReset={() => { sound.click(); setCarModelId('cyber_blue_car'); setCarConfig({ ...DEFAULT_CAR_CONFIG }); }}
            onSave={handleSave}
            saving={saving}
            savedMsg={savedMsg}
            theme={theme}
          />
        ) : (
          <div className="flex-1 flex flex-col landscape:flex-row md:flex-row overflow-hidden min-h-0">
            <div className="relative flex-1 min-w-0 min-h-[210px] landscape:min-h-0 bg-[#060911] border-b-2 landscape:border-b-0 landscape:border-r-2 md:border-b-0 md:border-r-2" style={{ borderColor: theme.border }}>
              <Canvas shadows dpr={[1, 1.5]} camera={{ position: [2.8, 1.4, 3.6], fov: 46 }}>
                <Suspense fallback={null}>
                  <RobotPreviewStage color={robotColor} weaponType={previewWeapon} />
                </Suspense>
              </Canvas>
              <div className="absolute bottom-2 left-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewWeapon('plasma')}
                  className={`px-2 py-1 rounded border text-[9px] font-bold uppercase transition ${previewWeapon === 'plasma' ? 'bg-cyan-400 text-black border-cyan-300' : 'bg-black/75 text-gray-300 border-white/20'}`}
                >
                  Gun
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewWeapon('rocket')}
                  className={`px-2 py-1 rounded border text-[9px] font-bold uppercase transition ${previewWeapon === 'rocket' ? 'bg-cyan-400 text-black border-cyan-300' : 'bg-black/75 text-gray-300 border-white/20'}`}
                >
                  Rocket
                </button>
              </div>
            </div>
            <div className="w-full landscape:w-[260px] md:w-80 p-3 flex flex-col justify-between gap-2 overflow-y-auto shrink-0 min-h-0">
              <div className="space-y-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Robot Skin</div>
                <div className="grid grid-cols-1 gap-1.5">
                  {robotModels.map(m => (
                    <button
                      key={m.id}
                      onClick={() => { sound.click(); setRobotModelId(m.id); }}
                      className="p-2 rounded-lg border-2 text-left flex items-center gap-2 transition hover:bg-white/5"
                      style={{
                        borderColor: m.id === robotModelId ? theme.primary : theme.border,
                        backgroundColor: m.id === robotModelId ? `${theme.primary}15` : `${theme.bgSecondary}60`
                      }}
                    >
                      <Bot className="w-4 h-4 text-cyan-300 shrink-0" />
                      <div className="text-xs font-bold text-white truncate">{m.name}</div>
                    </button>
                  ))}
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">Armor Color</div>
                  <div className="flex flex-wrap gap-1.5">
                    {CAR_COLOR_PRESETS.map(hex => (
                      <button
                        key={hex}
                        onClick={() => { sound.click(); setRobotColor(hex); }}
                        className={`w-6 h-6 rounded-full border-2 transition ${robotColor === hex ? 'scale-110 ring-2 ring-white' : 'border-white/20'}`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="pt-2 border-t flex items-center gap-2" style={{ borderColor: theme.border }}>
                {savedMsg && <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1"><Check className="w-3.5 h-3.5" /> {savedMsg}</span>}
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="pixel-btn ml-auto px-4 py-2 rounded-lg font-bold text-black text-[11px] uppercase tracking-wider"
                  style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
