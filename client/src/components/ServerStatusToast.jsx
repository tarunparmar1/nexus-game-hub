import React, { useEffect, useState, useRef } from 'react';
import { useSocket } from '../context/SocketContext';
import { Wifi, Loader2 } from 'lucide-react';

export default function ServerStatusToast() {
  const { connected } = useSocket();
  const [status, setStatus] = useState(connected ? 'online' : 'connecting'); // 'connecting' | 'online' | 'hidden'
  const timerRef = useRef(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (connected) {
      setStatus('online');
      timerRef.current = setTimeout(() => {
        setStatus('hidden');
      }, 3200);
    } else {
      setStatus('connecting');
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [connected]);

  if (status === 'hidden') return null;

  const isOnline = status === 'online';

  return (
    <div
      className={`fixed bottom-4 right-4 z-[9999] px-4 py-2.5 rounded-xl border backdrop-blur-md shadow-2xl flex items-center gap-2.5 text-xs font-bold transition-all duration-300 ${
        isOnline
          ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-200'
          : 'bg-amber-950/90 border-amber-400/50 text-amber-200'
      }`}
      role="status"
      aria-live="polite"
    >
      {isOnline ? (
        <>
          <Wifi className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Server Online — Connected!</span>
        </>
      ) : (
        <>
          <Loader2 className="w-4 h-4 text-amber-400 animate-spin shrink-0" />
          <span>Connecting to server...</span>
        </>
      )}
    </div>
  );
}
