/**
 * POWER GRID — Original Procedural Web Audio SFX, Ambient Music & Haptics Engine
 *
 * Features:
 * - Zero external audio files (100% offline procedural Web Audio API).
 * - Distinct tactile audio signatures: move, merge, highValueMerge, badge, milestone,
 *   levelUp, gameOver, victory.
 * - Optional gentle harmonic ambient background loop with independent volume control.
 * - Overlap throttling so rapid keyboard/swipe bursts never clip or distort.
 * - Autoplay-safe (unlocks AudioContext cleanly on first user interaction).
 */

type SoundName =
  | 'move'
  | 'merge'
  | 'highValueMerge'
  | 'badge'
  | 'milestone'
  | 'levelUp'
  | 'gameOver'
  | 'victory';

const MIN_COOLDOWN_MS: Record<SoundName, number> = {
  move: 45,
  merge: 55,
  highValueMerge: 90,
  badge: 220,
  milestone: 300,
  levelUp: 300,
  gameOver: 500,
  victory: 500,
};

class PowerAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private sfxVolume = 0.7;
  private musicEnabled = false;
  private musicVolume = 0.25;
  private vibrationEnabled = true;
  private lastPlayed: Partial<Record<SoundName, number>> = {};

  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicMaster: GainNode | null = null;

  configure(opts: {
    soundEnabled: boolean;
    sfxVolume: number;
    musicEnabled: boolean;
    musicVolume: number;
    vibrationEnabled: boolean;
  }) {
    this.sfxEnabled = opts.soundEnabled;
    this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume));
    this.musicVolume = Math.max(0, Math.min(1, opts.musicVolume));
    this.vibrationEnabled = opts.vibrationEnabled;

    const wantMusic = opts.musicEnabled;
    if (wantMusic !== this.musicEnabled) {
      this.musicEnabled = wantMusic;
      if (wantMusic) {
        this.startMusicLoop();
      } else {
        this.stopMusicLoop();
      }
    } else if (this.musicMaster && this.ctx) {
      this.musicMaster.gain.setTargetAtTime(this.musicVolume * 0.14, this.ctx.currentTime, 0.08);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlockOnGesture() {
    const ctx = this.ensureContext();
    if (ctx && this.musicEnabled && this.musicTimer === null) {
      this.startMusicLoop();
    }
  }

  private shouldThrottle(name: SoundName): boolean {
    const now = performance.now();
    const prev = this.lastPlayed[name] ?? 0;
    if (now - prev < MIN_COOLDOWN_MS[name]) return true;
    this.lastPlayed[name] = now;
    return false;
  }

  private vibrate(pattern: number | number[]) {
    if (!this.vibrationEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore unsupported browser
      }
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    delaySec = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxEnabled || this.sfxVolume <= 0.001) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);
    }

    const scaledGain = Math.max(0.001, gainPeak * this.sfxVolume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playMove() {
    if (this.shouldThrottle('move')) return;
    this.playTone(210, 0.055, 'triangle', 0.12, 0, 170);
  }

  playMerge(exponentStep: number, mergesInMove: number) {
    const isHigh = exponentStep >= 7 || mergesInMove >= 2;
    if (isHigh) {
      if (this.shouldThrottle('highValueMerge')) return;
      const root = 280 * Math.pow(1.06, Math.min(14, exponentStep));
      this.playTone(root, 0.14, 'sine', 0.22, 0, root * 1.12);
      this.playTone(root * 1.5, 0.18, 'triangle', 0.16, 0.045);
      if (mergesInMove >= 2) {
        this.playTone(root * 2, 0.2, 'sine', 0.14, 0.09);
      }
      this.vibrate([12, 18, 16]);
    } else {
      if (this.shouldThrottle('merge')) return;
      const freq = 260 * Math.pow(1.07, Math.min(12, exponentStep));
      this.playTone(freq, 0.11, 'triangle', 0.18, 0, freq * 1.08);
      this.vibrate(10);
    }
  }

  playBadge(isMajor: boolean) {
    const key: SoundName = isMajor ? 'milestone' : 'badge';
    if (this.shouldThrottle(key)) return;
    if (isMajor) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => this.playTone(n, 0.28, 'triangle', 0.2, i * 0.075));
      this.vibrate([18, 25, 22, 25, 30]);
    } else {
      this.playTone(587.33, 0.15, 'sine', 0.18, 0);
      this.playTone(880, 0.22, 'triangle', 0.16, 0.07);
      this.vibrate([12, 20, 14]);
    }
  }

  playLevelUp() {
    if (this.shouldThrottle('levelUp')) return;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, i) => this.playTone(n, 0.24, 'sine', 0.18, i * 0.065));
    this.vibrate([20, 20, 28]);
  }

  playVictory() {
    if (this.shouldThrottle('victory')) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => this.playTone(n, 0.32, 'triangle', 0.22, i * 0.08));
    this.vibrate([25, 30, 35]);
  }

  playGameOver() {
    if (this.shouldThrottle('gameOver')) return;
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => this.playTone(n, 0.22, 'sine', 0.16, i * 0.095));
    this.vibrate(35);
  }

  private startMusicLoop() {
    if (typeof window === 'undefined' || this.musicTimer !== null) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.musicMaster) {
      this.musicMaster = ctx.createGain();
      this.musicMaster.gain.setValueAtTime(this.musicVolume * 0.14, ctx.currentTime);
      this.musicMaster.connect(ctx.destination);
    }

    // Soft mathematical pentatonic arpeggio progression (C major / A minor warm ambient)
    const chords = [
      [261.63, 329.63, 392.0, 523.25],
      [220.0, 261.63, 329.63, 440.0],
      [174.61, 220.0, 261.63, 349.23],
      [196.0, 246.94, 293.66, 392.0],
    ];

    const playAmbientNote = () => {
      if (!this.musicEnabled || !this.ctx || !this.musicMaster) return;
      if (this.ctx.state !== 'running') return;
      const chord = chords[Math.floor(this.musicStep / 4) % chords.length];
      const freq = chord[this.musicStep % chord.length];
      this.musicStep += 1;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.45, now + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

      osc.connect(env);
      env.connect(this.musicMaster);
      osc.start(now);
      osc.stop(now + 1.7);
    };

    playAmbientNote();
    this.musicTimer = window.setInterval(playAmbientNote, 1350);
  }

  stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const powerSoundEngine = new PowerAudioEngine();
