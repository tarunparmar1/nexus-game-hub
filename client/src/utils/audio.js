// ============================================================================
// AUDIO SYNTHESIZER (Pure Web Audio API - Zero external asset dependencies)
// ============================================================================

class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('nexus_muted') === 'true';
    this.sfxCache = new Map();
    this.carAudio = null;
  }

  getSfxTemplate(src) {
    if (typeof window === 'undefined') return null;
    if (!this.sfxCache.has(src)) {
      const a = new Audio(src);
      a.preload = 'auto';
      this.sfxCache.set(src, a);
    }
    return this.sfxCache.get(src);
  }

  playWav(src, volume = 0.6, playbackRate = 1.0) {
    if (this.muted || typeof window === 'undefined') return;
    try {
      const tpl = this.getSfxTemplate(src);
      const node = tpl ? tpl.cloneNode() : new Audio(src);
      node.volume = Math.max(0, Math.min(1, volume));
      node.playbackRate = playbackRate;
      node.play().catch(() => {});
    } catch {
      // Ignore autoplay blocks
    }
  }

  gunFire() {
    this.playWav('/sound/gun/gun_fir_sound.wav', 0.45, 0.95 + Math.random() * 0.12);
  }

  gunReload() {
    this.playWav('/sound/gun/gun_reload_sound.wav', 0.65, 1.0);
  }

  rocketBlast() {
    this.playWav('/sound/gun/blast_sound.wav', 0.72, 0.96 + Math.random() * 0.08);
  }

  goalWin() {
    this.playWav('/sound/goal/goal_sound.wav', 0.75, 1.0);
  }

  updateCarEngine(speed = 0, isBoosting = false, active = true) {
    if (typeof window === 'undefined') return;
    if (this.muted || !active) {
      this.stopCarEngine();
      return;
    }
    try {
      if (!this.carAudio) {
        this.carAudio = new Audio('/sound/car/car_sound.wav');
        this.carAudio.loop = true;
        this.carAudio.preload = 'auto';
      }
      const speedNorm = Math.max(0, Math.min(1, speed / 120));
      const targetVol = 0.12 + speedNorm * 0.34 + (isBoosting ? 0.18 : 0);
      const targetRate = 0.75 + speedNorm * 0.75 + (isBoosting ? 0.3 : 0);
      this.carAudio.volume = Math.min(0.85, targetVol);
      this.carAudio.playbackRate = Math.min(2.0, targetRate);
      if (speed > 2 || isBoosting) {
        if (this.carAudio.paused) {
          this.carAudio.play().catch(() => {});
        }
      } else if (!this.carAudio.paused) {
        this.carAudio.volume = 0.06;
      }
    } catch {
      // Ignore autoplay blocks
    }
  }

  stopCarEngine() {
    if (this.carAudio) {
      try {
        this.carAudio.pause();
        this.carAudio.currentTime = 0;
      } catch {}
    }
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem('nexus_muted', this.muted);
    if (this.muted) this.stopCarEngine();
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  playTone(freq, type = 'sine', duration = 0.15, gainVal = 0.15) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Ignore audio context block
    }
  }

  click() {
    this.playTone(800, 'sine', 0.05, 0.08);
  }

  chipDrop() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(450, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, this.ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.15);
    } catch {}
  }

  sonar() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.4);
    } catch {}
  }

  laser() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, this.ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.12);
    } catch {}
  }

  explosion() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.25, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.35);
    } catch {}
  }

  hit() {
    this.playTone(320, 'square', 0.1, 0.18);
  }

  snakeEat() {
    this.playTone(600, 'sine', 0.08, 0.15);
    setTimeout(() => this.playTone(900, 'sine', 0.1, 0.15), 60);
  }

  crash() {
    this.playTone(180, 'sawtooth', 0.25, 0.22);
  }

  emote() {
    this.playTone(520, 'triangle', 0.08, 0.12);
    setTimeout(() => this.playTone(780, 'sine', 0.1, 0.12), 70);
  }

  sunk() {
    this.playTone(220, 'sawtooth', 0.5, 0.22);
  }

  win() {
    if (this.muted) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 'triangle', 0.25, 0.2);
      }, idx * 110);
    });
  }

  lose() {
    if (this.muted) return;
    const notes = [400, 350, 300, 220];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        this.playTone(freq, 'sawtooth', 0.2, 0.15);
      }, idx * 120);
    });
  }

  diceRoll() {
    if (this.muted) return;
    const ticks = [0, 55, 110, 170, 235];
    ticks.forEach((delay, idx) => {
      setTimeout(() => {
        this.playTone(260 + idx * 35 + Math.random() * 40, 'triangle', 0.04, 0.08);
      }, delay);
    });
  }

  diceLand() {
    if (this.muted) return;
    this.playTone(190, 'sine', 0.08, 0.16);
  }

  ludoStep() {
    if (this.muted) return;
    this.playTone(540 + Math.random() * 60, 'sine', 0.045, 0.07);
  }

  ludoCapture() {
    if (this.muted) return;
    this.playTone(420, 'sawtooth', 0.09, 0.16);
    setTimeout(() => this.playTone(220, 'square', 0.14, 0.16), 65);
  }

  ludoHome() {
    if (this.muted) return;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      setTimeout(() => this.playTone(freq, 'triangle', 0.14, 0.14), idx * 70);
    });
  }
}

export const sound = new SoundManager();

