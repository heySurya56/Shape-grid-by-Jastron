import type { ShapeGridSettings } from '../types';

export type SoundEffectType =
  | 'move'
  | 'merge'
  | 'transform'
  | 'highShape'
  | 'badge'
  | 'streak'
  | 'levelUp'
  | 'gameOver'
  | 'victory'
  | 'click'
  | 'reroll';

/**
 * Procedural Web Audio API Acoustic, Music & Haptics Engine for SHAPE GRID.
 * Zero external audio assets — works 100% offline with granular controls.
 */
class ShapeGridSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private masterVolume = 0.75;
  private sfxVolume = 0.85;
  private musicVolume = 0.35;
  private musicEnabled = false;
  private moveSound = true;
  private mergeSound = true;
  private transformSound = true;
  private badgeSound = true;
  private achievementSound = true;
  private victorySound = true;
  private vibrationEnabled = true;

  private musicTimer: number | null = null;
  private musicStep = 0;

  public configure(settings: ShapeGridSettings) {
    this.enabled = settings.soundEnabled;
    this.masterVolume = Math.max(0, Math.min(1, settings.masterVolume ?? settings.soundVolume ?? 0.75));
    this.sfxVolume = Math.max(0, Math.min(1, settings.sfxVolume ?? 0.85));
    this.musicVolume = Math.max(0, Math.min(1, settings.musicVolume ?? 0.35));
    this.musicEnabled = Boolean(settings.musicEnabled);
    this.moveSound = settings.moveSound ?? settings.gameplaySounds ?? true;
    this.mergeSound = settings.mergeSound ?? settings.gameplaySounds ?? true;
    this.transformSound = settings.transformSound ?? settings.celebrationSounds ?? true;
    this.badgeSound = settings.badgeSound ?? settings.celebrationSounds ?? true;
    this.achievementSound = settings.achievementSound ?? settings.celebrationSounds ?? true;
    this.victorySound = settings.victorySound ?? settings.celebrationSounds ?? true;
    this.vibrationEnabled = settings.vibrationEnabled ?? true;

    this.syncAmbientMusic();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public syncAmbientMusic() {
    if (typeof window === 'undefined') return;
    const shouldPlay = this.enabled && this.musicEnabled && this.masterVolume > 0.01 && this.musicVolume > 0.01;
    if (!shouldPlay) {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      return;
    }
    if (this.musicTimer !== null) return;

    // Gentle generative pentatonic ambient chords every 2.8 seconds
    const chordRoots = [220.0, 261.63, 293.66, 246.94];
    const playStep = () => {
      if (!this.enabled || !this.musicEnabled) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const root = chordRoots[this.musicStep % chordRoots.length];
      this.musicStep += 1;
      const vol = this.masterVolume * this.musicVolume * 0.14;
      this.playRawTone(root, 2.5, { type: 'sine', gain: vol, attack: 0.45 });
      this.playRawTone(root * 1.5, 2.3, { type: 'sine', gain: vol * 0.65, delay: 0.25, attack: 0.45 });
      this.playRawTone(root * 2.0, 1.9, { type: 'triangle', gain: vol * 0.3, delay: 0.7, attack: 0.35 });
    };

    this.musicTimer = window.setInterval(playStep, 2800);
  }

  public vibrate(pattern: number | number[]) {
    if (!this.vibrationEnabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }

  private playRawTone(
    freq: number,
    duration: number,
    options: {
      type?: OscillatorType;
      gain?: number;
      delay?: number;
      slideTo?: number;
      attack?: number;
    } = {}
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + (options.delay ?? 0);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = options.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (options.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, options.slideTo), now + duration);
    }

    const peak = Math.max(0.0005, options.gain ?? 0.15);
    const attack = Math.min(duration * 0.45, options.attack ?? 0.012);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    env.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private playSfxTone(
    freq: number,
    duration: number,
    options: {
      type?: OscillatorType;
      gain?: number;
      delay?: number;
      slideTo?: number;
      attack?: number;
    } = {}
  ) {
    const scaledGain = (options.gain ?? 0.22) * this.masterVolume * this.sfxVolume;
    if (scaledGain <= 0.0005) return;
    this.playRawTone(freq, duration, { ...options, gain: scaledGain });
  }

  public play(type: SoundEffectType, meta?: { shapeLevel?: number; mergeCount?: number }) {
    // Haptic pulses can run independently of sound mute when vibration is enabled
    if (type === 'merge') this.vibrate(14);
    else if (type === 'transform' || type === 'highShape') this.vibrate([16, 28, 22]);
    else if (type === 'badge' || type === 'victory') this.vibrate([20, 40, 28]);

    if (!this.enabled || this.masterVolume <= 0.001 || this.sfxVolume <= 0.001) return;

    // Resume music context on first user gesture
    this.ensureContext();

    if (type === 'move' && !this.moveSound) return;
    if (type === 'merge' && !this.mergeSound) return;
    if ((type === 'transform' || type === 'highShape') && !this.transformSound) return;
    if (type === 'badge' && !this.badgeSound) return;
    if ((type === 'levelUp' || type === 'streak') && !this.achievementSound) return;
    if (type === 'victory' && !this.victorySound) return;

    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

    switch (type) {
      case 'move':
        this.playSfxTone(195, 0.075, { type: 'triangle', gain: 0.14, slideTo: 140, attack: 0.005 });
        break;

      case 'click':
        this.playSfxTone(420, 0.05, { type: 'sine', gain: 0.12, slideTo: 520, attack: 0.004 });
        break;

      case 'reroll':
        this.playSfxTone(310, 0.06, { type: 'triangle', gain: 0.14, delay: 0 });
        this.playSfxTone(415, 0.06, { type: 'triangle', gain: 0.15, delay: 0.05 });
        this.playSfxTone(540, 0.11, { type: 'sine', gain: 0.18, delay: 0.1 });
        break;

      case 'merge': {
        const lvl = Math.max(1, meta?.shapeLevel ?? 2);
        const base = pentatonic[(lvl - 1) % pentatonic.length];
        this.playSfxTone(base, 0.18, { type: 'sine', gain: 0.22 });
        this.playSfxTone(base * 1.5, 0.16, { type: 'triangle', gain: 0.11, delay: 0.03 });
        break;
      }

      case 'transform': {
        const lvl = Math.max(2, meta?.shapeLevel ?? 5);
        const base = pentatonic[(lvl - 1) % (pentatonic.length - 3)];
        this.playSfxTone(base, 0.22, { type: 'sine', gain: 0.2, delay: 0 });
        this.playSfxTone(base * 1.25, 0.24, { type: 'sine', gain: 0.2, delay: 0.07 });
        this.playSfxTone(base * 1.5, 0.34, { type: 'triangle', gain: 0.22, delay: 0.14 });
        break;
      }

      case 'highShape':
        this.playSfxTone(392.0, 0.36, { type: 'sine', gain: 0.22, delay: 0 });
        this.playSfxTone(493.88, 0.38, { type: 'triangle', gain: 0.18, delay: 0.07 });
        this.playSfxTone(587.33, 0.42, { type: 'sine', gain: 0.22, delay: 0.14 });
        this.playSfxTone(783.99, 0.56, { type: 'sine', gain: 0.24, delay: 0.22 });
        break;

      case 'badge':
        this.playSfxTone(523.25, 0.2, { type: 'sine', gain: 0.22, delay: 0 });
        this.playSfxTone(659.25, 0.22, { type: 'sine', gain: 0.22, delay: 0.08 });
        this.playSfxTone(783.99, 0.24, { type: 'triangle', gain: 0.2, delay: 0.16 });
        this.playSfxTone(1046.5, 0.46, { type: 'sine', gain: 0.24, delay: 0.24 });
        break;

      case 'streak':
        this.playSfxTone(440.0, 0.22, { type: 'triangle', gain: 0.2, delay: 0 });
        this.playSfxTone(554.37, 0.24, { type: 'triangle', gain: 0.2, delay: 0.09 });
        this.playSfxTone(659.25, 0.28, { type: 'sine', gain: 0.22, delay: 0.18 });
        this.playSfxTone(880.0, 0.48, { type: 'sine', gain: 0.24, delay: 0.27 });
        break;

      case 'levelUp':
        this.playSfxTone(329.63, 0.22, { type: 'sine', gain: 0.2, delay: 0 });
        this.playSfxTone(440.0, 0.24, { type: 'sine', gain: 0.2, delay: 0.08 });
        this.playSfxTone(587.33, 0.28, { type: 'triangle', gain: 0.2, delay: 0.16 });
        this.playSfxTone(659.25, 0.44, { type: 'sine', gain: 0.22, delay: 0.25 });
        break;

      case 'victory':
        this.playSfxTone(392.0, 0.24, { type: 'sine', gain: 0.22, delay: 0 });
        this.playSfxTone(493.88, 0.24, { type: 'sine', gain: 0.2, delay: 0.09 });
        this.playSfxTone(587.33, 0.28, { type: 'triangle', gain: 0.22, delay: 0.18 });
        this.playSfxTone(783.99, 0.36, { type: 'sine', gain: 0.24, delay: 0.27 });
        this.playSfxTone(987.77, 0.58, { type: 'sine', gain: 0.2, delay: 0.38 });
        break;

      case 'gameOver':
        this.playSfxTone(392.0, 0.26, { type: 'sine', gain: 0.18, delay: 0 });
        this.playSfxTone(349.23, 0.28, { type: 'sine', gain: 0.17, delay: 0.14 });
        this.playSfxTone(293.66, 0.36, { type: 'triangle', gain: 0.16, delay: 0.28 });
        this.playSfxTone(261.63, 0.55, { type: 'sine', gain: 0.15, delay: 0.44 });
        break;
    }
  }
}

export const soundEngine = new ShapeGridSoundEngine();
