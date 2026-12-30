/**
 * Procedural Web Audio synthesizer for G1605: LUTHIER RHEOSTAT.
 * Generates zero-latency mechanical sound effects, workshop ambience,
 * collision warnings, rheostat interaction audio, and victory fanfares,
 * with master volume and mute controls.
 */
const AUDIO_STORAGE_KEY = 'g1605_luthier_rheostat_audio_v1';

class SoundManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.ambienceNodes = null;
    const saved = this.loadSettings();
    this.muted = saved.muted;
    this.volume = saved.volume;
    this.lastTickAt = 0;
    this.lastWarningAt = 0;
  }

  loadSettings() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          const vol = Number(parsed.volume);
          return {
            muted: Boolean(parsed.muted),
            volume: Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : 0.75
          };
        }
      }
    } catch {
      // Ignore storage errors
    }
    return { muted: false, volume: 0.75 };
  }

  saveSettings() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          AUDIO_STORAGE_KEY,
          JSON.stringify({ muted: this.muted, volume: this.volume })
        );
      }
    } catch {
      // Ignore storage errors
    }
  }

  ensureContext() {
    if (this.muted) {
      return null;
    }
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    const ctx = this.ensureContext();
    if (ctx && !this.ambienceNodes) {
      this.startAmbience();
    }
  }

  setVolume(value) {
    const clamped = Math.max(0, Math.min(1, Number(value) || 0));
    this.volume = clamped;
    this.saveSettings();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02
      );
    }
    return this.volume;
  }

  getVolume() {
    return this.volume;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.saveSettings();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02
      );
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  isMuted() {
    return this.muted;
  }

  startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.ambienceNodes) {
      return;
    }

    // Subtle workshop motor hum (low-pass filtered)
    const humOsc = ctx.createOscillator();
    const humFilter = ctx.createBiquadFilter();
    const humGain = ctx.createGain();

    humOsc.type = 'sawtooth';
    humOsc.frequency.setValueAtTime(58, ctx.currentTime);

    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(140, ctx.currentTime);

    humGain.gain.setValueAtTime(0.022, ctx.currentTime);

    humOsc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(this.masterGain);
    humOsc.start();

    this.ambienceNodes = { humOsc, humFilter, humGain };
  }

  stopAmbience() {
    if (!this.ambienceNodes) return;
    try {
      this.ambienceNodes.humOsc.stop();
      this.ambienceNodes.humOsc.disconnect();
    } catch {
      // Ignore already stopped
    }
    this.ambienceNodes = null;
  }

  playTone({
    freq = 440,
    endFreq = freq,
    duration = 0.12,
    type = 'sine',
    gain = 0.12,
    delay = 0
  }) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) {
      return;
    }

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), startTime + duration);
    }

    amp.gain.setValueAtTime(0.0001, startTime);
    amp.gain.linearRampToValueAtTime(gain, startTime + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(amp);
    amp.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playTick(freq = 480) {
    this.playTone({
      freq,
      endFreq: freq * 0.72,
      duration: 0.035,
      type: 'triangle',
      gain: 0.06
    });
  }

  playRheostatAdjust(ohms, isOnTarget = false) {
    const now = performance.now();
    if (now - this.lastTickAt < 38) {
      return;
    }
    this.lastTickAt = now;

    const normalized = Math.max(0, Math.min(1, (ohms - 10) / 110));
    const freq = 260 + normalized * 420;
    this.playTone({
      freq,
      endFreq: freq * (isOnTarget ? 1.08 : 0.96),
      duration: 0.055,
      type: 'triangle',
      gain: isOnTarget ? 0.11 : 0.07
    });
    // Mechanical copper wiper click
    this.playTone({
      freq: 920,
      endFreq: 420,
      duration: 0.022,
      type: 'square',
      gain: 0.025
    });
  }

  playCollisionWarning() {
    const now = performance.now();
    if (now - this.lastWarningAt < 450) {
      return;
    }
    this.lastWarningAt = now;
    this.playTone({ freq: 880, endFreq: 740, duration: 0.08, type: 'square', gain: 0.07, delay: 0 });
    this.playTone({ freq: 880, endFreq: 740, duration: 0.08, type: 'square', gain: 0.07, delay: 0.11 });
  }

  playCalibrationSuccess() {
    this.playTone({ freq: 523.25, duration: 0.11, type: 'triangle', gain: 0.12, delay: 0 });
    this.playTone({ freq: 659.25, duration: 0.12, type: 'triangle', gain: 0.12, delay: 0.06 });
    this.playTone({ freq: 783.99, duration: 0.18, type: 'sine', gain: 0.14, delay: 0.12 });
    this.playTone({ freq: 1046.5, duration: 0.24, type: 'sine', gain: 0.1, delay: 0.18 });
  }

  playCalibrationLock() {
    this.playTone({ freq: 587.33, duration: 0.09, type: 'sine', gain: 0.1, delay: 0 });
    this.playTone({ freq: 880, duration: 0.16, type: 'sine', gain: 0.11, delay: 0.07 });
  }

  playCollision() {
    this.playTone({
      freq: 170,
      endFreq: 55,
      duration: 0.25,
      type: 'sawtooth',
      gain: 0.16,
      delay: 0
    });
    this.playTone({
      freq: 122,
      endFreq: 48,
      duration: 0.22,
      type: 'square',
      gain: 0.1,
      delay: 0.03
    });
  }

  playDampenerPulse() {
    this.playTone({
      freq: 330,
      endFreq: 740,
      duration: 0.16,
      type: 'sine',
      gain: 0.11
    });
  }

  playRoomToggle(isHighFriction) {
    this.playTone({
      freq: isHighFriction ? 420 : 280,
      endFreq: isHighFriction ? 220 : 540,
      duration: 0.14,
      type: 'triangle',
      gain: 0.1
    });
    // Mechanical clutch clunk
    this.playTone({
      freq: 140,
      endFreq: 80,
      duration: 0.07,
      type: 'square',
      gain: 0.05,
      delay: 0.02
    });
  }

  playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, idx) => {
      this.playTone({
        freq,
        duration: idx === notes.length - 1 ? 0.36 : 0.14,
        type: 'triangle',
        gain: 0.13,
        delay: idx * 0.08
      });
    });
  }

  playLevelFail() {
    const notes = [392.0, 349.23, 293.66, 220.0];
    notes.forEach((freq, idx) => {
      this.playTone({
        freq,
        duration: 0.22,
        type: 'sawtooth',
        gain: 0.1,
        delay: idx * 0.11
      });
    });
  }
}

export const soundManager = new SoundManager();
