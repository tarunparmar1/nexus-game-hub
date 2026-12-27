import React, { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { sound } from '../utils/audio';
import { Smile, Sparkles } from 'lucide-react';

const EMOTES = ['🔥', '😎', '😱', '🎉', '💀', '🤖', '👍', '🎯'];

export default function EmoteBar() {
  const { socket, currentRoom } = useSocket();
  const { user } = useAuth();
  const { theme } = useTheme();

  const [activeReactions, setActiveReactions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!socket) return;

    const handleReaction = (reaction) => {
      sound.emote();
      const id = reaction.id || ('react_' + Math.random().toString(36).substring(2, 7));
      setActiveReactions(prev => [...prev.slice(-5), { ...reaction, id }]);

      // Auto-remove after 2.8 seconds
      setTimeout(() => {
        setActiveReactions(prev => prev.filter(r => r.id !== id));
      }, 2800);
    };

    socket.on('emote_reaction', handleReaction);
    return () => socket.off('emote_reaction', handleReaction);
  }, [socket]);

  const handleSendEmote = (emoji) => {
    if (!socket || !currentRoom) return;
    sound.click();
    socket.emit('send_emote', { code: currentRoom.code, emoji });
    setIsOpen(false);
  };

  return (
    <>
      {/* Floating Reactions Display */}
      <div className="fixed top-20 right-6 z-50 pointer-events-none flex flex-col gap-2.5">
        {activeReactions.map((r) => {
          const isMe = r.senderId === user?.id;
          return (
            <div
              key={r.id}
              className="animate-in fade-in slide-in-from-bottom-4 duration-300 flex items-center gap-2 px-3 py-1.5 rounded-2xl border shadow-2xl backdrop-blur-md"
              style={{
                backgroundColor: `${theme.bgCard}ee`,
                borderColor: isMe ? theme.primary : theme.secondary
              }}
            >
              <span className="text-2xl animate-bounce">{r.emoji}</span>
              <span className="text-xs font-bold text-gray-200">
                {isMe ? 'You' : r.senderName}
              </span>
            </div>
          );
        })}
      </div>

      {/* Emote Trigger Bar */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2">
        {isOpen && (
          <div 
            className="p-2 rounded-2xl border shadow-2xl flex items-center gap-1.5 backdrop-blur-md animate-in zoom-in-95 duration-150"
            style={{ backgroundColor: `${theme.bgCard}f0`, borderColor: theme.border }}
          >
            {EMOTES.map((emoji) => (
              <button
                key={emoji}
                onClick={() => handleSendEmote(emoji)}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-xl transition hover:scale-125 hover:bg-white/10 active:scale-95"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        <button
          onClick={() => { sound.click(); setIsOpen(!isOpen); }}
          className="p-3 rounded-2xl border shadow-glow-cyan transition hover:scale-110 active:scale-95 flex items-center gap-2"
          style={{
            backgroundColor: `${theme.bgCard}ee`,
            borderColor: theme.border,
            color: theme.primary
          }}
          title="Send Quick Emote"
        >
          <Smile className="w-5 h-5" />
          <span className="text-xs font-bold hidden sm:inline">Emotes</span>
        </button>
      </div>
    </>
  );
}

