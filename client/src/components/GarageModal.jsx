import React, { Suspense, useState, useEffect } from 'react';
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md">
      <div
        className="w-full max-w-6xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
        style={{ backgroundColor: theme.bgCard, borderColor: theme.border, color: theme.text }}
      >
        {/* Top Header + Mode Tabs */}
        <div className="px-4 sm:px-6 py-3.5 border-b flex items-center justify-between gap-3 flex-wrap" style={{ borderColor: theme.border }}>
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5" style={{ color: theme.primary }} />
            <h2 className="text-lg sm:text-xl font-black font-['Chakra_Petch']">3D CYBER GARAGE</h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => { sound.click(); setCategory('cars'); }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${category === 'cars' ? 'text-black' : 'text-gray-300 hover:bg-white/5'}`}
              style={{
                borderColor: category === 'cars' ? theme.primary : theme.border,
                background: category === 'cars' ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` : 'transparent'
              }}
            >
              <Car className="w-3.5 h-3.5" /> Car Configurator
            </button>
            <button
              onClick={() => { sound.click(); setCategory('robots'); }}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${category === 'robots' ? 'text-black' : 'text-gray-300 hover:bg-white/5'}`}
              style={{
                borderColor: category === 'robots' ? theme.primary : theme.border,
                background: category === 'robots' ? `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` : 'transparent'
              }}
            >
              <Bot className="w-3.5 h-3.5" /> Characters &amp; Weapons
            </button>

            <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 ml-1">
              <X className="w-5 h-5" />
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
          <div className="flex-1 flex flex-col sm:flex-row overflow-hidden min-h-0">
            <div className="relative w-full sm:w-1/2 h-52 sm:h-auto sm:min-h-[260px] md:min-h-[420px] bg-[#060911] border-b sm:border-b-0 sm:border-r shrink-0" style={{ borderColor: theme.border }}>
              <Canvas shadows dpr={[1, 1.5]} camera={{ position: [2.8, 1.4, 3.6], fov: 46 }}>
                <Suspense fallback={null}>
                  <RobotPreviewStage color={robotColor} weaponType={previewWeapon} />
                </Suspense>
              </Canvas>
              <div className="absolute bottom-3 left-3 flex gap-1.5">
                <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border bg-cyan-400 text-black border-cyan-300">
                  idle
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewWeapon('plasma')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border transition ${previewWeapon === 'plasma' ? 'bg-white text-black border-white' : 'bg-black/70 text-gray-300 border-white/15'}`}
                >
                  🔫 Gun
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewWeapon('rocket')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase border transition ${previewWeapon === 'rocket' ? 'bg-white text-black border-white' : 'bg-black/70 text-gray-300 border-white/15'}`}
                >
                  🚀 Rocket
                </button>
              </div>
            </div>
            <div className="flex-1 p-5 flex flex-col justify-between space-y-4 overflow-y-auto">
              <div className="space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400">Select Robot Skin</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {robotModels.map(m => (
                    <button
                      key={m.id}
                      onClick={() => { sound.click(); setRobotModelId(m.id); }}
                      className="p-3 rounded-xl border text-left flex items-center gap-2.5 transition hover:bg-white/5"
                      style={{
                        borderColor: m.id === robotModelId ? theme.primary : theme.border,
                        backgroundColor: m.id === robotModelId ? `${theme.primary}15` : `${theme.bgSecondary}60`
                      }}
                    >
                      <span className="text-2xl">{m.previewImage}</span>
                      <div className="text-xs font-bold text-white">{m.name}</div>
                    </button>
                  ))}
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Armor Color</div>
                  <div className="flex flex-wrap gap-2">
                    {CAR_COLOR_PRESETS.map(hex => (
                      <button
                        key={hex}
                        onClick={() => { sound.click(); setRobotColor(hex); }}
                        className={`w-8 h-8 rounded-full border-2 transition ${robotColor === hex ? 'scale-110 ring-2 ring-white' : 'border-white/20'}`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="pt-3 border-t flex items-center gap-3" style={{ borderColor: theme.border }}>
                {savedMsg && <span className="text-xs font-bold text-emerald-400 flex items-center gap-1"><Check className="w-4 h-4" /> {savedMsg}</span>}
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="ml-auto px-6 py-3 rounded-xl font-bold text-black text-xs uppercase tracking-wider shadow-lg"
                  style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}
                >
                  {saving ? 'Saving...' : 'Save Loadout'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
