import React, { useState } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { ROCKET_LEAGUE_ARENAS, ROBOT_ARENA_MAPS } from '../config/arenas';
import { sound } from '../utils/audio';
import {
  Users, Bot, Play, CheckCircle, Clock, Copy,
  Check, LogOut, Send, Sparkles, UserX, ArrowLeftRight, AlertTriangle, Share2, SlidersHorizontal
} from 'lucide-react';

export default function RoomLobbyModal() {
  const {
    currentRoom,
    leaveRoom,
    toggleReady,
    startGame,
    addBot,
    removeBot,
    kickPlayer,
    switchTeam,
    updateRoomSettings,
    sendChat,
    messages,
    countdown,
    roomError
  } = useSocket();
  const { user } = useAuth();
  const { theme, avatarPresets } = useTheme();

  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);
  const [invited, setInvited] = useState(false);
  const [showHostSettings, setShowHostSettings] = useState(false);
  const [botDifficulty, setBotDifficulty] = useState(currentRoom?.settings?.botDifficulty || 'medium');

  if (!currentRoom || (currentRoom.status !== 'waiting' && currentRoom.status !== 'countdown')) return null;

  const isHost = currentRoom.host?.id === user?.id;
  const maxPlayers = currentRoom.maxPlayers || 2;
  const isTeamGame = currentRoom.gameType === 'rocket_league';
  const myPlayerObj = currentRoom.players.find(p => p.id === user?.id);
  const emptySlots = Math.max(0, maxPlayers - currentRoom.players.length);
  const bal = currentRoom.teamBalance || { balanced: true, blue: 0, orange: 0, suggestion: null };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(currentRoom.code);
    setCopied(true);
    sound.click();
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyInvite = () => {
    const inviteText = `Join my NEXUS arena! Room Code: ${currentRoom.code}`;
    navigator.clipboard.writeText(inviteText);
    setInvited(true);
    sound.click();
    setTimeout(() => setInvited(false), 2000);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendChat(chatInput);
    setChatInput('');
  };

  const handleAddBot = (team = null) => {
    sound.click();
    addBot(currentRoom.code, botDifficulty, team);
  };

  const gameNames = {
    rocket_league: 'NEXUS Rocket League – Cyberball Arena',
    robot_arena: 'NEXUS Robot Arena – Cyber Warfare',
    air_hockey: 'NEXUS Air Hockey Arena (2–4P)',
    ludo: 'NEXUS Ludo Arena (2–4P)',
    racing: 'Mountain Forest Racing (3D)',
    connect4: 'Connect 4 Master',
    battleship: 'Find Diamond',
    snake: 'Cyber Snake: Arena Duel'
  };

  const formatDuration = (sec) => {
    const m = Math.floor((sec || 300) / 60);
    const s = (sec || 300) % 60;
    return s > 0 ? `${m}m ${s}s` : `${m} min`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="modal-landscape-fit relative w-full max-w-5xl rounded-2xl sm:rounded-3xl border shadow-2xl overflow-hidden flex flex-col landscape:flex-row md:flex-row max-h-[calc(100dvh-16px)]"
        style={{
          backgroundColor: theme.bgCard,
          borderColor: theme.border,
          color: theme.text
        }}
      >
        {/* Countdown Overlay */}
        {countdown !== null && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="text-xs uppercase font-black tracking-widest text-gray-300 mb-2">Launching Arena</div>
            <div
              className="text-8xl font-black font-['Chakra_Petch'] animate-pulse"
              style={{ color: theme.primary, textShadow: `0 0 40px ${theme.primaryGlow}` }}
            >
              {countdown}
            </div>
          </div>
        )}

        {/* Left Section: Room Info & Players */}
        <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r overflow-y-auto" style={{ borderColor: theme.border }}>
          <div className="space-y-4">
            {/* Header */}
            <div>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span
                  className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full border"
                  style={{
                    backgroundColor: `${theme.primary}15`,
                    borderColor: `${theme.primary}40`,
                    color: theme.primary
                  }}
                >
                  {gameNames[currentRoom.gameType] || currentRoom.gameType}
                </span>

                <button
                  onClick={() => { sound.click(); leaveRoom(currentRoom.code); }}
                  className="text-xs text-rose-400 hover:text-rose-300 font-bold flex items-center gap-1 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Leave Room
                </button>
              </div>

              <h2 className="text-xl sm:text-2xl font-black mt-2 font-['Chakra_Petch']">
                {currentRoom.name}
              </h2>

              {/* Room Code + Settings Pills */}
              <div className="mt-2.5 flex items-center gap-2 flex-wrap">
                <div
                  className="px-3 py-1.5 rounded-xl border flex items-center gap-2 bg-black/40 font-mono text-xs"
                  style={{ borderColor: theme.border }}
                >
                  <span className="text-gray-400 uppercase font-bold">Code:</span>
                  <span className="font-black tracking-widest text-sm" style={{ color: theme.primary }}>
                    {currentRoom.code}
                  </span>
                </div>

                <button
                  onClick={handleCopyCode}
                  className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition hover:scale-105"
                  style={{
                    backgroundColor: `${theme.bgSecondary}90`,
                    borderColor: theme.border,
                    color: copied ? theme.success : theme.text
                  }}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  onClick={handleCopyInvite}
                  className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition hover:scale-105"
                  style={{
                    backgroundColor: `${theme.bgSecondary}90`,
                    borderColor: theme.border,
                    color: invited ? theme.success : theme.primary
                  }}
                >
                  {invited ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  <span>{invited ? 'Invite Copied!' : 'Invite'}</span>
                </button>

                {isHost && (
                  <button
                    onClick={() => { sound.click(); setShowHostSettings(v => !v); }}
                    className="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition hover:bg-white/10"
                    style={{ borderColor: theme.border, color: showHostSettings ? theme.primary : theme.text }}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Settings</span>
                  </button>
                )}

                {currentRoom.settings?.duration && (currentRoom.gameType === 'rocket_league' || currentRoom.gameType === 'robot_arena') && (
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-gray-300">
                    ⏱ {formatDuration(currentRoom.settings.duration)}
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-gray-300 capitalize">
                  🤖 {currentRoom.settings?.botDifficulty || 'medium'} AI
                </span>
                {isTeamGame && (
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-cyan-300">
                    {bal.blue}v{bal.orange} Teams
                  </span>
                )}
              </div>
            </div>

            {isHost && showHostSettings && (
              <div className="p-3 rounded-xl border grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs" style={{ borderColor: theme.border, backgroundColor: `${theme.bgSecondary}60` }}>
                {(currentRoom.gameType === 'rocket_league' || currentRoom.gameType === 'robot_arena') && (
                  <div>
                    <label className="text-[10px] text-gray-400 font-bold uppercase block mb-1">Arena Theme</label>
                    <select
                      value={currentRoom.settings?.arenaId || (currentRoom.gameType === 'rocket_league' ? 'cyber_stadium' : 'cyber_facility')}
                      onChange={(e) => updateRoomSettings(currentRoom.code, { arenaId: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg bg-black/40 border text-white"
                      style={{ borderColor: theme.border }}
                    >
                      {(currentRoom.gameType === 'rocket_league' ? ROCKET_LEAGUE_ARENAS : ROBOT_ARENA_MAPS).map(a => (
                        <option key={a.id} value={a.id}>{a.icon} {a.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                {(currentRoom.gameType === 'rocket_league' || currentRoom.gameType === 'robot_arena') && (
                  <div>
                    <label className="text-[10px] text-gray-400 font-bold uppercase block mb-1">Max Players</label>
                    <select
                      value={maxPlayers}
                      onChange={(e) => updateRoomSettings(currentRoom.code, { maxPlayers: Number(e.target.value) })}
                      className="w-full px-2 py-1 rounded-lg bg-black/40 border text-white"
                      style={{ borderColor: theme.border }}
                    >
                      {[2, 3, 4, 5, 6, 7, 8].filter(n => n >= currentRoom.players.length).map(n => (
                        <option key={n} value={n}>{n} Players</option>
                      ))}
                    </select>
                  </div>
                )}
                {(currentRoom.gameType === 'rocket_league' || currentRoom.gameType === 'robot_arena' || currentRoom.gameType === 'wordle') && (
                  <div>
                    <label className="text-[10px] text-gray-400 font-bold uppercase block mb-1">Duration</label>
                    <select
                      value={currentRoom.settings?.duration || 300}
                      onChange={(e) => updateRoomSettings(currentRoom.code, { duration: Number(e.target.value) })}
                      className="w-full px-2 py-1 rounded-lg bg-black/40 border text-white"
                      style={{ borderColor: theme.border }}
                    >
                      <option value={120}>2 min</option>
                      <option value={180}>3 min</option>
                      <option value={300}>5 min</option>
                      <option value={420}>7 min</option>
                      <option value={600}>10 min</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="text-[10px] text-gray-400 font-bold uppercase block mb-1">Countdown</label>
                  <select
                    value={currentRoom.settings?.countdown ?? 3}
                    onChange={(e) => updateRoomSettings(currentRoom.code, { countdown: Number(e.target.value) })}
                    className="w-full px-2 py-1 rounded-lg bg-black/40 border text-white"
                    style={{ borderColor: theme.border }}
                  >
                    <option value={0}>Instant</option>
                    <option value={3}>3 sec</option>
                    <option value={5}>5 sec</option>
                  </select>
                </div>
                <div className="flex flex-col justify-end gap-1">
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentRoom.settings?.allowBots !== false}
                      onChange={(e) => updateRoomSettings(currentRoom.code, { allowBots: e.target.checked })}
                    />
                    <span>Allow Bots</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentRoom.settings?.allowSpectators !== false}
                      onChange={(e) => updateRoomSettings(currentRoom.code, { allowSpectators: e.target.checked })}
                    />
                    <span>Spectators</span>
                  </label>
                </div>
              </div>
            )}

            {(roomError || (isTeamGame && !bal.balanced && currentRoom.players.length >= 2)) && (
              <div className="p-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-300 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{roomError || bal.suggestion || 'Teams must be equal before starting.'}</span>
              </div>
            )}

            {/* Players Grid */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>Players ({currentRoom.players.length}/{maxPlayers})</span>
                </div>

                {isHost && currentRoom.players.length < maxPlayers && currentRoom.settings?.allowBots !== false && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={botDifficulty}
                      onChange={(e) => setBotDifficulty(e.target.value)}
                      className="px-2 py-1 rounded-lg border bg-black/40 text-[11px] text-white focus:outline-none"
                      style={{ borderColor: theme.border }}
                    >
                      <option value="easy">Easy</option>
                      <option value="medium">Medium</option>
                      <option value="hard">Hard</option>
                      <option value="master">Master</option>
                    </select>
                    <button
                      onClick={() => handleAddBot()}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 text-black transition hover:scale-105"
                      style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}
                    >
                      <Bot className="w-3 h-3" /> + Bot
                    </button>
                  </div>
                )}
              </div>

              <div className={`grid gap-2 ${maxPlayers > 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
                {currentRoom.players.map((player) => {
                  const preset = avatarPresets.find(a => a.id === player.avatar) || avatarPresets[0];
                  const isBlue = player.team === 'blue';
                  const isOrange = player.team === 'orange';
                  const teamBorder = isBlue ? '#00d4ff60' : (isOrange ? '#ff6a0060' : theme.border);
                  return (
                    <div
                      key={player.id}
                      className="p-2.5 rounded-xl border flex items-center justify-between gap-2"
                      style={{
                        backgroundColor: `${theme.bgSecondary}80`,
                        borderColor: teamBorder
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg bg-gradient-to-br ${preset.glow} shrink-0`}>
                          {preset.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-xs flex items-center gap-1.5 flex-wrap">
                            <span className="truncate max-w-[110px]">{player.username}</span>
                            {player.id === currentRoom.host?.id && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold">HOST</span>
                            )}
                            {player.isBot && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-bold">BOT</span>
                            )}
                            {isTeamGame && (
                              <span className={`text-[9px] px-1.5 py-0.2 rounded font-black uppercase ${isBlue ? 'bg-cyan-500/20 text-cyan-300' : 'bg-orange-500/20 text-orange-300'}`}>
                                {player.team}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-gray-400">
                            {player.elo || 1200} ELO {player.ready || player.id === currentRoom.host?.id ? '• Ready' : '• Waiting'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {isTeamGame && (isHost || player.id === user?.id) && (
                          <button
                            onClick={() => { sound.click(); switchTeam(currentRoom.code, player.id); }}
                            title="Switch Team"
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300 transition"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                          </button>
                        )}
                        {isHost && player.isBot && (
                          <button
                            onClick={() => { sound.click(); removeBot(currentRoom.code, player.id); }}
                            title="Remove Bot"
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 transition"
                          >
                            <UserX className="w-3 h-3" />
                          </button>
                        )}
                        {isHost && !player.isBot && player.id !== user?.id && (
                          <button
                            onClick={() => { sound.click(); kickPlayer(currentRoom.code, player.id); }}
                            title="Kick Player"
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 transition"
                          >
                            <UserX className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* Empty Slots */}
                {Array.from({ length: emptySlots }).map((_, idx) => (
                  <div
                    key={`empty_${idx}`}
                    className="p-2.5 rounded-xl border border-dashed flex items-center justify-between text-gray-500 text-xs"
                    style={{ borderColor: `${theme.border}aa`, backgroundColor: `${theme.bgSecondary}25` }}
                  >
                    <span>Open Slot #{currentRoom.players.length + idx + 1}</span>
                    <Clock className="w-3.5 h-3.5 opacity-50" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-5 pt-4 border-t flex items-center gap-3" style={{ borderColor: theme.border }}>
            {!isHost && (
              <button
                onClick={() => { sound.click(); toggleReady(currentRoom.code); }}
                className="flex-1 py-3 rounded-xl border font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition hover:bg-white/10"
                style={{
                  borderColor: myPlayerObj?.ready ? theme.success : theme.border,
                  color: myPlayerObj?.ready ? theme.success : theme.text
                }}
              >
                <CheckCircle className="w-4 h-4" />
                <span>{myPlayerObj?.ready ? 'Ready!' : 'Mark Ready'}</span>
              </button>
            )}

            {isHost ? (
              <button
                onClick={() => { sound.click(); startGame(currentRoom.code); }}
                className="flex-1 py-3.5 rounded-xl font-bold text-black text-sm uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition hover:scale-[1.01] active:scale-[0.99]"
                style={{
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  boxShadow: `0 0 20px ${theme.primaryGlow}`
                }}
              >
                <Play className="w-4 h-4 fill-black" />
                <span>
                  {currentRoom.players.length < 2 ? 'Start Match (Auto-Fill Bot)' : 'Start Match'}
                </span>
              </button>
            ) : (
              <div className="text-xs text-gray-400 font-semibold px-2">
                Waiting for host to start...
              </div>
            )}
          </div>
        </div>

        {/* Right Section: In-Room Live Chat */}
        <div className="w-full md:w-72 p-4 flex flex-col justify-between bg-black/25">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" style={{ color: theme.primary }} />
              <span>Arena Comms</span>
            </div>

            <div className="h-44 md:h-80 overflow-y-auto space-y-2 pr-1">
              {messages.length === 0 ? (
                <div className="text-center text-xs text-gray-500 py-12">
                  No messages yet. Say hello!
                </div>
              ) : (
                messages.map((m) => {
                  if (m.system) {
                    return (
                      <div key={m.id} className="text-[11px] text-gray-400 italic text-center py-0.5">
                        • {m.text}
                      </div>
                    );
                  }
                  const isMe = m.senderId === user?.id;
                  return (
                    <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <span className="text-[10px] text-gray-400 mb-0.5">{m.senderName}</span>
                      <div
                        className={`px-2.5 py-1.5 rounded-xl text-xs max-w-[88%] break-words ${
                          isMe ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/30' : 'bg-white/10 text-gray-200'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <form onSubmit={handleSendMessage} className="mt-3 flex items-center gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type message..."
              maxLength={200}
              className="flex-1 px-3 py-2 rounded-xl border bg-black/40 text-xs text-white focus:outline-none"
              style={{ borderColor: theme.border }}
            />
            <button
              type="submit"
              className="p-2 rounded-xl transition hover:scale-105"
              style={{ backgroundColor: theme.primary, color: '#000' }}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
