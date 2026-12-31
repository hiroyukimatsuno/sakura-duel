class SoundEngine {
  constructor() {
    this.enabled = true;
    this.bgmEnabled = true;
    this.ctx = null;
    this.bgmMode = 'title';
    this._bgmTimer = null;
    this._bgmStep = 0;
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
    this._ensureBgmLoop();
  }

  setEnabled(val) {
    this.enabled = val;
    if (!val) this._stopBgmLoop();
    else this._ensureBgmLoop();
  }

  setBgmEnabled(val) {
    this.bgmEnabled = val;
    if (!val) this._stopBgmLoop();
    else this._ensureBgmLoop();
  }

  setBgmMode(mode) {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this._bgmStep = 0;
    this._stopBgmLoop();
    this._ensureBgmLoop();
  }

  _stopBgmLoop() {
    if (this._bgmTimer) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
  }

  _ensureBgmLoop() {
    if (!this.enabled || !this.bgmEnabled || !this.ctx || this.bgmMode === 'none') return;
    if (this._bgmTimer) return;
    const interval = this.bgmMode === 'title' ? 560 : this.bgmMode === 'boss' ? 185 : 215;
    this._bgmTimer = setInterval(() => this._tickBgm(), interval);
  }

  _tickBgm() {
    if (!this.enabled || !this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const step = this._bgmStep++;

    // Japanese Yo / In pentatonic notes (D4..A5)
    const yo = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99];
    const inScale = [293.66, 311.13, 392.0, 440.0, 466.16, 587.33, 622.25, 783.99];

    if (this.bgmMode === 'title') {
      // Serene twilight Koto pluck pattern
      const pat = [0, 2, 3, 5, 3, 2, 4, 2];
      const freq = yo[pat[step % pat.length]];
      if (step % 2 === 0 || step % 7 === 0) {
        this.playTone({ freq, endFreq: freq * 0.996, duration: 0.48, type: 'triangle', gain: 0.042 });
      }
      if (step % 8 === 0) {
        this.playTone({ freq: yo[0] * 0.5, duration: 0.85, type: 'sine', gain: 0.05 });
      }
    } else if (this.bgmMode === 'horde') {
      // Festival Taiko drums + energetic Shamisen/Koto battle riff
      const s16 = step % 16;
      if (s16 === 0 || s16 === 6 || s16 === 8 || s16 === 10) {
        // Don! (Deep Taiko)
        this.playTone({ freq: 105, endFreq: 46, duration: 0.16, type: 'sine', gain: 0.085 });
      }
      if (s16 === 4 || s16 === 12 || s16 === 14) {
        // Ka! (Wood rim click)
        this.playNoise({ duration: 0.045, gain: 0.04, filterFreq: 2400 });
      }
      const riff = [0, -1, 2, 3, 5, -1, 3, 2, 0, 2, 3, -1, 4, 3, 2, 0];
      const n = riff[s16];
      if (n >= 0) {
        const f = yo[n];
        this.playTone({ freq: f, duration: 0.15, type: 'triangle', gain: 0.048 });
      }
    } else if (this.bgmMode === 'boss') {
      // Intense War-Drum Taiko + Dramatic Miyako-bushi melody
      const s16 = step % 16;
      if (s16 === 0 || s16 === 3 || s16 === 6 || s16 === 8 || s16 === 11 || s16 === 14) {
        this.playTone({ freq: s16 === 0 || s16 === 8 ? 92 : 112, endFreq: 40, duration: 0.18, type: 'sine', gain: 0.095 });
      }
      if (s16 === 4 || s16 === 12) {
        this.playNoise({ duration: 0.055, gain: 0.055, filterFreq: 2600 });
      }
      const bossMelody = [5, -1, 4, 3, 2, -1, 1, 0, 3, -1, 4, 5, 6, -1, 5, 3];
      const n = bossMelody[s16];
      if (n >= 0) {
        const f = inScale[n];
        this.playTone({ freq: f, duration: 0.17, type: 'sawtooth', gain: 0.032 });
        this.playTone({ freq: f * 2, duration: 0.11, type: 'triangle', gain: 0.022 });
      }
    }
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

  playPerfectDodge() {
    this.playTone({ freq: 784, endFreq: 1568, duration: 0.18, type: 'triangle', gain: 0.17 });
    this.playTone({ freq: 1175, endFreq: 2350, duration: 0.24, type: 'sine', gain: 0.13, delay: 0.04 });
  }

  playHit(kill = false, heavy = false) {
    // Meaty physical impact: sub-bass body thud + crisp percussive crack + tonal bite!
    this.playTone({ freq: heavy ? 135 : 175, endFreq: 42, duration: heavy ? 0.14 : 0.085, type: 'sine', gain: heavy ? 0.28 : 0.2 });
    this.playNoise({ duration: heavy ? 0.1 : 0.06, gain: heavy ? 0.2 : 0.14, filterFreq: kill ? 2600 : 1500 });
    this.playTone({ freq: kill ? 680 : 360, endFreq: kill ? 1080 : 160, duration: 0.065, type: 'triangle', gain: kill ? 0.13 : 0.09 });
  }

  playBossHit(heavy = false) {
    // Deep weighty boss-body impact crunch!
    this.playTone({ freq: heavy ? 108 : 138, endFreq: 32, duration: heavy ? 0.22 : 0.15, type: 'sine', gain: heavy ? 0.34 : 0.26 });
    this.playTone({ freq: heavy ? 280 : 340, endFreq: 85, duration: 0.12, type: 'sawtooth', gain: 0.14 });
    this.playNoise({ duration: heavy ? 0.15 : 0.1, gain: heavy ? 0.26 : 0.2, filterFreq: 1800 });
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
