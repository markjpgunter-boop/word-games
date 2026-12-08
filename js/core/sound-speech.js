'use strict';
/* ===================== 3. SOUND AND SPEECH ===================== */
/* All sounds are generated with the Web Audio API. iOS only allows audio after
   a tap, so the AudioContext is created/resumed on the first pointerdown. */
const Sfx = {
  ac: null, out: null, silent: null,
  /* iPad Safari only starts sound inside a real tap (touchend / click, not touchstart) and mutes
     Web Audio when the iPad is on silent. So on every tap: resume the audio, play a tiny silent
     buffer, ask for the "playback" audio session (Safari 16.4+), and keep a silent <audio> loop
     playing, which also makes older iPads treat the sound as media rather than ringer sound. */
  unlock() {
    try {
      if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
    } catch (e) { /* not supported */ }
    try {
      if (!this.ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) { this.ac = new AC(); this.out = this.ac.createGain(); this.out.gain.value = 1.6; this.out.connect(this.ac.destination); }
      }
      if (this.ac) {
        if (this.ac.state !== 'running') this.ac.resume();
        const b = this.ac.createBuffer(1, 1, 22050), src = this.ac.createBufferSource(); src.buffer = b; src.connect(this.ac.destination); src.start(0);
      }
    } catch (e) { /* no audio */ }
    try {
      if (!this.silent) {
        // 0.1 s of silence as a WAV file
        const n = 2205, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), w = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
        w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, 22050, true); v.setUint32(28, 44100, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
        this.silent = new Audio(URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })));
        this.silent.loop = true; this.silent.setAttribute('playsinline', ''); this.silent.volume = 0.01;
      }
      if (this.silent.paused) { const pr = this.silent.play(); if (pr && pr.catch) pr.catch(() => {}); }
    } catch (e) { /* ignore */ }
  },
  tone(f, at, dur, type, vol, f2) {
    const a = this.ac, t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.out || a.destination); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, vol) {
    const a = this.ac, n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), g = a.createGain(); g.gain.value = vol; s.buffer = buf; s.connect(g); g.connect(this.out || a.destination); s.start();
  },
  play(name) {
    if (!O.sound) return;
    if (!this.ac || this.ac.state !== 'running') this.unlock(); if (!this.ac) return;
    try {
      const T = (...x) => this.tone(...x);
      switch (name) {
        case 'place': T(520, 0, .07, 'sine', .16); break;
        case 'back': T(330, 0, .07, 'sine', .13); break;
        case 'tile': T(900, 0, .03, 'square', .025); break;
        case 'tick': T(1000, 0, .05, 'square', .05); break;
        case 'buzz': T(170, 0, .28, 'sawtooth', .16); T(176, 0, .28, 'square', .07); break;
        case 'correct': T(660, 0, .13, 'triangle', .22); T(880, .1, .13, 'triangle', .22); T(1320, .2, .28, 'triangle', .22); break;
        case 'wrong': T(300, 0, .2, 'sine', .2, 230); T(230, .17, .3, 'sine', .2, 170); break;
        case 'pop': this.noise(.09, .35); T(520, 0, .1, 'triangle', .2, 130); break;
        case 'bounce': T(230, 0, .18, 'sine', .2, 360); break;
        case 'magic': T(880, 0, .1, 'triangle', .14); T(1175, .07, .1, 'triangle', .14); T(1568, .14, .24, 'triangle', .14); break;
        case 'swish': T(700, 0, .14, 'sine', .07, 250); break;
        case 'btick': T(880, 0, .09, 'square', .09); T(440, 0, .09, 'square', .06); break;
        case 'shutter': this.noise(.05, .5); T(2600, 0, .02, 'square', .05); T(1700, .08, .03, 'square', .06); break;
        case 'boom': {
          const a = this.ac, n = Math.floor(a.sampleRate * 1.4), buf = a.createBuffer(1, n, a.sampleRate), dd = buf.getChannelData(0);
          for (let i = 0; i < n; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
          const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
          f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 1.4; src.buffer = buf; src.connect(f); f.connect(g); g.connect(this.out || a.destination); src.start();
          T(110, 0, .9, 'sine', .6, 30); break;
        }
        case 'win': [523, 659, 784, 1047].forEach((f, i) => T(f, i * .13, .22, 'triangle', .22)); T(1047, .55, .5, 'triangle', .2); break;
        case 'done': T(523, 0, .15, 'triangle', .2); T(659, .14, .3, 'triangle', .2); break;
        case 'wtick': T(760, 0, .03, 'triangle', .14); break;
        case 'lock': T(440, 0, .09, 'triangle', .15); T(554, .12, .09, 'triangle', .15); T(659, .24, .09, 'triangle', .15); T(880, .36, .16, 'triangle', .15); break;
        case 'open': T(392, 0, .1, 'triangle', .18); T(523, .09, .1, 'triangle', .18); T(784, .18, .24, 'triangle', .18); break;
        case 'life': T(880, 0, .08, 'sine', .16); T(1175, .07, .14, 'sine', .16); break;
        case 'pull': T(150, 0, .2, 'sawtooth', .1, 260); break;
        /* 7 Dec 2026: friendlier sounds for Spinner Snap, Noughts & Crosses and Hungry Crocodile */
        case 'bees': { for (let i = 0; i < 8; i++) T(190 + (i % 2) * 24, i * .08, .1, 'sawtooth', .045, 175 + (i % 3) * 20); break; }
        case 'jackpot': {   // casino-style win: bell arpeggio, a shower of coins, a bright chord
          [1047, 1319, 1568, 2093].forEach((f, i) => { T(f, i * .07, .18, 'triangle', .2); T(f * 2, i * .07, .08, 'sine', .05); });
          for (let i = 0; i < 14; i++) { const f = [1568, 2093, 2349, 2637][(i * 3) % 4], t = .32 + i * .055; T(f, t, .12, 'sine', .11); T(f * 1.5, t, .06, 'triangle', .04); }
          [1047, 1319, 1568].forEach(f => T(f, 1.12, .6, 'triangle', .13)); T(2093, 1.12, .6, 'sine', .07); break;
        }
        case 'reelstop': T(170, 0, .08, 'square', .07, 90); T(1250, 0, .04, 'triangle', .1); break;
        case 'aww': T(440, 0, .2, 'triangle', .14, 392); T(392, .18, .32, 'triangle', .14, 330); break;
        case 'select': T(740, 0, .07, 'triangle', .14); T(988, .05, .08, 'triangle', .1); break;
        case 'stamp': T(150, 0, .14, 'sine', .32, 70); T(784, .02, .1, 'triangle', .14); T(1175, .07, .16, 'triangle', .12); break;
        case 'pass': T(523, 0, .12, 'triangle', .15); T(392, .11, .2, 'triangle', .15); break;
        case 'fanfare': {   // three in a row
          [[392, 0, .1], [392, .12, .1], [392, .24, .1], [523, .36, .5], [659, .62, .14], [784, .78, .6]].forEach(([f, t, d]) => { T(f, t, d + .05, 'triangle', .22); T(f * 2, t, d, 'sine', .06); T(f / 2, t, d + .05, 'sawtooth', .03); });
          break;
        }
        case 'chomp': this.noise(.05, .3); T(260, 0, .07, 'square', .1, 100); T(240, .16, .08, 'square', .1, 90); break;
        case 'boing': T(180, 0, .3, 'sine', .22, 520); T(520, .28, .2, 'sine', .14, 300); break;
        case 'yawn': T(330, 0, .5, 'sine', .14, 220); T(220, .45, .45, 'sine', .1, 196); break;
        case 'whistle': for (let i = 0; i < 9; i++) T(i % 2 ? 2650 : 2950, i * .045, .05, 'sine', .12); T(2800, .42, .35, 'sine', .14, 2700); break;
        case 'robot': T(880, 0, .07, 'square', .07); T(620, .09, .07, 'square', .07); T(1040, .18, .1, 'square', .07); break;
        /* 9 Dec 2026 (grammar games Batch 2): paper tearing (Pass the parcel), a soft bell (music stops), rain drops */
        case 'rip': {
          const a = this.ac, n = Math.floor(a.sampleRate * .42), buf = a.createBuffer(1, n, a.sampleRate), dd = buf.getChannelData(0);
          let amp = 0; for (let i = 0; i < n; i++) { if (i % 160 === 0) amp = Math.random() < .55 ? .3 + Math.random() * .7 : .08; dd[i] = (Math.random() * 2 - 1) * amp * Math.pow(1 - i / n, .6); }
          const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
          f.type = 'highpass'; f.frequency.value = 1400; g.gain.value = .5; src.buffer = buf; src.connect(f); f.connect(g); g.connect(this.out || a.destination); src.start(); break;
        }
        case 'ding': T(1568, 0, .7, 'sine', .16); T(3136, 0, .25, 'sine', .04); T(1175, 0, .5, 'triangle', .05); break;
        case 'drop': T(1400 + Math.random() * 900, 0, .05, 'sine', .07, 500); break;
      }
    } catch (e) { /* ignore audio errors */ }
  }
};
/* ----- Recorded words (ElevenLabs, from 8 Dec 2026) -----
   voices/words/index.json maps a word or sentence (lower case) to an mp3, e.g.
   {"cat": "voices/words/lily/cat.mp3"}. Words with a recording are played through Web Audio
   (iPad-safe, like Treasure hunt's voices); everything else still uses the iPad voice. */
const WordAudio = {
  map: {}, bufs: {}, src: null, ready: false,
  key(t) { return String(t || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?]+$/, ''); },
  load() {
    fetch('voices/words/index.json?v=' + (typeof BUILD !== 'undefined' ? BUILD : Date.now()), { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : {}).then(m => { this.map = m || {}; this.ready = true; }).catch(() => { this.ready = true; });
  },
  has(t) { return !!this.map[this.key(t)]; },
  get(t) {
    const f = this.map[this.key(t)]; if (!f || !Sfx.ac) return Promise.reject();
    if (!this.bufs[f]) this.bufs[f] = fetch(f).then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => Sfx.ac.decodeAudioData(b, ok, no)));
    return this.bufs[f];
  },
  /** Decode the recordings for a game's words in the background. */
  preload(words) { if (!Sfx.ac) return; words.forEach(w => { if (this.has(w)) this.get(w).catch(() => {}); }); },
  /** Play the recording; false if there is none (then the caller uses the iPad voice). */
  play(t) {
    if (!this.has(t)) return false;
    if (!Sfx.ac || Sfx.ac.state !== 'running') Sfx.unlock();
    if (!Sfx.ac) return false;
    this.stop();
    const my = this.n = (this.n || 0) + 1;
    this.get(t).then(buf => {
      if (my !== this.n) return;
      const s = Sfx.ac.createBufferSource(); s.buffer = buf; s.connect(Sfx.out || Sfx.ac.destination); s.start(0); this.src = s;
    }).catch(() => { Speech.tts(t); });
    return true;
  },
  stop() { this.n = (this.n || 0) + 1; if (this.src) { try { this.src.stop(); } catch (e) { /* ignore */ } this.src = null; } }
};
WordAudio.load();

const Speech = {
  ok: ('speechSynthesis' in window) && ('SpeechSynthesisUtterance' in window),
  voice(lang) {
    const vs = speechSynthesis.getVoices() || [];
    return vs.find(v => (v.lang || '').replace('_', '-') === lang) || vs.find(v => (v.lang || '').slice(0, 2) === 'en') || null;
  },
  say(text) {
    if (O.speak === 'off' || !text) return;
    if (WordAudio.play(text)) return;   // a real recording of this word
    this.tts(text);
  },
  /** The iPad's own voice. */
  tts(text) {
    if (!this.ok || O.speak === 'off' || !text) return;
    try {
      if (text === text.toUpperCase()) text = text.toLowerCase();   // stop "CAT" being spelt out
      const u = new SpeechSynthesisUtterance(text); u.lang = O.speak; u.rate = 0.85;
      const v = this.voice(O.speak); if (v) u.voice = v;
      this.speak(u);
    } catch (e) { /* ignore */ }
  },
  /** Speak an utterance safely on the iPad. iPad Safari can go silent for good if speak() comes
      straight after cancel() while it is still talking, or if the utterance is thrown away too early.
      So keep a reference to it, and if something is still talking, stop it and speak a moment later. */
  speak(u) {
    const ss = speechSynthesis; this.keep = u;
    try { ss.resume(); } catch (e) { /* ignore */ }
    if (ss.speaking || ss.pending) {
      ss.cancel();
      setTimeout(() => { try { ss.resume(); ss.speak(u); } catch (e) { /* ignore */ } }, 160);
    } else ss.speak(u);
  },
  stop() { WordAudio.stop(); try { if (this.ok) speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
};
