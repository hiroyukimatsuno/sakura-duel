class SoundEngine {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(val) {
    this.enabled = val;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.14, type = 'triangle', gain = 0.18, delay = 0 }) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise({ duration = 0.16, gain = 0.16, filterFreq = 800, delay = 0 }) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
  }

  playHammerSlam(big = false) {
    // Deep Japanese Taiko drum boom + iron impact!
    this.playTone({ freq: big ? 115 : 145, endFreq: 34, duration: big ? 0.38 : 0.24, type: 'sine', gain: big ? 0.32 : 0.24 });
    this.playTone({ freq: big ? 195 : 230, endFreq: 55, duration: 0.16, type: 'triangle', gain: 0.16 });
    this.playNoise({ duration: big ? 0.26 : 0.15, gain: big ? 0.22 : 0.15, filterFreq: big ? 680 : 950 });
    if (big) {
      // Yo-scale pentatonic chime on big aftershock
      this.playTone({ freq: 587, endFreq: 880, duration: 0.22, type: 'triangle', gain: 0.14, delay: 0.03 });
    }
  }

  playKatanaSlash(step = 1) {
    const base = step === 3 ? 680 : step === 2 ? 520 : 420;
    this.playTone({ freq: base, endFreq: base * 2.1, duration: 0.11, type: 'sawtooth', gain: 0.12 });
    this.playNoise({ duration: 0.09, gain: 0.14, filterFreq: 2800 });
    if (step >= 3) {
      this.playTone({ freq: 880, endFreq: 1320, duration: 0.22, type: 'triangle', gain: 0.15, delay: 0.02 });
    }
  }

  playBowShot(charged = false) {
    this.playTone({ freq: charged ? 720 : 540, endFreq: charged ? 1480 : 280, duration: charged ? 0.18 : 0.1, type: 'triangle', gain: 0.16 });
    this.playNoise({ duration: 0.07, gain: 0.1, filterFreq: 3200 });
  }

  playGauntletPunch(heavy = false) {
    this.playTone({ freq: heavy ? 220 : 190, endFreq: 48, duration: heavy ? 0.28 : 0.12, type: 'square', gain: heavy ? 0.2 : 0.14 });
    this.playNoise({ duration: heavy ? 0.22 : 0.09, gain: heavy ? 0.22 : 0.14, filterFreq: 1200 });
    if (heavy) {
      this.playTone({ freq: 620, endFreq: 980, duration: 0.22, type: 'sawtooth', gain: 0.12, delay: 0.04 });
    }
  }

  playDodge() {
    this.playTone({ freq: 340, endFreq: 680, duration: 0.12, type: 'sine', gain: 0.12 });
    this.playNoise({ duration: 0.09, gain: 0.08, filterFreq: 2200 });
  }

  playHit(kill = false) {
    this.playTone({ freq: kill ? 620 : 320, endFreq: kill ? 960 : 180, duration: 0.07, type: 'triangle', gain: 0.1 });
  }

  playArmorBreak() {
    this.playTone({ freq: 520, endFreq: 1040, duration: 0.15, type: 'square', gain: 0.14 });
    this.playTone({ freq: 780, endFreq: 1560, duration: 0.2, type: 'triangle', gain: 0.14, delay: 0.05 });
  }

  playExplosion() {
    this.playTone({ freq: 110, endFreq: 28, duration: 0.32, type: 'sawtooth', gain: 0.22 });
    this.playNoise({ duration: 0.3, gain: 0.22, filterFreq: 550 });
  }

  playLightning() {
    this.playTone({ freq: 1280, endFreq: 420, duration: 0.14, type: 'sawtooth', gain: 0.11 });
    this.playNoise({ duration: 0.12, gain: 0.12, filterFreq: 3800 });
  }

  playPlayerHurt() {
    this.playTone({ freq: 180, endFreq: 70, duration: 0.26, type: 'sawtooth', gain: 0.22 });
    this.playNoise({ duration: 0.18, gain: 0.18, filterFreq: 600 });
  }

  playTelegraph(kind) {
    if (kind === 'purple') {
      this.playTone({ freq: 440, endFreq: 660, duration: 0.14, type: 'triangle', gain: 0.16 });
      this.playTone({ freq: 660, endFreq: 990, duration: 0.16, type: 'triangle', gain: 0.16, delay: 0.1 });
    } else if (kind === 'gold') {
      this.playTone({ freq: 740, endFreq: 1110, duration: 0.16, type: 'sine', gain: 0.15 });
    } else if (kind === 'red') {
      this.playTone({ freq: 240, endFreq: 160, duration: 0.24, type: 'sawtooth', gain: 0.15 });
    } else {
      this.playTone({ freq: 520, endFreq: 780, duration: 0.15, type: 'triangle', gain: 0.14 });
    }
  }

  playCounterSuccess(big = false) {
    // Japanese Hirajoshi/Yo pentatonic koto flourish + taiko punch!
    this.playTone({ freq: 110, endFreq: 42, duration: 0.26, type: 'sine', gain: 0.26 });
    this.playTone({ freq: 587, duration: 0.14, type: 'triangle', gain: 0.16 });
    this.playTone({ freq: 784, duration: 0.16, type: 'triangle', gain: 0.16, delay: 0.06 });
    this.playTone({ freq: 1175, duration: 0.24, type: 'sine', gain: 0.16, delay: 0.12 });
    if (big) {
      this.playTone({ freq: 1568, duration: 0.32, type: 'sine', gain: 0.16, delay: 0.18 });
    }
  }

  playCountdown(go = false) {
    this.playTone({ freq: go ? 880 : 440, endFreq: go ? 1320 : 440, duration: go ? 0.28 : 0.14, type: 'triangle', gain: 0.18 });
  }

  playLevelUp() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.16, type: 'triangle', gain: 0.13, delay: idx * 0.065 });
    });
  }

  playBossRoar() {
    this.playTone({ freq: 140, endFreq: 55, duration: 0.65, type: 'sawtooth', gain: 0.22 });
    this.playNoise({ duration: 0.55, gain: 0.18, filterFreq: 480 });
  }

  playVictory() {
    [523, 659, 784, 1046, 1318].forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.24, type: 'triangle', gain: 0.16, delay: idx * 0.09 });
    });
  }

  playDefeat() {
    [392, 349, 311, 261].forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.26, type: 'sawtooth', gain: 0.13, delay: idx * 0.11 });
    });
  }

  playUiClick() {
    this.playTone({ freq: 640, endFreq: 860, duration: 0.06, type: 'triangle', gain: 0.08 });
  }
}

export const sound = new SoundEngine();
