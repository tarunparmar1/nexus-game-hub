import React, { useState, useEffect, Suspense, lazy } from 'react';
import { ThemeProvider } from './theme/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import Navbar from './components/Navbar';
import LobbyView from './components/LobbyView';
import RoomLobbyModal from './components/RoomLobbyModal';
import ProfileModal from './components/ProfileModal';
import LeaderboardModal from './components/LeaderboardModal';
import AuthModal from './components/AuthModal';
import GameOverModal from './components/GameOverModal';
import EmoteBar from './components/EmoteBar';
import ServerStatusToast from './components/ServerStatusToast';
import PlayerNameBar from './components/PlayerNameBar';
import OrientationHint, { requestLandscapeFullscreen } from './components/mobile-controls/OrientationHint';

// Game Views
import Connect4View from './games/Connect4View';
import BattleshipView from './games/BattleshipView';
import SnakeView from './games/SnakeView';
import AirHockeyView from './games/AirHockeyView';
import LudoView from './games/LudoView';

// Lazy-load 3D Games so 2D games never download Three.js
const RocketLeagueView = lazy(() => import('./games/rocket-league/RocketLeagueView'));
const RobotArenaView = lazy(() => import('./games/robot-arena/RobotArenaView'));
const MountainRacingView = lazy(() => import('./games/mountain-racing/MountainRacingView'));

function Game3DLoader({ title }) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 text-center px-4">
      <div className="w-16 h-16 rounded-full border-4 border-cyan-400/30 border-t-cyan-400 animate-spin" />
      <h2 className="text-xl font-black font-['Chakra_Petch'] tracking-wider text-white">
        Loading {title}...
      </h2>
      <p className="text-xs text-gray-400">Initializing 3D engine & arena shaders</p>
    </div>
  );
}

function MainContent() {
  const { gameActive, gameType, currentRoom } = useSocket();

  const [profileOpen, setProfileOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [lobbyOverlayOpen, setLobbyOverlayOpen] = useState(false);

  const isHomepage =
    !gameActive &&
    !currentRoom &&
    !profileOpen &&
    !leaderboardOpen &&
    !authOpen &&
    !lobbyOverlayOpen;

  // Best-effort landscape orientation lock when entering a game on mobile devices
  useEffect(() => {
    if (!gameActive) return;
    const isMobile = window.innerWidth < 900 || window.matchMedia?.('(pointer: coarse)')?.matches;
    if (isMobile) {
      requestLandscapeFullscreen();
    }
  }, [gameActive]);

  // Render appropriate game when match is live
  const renderGame = () => {
    switch (gameType) {
      case 'connect4':
        return <Connect4View />;
      case 'battleship':
        return <BattleshipView />;
      case 'snake':
        return <SnakeView />;
      case 'air_hockey':
        return <AirHockeyView />;
      case 'ludo':
        return <LudoView />;
      case 'rocket_league':
        return (
          <Suspense fallback={<Game3DLoader title="NEXUS Rocket League" />}>
            <RocketLeagueView />
          </Suspense>
        );
      case 'robot_arena':
        return (
          <Suspense fallback={<Game3DLoader title="NEXUS Robot Arena FPS" />}>
            <RobotArenaView />
          </Suspense>
        );
      case 'racing':
        return (
          <Suspense fallback={<Game3DLoader title="Mountain Forest Racing 3D" />}>
            <MountainRacingView />
          </Suspense>
        );
      default:
        return <LobbyView />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col transition-colors duration-300">
      {/* Show Navbar & Player Name Bar ONLY on the Homepage */}
      {isHomepage && (
        <>
          <Navbar
            onOpenProfile={() => setProfileOpen(true)}
            onOpenLeaderboard={() => setLeaderboardOpen(true)}
            onOpenAuth={() => setAuthOpen(true)}
          />
          <PlayerNameBar />
        </>
      )}

      <main className="flex-1">
        {gameActive ? (
          renderGame()
        ) : (
          <>
            <LobbyView onOverlayChange={setLobbyOverlayOpen} />
            {currentRoom && currentRoom.status === 'waiting' && <RoomLobbyModal />}
          </>
        )}
      </main>

      {/* Persistent Modals */}
      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} />
      <LeaderboardModal isOpen={leaderboardOpen} onClose={() => setLeaderboardOpen(false)} />
      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
      <GameOverModal />
      <ServerStatusToast />

      {/* Mobile Horizontal View Helper */}
      {isHomepage && <OrientationHint globalMode />}

      {/* Show Footer ONLY on the Homepage */}
      {isHomepage && (
        <footer className="border-t py-6 text-center text-xs text-gray-500 border-white/5">
          <p className="font-['Chakra_Petch'] font-semibold tracking-wider">
            NEXUS MULTIPLAYER GAME HUB • REAL-TIME MATCHMAKING • SMART AI BOTS • ELO RATINGS
          </p>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <MainContent />
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

