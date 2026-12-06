'use strict';
/* ---------- 12l3. CHRISTMAS MUSIC (Web Audio, no files) ----------
   Two public-domain tunes played with simple bell sounds, a bass line and sleigh bells:
   "Jingle Bells" (chorus, J. Pierpont 1857) and "We Wish You a Merry Christmas" (traditional).
   Notes are [midi, beats]; bass is one root note per bar. */
const XMAS_TUNES = [
  { bpm: 150, beats: 4, mel: [
      [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4],
      [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
      [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2], [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4],
      [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5], [79, 1], [79, 1], [77, 1], [74, 1], [72, 4]],
    bass: [48, 48, 48, 48, 53, 48, 50, 43, 48, 48, 48, 48, 53, 48, 43, 48] },
  { bpm: 168, beats: 3, pickup: [74, 1], mel: [
      [79, 1], [79, .5], [81, .5], [79, .5], [78, .5], [76, 1], [76, 1], [76, 1],
      [81, 1], [81, .5], [83, .5], [81, .5], [79, .5], [78, 1], [74, 1], [74, 1],
      [83, 1], [83, .5], [84, .5], [83, .5], [81, .5], [79, 1], [76, 1], [74, .5], [74, .5], [76, 1], [81, 1], [78, 1], [79, 2], [74, 1]],
    bass: [43, 48, 45, 50, 47, 52, 48, 43] }
];
const XmasMusic = {
  on: false, iv: 0, t: 0, tune: 0, i: -1, bar: 0, beatT: 0, gain: null,
  hz: m => 440 * Math.pow(2, (m - 69) / 12),
  start() {
    if (this.on || !O.sound) return;
    const a = Sfx.ac; if (!a) return;
    this.on = true;
    this.gain = a.createGain(); this.gain.gain.value = 0.55; this.gain.connect(Sfx.out || a.destination);
    this.t = a.currentTime + 0.15; this.newTune(this.tune);
    this.iv = setInterval(() => this.pump(), 90);
  },
  stop() {
    if (!this.on) return;
    this.on = false; clearInterval(this.iv);
    try { const g = this.gain, a = Sfx.ac; g.gain.setTargetAtTime(0.0001, a.currentTime, 0.15); setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignore */ } }, 900); } catch (e) { /* ignore */ }
  },
  newTune(k) { this.tune = k; this.i = -1; this.bar = 0; this.barT = this.t; const tn = XMAS_TUNES[k]; if (tn.pickup) { this.note(tn.pickup[0], this.t, tn.pickup[1] * 60 / tn.bpm); this.t += tn.pickup[1] * 60 / tn.bpm; this.barT = this.t; } },
  /** Schedule notes a little ahead of time so the music stays smooth. */
  pump() {
    const a = Sfx.ac; if (!a || !this.on) return;
    if (!O.sound) return this.stop();
    const tn = XMAS_TUNES[this.tune], sec = 60 / tn.bpm;
    while (this.t < a.currentTime + 0.4) {
      // bass and sleigh bells at the start of each bar
      while (this.barT <= this.t + 0.001 && this.bar < tn.bass.length) {
        this.bass(tn.bass[this.bar], this.barT, tn.beats * sec * 0.9);
        for (let b = 0; b < tn.beats * 2; b++) this.bells(this.barT + b * sec / 2, b % 2 ? 0.05 : 0.09);
        this.bar++; this.barT += tn.beats * sec;
      }
      this.i++;
      if (this.i >= tn.mel.length) { this.t += sec * 2; this.newTune((this.tune + 1) % XMAS_TUNES.length); return; }
      const [m, d] = tn.mel[this.i];
      this.note(m, this.t, d * sec);
      this.t += d * sec;
    }
  },
  note(m, t, dur) {
    const a = Sfx.ac, f = this.hz(m);
    [[1, 'triangle', 0.13], [2, 'sine', 0.035], [3.01, 'sine', 0.02]].forEach(([mul, type, vol]) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = f * mul;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.25, dur * 0.95));
      o.connect(g); g.connect(this.gain); o.start(t); o.stop(t + dur + 0.1);
    });
  },
  bass(m, t, dur) {
    const a = Sfx.ac, o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = this.hz(m);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.gain); o.start(t); o.stop(t + dur + 0.05);
  },
  bells(t, vol) {
    const a = Sfx.ac;
    if (!this.noise) { const n = Math.floor(a.sampleRate * 0.12), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); this.noise = b; }
    const s = a.createBufferSource(), hp = a.createBiquadFilter(), g = a.createGain();
    s.buffer = this.noise; hp.type = 'highpass'; hp.frequency.value = 7000; g.gain.value = vol;
    s.connect(hp); hp.connect(g); g.connect(this.gain); s.start(t);
  },
  /** A quick jingle when the sleigh flies past. */
  jingle() {
    if (!O.sound || !Sfx.ac) return;
    const a = Sfx.ac, t = a.currentTime;
    if (!this.gain || !this.on) { this.gain = this.gain || a.createGain(); this.gain.gain.value = 0.55; try { this.gain.connect(Sfx.out || a.destination); } catch (e) { /* ignore */ } }
    for (let k = 0; k < 6; k++) this.bells(t + k * 0.07, 0.12);
  }
};
