export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Continuous ambient nodes
  private droneGain: GainNode | null = null;
  private tensionGain: GainNode | null = null;
  private tensionOsc: OscillatorNode | null = null;
  private entityWhisperGain: GainNode | null = null;
  private entityWhisperPan: StereoPannerNode | null = null;
  private staticGain: GainNode | null = null;

  private muted = false;
  private initialized = false;
  private lastHeartbeatTime = 0;
  private lastEmfTickTime = 0;
  private lastAlarmTime = 0;
  private nextAmbientClangTime = 0;

  public init(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 6;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.18;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Shared white/pink-ish noise buffer (2.5s)
      const len = Math.floor(this.ctx.sampleRate * 2.5);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.setupAmbience();
      this.nextAmbientClangTime = this.ctx.currentTime + 7 + Math.random() * 9;
      this.initialized = true;
    } catch {
      // Gracefully tolerate restricted audio environments
    }
  }

  private setupAmbience(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;

    // 1. Sub-bass dark hospital room drone
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.value = 0.14;

    const lowFilter = this.ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.value = 115;

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 38;
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 51.3; // Eerie detuned interval

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.11;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain);
    lfoGain.connect(lowFilter.frequency);

    // Cold air ventilation hiss
    const airSrc = this.ctx.createBufferSource();
    airSrc.buffer = this.noiseBuffer;
    airSrc.loop = true;
    const airFilter = this.ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 260;
    airFilter.Q.value = 1.6;
    const airGain = this.ctx.createGain();
    airGain.gain.value = 0.045;
    airSrc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(this.droneGain);

    osc1.connect(lowFilter);
    osc2.connect(lowFilter);
    lowFilter.connect(this.droneGain);
    this.droneGain.connect(this.compressor);

    osc1.start();
    osc2.start();
    lfo.start();
    airSrc.start();

    // 2. Dynamic tension bowed-wire / tinnitus drone
    this.tensionGain = this.ctx.createGain();
    this.tensionGain.gain.value = 0;
    this.tensionOsc = this.ctx.createOscillator();
    this.tensionOsc.type = 'sawtooth';
    this.tensionOsc.frequency.value = 92;
    const tFilter = this.ctx.createBiquadFilter();
    tFilter.type = 'bandpass';
    tFilter.frequency.value = 420;
    tFilter.Q.value = 4.5;
    this.tensionOsc.connect(tFilter);
    tFilter.connect(this.tensionGain);
    this.tensionGain.connect(this.compressor);
    this.tensionOsc.start();

    // 3. Spatialized entity rasping breath/whisper loop
    const wSrc = this.ctx.createBufferSource();
    wSrc.buffer = this.noiseBuffer;
    wSrc.loop = true;
    const wFilter = this.ctx.createBiquadFilter();
    wFilter.type = 'bandpass';
    wFilter.frequency.value = 640;
    wFilter.Q.value = 6.2;

    const wLfo = this.ctx.createOscillator();
    const wLfoGain = this.ctx.createGain();
    wLfo.frequency.value = 0.55;
    wLfoGain.gain.value = 260;
    wLfo.connect(wLfoGain);
    wLfoGain.connect(wFilter.frequency);

    this.entityWhisperGain = this.ctx.createGain();
    this.entityWhisperGain.gain.value = 0;
    this.entityWhisperPan = this.ctx.createStereoPanner();
    this.entityWhisperPan.pan.value = 0;

    wSrc.connect(wFilter);
    wFilter.connect(this.entityWhisperGain);
    this.entityWhisperGain.connect(this.entityWhisperPan);
    this.entityWhisperPan.connect(this.compressor);
    wSrc.start();
    wLfo.start();

    // 4. Radio/VHS proximity static crackle
    const sSrc = this.ctx.createBufferSource();
    sSrc.buffer = this.noiseBuffer;
    sSrc.loop = true;
    const sFilter = this.ctx.createBiquadFilter();
    sFilter.type = 'highpass';
    sFilter.frequency.value = 1800;
    this.staticGain = this.ctx.createGain();
    this.staticGain.gain.value = 0;
    sSrc.connect(sFilter);
    sFilter.connect(this.staticGain);
    this.staticGain.connect(this.compressor);
    sSrc.start();
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public updateContinuous(params: {
    playing: boolean;
    entityDist: number;
    entityPan: number;
    entityWallHits: number;
    isChase: boolean;
    detection: number;
    heartbeatIntensity: number; // 0..1
    emfLevel: number; // 0..5
    staticLevel: number; // 0..1
    powerAlarm: boolean;
  }): void {
    if (!this.ctx || !this.initialized) return;
    const now = this.ctx.currentTime;

    if (!params.playing) {
      this.droneGain?.gain.setTargetAtTime(0.09, now, 0.3);
      this.tensionGain?.gain.setTargetAtTime(0, now, 0.25);
      this.entityWhisperGain?.gain.setTargetAtTime(0, now, 0.2);
      this.staticGain?.gain.setTargetAtTime(0, now, 0.15);
      return;
    }

    // Room drone slightly swells when alarm active
    this.droneGain?.gain.setTargetAtTime(params.powerAlarm ? 0.2 : 0.14, now, 0.25);

    // Tension drone based on proximity, chase, or detection
    const prox = Math.max(0, 1 - params.entityDist / 19);
    const tensionTarget = params.isChase
      ? 0.22
      : Math.min(0.16, prox * 0.11 + params.detection * 0.14);
    this.tensionGain?.gain.setTargetAtTime(tensionTarget, now, 0.15);
    if (this.tensionOsc) {
      const targetFreq = params.isChase ? 132 + Math.sin(now * 7) * 6 : 82 + prox * 36;
      this.tensionOsc.frequency.setTargetAtTime(targetFreq, now, 0.18);
    }

    // Spatialized entity rasp
    const muffle = Math.max(0.28, 1 - params.entityWallHits * 0.24);
    const whisperProx = Math.max(0, 1 - params.entityDist / 14);
    const whisperTarget = whisperProx * whisperProx * (params.isChase ? 0.2 : 0.12) * muffle;
    this.entityWhisperGain?.gain.setTargetAtTime(whisperTarget, now, 0.12);
    this.entityWhisperPan?.pan.setTargetAtTime(
      Math.max(-0.92, Math.min(0.92, params.entityPan)),
      now,
      0.08
    );

    // Static hiss
    this.staticGain?.gain.setTargetAtTime(params.staticLevel * 0.055, now, 0.1);

    // Periodic heartbeat (lub-dub)
    if (params.heartbeatIntensity > 0.08) {
      const interval = 1.15 - params.heartbeatIntensity * 0.72; // 1.15s down to 0.43s
      if (now - this.lastHeartbeatTime >= interval) {
        this.lastHeartbeatTime = now;
        this.playHeartbeat(0.14 + params.heartbeatIntensity * 0.36);
      }
    }

    // Subtle EMF tick when level >= 2
    if (params.emfLevel >= 2) {
      const emfInterval = 0.72 - (params.emfLevel - 2) * 0.17;
      if (now - this.lastEmfTickTime >= Math.max(0.11, emfInterval)) {
        this.lastEmfTickTime = now;
        this.playEmfTick(params.emfLevel);
      }
    }

    // Red-alert distant muffled klaxon during exit unlock finale
    if (params.powerAlarm && now - this.lastAlarmTime >= 1.95) {
      this.lastAlarmTime = now;
      this.playRedAlertKlaxon();
    }

    // Occasional distant creepy hospital pipe clang / groan
    if (now >= this.nextAmbientClangTime && !params.isChase) {
      this.nextAmbientClangTime = now + 13 + Math.random() * 18;
      this.playDistantAmbientCreak();
    }
  }

  private playHeartbeat(vol: number): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const thump = (offset: number, freq: number, gain: number) => {
      if (!this.ctx || !this.compressor) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + offset);
      o.frequency.exponentialRampToValueAtTime(28, now + offset + 0.14);
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(gain, now + offset + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
      o.connect(g);
      g.connect(this.compressor);
      o.start(now + offset);
      o.stop(now + offset + 0.2);
    };
    thump(0, 62, vol);
    thump(0.17, 50, vol * 0.65);
  }

  private playEmfTick(level: number): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(980 + level * 210 + (Math.random() - 0.5) * 90, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.012 + level * 0.004, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    o.connect(g);
    g.connect(this.compressor);
    o.start(now);
    o.stop(now + 0.03);
  }

  private playDistantAmbientCreak(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = (Math.random() - 0.5) * 1.6;
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    const isClang = Math.random() > 0.45;
    if (isClang) {
      o.type = 'triangle';
      const base = 140 + Math.random() * 190;
      o.frequency.setValueAtTime(base, now);
      o.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.9);
      f.type = 'bandpass';
      f.frequency.value = base * 2;
      f.Q.value = 10;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      o.connect(f);
      f.connect(g);
      g.connect(pan);
      pan.connect(this.compressor);
      o.start(now);
      o.stop(now + 1.2);
    } else {
      // Distant pipe groan
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(95 + Math.random() * 40, now);
      o.frequency.linearRampToValueAtTime(72 + Math.random() * 20, now + 1.8);
      f.type = 'lowpass';
      f.frequency.value = 260;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.035, now + 0.5);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
      o.connect(f);
      f.connect(g);
      g.connect(pan);
      pan.connect(this.compressor);
      o.start(now);
      o.stop(now + 2.1);
    }
  }

  public playPlayerFootstep(
    mode: 'crouch' | 'walk' | 'sprint',
    surface: 'tile' | 'concrete' | 'water' | 'glass' = 'tile'
  ): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const vol = mode === 'sprint' ? 0.2 : mode === 'walk' ? 0.1 : 0.035;

    // Heel thud (deeper on concrete, softer on water)
    const o = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    o.type = 'sine';
    const base =
      surface === 'concrete'
        ? mode === 'sprint' ? 92 : 70
        : surface === 'water'
        ? 145
        : mode === 'sprint' ? 115 : 88;
    o.frequency.setValueAtTime(base + Math.random() * 18, now);
    o.frequency.exponentialRampToValueAtTime(surface === 'water' ? 60 : 34, now + 0.085);
    og.gain.setValueAtTime(vol * (surface === 'water' ? 0.55 : 0.85), now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    o.connect(og);
    og.connect(this.compressor);
    o.start(now);
    o.stop(now + 0.11);

    // Surface texture noise (tile grit / water splash / glass crunch / basement concrete)
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = surface === 'water' ? 'bandpass' : surface === 'glass' ? 'highpass' : 'bandpass';
    f.frequency.value =
      surface === 'water'
        ? 1400 + Math.random() * 500
        : surface === 'glass'
        ? 3400 + Math.random() * 900
        : surface === 'concrete'
        ? 620 + Math.random() * 260
        : 900 + Math.random() * 450;
    f.Q.value = surface === 'water' ? 1.1 : surface === 'glass' ? 1.8 : 2.0;
    const dur = surface === 'water' ? 0.14 : surface === 'glass' ? 0.1 : 0.065;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol * (surface === 'water' || surface === 'glass' ? 0.95 : 0.55), now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    n.connect(f);
    f.connect(ng);
    ng.connect(this.compressor);
    n.start(now, Math.random() * 1.5, dur + 0.02);
  }

  public playPuzzleSfx(kind: 'beep' | 'error' | 'solve' | 'valve'): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;

    if (kind === 'beep') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(880 + Math.random() * 120, now);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      o.connect(g);
      g.connect(this.compressor);
      o.start(now);
      o.stop(now + 0.07);
    } else if (kind === 'valve') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(160, now);
      o.frequency.exponentialRampToValueAtTime(95, now + 0.16);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      o.connect(g);
      g.connect(this.compressor);
      o.start(now);
      o.stop(now + 0.19);
    } else if (kind === 'error') {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(195, now);
      o.frequency.setValueAtTime(140, now + 0.11);
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      o.connect(g);
      g.connect(this.compressor);
      o.start(now);
      o.stop(now + 0.3);
    } else {
      [523.25, 659.25, 783.99].forEach((freq, idx) => {
        if (!this.ctx || !this.compressor) return;
        const t = now + idx * 0.075;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.13, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        o.connect(g);
        g.connect(this.compressor);
        o.start(t);
        o.stop(t + 0.24);
      });
    }
  }

  public playEntityFootstep(dist: number, pan: number, wallHits: number, isChase: boolean): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    if (dist > 28) return;
    const now = this.ctx.currentTime;
    const atten = Math.pow(Math.max(0, 1 - dist / 28), 1.65);
    const wallMuffle = Math.max(0.25, 1 - wallHits * 0.22);
    const vol = atten * wallMuffle * (isChase ? 0.62 : 0.42);
    if (vol < 0.008) return;

    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-0.95, Math.min(0.95, pan));

    // Heavy low thud
    const o = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(isChase ? 78 : 58 + Math.random() * 10, now);
    o.frequency.exponentialRampToValueAtTime(22, now + 0.16);
    og.gain.setValueAtTime(vol, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    o.connect(og);
    og.connect(p);

    // Wet dragging shuffle scrape
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const nf = this.ctx.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.value = Math.max(240, (isChase ? 1100 : 750) * wallMuffle);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.42, now + 0.02);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    n.connect(nf);
    nf.connect(ng);
    ng.connect(p);

    p.connect(this.compressor);
    o.start(now);
    o.stop(now + 0.21);
    n.start(now + 0.015, Math.random() * 1.4, 0.18);
  }

  public playFlashlightClick(on: boolean): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(on ? 1750 : 1180, now);
    o.frequency.exponentialRampToValueAtTime(on ? 920 : 560, now + 0.025);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    o.connect(g);
    g.connect(this.compressor);
    o.start(now);
    o.stop(now + 0.04);
  }

  public playDoorCreak(open: boolean, dist = 0, pan = 0): void {
    if (!this.ctx || !this.compressor) return;
    const atten = dist > 0 ? Math.max(0, 1 - dist / 24) : 1;
    if (atten <= 0.02) return;
    const now = this.ctx.currentTime;
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-0.9, Math.min(0.9, pan));

    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(open ? 190 : 280, now);
    o.frequency.exponentialRampToValueAtTime(open ? 320 : 145, now + 0.28);
    f.type = 'bandpass';
    f.frequency.value = 540;
    f.Q.value = 6;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.13 * atten, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    o.connect(f);
    f.connect(g);
    g.connect(p);
    p.connect(this.compressor);
    o.start(now);
    o.stop(now + 0.36);

    // Latch click
    const l = this.ctx.createOscillator();
    const lg = this.ctx.createGain();
    l.type = 'triangle';
    l.frequency.setValueAtTime(open ? 420 : 140, now + (open ? 0 : 0.24));
    l.frequency.exponentialRampToValueAtTime(60, now + (open ? 0.06 : 0.32));
    lg.gain.setValueAtTime(0.18 * atten, now + (open ? 0 : 0.24));
    lg.gain.exponentialRampToValueAtTime(0.0001, now + (open ? 0.07 : 0.34));
    l.connect(lg);
    lg.connect(p);
    l.start(now + (open ? 0 : 0.24));
    l.stop(now + (open ? 0.08 : 0.36));
  }

  public playDoorLockedRattle(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    [0, 0.11].forEach((offset) => {
      if (!this.ctx || !this.compressor) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(185, now + offset);
      o.frequency.exponentialRampToValueAtTime(75, now + offset + 0.065);
      g.gain.setValueAtTime(0.14, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.075);
      o.connect(g);
      g.connect(this.compressor);
      o.start(now + offset);
      o.stop(now + offset + 0.08);
    });
  }

  public playKeyUnlock(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    [0, 0.09, 0.19].forEach((t, idx) => {
      if (!this.ctx || !this.compressor) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(idx === 2 ? 1280 : 840 + idx * 240, now + t);
      o.frequency.exponentialRampToValueAtTime(420, now + t + 0.08);
      g.gain.setValueAtTime(0.18, now + t);
      g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.11);
      o.connect(g);
      g.connect(this.compressor);
      o.start(now + t);
      o.stop(now + t + 0.12);
    });
  }

  public playLockerDoor(enter: boolean): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Metallic clang
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(enter ? 165 : 210, now);
    o.frequency.exponentialRampToValueAtTime(enter ? 92 : 140, now + 0.24);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 620;
    f.Q.value = 4.5;
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    o.connect(f);
    f.connect(g);
    g.connect(this.compressor);
    o.start(now);
    o.stop(now + 0.3);
  }

  public playPickup(kind: 'fuse' | 'key' | 'battery' | 'bottle' | 'note' | 'medkit'): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (kind === 'fuse' || kind === 'key') {
      o.type = 'triangle';
      o.frequency.setValueAtTime(kind === 'key' ? 920 : 520, now);
      o.frequency.setValueAtTime(kind === 'key' ? 1320 : 780, now + 0.08);
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      o.connect(g);
      g.connect(this.compressor);
      o.start(now);
      o.stop(now + 0.3);
    } else if (kind === 'note') {
      // Paper rustle
      if (!this.noiseBuffer) return;
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1800;
      f.Q.value = 1.4;
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      n.connect(f);
      f.connect(g);
      g.connect(this.compressor);
      n.start(now, Math.random(), 0.24);
    } else {
      o.type = 'sine';
      o.frequency.setValueAtTime(kind === 'bottle' ? 1050 : 440, now);
      o.frequency.exponentialRampToValueAtTime(kind === 'bottle' ? 760 : 660, now + 0.14);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      o.connect(g);
      g.connect(this.compressor);
      o.start(now);
      o.stop(now + 0.2);
    }
  }

  public playFuseInstall(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    // Heavy thunk + loud electrical arc buzz
    const th = this.ctx.createOscillator();
    const thg = this.ctx.createGain();
    th.type = 'triangle';
    th.frequency.setValueAtTime(140, now);
    th.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    thg.gain.setValueAtTime(0.36, now);
    thg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    th.connect(thg);
    thg.connect(this.compressor);
    th.start(now);
    th.stop(now + 0.24);

    // Electric spark burst
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2200;
    f.Q.value = 2.5;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now + 0.05);
    ng.gain.linearRampToValueAtTime(0.32, now + 0.08);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
    n.connect(f);
    f.connect(ng);
    ng.connect(this.compressor);
    n.start(now + 0.05, 0.2, 0.5);

    const buzz = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(118, now + 0.05);
    bg.gain.setValueAtTime(0.14, now + 0.05);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    buzz.connect(bg);
    bg.connect(this.compressor);
    buzz.start(now + 0.05);
    buzz.stop(now + 0.5);
  }

  public playPowerSwitch(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(42, now);
    o.frequency.exponentialRampToValueAtTime(185, now + 1.3);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 520;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.34, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.5);
    o.connect(f);
    f.connect(g);
    g.connect(this.compressor);
    o.start(now);
    o.stop(now + 1.55);
  }

  private playRedAlertKlaxon(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(340, now);
    o.frequency.linearRampToValueAtTime(220, now + 0.65);
    f.type = 'lowpass';
    f.frequency.value = 680;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.13, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    o.connect(f);
    f.connect(g);
    g.connect(this.compressor);
    o.start(now);
    o.stop(now + 0.75);
  }

  public playBottleThrow(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(520, now);
    f.frequency.exponentialRampToValueAtTime(190, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    n.connect(f);
    f.connect(g);
    g.connect(this.compressor);
    n.start(now, 0.1, 0.2);
  }

  public playBottleShatter(dist: number, pan: number): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0.1, 1 - dist / 26);
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-0.9, Math.min(0.9, pan));
    p.connect(this.compressor);

    // Crystalline noise crash
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 2400;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.45 * atten, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    n.connect(f);
    f.connect(ng);
    ng.connect(p);
    n.start(now, Math.random(), 0.45);

    // Tinkling glass shards
    for (let i = 0; i < 6; i++) {
      const delay = i * 0.032 + Math.random() * 0.03;
      const o = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(2600 + Math.random() * 2800, now + delay);
      o.frequency.exponentialRampToValueAtTime(1400 + Math.random() * 1200, now + delay + 0.09);
      og.gain.setValueAtTime(0.09 * atten, now + delay);
      og.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.11);
      o.connect(og);
      og.connect(p);
      o.start(now + delay);
      o.stop(now + delay + 0.12);
    }
  }

  public playChaseSting(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    // Dissonant minor-second horror violin/brass screech
    const freqs = [293.6, 311.1, 622.2, 880];
    freqs.forEach((fr) => {
      if (!this.ctx || !this.compressor) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const f = this.ctx.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(fr, now);
      o.frequency.linearRampToValueAtTime(fr * 1.04, now + 0.9);
      f.type = 'bandpass';
      f.frequency.value = fr * 1.4;
      f.Q.value = 2.8;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      o.connect(f);
      f.connect(g);
      g.connect(this.compressor);
      o.start(now);
      o.stop(now + 1.2);
    });
    // Low sub slam
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 0.55);
    sg.gain.setValueAtTime(0.45, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
    sub.connect(sg);
    sg.connect(this.compressor);
    sub.start(now);
    sub.stop(now + 0.65);
  }

  public playBreathGasp(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(520, now);
    f.frequency.linearRampToValueAtTime(1120, now + 0.22);
    f.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.26, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    n.connect(f);
    f.connect(g);
    g.connect(this.compressor);
    n.start(now, 0.4, 0.48);
  }

  public playPlayerHit(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(210, now);
    o.frequency.exponentialRampToValueAtTime(36, now + 0.42);
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    o.connect(g);
    g.connect(this.compressor);
    o.start(now);
    o.stop(now + 0.5);

    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.45, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    n.connect(ng);
    ng.connect(this.compressor);
    n.start(now, 0.2, 0.3);
  }

  public playJumpscare(): void {
    if (!this.ctx || !this.compressor || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Harsh distorted scream chord
    [165, 233, 466, 740, 1174].forEach((fr, i) => {
      if (!this.ctx || !this.compressor) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = i % 2 === 0 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(fr, now);
      o.frequency.exponentialRampToValueAtTime(fr * (i % 2 === 0 ? 1.24 : 0.78), now + 1.05);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
      o.connect(g);
      g.connect(this.compressor);
      o.start(now);
      o.stop(now + 1.2);
    });

    // Roaring burst noise
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1350;
    f.Q.value = 0.8;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.6, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
    n.connect(f);
    f.connect(ng);
    ng.connect(this.compressor);
    n.start(now, 0, 1.05);

    // Sub boom
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.9);
    sg.gain.setValueAtTime(0.7, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
    sub.connect(sg);
    sg.connect(this.compressor);
    sub.start(now);
    sub.stop(now + 1.05);
  }

  public playExitUnlocked(): void {
    if (!this.ctx || !this.compressor) return;
    const now = this.ctx.currentTime;
    // Heavy hydraulic steel lock sliding open + relief chord
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(120, now);
    o.frequency.exponentialRampToValueAtTime(48, now + 0.8);
    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
    o.connect(g);
    g.connect(this.compressor);
    o.start(now);
    o.stop(now + 0.9);

    [440, 554.37, 659.25].forEach((fr, i) => {
      if (!this.ctx || !this.compressor) return;
      const c = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      c.type = 'sine';
      c.frequency.value = fr;
      cg.gain.setValueAtTime(0.0001, now + i * 0.06);
      cg.gain.linearRampToValueAtTime(0.09, now + i * 0.06 + 0.08);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      c.connect(cg);
      cg.connect(this.compressor);
      c.start(now + i * 0.06);
      c.stop(now + 1.15);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.initialized = false;
  }
}
