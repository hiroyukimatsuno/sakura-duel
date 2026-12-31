class SoundEngine {
  constructor() {
    this.enabled = true;
    this.bgmEnabled = true;
    this.ctx = null;
    this.master = null;
    this.reverbSend = null;
    this.bgmMode = 'title';
    this._bgmTimer = null;
    this._bgmStep = 0;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this._buildMasterBus();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this._ensureBgmLoop();
  }

  _buildMasterBus() {
    const ctx = this.ctx;
    // Master limiter/compressor so 50-enemy chain explosions never clip!
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-14, ctx.currentTime);
    comp.knee.setValueAtTime(18, ctx.currentTime);
    comp.ratio.setValueAtTime(6, ctx.currentTime);
    comp.attack.setValueAtTime(0.004, ctx.currentTime);
    comp.release.setValueAtTime(0.16, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.92, ctx.currentTime);
    comp.connect(masterGain);
    masterGain.connect(ctx.destination);
    this.master = comp;

    // Warm Japanese Shrine Courtyard Stereo Reverb (procedural 1.3s impulse response)
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 1.3);
    const ir = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const decay = Math.pow(1 - i / len, 2.6);
        d[i] = (Math.random() * 2 - 1) * decay * 0.42;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = ir;

    const wetFilter = ctx.createBiquadFilter();
    wetFilter.type = 'lowpass';
    wetFilter.frequency.setValueAtTime(2400, ctx.currentTime);

    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(0.28, ctx.currentTime);

    convolver.connect(wetFilter);
    wetFilter.connect(wetGain);
    wetGain.connect(this.master);
    this.reverbSend = convolver;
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
    const interval = this.bgmMode === 'title' ? 540 : this.bgmMode === 'boss' ? 182 : 212;
    this._bgmTimer = setInterval(() => this._tickBgm(), interval);
  }

  _route(node, wet = 0.25) {
    node.connect(this.master);
    if (wet > 0 && this.reverbSend) {
      const s = this.ctx.createGain();
      s.gain.setValueAtTime(wet, this.ctx.currentTime);
      node.connect(s);
      s.connect(this.reverbSend);
    }
  }

  // --- ACOUSTIC JAPANESE INSTRUMENTS ---

  playKoto(freq, gain = 0.08, delay = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime + delay;

    // Plucked string body (fundamental + crisp 2nd harmonic)
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq * 1.006, now);
    osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.035);
    osc2.frequency.setValueAtTime(freq * 2.002, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 6, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.6, now + 0.42);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.32, now);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(env);
    this._route(env, 0.45);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.62);
    osc2.stop(now + 0.62);

    // Subtle ivory plectrum (tsume) click
    this.playNoise({ duration: 0.018, gain: gain * 0.35, filterFreq: 3200, delay, wet: 0.1 });
  }

  playFlute(freq, duration = 0.65, gain = 0.045, delay = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime + delay;

    // Shakuhachi bamboo flute: warm sine + gentle upward pitch scoop + breath vibrato
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.955, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.1);

    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    vib.frequency.setValueAtTime(5.4, now);
    vibGain.gain.setValueAtTime(freq * 0.012, now);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.11);
    env.gain.setValueAtTime(gain * 0.85, now + duration * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(env);
    this._route(env, 0.62);

    osc.start(now);
    vib.start(now);
    osc.stop(now + duration + 0.04);
    vib.stop(now + duration + 0.04);
  }

  playTaiko(freq = 104, gain = 0.16, delay = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime + delay;

    // Deep pitch-dropping hide membrane + warm cedar shell resonance
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.24);

    const shell = this.ctx.createOscillator();
    shell.type = 'triangle';
    shell.frequency.setValueAtTime(freq * 1.85, now);
    shell.frequency.exponentialRampToValueAtTime(freq * 0.8, now + 0.1);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    const sg = this.ctx.createGain();
    sg.gain.setValueAtTime(0.32, now);

    osc.connect(env);
    shell.connect(sg);
    sg.connect(env);
    this._route(env, 0.35);

    osc.start(now);
    shell.start(now);
    osc.stop(now + 0.32);
    shell.stop(now + 0.16);

    // Bachi stick attack transient
    this.playNoise({ duration: 0.035, gain: gain * 0.42, filterFreq: 1400, delay, wet: 0.2 });
  }

  playSuzu(gain = 0.04, delay = 0) {
    // Shimmering kagura shrine bell cluster
    [2217, 3136, 4435].forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.32, type: 'sine', gain: gain * (1 - idx * 0.22), delay, wet: 0.65 });
    });
  }

  _tickBgm() {
    if (!this.enabled || !this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const step = this._bgmStep++;

    const yo = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99];
    const inScale = [293.66, 311.13, 392.0, 440.0, 466.16, 587.33, 622.25, 783.99];

    if (this.bgmMode === 'title') {
      const pat = [0, 2, 3, 5, 3, 2, 4, 2];
      const freq = yo[pat[step % pat.length]];
      if (step % 2 === 0 || step % 7 === 0) {
        this.playKoto(freq, 0.052);
      }
      if (step % 8 === 0) {
        this.playFlute(yo[pat[(step / 8) % pat.length] | 0] * 2, 1.35, 0.028);
      }
      if (step % 16 === 0) {
        this.playSuzu(0.022);
      }
    } else if (this.bgmMode === 'horde') {
      const s16 = step % 16;
      if (s16 === 0 || s16 === 6 || s16 === 8 || s16 === 10) {
        this.playTaiko(s16 === 0 || s16 === 8 ? 98 : 114, 0.095);
      }
      if (s16 === 4 || s16 === 12 || s16 === 14) {
        this.playNoise({ duration: 0.04, gain: 0.042, filterFreq: 2600, wet: 0.2 });
      }
      const riff = [0, -1, 2, 3, 5, -1, 3, 2, 0, 2, 3, -1, 4, 3, 2, 0];
      const n = riff[s16];
      if (n >= 0) {
        this.playKoto(yo[n], 0.052);
      }
      if (s16 === 0 && (step % 32 === 0)) {
        this.playFlute(yo[5], 0.72, 0.028);
      }
    } else if (this.bgmMode === 'boss') {
      const s16 = step % 16;
      if (s16 === 0 || s16 === 3 || s16 === 6 || s16 === 8 || s16 === 11 || s16 === 14) {
        this.playTaiko(s16 === 0 || s16 === 8 ? 88 : 108, 0.11);
      }
      if (s16 === 4 || s16 === 12) {
        this.playNoise({ duration: 0.05, gain: 0.05, filterFreq: 2800, wet: 0.22 });
      }
      const bossMelody = [5, -1, 4, 3, 2, -1, 1, 0, 3, -1, 4, 5, 6, -1, 5, 3];
      const n = bossMelody[s16];
      if (n >= 0) {
        this.playKoto(inScale[n], 0.054);
      }
      if (s16 === 0 || s16 === 8) {
        this.playFlute(inScale[s16 === 0 ? 5 : 4] * 2, 0.58, 0.028);
      }
    }
  }

  // --- CORE SYNTH PRIMITIVES ---

  playTone({ freq = 440, endFreq = null, duration = 0.14, type = 'triangle', gain = 0.18, delay = 0, wet = 0.2 }) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.master) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    this._route(g, wet);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise({ duration = 0.16, gain = 0.16, filterFreq = 800, delay = 0, wet = 0.15 }) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || !this.master) return;

    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.max(64, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.42));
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
    this._route(g, wet);
    src.start(now);
  }

  // --- COMBAT & GAME SFX ---

  playHammerSlam(big = false) {
    this.playTaiko(big ? 86 : 108, big ? 0.34 : 0.25);
    this.playNoise({ duration: big ? 0.28 : 0.16, gain: big ? 0.22 : 0.15, filterFreq: big ? 720 : 980, wet: 0.32 });
    if (big) {
      this.playKoto(587.33, 0.12, 0.02);
      this.playKoto(880.0, 0.1, 0.06);
    }
  }

  playKatanaSlash(step = 1) {
    const jitter = 0.96 + Math.random() * 0.08;
    const base = (step === 3 ? 720 : step === 2 ? 540 : 440) * jitter;
    this.playNoise({ duration: 0.095, gain: 0.15, filterFreq: 3400, wet: 0.25 });
    this.playTone({ freq: base, endFreq: base * 2.1, duration: 0.1, type: 'triangle', gain: 0.11, wet: 0.35 });
    if (step >= 3) {
      this.playKoto(880, 0.12, 0.01);
      this.playSuzu(0.05, 0.03);
    }
  }

  playBowShot(charged = false) {
    this.playKoto(charged ? 659.25 : 493.88, charged ? 0.14 : 0.1);
    this.playNoise({ duration: 0.08, gain: 0.11, filterFreq: 3400, wet: 0.2 });
    if (charged) this.playSuzu(0.045, 0.02);
  }

  playGauntletPunch(heavy = false) {
    this.playTaiko(heavy ? 95 : 132, heavy ? 0.28 : 0.18);
    this.playNoise({ duration: heavy ? 0.2 : 0.09, gain: heavy ? 0.22 : 0.14, filterFreq: 1350, wet: 0.28 });
    if (heavy) {
      this.playKoto(783.99, 0.13, 0.03);
    }
  }

  playDodge() {
    this.playNoise({ duration: 0.1, gain: 0.09, filterFreq: 2500, wet: 0.28 });
    this.playTone({ freq: 380, endFreq: 740, duration: 0.11, type: 'sine', gain: 0.1, wet: 0.3 });
  }

  playPerfectDodge() {
    this.playKoto(783.99, 0.14);
    this.playKoto(1174.66, 0.14, 0.045);
    this.playSuzu(0.06, 0.02);
  }

  playHit(kill = false, heavy = false) {
    const jitter = 0.94 + Math.random() * 0.12;
    this.playTone({ freq: (heavy ? 130 : 172) * jitter, endFreq: 42, duration: heavy ? 0.14 : 0.08, type: 'sine', gain: heavy ? 0.24 : 0.16, wet: 0.12 });
    this.playNoise({ duration: heavy ? 0.09 : 0.055, gain: heavy ? 0.18 : 0.12, filterFreq: kill ? 2800 : 1600, wet: 0.15 });
    if (kill) {
      this.playKoto(587.33 * jitter, 0.065);
    }
  }

  playBossHit(heavy = false) {
    this.playTaiko(heavy ? 88 : 112, heavy ? 0.32 : 0.24);
    this.playTone({ freq: heavy ? 290 : 340, endFreq: 88, duration: 0.12, type: 'sawtooth', gain: 0.12, wet: 0.28 });
    this.playNoise({ duration: heavy ? 0.15 : 0.1, gain: heavy ? 0.24 : 0.18, filterFreq: 1900, wet: 0.28 });
  }

  playArmorBreak() {
    this.playTaiko(92, 0.28);
    this.playKoto(587.33, 0.15);
    this.playKoto(880.0, 0.15, 0.05);
    this.playSuzu(0.075, 0.04);
  }

  playExplosion() {
    this.playTaiko(78, 0.24);
    this.playNoise({ duration: 0.26, gain: 0.18, filterFreq: 580, wet: 0.32 });
  }

  playLightning() {
    this.playTone({ freq: 1320, endFreq: 420, duration: 0.14, type: 'sawtooth', gain: 0.09, wet: 0.35 });
    this.playNoise({ duration: 0.11, gain: 0.11, filterFreq: 4000, wet: 0.3 });
  }

  playPlayerHurt() {
    this.playTaiko(82, 0.28);
    this.playTone({ freq: 190, endFreq: 72, duration: 0.24, type: 'sawtooth', gain: 0.16, wet: 0.25 });
  }

  playTelegraph(kind) {
    if (kind === 'purple') {
      this.playKoto(440, 0.14);
      this.playKoto(659.25, 0.14, 0.09);
      this.playSuzu(0.05, 0.14);
    } else if (kind === 'gold') {
      this.playKoto(783.99, 0.14);
      this.playSuzu(0.05, 0.03);
    } else if (kind === 'red') {
      this.playTaiko(90, 0.22);
      this.playTone({ freq: 240, endFreq: 155, duration: 0.24, type: 'sawtooth', gain: 0.12, wet: 0.3 });
    } else {
      this.playKoto(587.33, 0.14);
    }
  }

  playCounterSuccess(big = false) {
    this.playTaiko(94, 0.3);
    this.playKoto(587.33, 0.16);
    this.playKoto(783.99, 0.16, 0.06);
    this.playKoto(1174.66, 0.16, 0.12);
    this.playSuzu(0.08, 0.08);
    if (big) {
      this.playFlute(1174.66, 0.55, 0.065, 0.14);
    }
  }

  playCountdown(go = false) {
    if (go) {
      this.playTaiko(92, 0.32);
      this.playKoto(880, 0.16);
      this.playSuzu(0.07, 0.02);
    } else {
      this.playTaiko(124, 0.22);
    }
  }

  playLevelUp() {
    [587.33, 659.25, 783.99, 1174.66].forEach((f, idx) => {
      this.playKoto(f, 0.12, idx * 0.065);
    });
    this.playSuzu(0.055, 0.18);
  }

  playBossRoar() {
    this.playTaiko(72, 0.36);
    this.playTone({ freq: 145, endFreq: 52, duration: 0.65, type: 'sawtooth', gain: 0.18, wet: 0.5 });
    this.playNoise({ duration: 0.55, gain: 0.16, filterFreq: 480, wet: 0.45 });
  }

  playVictory() {
    [587.33, 659.25, 783.99, 880.0, 1174.66].forEach((f, idx) => {
      this.playKoto(f, 0.15, idx * 0.085);
    });
    this.playFlute(1174.66, 1.1, 0.06, 0.32);
    this.playSuzu(0.07, 0.35);
  }

  playDefeat() {
    [440, 392, 311.13, 293.66].forEach((f, idx) => {
      this.playKoto(f, 0.12, idx * 0.12);
    });
  }

  playUiClick() {
    this.playKoto(659.25, 0.085);
  }
}

export const sound = new SoundEngine();
