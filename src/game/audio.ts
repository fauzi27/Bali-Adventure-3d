/** Semua suara disintesis: ombak, hujan, mesin, "TENG!" wajan, gamelan slendro */
export class Sound {
  private c?: AudioContext; private out!: GainNode; private sea!: GainNode; private rain!: GainNode; private wind!: GainNode; private eng!: OscillatorNode; private eng2!: OscillatorNode; private engG!: GainNode; private music!: GainNode;
  on = true; musicOn = true; private next = 0; private beat = 0;
  start() {
    if (this.c) { void this.c.resume(); return; }
    const c = (this.c = new AudioContext()); this.out = c.createGain(); this.out.gain.value = this.on ? 0.7 : 0; this.out.connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = l * 5; }
    const loop = (type: BiquadFilterType, f: number) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; const g = c.createGain(); g.gain.value = 0; s.connect(q).connect(g).connect(this.out); s.start(0, Math.random() * 3); return g; };
    this.sea = loop("lowpass", 700); this.rain = loop("highpass", 1800); this.wind = loop("bandpass", 420);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 0.12; const sw = c.createGain(); sw.gain.value = 0; lfo.connect(lg).connect(sw); lfo.start();
    this.eng = c.createOscillator(); this.eng2 = c.createOscillator(); this.eng.type = "sawtooth"; this.eng2.type = "square"; this.engG = c.createGain(); this.engG.gain.value = 0; const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 480; this.eng.connect(f); this.eng2.connect(f); f.connect(this.engG).connect(this.out); this.eng.start(); this.eng2.start();
    this.music = c.createGain(); this.music.gain.value = 0.5; this.music.connect(this.out); this.next = c.currentTime + 1;
  }
  setOn(v: boolean) { this.on = v; if (this.c) this.out.gain.setTargetAtTime(v ? 0.7 : 0, this.c.currentTime, 0.1); }
  private bell(f: number, t: number, v: number, dur: number, to: AudioNode, parts = [1, 2.76, 5.4]) { const c = this.c!; parts.forEach((p, i) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f * p; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v / (i * 2.2 + 1), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (i + 1)); o.connect(g).connect(to); o.start(t); o.stop(t + dur); }); }
  clang() { if (!this.c) return; const t = this.c.currentTime; this.bell(523, t + 0.12, 0.35, 1.5, this.out, [1, 1.51, 2.41, 3.37, 4.8]); }
  coin() { if (!this.c) return; const t = this.c.currentTime; [659, 784, 1047, 1319].forEach((f, i) => this.bell(f, t + i * 0.09, 0.16, 0.6, this.out)); }
  blip(f = 660) { if (this.c) this.bell(f, this.c.currentTime, 0.1, 0.25, this.out); }
  private burst(type: BiquadFilterType, f0: number, f1: number, v: number, a: number, d: number, at = 0) { const c = this.c; if (!c) return; const t = c.currentTime + at, n = Math.floor(c.sampleRate * (a + d)), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = type; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + a + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); s.connect(q).connect(g).connect(this.out); s.start(t); }
  /** 0 tanah, 1 pasir, 2 air */
  step(k: number, v: number) { this.burst(k === 1 ? "lowpass" : k === 2 ? "bandpass" : "lowpass", [620, 1500, 1300][k], [180, 500, 500][k], [0.16, 0.09, 0.2][k] * v, 0.004, k ? 0.13 : 0.07); }
  boom(v: number) { if (v < 0.02) return; this.burst("lowpass", 160, 45, v * 1.1, 0.03, 0.9); this.burst("lowpass", 1400, 420, v * 0.6, 0.12, 2.2, 0.05); this.burst("highpass", 2200, 3600, v * 0.16, 0.5, 2.8, 0.35); }
  horn() { if (!this.c) return; const c = this.c, t = c.currentTime; for (const f of [415, 520]) { const o = c.createOscillator(), g = c.createGain(); o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(0.06, t); g.gain.setTargetAtTime(0, t + 0.22, 0.03); o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.5); } }
  update(sea: number, rain: number, wind: number, ride: boolean, speed: number, throttle: number) {
    const c = this.c; if (!c) return; const t = c.currentTime, s = (g: AudioParam, v: number) => g.setTargetAtTime(v, t, 0.15);
    s(this.sea.gain, sea * (0.3 + 0.16 * Math.sin(t * 0.75))); s(this.rain.gain, rain * 0.22); s(this.wind.gain, Math.min(0.3, wind * 0.004 + speed * 0.011));
    s(this.engG.gain, ride ? 0.028 + throttle * 0.03 : 0); const f = 42 + speed * 5.2 + throttle * 16; s(this.eng.frequency, f); s(this.eng2.frequency, f * 0.503);
    s(this.music.gain, this.musicOn ? 0.5 : 0);
    while (this.next < t + 0.3) { // pola kotekan slendro yang tenang
      if (this.next < t) this.next = t + 0.05; const S = [277, 311, 370, 415, 494, 554, 622, 740], k = this.beat++, bar = Math.floor(k / 16), P = [[0, 2, 1, 3, 2, 4, 3, 1], [4, 3, 2, 0, 1, 2, 4, 5], [2, 4, 3, 1, 0, 1, 3, 2]][bar % 3];
      if (bar % 4 !== 3 || k % 4 === 0) { if (k % 2 === 0 || Math.random() < 0.35) this.bell(S[P[k % 8]] * (k % 3 === 0 ? 2 : 1), this.next, 0.045, 1.3, this.music); }
      if (k % 8 === 0) this.bell(S[P[0]] / 2, this.next, 0.07, 2.6, this.music, [1, 2.01]); if (k % 32 === 0) this.bell(69, this.next, 0.2, 5, this.music, [1, 1.52, 2.03]); this.next += 0.27;
    }
  }
}
