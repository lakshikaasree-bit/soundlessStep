/**
 * SoundEngine — Lightweight Web Audio API synthesizer.
 * Generates all sound effects procedurally so no external audio files are needed.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _canPlay() {
    if (this.muted) return false;
    this.init();
    return Boolean(this.ctx);
  }

  _tone({ freq = 440, endFreq = null, duration = 0.12, type = "sine", gain = 0.15, delay = 0 }) {
    if (!this._canPlay()) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const vol = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.01);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep(surface = "normal", loudness = 0.5) {
    if (surface === "moss") return; // Moss absorbs footsteps completely
    if (surface === "chime") {
      this._tone({ freq: 880, endFreq: 860, duration: 0.25, type: "triangle", gain: 0.14 * loudness });
      this._tone({ freq: 1320, endFreq: 1300, duration: 0.2, type: "sine", gain: 0.08 * loudness });
      return;
    }
    // Crisp stone footstep
    this._tone({ freq: 180 + Math.random() * 35, endFreq: 90, duration: 0.06, type: "triangle", gain: 0.09 * loudness });
  }

  playJump() {
    this._tone({ freq: 240, endFreq: 490, duration: 0.14, type: "sine", gain: 0.12 });
  }

  playLand(surface = "normal", intensity = 0.6) {
    if (surface === "moss") {
      this._tone({ freq: 110, endFreq: 75, duration: 0.06, type: "sine", gain: 0.03 });
      return;
    }
    if (surface === "chime") {
      this._tone({ freq: 740, endFreq: 720, duration: 0.35, type: "triangle", gain: 0.18 * intensity });
      this._tone({ freq: 1110, endFreq: 1090, duration: 0.3, type: "sine", gain: 0.11 * intensity });
      return;
    }
    this._tone({ freq: 140, endFreq: 55, duration: 0.11, type: "triangle", gain: 0.16 * intensity });
  }

  playShard() {
    this._tone({ freq: 660, duration: 0.12, type: "sine", gain: 0.12, delay: 0 });
    this._tone({ freq: 990, duration: 0.18, type: "triangle", gain: 0.1, delay: 0.05 });
  }

  playAlert() {
    this._tone({ freq: 520, endFreq: 780, duration: 0.14, type: "sawtooth", gain: 0.1, delay: 0 });
    this._tone({ freq: 780, endFreq: 620, duration: 0.18, type: "sawtooth", gain: 0.08, delay: 0.12 });
  }

  playHurt() {
    this._tone({ freq: 220, endFreq: 70, duration: 0.26, type: "sawtooth", gain: 0.16 });
  }

  playCheckpoint() {
    this._tone({ freq: 523.25, duration: 0.15, type: "sine", gain: 0.12, delay: 0 });
    this._tone({ freq: 659.25, duration: 0.22, type: "sine", gain: 0.12, delay: 0.09 });
  }

  playLevelComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, duration: 0.28, type: "triangle", gain: 0.13, delay: idx * 0.085 });
    });
  }
}
