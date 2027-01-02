import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { ROCKET_LEAGUE_ARENAS, ROBOT_ARENA_MAPS } from '../config/arenas';
import { sound } from '../utils/audio';
import {
  Gamepad2, Users, Bot, Globe, Plus, Sparkles,
  ArrowRight, Radio, Crosshair, HelpCircle, Loader2, X, Car,
  Grid3X3, Gem, Zap, Lock, Play, MapPin, Disc3, Dices, Mountain
} from 'lucide-react';

const GarageModal = lazy(() => import('./GarageModal'));

const GAME_ICON_MAP = {
  rocket_league: Car,
  robot_arena: Crosshair,
  air_hockey: Disc3,
  ludo: Dices,
  racing: Mountain,
  connect4: Grid3X3,
  battleship: Gem,
  snake: Zap
};

export const GAMES = [
  {
    id: 'rocket_league',
    title: 'CAR BALL',
    subtitle: 'Cyberball Arena',
    genre: '3D Car Football (1v1–4v4)',
    previewImage: '/images/games/car_ball.jpg',
    players: '2–8 Players • Team Match',
    is3D: true,
    maxPlayers: 8,
    isTeam: true,
    hasDuration: true,
    description: 'Pilot futuristic boost-powered cars in a neon 3D stadium! Use Nitro, Magnetic Strike, Power Shot, Air Dash & Shield to dominate in 1v1–4v4.',
    bgGradient: 'from-cyan-500/20 via-blue-600/15 to-purple-600/15',
    accentColor: '#00d4ff'
  },
  {
    id: 'robot_arena',
    title: 'BulletZone',
    subtitle: 'Cyber Warfare',
    genre: '3D FPS Deathmatch (FFA)',
    previewImage: '/images/maps/abandoned_city.jpg',
    players: '2–8 Players • Free-For-All',
    is3D: true,
    maxPlayers: 8,
    isTeam: false,
    hasDuration: true,
    description: 'Fast-paced 3D first-person hoverboard combat! Battle across Abandoned City, Desert Military Base, and Futuristic Arena.',
    bgGradient: 'from-purple-600/25 via-indigo-600/15 to-transparent',
    accentColor: '#a855f7'
  },
  {
    id: 'racing',
    title: 'Mountain Racing 3D',
    subtitle: 'Forest Highway',
    genre: '3D Arcade Racing (1–8P)',
    previewImage: '/images/games/mountain_racing.png',
    players: '1–8 Players • 1 Lap',
    is3D: true,
    maxPlayers: 8,
    isTeam: false,
    description: 'Race across a winding Mountain Forest Highway with 3 selectable cars, dynamic weather, obstacles, drifting physics, and 3 camera modes.',
    bgGradient: 'from-emerald-500/20 via-cyan-600/15 to-amber-500/15',
    accentColor: '#10b981'
  },
  {
    id: 'air_hockey',
    title: 'Air Hockey Arena',
    subtitle: '4-Player Neon Table',
    genre: '2D Arcade Multiplayer',
    previewImage: '/images/games/air_hockey.svg',
    players: '2–4 Players • FFA Arena',
    maxPlayers: 4,
    isTeam: false,
    hasDuration: true,
    description: 'Fast-paced top-down neon air hockey for up to 4 players. Defend your goal, bank shots off rounded walls, and dominate the arena.',
    bgGradient: 'from-cyan-500/25 via-purple-600/20 to-amber-500/15',
    accentColor: '#00f0ff'
  },
  {
    id: 'ludo',
    title: 'Ludo Arena',
    subtitle: 'Traditional Indian Rules',
    genre: 'Board Strategy (2–4P)',
    previewImage: '/images/games/ludo.svg',
    players: '2–4 Players • Online or AI',
    maxPlayers: 4,
    isTeam: false,
    description: 'Classic Indian Ludo with safe star zones, captures, extra turns, 3-consecutive-sixes rule, and smart AI bots.',
    bgGradient: 'from-red-500/20 via-amber-500/15 to-blue-500/20',
    accentColor: '#eab308'
  },
  {
    id: 'connect4',
    title: 'Connect 4 Master',
    genre: 'Turn-Based Strategy',
    previewImage: '/images/games/connect4.jpg',
    players: '1v1 Online or vs AI Bot',
    maxPlayers: 2,
    description: 'Outsmart your opponent by chaining 4 discs horizontally, vertically or diagonally with Minimax AI.',
    bgGradient: 'from-blue-600/20 via-cyan-600/10 to-transparent',
    accentColor: '#38bdf8'
  },
  {
    id: 'battleship',
    title: 'Find Diamond',
    genre: 'Tactical Grid Combat',
    previewImage: '/images/games/find_diamond.jpg',
    players: '1v1 Fog of War',
    maxPlayers: 2,
    description: 'Hide your diamonds on a secret 10x10 grid and scan opponent tiles to find all hidden diamonds first.',
    bgGradient: 'from-emerald-600/20 via-teal-600/10 to-transparent',
    accentColor: '#10b981'
  },
  {
    id: 'snake',
    title: 'Cyber Snake: Arena Duel',
    genre: 'Retro Multiplayer Reflex',
    previewImage: '/images/games/cyber_snake.svg',
    players: '1v1 Online or vs AI Bot',
    maxPlayers: 2,
    hasRounds: true,
    description: 'Slither at high speed, collect glowing energy orbs, out-maneuver your rival, and trap them to 3 rounds.',
    bgGradient: 'from-cyan-600/20 via-purple-600/10 to-transparent',
    accentColor: '#22d3ee'
  }
];

const FEATURED_MAPS = [
  { id: 'abandoned_city', name: 'Abandoned City', tag: 'Urban Ruins', image: '/images/maps/abandoned_city.jpg', accent: '#38bdf8' },
  { id: 'desert_military_base', name: 'Desert Military Base', tag: 'Outpost', image: '/images/maps/desert_military_base.jpg', accent: '#f59e0b' },
  { id: 'futuristic_arena', name: 'Futuristic Arena', tag: 'Sci-Fi Lab', image: '/images/maps/futuristic_arena.jpg', accent: '#a855f7' }
];

export default function LobbyView({ onOverlayChange = null }) {
  const {
    publicRooms,
    inQueue,
    joinMatchmaking,
    leaveMatchmaking,
    createRoom,
    joinRoom
  } = useSocket();
  const { user, isAuthenticated } = useAuth();
  const { theme, gameThemes } = useTheme();

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedGameForCreate, setSelectedGameForCreate] = useState('rocket_league');
  const [customRoomName, setCustomRoomName] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [roomPassword, setRoomPassword] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [durationPreset, setDurationPreset] = useState(300);
  const [customDurationMin, setCustomDurationMin] = useState(5);
  const [botDifficulty, setBotDifficulty] = useState('medium');
  const [rounds, setRounds] = useState(3);
  const [countdownSec, setCountdownSec] = useState(3);
  const [allowSpectators, setAllowSpectators] = useState(true);
  const [maxSpectators, setMaxSpectators] = useState(4);
  const [allowBots, setAllowBots] = useState(true);
  const [gameMode, setGameMode] = useState('team');
  const [killLimit, setKillLimit] = useState(25);
  const [abilitiesEnabled, setAbilitiesEnabled] = useState(true);
  const [respawnDelay, setRespawnDelay] = useState(3);
  const [arenaId, setArenaId] = useState('cyber_stadium');
  const [creating, setCreating] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinPasswordInput, setJoinPasswordInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [garageOpen, setGarageOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('All');

  const CATEGORIES = ['All', 'Racing', 'Shooting', 'Strategy', 'Board Games', 'Multiplayer', 'Sports', 'Casual'];
  const GAME_CATEGORY_MAP = {
    rocket_league: ['Sports', 'Multiplayer'],
    robot_arena: ['Shooting', 'Multiplayer'],
    racing: ['Racing', 'Multiplayer'],
    air_hockey: ['Sports', 'Casual', 'Multiplayer'],
    ludo: ['Board Games', 'Strategy', 'Casual'],
    connect4: ['Strategy', 'Board Games', 'Casual'],
    battleship: ['Strategy', 'Casual'],
    snake: ['Casual', 'Multiplayer']
  };
  const GAME_BADGE_MAP = {
    racing: { label: 'NEW', bg: '#00F5D4', fg: '#090B12' },
    rocket_league: { label: 'TRENDING', bg: '#FF3864', fg: '#FFFFFF' },
    robot_arena: { label: 'POPULAR', bg: '#FFD166', fg: '#090B12' },
    ludo: { label: 'NEW', bg: '#00F5D4', fg: '#090B12' },
    air_hockey: { label: 'POPULAR', bg: '#FFD166', fg: '#090B12' }
  };
  const filteredGames =
    activeCategory === 'All'
      ? GAMES
      : GAMES.filter((g) => (GAME_CATEGORY_MAP[g.id] || []).includes(activeCategory));
  const onlineCount = (publicRooms || []).reduce((acc, r) => acc + (r.playersCount || 0), 0);

  // Tell App when Garage or Create Room modal is open so Navbar/Footer stay hidden
  useEffect(() => {
    if (onOverlayChange) {
      onOverlayChange(Boolean(garageOpen || createModalOpen));
    }
    return () => {
      if (onOverlayChange) onOverlayChange(false);
    };
  }, [garageOpen, createModalOpen, onOverlayChange]);

  const activeCreateGame = GAMES.find(g => g.id === selectedGameForCreate) || GAMES[0];

  // Quick Match handler
  const handleQuickMatch = (gameId) => {
    sound.click();
    const g = GAMES.find(x => x.id === gameId);
    joinMatchmaking(gameId, {
      targetPlayers: g?.is3D ? 4 : 2,
      botFallbackSeconds: 7
    });
  };

  // Open Create Dialog
  const handleOpenCreateModal = (gameId) => {
    sound.click();
    const g = GAMES.find(x => x.id === gameId);
    setSelectedGameForCreate(gameId);
    setCustomRoomName(`${user?.username || 'Player'}'s ${g?.is3D ? 'Cyber Arena' : 'Arena'}`);
    setMaxPlayers(g?.maxPlayers > 2 ? 4 : 2);
    setGameMode(g?.isTeam ? 'team' : 'individual');
    setArenaId(gameId === 'rocket_league' ? 'cyber_stadium' : 'cyber_facility');
    setRoomPassword('');
    setDurationPreset(300);
    setCreateModalOpen(true);
  };

  const handleConfirmCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    sound.click();
    const finalDuration = durationPreset === 'custom'
      ? Math.max(60, Math.min(1800, Number(customDurationMin) * 60))
      : Number(durationPreset);
    try {
      await createRoom(selectedGameForCreate, isPublic, customRoomName, {
        maxPlayers: activeCreateGame.maxPlayers > 2 ? maxPlayers : 2,
        password: !isPublic ? roomPassword : '',
        settings: {
          gameMode,
          duration: finalDuration,
          botDifficulty,
          rounds,
          countdown: countdownSec,
          allowSpectators,
          maxSpectators,
          allowBots,
          killLimit,
          abilitiesEnabled,
          respawnDelay,
          arenaId
        }
      });
      setCreateModalOpen(false);
    } catch {
      sound.lose();
    } finally {
      setCreating(false);
    }
  };

  const handleJoinPublicRoom = (code, hasPassword = false, asSpectator = false) => {
    sound.click();
    setJoinError('');
    let pw = '';
    if (hasPassword) {
      pw = window.prompt('Enter room password:') || '';
    }
    joinRoom(code, { password: pw, asSpectator }).catch(err => setJoinError(String(err || 'Failed to join')));
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    sound.click();
    setJoinError('');
    joinRoom(joinCodeInput.trim().toUpperCase(), { password: joinPasswordInput })
      .then(() => { setJoinCodeInput(''); setJoinPasswordInput(''); })
      .catch(err => setJoinError(String(err || 'Room not found')));
  };

  return (
    <div className="min-h-screen bg-[#090B12] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-12">
        {/* HERO SECTION — Solid Flat Arcade Colors (Zero Gradients) */}
        <section className="rounded-3xl bg-[#111522] border-2 border-[#232B42] p-6 sm:p-10 lg:p-12 relative overflow-hidden">
          {/* Decorative Solid Pixel Corner Squares */}
          <div className="hidden sm:grid grid-cols-3 gap-2 absolute top-6 right-6 opacity-90 pointer-events-none">
            <span className="w-4 h-4 bg-[#00F5D4]" />
            <span className="w-4 h-4 bg-[#171C2B] border border-[#2C3552]" />
            <span className="w-4 h-4 bg-[#FF3864]" />
            <span className="w-4 h-4 bg-[#171C2B] border border-[#2C3552]" />
            <span className="w-4 h-4 bg-[#FFD166]" />
            <span className="w-4 h-4 bg-[#00F5D4]" />
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-5">
              {/* Status Pills */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#171C2B] border border-[#00F5D4] text-[#00F5D4] text-[11px] font-bold uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-[#00F5D4] animate-pulse" />
                  <span>Live Gaming</span>
                </span>
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#171C2B] border border-[#2C3552] text-[#FFD166] text-[11px] font-bold uppercase tracking-wider">
                  <Users className="w-3.5 h-3.5" />
                  <span>{onlineCount} Online Players</span>
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black font-['Chakra_Petch'] tracking-tight leading-[1.02] text-white">
                YOUR WORLD. <br />
                <span className="text-[#00F5D4]">YOUR GAMES.</span> <br />
                <span className="text-[#FF3864]">YOUR ARENA.</span>
              </h1>

              <p className="text-sm sm:text-base text-[#9299AA] max-w-xl leading-relaxed">
                Enter the ultimate gaming universe. Challenge friends, compete with players and become a legend.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => handleQuickMatch('racing')}
                  className="px-6 py-3 rounded-xl bg-[#00F5D4] hover:bg-[#00d8bb] text-[#090B12] font-pixel text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play Now</span>
                </button>
                <a
                  href="#pick-your-game"
                  className="px-6 py-3 rounded-xl bg-[#171C2B] hover:bg-[#20273b] border-2 border-[#FF3864] text-white font-pixel text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition"
                >
                  <Gamepad2 className="w-4 h-4 text-[#FF3864]" />
                  <span>Explore Games</span>
                </a>
                <button
                  onClick={() => { sound.click(); setGarageOpen(true); }}
                  className="px-4 py-3 rounded-xl bg-[#171C2B] hover:bg-[#20273b] border-2 border-[#2C3552] text-[#FFD166] font-pixel text-[11px] font-bold uppercase tracking-wider flex items-center gap-2 transition cursor-pointer"
                >
                  <Car className="w-4 h-4" />
                  <span>3D Garage</span>
                </button>
              </div>
            </div>

            {/* Hero Arcade Cabinet Preview Tile */}
            <div className="hidden lg:flex lg:col-span-4 flex-col gap-3">
              <div className="rounded-2xl bg-[#171C2B] border-2 border-[#00F5D4] p-3 overflow-hidden">
                <img
                  src="/images/games/mountain_racing.png"
                  alt="Mountain Racing 3D"
                  className="w-full h-40 object-cover rounded-xl"
                />
                <div className="pt-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#00F5D4]">Featured Track</div>
                    <div className="text-sm font-black font-['Chakra_Petch'] text-white">Mountain Racing 3D</div>
                  </div>
                  <button
                    onClick={() => handleQuickMatch('racing')}
                    className="px-3 py-1.5 rounded-lg bg-[#FF3864] text-white text-[11px] font-bold uppercase cursor-pointer"
                  >
                    Race
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* GAMING CATEGORIES */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => { sound.click(); setActiveCategory(cat); }}
                  className={`px-4 py-2 rounded-xl border-2 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
                    active
                      ? 'bg-[#00F5D4] border-[#00F5D4] text-[#090B12]'
                      : 'bg-[#171C2B] border-[#242C42] text-[#9299AA] hover:text-white hover:border-[#00F5D4]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* FEATURED GAMES SECTION */}
        <section id="pick-your-game" className="space-y-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#FFD166]">Arcade Collection</span>
              <h2 className="text-2xl sm:text-3xl font-black font-['Chakra_Petch'] text-white tracking-wide">
                PICK YOUR GAME
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#9299AA]">
              {filteredGames.length} {filteredGames.length === 1 ? 'Game' : 'Games'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGames.map((game) => {
              const GameIcon = GAME_ICON_MAP[game.id] || Gamepad2;
              const badge = GAME_BADGE_MAP[game.id];
              return (
                <div
                  key={game.id}
                  className="rounded-2xl bg-[#171C2B] border-2 border-[#242C42] hover:border-[#00F5D4] overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 group"
                >
                  {/* Thumbnail */}
                  <div className="relative h-44 w-full overflow-hidden bg-[#090B12] border-b-2 border-[#242C42]">
                    {game.previewImage ? (
                      <img
                        src={game.previewImage}
                        alt={`${game.title} preview`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#111522] flex items-center justify-center">
                        <GameIcon className="w-12 h-12 text-[#00F5D4]" />
                      </div>
                    )}
                    {badge && (
                      <span
                        className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider"
                        style={{ backgroundColor: badge.bg, color: badge.fg }}
                      >
                        {badge.label}
                      </span>
                    )}
                    {game.is3D && (
                      <span className="absolute top-3 right-3 px-2 py-1 rounded-md bg-[#090B12] border border-[#00F5D4] text-[#00F5D4] text-[10px] font-black uppercase">
                        3D
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-[#111522] border border-[#2C3552] flex items-center justify-center text-[#00F5D4] shrink-0">
                          <GameIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-lg font-black font-['Chakra_Petch'] text-white truncate">
                            {game.title}
                          </h3>
                          <span className="text-[11px] font-semibold text-[#9299AA] block truncate">
                            {game.genre}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-[#9299AA] leading-relaxed line-clamp-2">
                        {game.description}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-[11px] font-semibold text-[#FFD166]">
                        <Users className="w-3.5 h-3.5" />
                        <span>{game.players}</span>
                      </div>

                      <div className="pt-3 border-t border-[#242C42] flex items-center gap-2">
                        <button
                          onClick={() => handleQuickMatch(game.id)}
                          className="flex-1 py-2.5 rounded-xl bg-[#00F5D4] hover:bg-[#00d8bb] text-[#090B12] font-pixel text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Play</span>
                        </button>
                        <button
                          onClick={() => handleOpenCreateModal(game.id)}
                          className="px-3.5 py-2.5 rounded-xl bg-[#111522] hover:bg-[#20273b] border border-[#2C3552] text-white text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Room</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* FEATURED 3D BATTLEFIELDS */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#FF3864]" />
            <h2 className="text-xl font-black font-['Chakra_Petch'] tracking-wide text-white uppercase">
              Featured Battlefields
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {FEATURED_MAPS.map((m) => (
              <button
                key={m.id}
                onClick={() => handleQuickMatch('robot_arena')}
                className="rounded-2xl bg-[#171C2B] border-2 border-[#242C42] hover:border-[#FF3864] overflow-hidden text-left group transition cursor-pointer"
              >
                <img
                  src={m.image}
                  alt={m.name}
                  className="w-full h-36 object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-widest text-[#FFD166]">
                      {m.tag}
                    </div>
                    <div className="text-sm font-black font-['Chakra_Petch'] text-white">
                      {m.name}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#00F5D4] group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* MULTIPLAYER ARENA SECTION */}
        <section className="p-6 sm:p-8 rounded-3xl bg-[#111522] border-2 border-[#232B42] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#00F5D4] text-[11px] font-bold uppercase tracking-widest">
                <Radio className="w-4 h-4 animate-pulse" />
                <span>Live Multiplayer</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black font-['Chakra_Petch'] text-white">
                THE ARENA IS WAITING
              </h2>
              <p className="text-xs text-[#9299AA]">
                Join an open room, enter a private code, or launch your own match.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleOpenCreateModal('racing')}
                className="px-4 py-2.5 rounded-xl bg-[#FF3864] hover:bg-[#e12b54] text-white text-xs font-bold uppercase flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Room</span>
              </button>
              <form onSubmit={handleJoinByCode} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="CODE"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  maxLength={6}
                  className="w-24 px-3 py-2.5 rounded-xl bg-[#171C2B] border-2 border-[#2C3552] text-xs font-mono uppercase text-white focus:outline-none focus:border-[#00F5D4]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2.5 rounded-xl bg-[#171C2B] border-2 border-[#00F5D4] text-[#00F5D4] text-xs font-bold uppercase cursor-pointer hover:bg-[#00F5D4] hover:text-[#090B12] transition"
                >
                  Join
                </button>
              </form>
            </div>
          </div>

          {joinError && <p className="text-xs text-[#FF3864] font-semibold">{joinError}</p>}

          {publicRooms.length === 0 ? (
            <div className="py-10 text-center space-y-2 rounded-2xl bg-[#171C2B] border-2 border-dashed border-[#2C3552]">
              <Users className="w-8 h-8 text-[#9299AA] mx-auto" />
              <p className="text-white text-sm font-bold">No open rooms right now</p>
              <p className="text-[#9299AA] text-xs">Create a room or click Play Now to jump straight into a match!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {publicRooms.map((room) => {
                const matchedGame = GAMES.find((g) => g.id === room.gameType);
                return (
                  <div
                    key={room.code}
                    className="p-4 rounded-2xl bg-[#171C2B] border-2 border-[#242C42] hover:border-[#00F5D4] flex items-center justify-between gap-2 transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="text-[11px] font-black uppercase text-[#00F5D4] truncate">
                        {matchedGame?.title || room.gameType}
                      </div>
                      <div className="font-bold text-sm text-white truncate">{room.name}</div>
                      <div className="text-[11px] text-[#9299AA] flex items-center gap-1">
                        <span>Host: {room.host} • {room.playersCount}/{room.maxPlayers || 2}P</span>
                        {room.hasPassword && <Lock className="w-3 h-3 text-[#FFD166]" />}
                      </div>
                    </div>
                    <button
                      onClick={() => handleJoinPublicRoom(room.code, room.hasPassword, room.status === 'in_game')}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold uppercase shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: room.status === 'in_game' ? '#FFD166' : '#00F5D4',
                        color: '#090B12'
                      }}
                    >
                      {room.status === 'in_game' ? 'Watch' : 'Join'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* WHY PLAY HERE */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { title: 'Play with Friends', desc: 'Private room codes & instant invites', color: '#00F5D4' },
            { title: 'Multiple Modes', desc: '3D Racing, FPS, Car Ball & Board Games', color: '#FF3864' },
            { title: 'Competitive Ranks', desc: 'Global leaderboards & skill Elo', color: '#FFD166' },
            { title: 'Real-Time Play', desc: 'Low-latency live multiplayer rooms', color: '#00F5D4' }
          ].map((item) => (
            <div
              key={item.title}
              className="p-5 rounded-2xl bg-[#171C2B] border-2 border-[#242C42] space-y-1.5"
            >
              <div className="w-8 h-1 rounded-full" style={{ backgroundColor: item.color }} />
              <div className="text-sm font-black font-['Chakra_Petch'] text-white">{item.title}</div>
              <div className="text-xs text-[#9299AA]">{item.desc}</div>
            </div>
          ))}
        </section>

        {/* CALL TO ACTION */}
        <section className="p-8 sm:p-10 rounded-3xl bg-[#171C2B] border-2 border-[#00F5D4] text-center space-y-4">
          <h2 className="text-2xl sm:text-4xl font-black font-['Chakra_Petch'] text-white tracking-wide">
            READY TO <span className="text-[#00F5D4]">LEVEL UP?</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#9299AA] max-w-md mx-auto">
            Pick a game, invite your squad, and climb the arcade ranks right now.
          </p>
          <button
            onClick={() => handleQuickMatch('rocket_league')}
            className="px-7 py-3 rounded-xl bg-[#FFD166] hover:bg-[#f2c250] text-[#090B12] font-pixel text-xs font-bold uppercase tracking-wider cursor-pointer transition"
          >
            Start Playing
          </button>
        </section>
      </div>

      {/* Matchmaking Queue Modal (When searching for players) */}
      {inQueue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
          <div
            className="w-full max-w-sm p-6 rounded-3xl border shadow-2xl text-center space-y-6 relative"
            style={{ backgroundColor: theme.bgCard, borderColor: theme.border, color: theme.text }}
          >
            {/* Spinning Radar */}
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full border-2 border-dashed animate-spin duration-1000"
                style={{ borderColor: theme.primary }}
              />
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-3xl shadow-glow-cyan"
                style={{ backgroundColor: `${theme.primary}20` }}
              >
                🎮
              </div>
            </div>

            <div>
              <h3 className="text-xl font-black font-['Chakra_Petch']">Searching for Opponents...</h3>
              <p className="text-xs text-gray-400 mt-1">
                Waiting: {inQueue.waitingCount || 1}/{inQueue.targetPlayers || 2} players.
                Smart AI bots fill remaining slots after {inQueue.timeoutSeconds || 7}s!
              </p>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <button
                onClick={() => {
                  sound.click();
                  // Cancel queue and immediately create solo bot match
                  leaveMatchmaking();
                  createRoom(inQueue.gameType, false, 'Solo vs Bot Arena').then(room => {
                    // Bot added in lobby
                  });
                }}
                className="w-full py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition hover:bg-white/10"
                style={{ borderColor: theme.border }}
              >
                <Bot className="w-4 h-4 text-purple-400" />
                <span>Play with Bot Now (Skip Wait)</span>
              </button>

              <button
                onClick={() => { sound.click(); leaveMatchmaking(); }}
                className="w-full py-2 rounded-xl text-xs font-bold text-rose-400 hover:text-rose-300 transition"
              >
                Cancel Matchmaking
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Room Modal — Vertical in Portrait, Horizontal 2-Column Card in Landscape */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md">
          <div
            className="modal-landscape-fit w-full max-w-md landscape:max-w-4xl md:max-w-3xl max-h-[calc(100dvh-16px)] rounded-2xl sm:rounded-3xl border shadow-2xl flex flex-col overflow-hidden"
            style={{ backgroundColor: theme.bgCard, borderColor: theme.border, color: theme.text }}
          >
            {/* Header */}
            <div className="px-4 py-2.5 sm:px-5 sm:py-3.5 border-b flex items-center justify-between gap-3 shrink-0" style={{ borderColor: theme.border }}>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-lg font-black font-['Chakra_Petch'] truncate">Create Game Arena / Group</h3>
                <p className="text-[11px] text-gray-400 hidden sm:block truncate">Configure mode, arena, and player slots</p>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                aria-label="Close create room modal"
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmCreate} className="flex-1 min-h-0 flex flex-col overflow-hidden">
              <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 grid grid-cols-1 landscape:grid-cols-2 md:grid-cols-2 gap-3 sm:gap-4">
                {/* Left Column: Game, Room Name, Mode, Players, Difficulty */}
                <div className="space-y-2.5 min-w-0">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                      Select Game
                    </label>
                    <select
                      value={selectedGameForCreate}
                      onChange={(e) => {
                        const id = e.target.value;
                        setSelectedGameForCreate(id);
                        const g = GAMES.find(x => x.id === id);
                        setMaxPlayers(g?.maxPlayers > 2 ? 4 : 2);
                        setGameMode(g?.isTeam ? 'team' : 'individual');
                        setArenaId(id === 'rocket_league' ? 'cyber_stadium' : 'cyber_facility');
                      }}
                      className="w-full px-3 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                      style={{ borderColor: theme.border }}
                    >
                      {GAMES.map(g => (
                        <option key={g.id} value={g.id}>{g.title}{g.is3D ? ' (3D • 2–8P)' : ''}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                      Room Name
                    </label>
                    <input
                      type="text"
                      required
                      value={customRoomName}
                      onChange={(e) => setCustomRoomName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                      style={{ borderColor: theme.border }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                        Game Mode
                      </label>
                      <select
                        value={gameMode}
                        onChange={(e) => setGameMode(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                        style={{ borderColor: theme.border }}
                      >
                        {activeCreateGame.isTeam ? (
                          <option value="team">Team vs Team</option>
                        ) : activeCreateGame.id === 'air_hockey' ? (
                          <>
                            <option value="individual">Individual (FFA)</option>
                            <option value="team">Team vs Team (2v2)</option>
                          </>
                        ) : (
                          <option value="individual">Individual</option>
                        )}
                        <option value="ai_practice">AI Practice</option>
                      </select>
                    </div>

                    {activeCreateGame.maxPlayers > 2 ? (
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                          Max Players
                        </label>
                        <select
                          value={maxPlayers}
                          onChange={(e) => setMaxPlayers(Number(e.target.value))}
                          className="w-full px-2.5 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                          style={{ borderColor: theme.border }}
                        >
                          {[2, 3, 4, 5, 6, 7, 8].map(n => (
                            <option key={n} value={n}>{n}P{activeCreateGame.isTeam && n % 2 === 0 ? ` (${n / 2}v${n / 2})` : ''}</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                          Bot Difficulty
                        </label>
                        <select
                          value={botDifficulty}
                          onChange={(e) => setBotDifficulty(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                          style={{ borderColor: theme.border }}
                        >
                          <option value="easy">Easy</option>
                          <option value="medium">Medium</option>
                          <option value="hard">Hard</option>
                          <option value="master">Master</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {activeCreateGame.maxPlayers > 2 && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                          Bot Difficulty
                        </label>
                        <select
                          value={botDifficulty}
                          onChange={(e) => setBotDifficulty(e.target.value)}
                          className="w-full px-2.5 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                          style={{ borderColor: theme.border }}
                        >
                          <option value="easy">Easy</option>
                          <option value="medium">Medium</option>
                          <option value="hard">Hard</option>
                          <option value="master">Master</option>
                        </select>
                      </div>

                      {allowSpectators && (
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                            Spectators
                          </label>
                          <select
                            value={maxSpectators}
                            onChange={(e) => setMaxSpectators(Number(e.target.value))}
                            className="w-full px-2.5 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                            style={{ borderColor: theme.border }}
                          >
                            {[1, 2, 4, 6, 8, 12].map(n => <option key={n} value={n}>{n} Max</option>)}
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Column: Arena, Duration, Rules, Privacy */}
                <div className="space-y-2.5 min-w-0">
                  {activeCreateGame.is3D && activeCreateGame.id !== 'racing' && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                        Arena Theme
                      </label>
                      <select
                        value={arenaId}
                        onChange={(e) => setArenaId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                        style={{ borderColor: theme.border }}
                      >
                        {(activeCreateGame.id === 'rocket_league' ? ROCKET_LEAGUE_ARENAS : ROBOT_ARENA_MAPS).map(a => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {activeCreateGame.hasDuration && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                          Duration
                        </label>
                        <select
                          value={durationPreset}
                          onChange={(e) => setDurationPreset(e.target.value === 'custom' ? 'custom' : Number(e.target.value))}
                          className="w-full px-2.5 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                          style={{ borderColor: theme.border }}
                        >
                          <option value={120}>2 Min</option>
                          <option value={180}>3 Min</option>
                          <option value={300}>5 Min</option>
                          <option value={420}>7 Min</option>
                          <option value={600}>10 Min</option>
                          <option value="custom">Custom</option>
                        </select>
                      </div>
                      {durationPreset === 'custom' ? (
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                            Minutes
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={customDurationMin}
                            onChange={(e) => setCustomDurationMin(Number(e.target.value))}
                            className="w-full px-2.5 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                            style={{ borderColor: theme.border }}
                          />
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                            Countdown
                          </label>
                          <select
                            value={countdownSec}
                            onChange={(e) => setCountdownSec(Number(e.target.value))}
                            className="w-full px-2.5 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                            style={{ borderColor: theme.border }}
                          >
                            <option value={0}>Instant</option>
                            <option value={3}>3s</option>
                            <option value={5}>5s</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  {activeCreateGame.hasRounds && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                        Number of Rounds
                      </label>
                      <select
                        value={rounds}
                        onChange={(e) => setRounds(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                        style={{ borderColor: theme.border }}
                      >
                        {[1, 3, 5, 7].map(r => <option key={r} value={r}>First to {r}</option>)}
                      </select>
                    </div>
                  )}

                  {activeCreateGame.id === 'robot_arena' && (
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-300 mb-1">Kills</label>
                        <select
                          value={killLimit}
                          onChange={(e) => setKillLimit(Number(e.target.value))}
                          className="w-full px-2 py-1.5 rounded-xl border bg-black/35 text-xs text-white focus:outline-none"
                          style={{ borderColor: theme.border }}
                        >
                          <option value={10}>10</option>
                          <option value={15}>15</option>
                          <option value={25}>25</option>
                          <option value={40}>40</option>
                          <option value={0}>∞</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-300 mb-1">Respawn</label>
                        <select
                          value={respawnDelay}
                          onChange={(e) => setRespawnDelay(Number(e.target.value))}
                          className="w-full px-2 py-1.5 rounded-xl border bg-black/35 text-xs text-white focus:outline-none"
                          style={{ borderColor: theme.border }}
                        >
                          <option value={2}>2s</option>
                          <option value={3}>3s</option>
                          <option value={5}>5s</option>
                        </select>
                      </div>
                      <div className="flex items-end pb-1.5">
                        <label className="flex items-center gap-1.5 text-xs text-gray-300 font-semibold cursor-pointer">
                          <input type="checkbox" checked={abilitiesEnabled} onChange={(e) => setAbilitiesEnabled(e.target.checked)} className="w-4 h-4 rounded" />
                          <span>Skills</span>
                        </label>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <label className="flex items-center gap-1.5 text-xs text-gray-300 font-semibold cursor-pointer">
                      <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="w-4 h-4 rounded shrink-0" />
                      <span className="truncate">Public</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-gray-300 font-semibold cursor-pointer">
                      <input type="checkbox" checked={allowSpectators} onChange={(e) => setAllowSpectators(e.target.checked)} className="w-4 h-4 rounded shrink-0" />
                      <span className="truncate">Specs</span>
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-gray-300 font-semibold cursor-pointer">
                      <input type="checkbox" checked={allowBots} onChange={(e) => setAllowBots(e.target.checked)} className="w-4 h-4 rounded shrink-0" />
                      <span className="truncate">Bots</span>
                    </label>
                  </div>

                  {!isPublic && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-300 mb-1">
                        Password (Optional)
                      </label>
                      <input
                        type="password"
                        placeholder="Leave empty for no password"
                        value={roomPassword}
                        onChange={(e) => setRoomPassword(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border bg-black/35 text-xs sm:text-sm text-white focus:outline-none"
                        style={{ borderColor: theme.border }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Pinned Create Room Footer */}
              <div className="px-4 py-2.5 sm:px-5 sm:py-3 border-t flex items-center justify-end gap-2.5 shrink-0 bg-black/25" style={{ borderColor: theme.border }}>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border text-xs font-bold text-gray-300 hover:bg-white/10"
                  style={{ borderColor: theme.border }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="pixel-btn flex-1 sm:flex-none px-6 py-2.5 rounded-xl font-bold text-black text-xs uppercase tracking-wider shadow-lg transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50"
                  style={{
                    background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                    boxShadow: `0 0 15px ${theme.primaryGlow}`
                  }}
                >
                  {creating ? 'Creating Arena...' : 'Create Room & Open Lobby'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {garageOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 text-white gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
              <span className="font-pixel text-xs uppercase tracking-wider">Loading 3D Garage...</span>
            </div>
          }
        >
          <GarageModal isOpen={garageOpen} onClose={() => setGarageOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}

