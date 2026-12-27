import React, { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { LogOut, Eye, Sparkles, Delete, CornerDownLeft } from 'lucide-react';

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE']
];

export default function WordleView() {
  const { socket, gameState, currentRoom, leaveRoom } = useSocket();
  const { theme, gameThemes } = useTheme();

  const [currentGuess, setCurrentGuess] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  if (!gameState) return null;

  const { myGuesses, mySolved, myFailed, opponentPreview, targetWord, maxAttempts } = gameState;
  const wTheme = gameThemes.wordle;

  // Build keyboard letter state dictionary
  const keyStatus = {};
  (myGuesses || []).forEach(({ word, feedback }) => {
    word.split('').forEach((letter, idx) => {
      const fb = feedback[idx];
      const prev = keyStatus[letter];
      if (fb === 'correct') {
        keyStatus[letter] = 'correct';
      } else if (fb === 'present' && prev !== 'correct') {
        keyStatus[letter] = 'present';
      } else if (fb === 'absent' && !prev) {
        keyStatus[letter] = 'absent';
      }
    });
  });

  const handleKeyPress = (key) => {
    if (mySolved || myFailed) return;
    setErrorMessage('');

    if (key === 'ENTER') {
      if (currentGuess.length !== 5) {
        sound.lose();
        setErrorMessage('Word must be 5 letters');
        return;
      }
      sound.click();
      socket.emit('wordle_guess', { code: currentRoom.code, guess: currentGuess });
      setCurrentGuess('');
    } else if (key === 'BACKSPACE') {
      sound.click();
      setCurrentGuess(prev => prev.slice(0, -1));
    } else if (/^[A-Z]$/.test(key)) {
      if (currentGuess.length < 5) {
        sound.click();
        setCurrentGuess(prev => prev + key);
      }
    }
  };

  // Physical keyboard listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      const key = e.key.toUpperCase();
      if (key === 'ENTER') {
        handleKeyPress('ENTER');
      } else if (key === 'BACKSPACE') {
        handleKeyPress('BACKSPACE');
      } else if (/^[A-Z]$/.test(key)) {
        handleKeyPress(key);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentGuess, mySolved, myFailed]);

  // Error listener from socket
  useEffect(() => {
    if (!socket) return;
    const handleError = ({ message }) => {
      setErrorMessage(message);
      sound.lose();
    };
    socket.on('move_error', handleError);
    return () => socket.off('move_error', handleError);
  }, [socket]);

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 flex flex-col items-center">
      {/* Header */}
      <div 
        className="w-full p-4 rounded-2xl border mb-6 flex items-center justify-between shadow-lg"
        style={{ backgroundColor: `${theme.bgCard}dd`, borderColor: theme.border }}
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">🔤</span>
          <div>
            <h2 className="text-lg font-black font-['Chakra_Petch']">SPEED WORD DUEL</h2>
            <p className="text-xs text-gray-400">Guess the secret 5-letter word before your rival does!</p>
          </div>
        </div>

        <button
          onClick={() => { sound.click(); leaveRoom(currentRoom.code); }}
          className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-rose-400 hover:text-rose-300 border border-rose-500/30 hover:bg-rose-500/10 transition flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave Arena</span>
        </button>
      </div>

      {/* Main Duel Arena: My Board + Opponent Live Progress */}
      <div className="w-full flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8 mb-6">
        {/* Left: My 6-Row Guessing Grid */}
        <div className="flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-3 px-1 text-xs font-bold uppercase tracking-wider">
            <span style={{ color: theme.primary }}>My Board</span>
            {targetWord && (
              <span className="text-emerald-400 font-extrabold tracking-widest font-mono">
                Secret: {targetWord}
              </span>
            )}
          </div>

          <div className="grid grid-rows-6 gap-2">
            {Array(6).fill(null).map((_, rowIdx) => {
              const guessObj = myGuesses?.[rowIdx];
              const isCurrentRow = rowIdx === (myGuesses?.length || 0);

              return (
                <div key={rowIdx} className="grid grid-cols-5 gap-2">
                  {Array(5).fill(null).map((_, colIdx) => {
                    let letter = '';
                    let tileStyle = wTheme.tileEmpty;

                    if (guessObj) {
                      letter = guessObj.word[colIdx];
                      const fb = guessObj.feedback[colIdx];
                      if (fb === 'correct') tileStyle = wTheme.tileCorrect;
                      else if (fb === 'present') tileStyle = wTheme.tilePresent;
                      else tileStyle = wTheme.tileAbsent;
                    } else if (isCurrentRow) {
                      letter = currentGuess[colIdx] || '';
                      if (letter) tileStyle = wTheme.tileActive;
                    }

                    return (
                      <div
                        key={colIdx}
                        className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl border-2 flex items-center justify-center font-black text-xl sm:text-2xl uppercase transition-transform shadow-sm"
                        style={{
                          backgroundColor: tileStyle.bg,
                          borderColor: tileStyle.border,
                          color: tileStyle.text,
                          boxShadow: tileStyle.glow || 'none'
                        }}
                      >
                        {letter}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {errorMessage && (
            <div className="mt-3 text-xs font-bold text-rose-400 animate-bounce">
              {errorMessage}
            </div>
          )}
        </div>

        {/* Right: Opponent Live Progress View */}
        <div 
          className="p-5 rounded-3xl border w-full max-w-xs space-y-4"
          style={{ backgroundColor: `${theme.bgSecondary}80`, borderColor: theme.border }}
        >
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
            <div className="flex items-center gap-1.5 text-gray-300">
              <Eye className="w-4 h-4 text-purple-400" />
              <span>Opponent Intel</span>
            </div>
            <span className="text-gray-400">
              {opponentPreview?.guessCount || 0}/6 Guesses
            </span>
          </div>

          <div className="grid grid-rows-6 gap-1.5 opacity-85">
            {Array(6).fill(null).map((_, rowIdx) => {
              const oppGuess = opponentPreview?.rows?.[rowIdx];
              return (
                <div key={rowIdx} className="grid grid-cols-5 gap-1.5">
                  {Array(5).fill(null).map((_, colIdx) => {
                    let bg = '#121626';
                    let border = '#1f293d';
                    let text = '';

                    if (oppGuess) {
                      const fb = oppGuess.feedback[colIdx];
                      text = oppGuess.word[colIdx] || '';
                      if (fb === 'correct') {
                        bg = wTheme.tileCorrect.bg;
                        border = wTheme.tileCorrect.border;
                      } else if (fb === 'present') {
                        bg = wTheme.tilePresent.bg;
                        border = wTheme.tilePresent.border;
                      } else {
                        bg = wTheme.tileAbsent.bg;
                        border = wTheme.tileAbsent.border;
                      }
                    }

                    return (
                      <div
                        key={colIdx}
                        className="w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-bold text-white uppercase"
                        style={{ backgroundColor: bg, borderColor: border }}
                      >
                        {text === '?' ? '' : text}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          <div className="text-[11px] text-gray-400 text-center">
            {opponentPreview?.solved ? (
              <span className="text-emerald-400 font-extrabold">Opponent Solved!</span>
            ) : opponentPreview?.failed ? (
              <span className="text-rose-400 font-bold">Opponent Stumbled (6/6 Failed)</span>
            ) : (
              <span>Opponent is typing...</span>
            )}
          </div>
        </div>
      </div>

      {/* Virtual On-Screen Keyboard */}
      <div className="w-full max-w-xl space-y-1.5">
        {KEYBOARD_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex justify-center gap-1.5">
            {row.map((k) => {
              const status = keyStatus[k];
              let kBg = `${theme.bgSecondary}cc`;
              let kColor = '#f8fafc';
              let kBorder = theme.border;

              if (status === 'correct') {
                kBg = wTheme.tileCorrect.bg;
                kBorder = wTheme.tileCorrect.border;
              } else if (status === 'present') {
                kBg = wTheme.tilePresent.bg;
                kBorder = wTheme.tilePresent.border;
              } else if (status === 'absent') {
                kBg = '#1e293b';
                kColor = '#64748b';
              }

              const isAction = k === 'ENTER' || k === 'BACKSPACE';

              return (
                <button
                  key={k}
                  onClick={() => handleKeyPress(k)}
                  className={`h-11 sm:h-12 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center transition active:scale-95 shadow-sm ${
                    isAction ? 'px-3 sm:px-4 text-[11px]' : 'w-8 sm:w-11'
                  }`}
                  style={{
                    backgroundColor: kBg,
                    borderColor: kBorder,
                    color: kColor
                  }}
                >
                  {k === 'BACKSPACE' ? <Delete className="w-4 h-4" /> : k}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

