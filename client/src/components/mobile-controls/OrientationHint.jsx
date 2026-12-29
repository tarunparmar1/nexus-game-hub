import React, { useEffect, useState, useCallback } from 'react';
import { Smartphone, X, Maximize2 } from 'lucide-react';

export function requestLandscapeFullscreen() {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) {
      el.requestFullscreen().then(() => {
        if (window.screen?.orientation?.lock) {
          window.screen.orientation.lock('landscape').catch(() => { });
        }
      }).catch(() => { });
    } else if (window.screen?.orientation?.lock) {
      window.screen.orientation.lock('landscape').catch(() => { });
    }
  } catch {
    // Browser does not support fullscreen/orientation lock
  }
}

export default function OrientationHint({ globalMode = false }) {
  const [show, setShow] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const check = () => {
      const isPortrait = window.innerHeight > window.innerWidth;
      const isMobile = window.innerWidth < 900 || window.matchMedia?.('(pointer: coarse)')?.matches;
      setShow(isPortrait && isMobile);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  const handleLockLandscape = useCallback(() => {
    requestLandscapeFullscreen();
  }, []);

  if (!show || dismissed) return null;

  return (
    <div
      className={`fixed ${globalMode ? 'bottom-3' : 'top-16'} left-1/2 -translate-x-1/2 z-50 px-3 py-2 rounded-2xl bg-black/90 border border-cyan-400/60 text-white text-[11px] font-semibold flex items-center gap-2.5 shadow-2xl max-w-[94vw] backdrop-blur-md`}
    >
      <Smartphone className="w-4 h-4 text-cyan-400 rotate-90 shrink-0 animate-pulse" />
      <span className="leading-tight">Horizontal view recommended on mobile</span>
      <button
        type="button"
        onClick={handleLockLandscape}
        className="px-2.5 py-1 rounded-lg bg-cyan-400 text-black font-black text-[10px] uppercase tracking-wider flex items-center gap-1 shrink-0 active:scale-95"
      >
        <Maximize2 className="w-3 h-3" />
        <span>Rotate</span>
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="text-gray-400 hover:text-white p-0.5 shrink-0"
        aria-label="Dismiss"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
