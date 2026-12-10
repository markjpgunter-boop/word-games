'use strict';
/* ===================== RECORDED SOUNDS, MUSIC AND PARTICLES FOR A GAME (10 Dec 2026) =====================
   Used by Tug of war and Balloon pop (Boss battle has its own older copy, BossAudio).
   makeGameAudio(dir, loops)  plays sounds/<dir>/<name>.mp3 through the site's Web Audio.
     .play(name, gain, rate)  an effect, capped so it can never clip (no harsh sounds)
     .music(name)             music-<name>.mp3; loops[name] = [start, end] in seconds makes it go round and round
     .mix('full' | 'soft' | 'low')   music volume: an animation / a question is open / somebody is talking
     .open(musicOn, files) when the game starts (also follows the sound button), .close() in destroy()
   makeParticles(box)  a canvas over the box: .burst({...}), .firework(x, y, colours); it only draws while something moves. */
function makeGameAudio(dir, loops) {
  const cache = {}, peaks = {}, MIX = { full: .34, soft: .15, low: .1 };
  let mus = null, want = '', now = 'full', musOn = true, btn = null;
  function load(f) {
    const a = Sfx.ac; if (!a) return Promise.reject(new Error('no audio'));
    if (!cache[f]) cache[f] = fetch('sounds/' + dir + '/' + f + '.mp3?v=' + (typeof BUILD !== 'undefined' ? BUILD : ''))
      .then(r => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); })
      .then(b => new Promise((res, rej) => a.decodeAudioData(b, res, rej))).catch(e => { delete cache[f]; throw e; });
    return cache[f];
  }
  const peak = (f, b) => { if (!peaks[f]) { const d = b.getChannelData(0); let m = .01; for (let i = 0; i < d.length; i++) { const x = Math.abs(d[i]); if (x > m) m = x; } peaks[f] = m; } return peaks[f]; };
  function play(f, v, rate) {
    if (!O.sound || !Sfx.ac) return; const asked = performance.now();
    load(f).then(b => {
      if (!O.sound || !btn || performance.now() - asked > 700) return;   // closed, or too late to fit the picture
      const a = Sfx.ac; if (a.state !== 'running') a.resume();
      const s = a.createBufferSource(), g = a.createGain(); g.gain.value = Math.min(v || 1, .44 / peak(f, b)); s.buffer = b; if (rate) s.playbackRate.value = rate;
      s.connect(g); g.connect(Sfx.out || a.destination); s.start();
    }).catch(() => { /* no sound: the game goes on */ });
  }
  const level = () => (O.sound && musOn ? MIX[now] : .0001);
  function stopMusic(fade) {
    want = ''; const m = mus; mus = null; if (!m) return;
    try { const t = Sfx.ac.currentTime, f = fade || .3; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(.0001, t, f / 3); m.s.stop(t + f + .1); } catch (e) { /* ignore */ }
  }
  function music(k) {
    if (want === k) return; stopMusic(.35); want = k; if (!musOn || !Sfx.ac) return;
    load('music-' + k).then(b => {
      if (want !== k) return; const a = Sfx.ac, s = a.createBufferSource(), g = a.createGain(), lp = (loops || {})[k];
      s.buffer = b; if (lp) { s.loop = true; s.loopStart = lp[0]; s.loopEnd = lp[1]; }
      g.gain.value = level(); s.connect(g); g.connect(Sfx.out || a.destination); s.start(); mus = { s, g };
    }).catch(() => { /* no music */ });
  }
  function mix(k) { now = MIX[k] ? k : 'full'; if (mus) try { mus.g.gain.setTargetAtTime(level(), Sfx.ac.currentTime, .15); } catch (e) { /* ignore */ } }
  const tap = () => setTimeout(() => mix(now), 30);
  return {
    play, music, mix, stopMusic,
    open(on, files) { musOn = on; now = 'full'; btn = $('#g-sound'); btn.addEventListener('click', tap); if (Sfx.ac && O.sound) files.filter(f => on || !/^music/.test(f)).forEach(f => load(f).catch(() => {})); },
    close() { stopMusic(.3); if (btn) btn.removeEventListener('click', tap); btn = null; Object.keys(cache).filter(k => /^music/.test(k)).forEach(k => delete cache[k]); }
  };
}

/** Confetti, sparks, balloon scraps and fireworks. Positions in CSS pixels of the box. */
function makeParticles(box) {
  const cv = h('canvas', { class: 'fx-canvas' }), g = cv.getContext('2d'); let ps = [], W = 0, H = 0, R = 1, live = false;
  box.append(cv);
  function size(w, hh) { W = w; H = hh; R = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = Math.round(W * R); cv.height = Math.round(H * R); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  /** o: x, y, n, cols, sp (speed px/s), up (extra upward speed), size, life (s), g (gravity px/s²), shape 'paper' | 'scrap' | 'dot' | 'blob' | 'star', drag, spread [from, to] in radians */
  function burst(o) {
    const [a0, a1] = o.spread || [0, Math.PI * 2];
    for (let i = 0; i < o.n && ps.length < 420; i++) {
      const a = a0 + Math.random() * (a1 - a0), v = o.sp * (.35 + Math.random() * .75), L = o.life * (.7 + Math.random() * .5);
      ps.push({ x: o.x + (Math.random() - .5) * (o.w || 0), y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g == null ? H * .9 : o.g, k: o.drag == null ? 1.4 : o.drag,
        s: o.size * (.6 + Math.random() * .7), c: o.cols[i % o.cols.length], t: 0, L, r: Math.random() * 6.3, vr: (Math.random() - .5) * 14, shape: o.shape || 'paper' });
    }
  }
  function firework(x, y, cols) {
    const u = Math.min(W, H);
    burst({ x, y, n: 46, cols, sp: u * .62, size: u * .012, life: 1.5, g: u * .22, shape: 'dot', drag: 2.1 });
    burst({ x, y, n: 14, cols: ['#fff6c9'], sp: u * .3, size: u * .02, life: 1.1, g: u * .1, shape: 'star', drag: 1.8 });
  }
  function star(r) { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .45 : r, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill(); }
  function frame(dt) {
    if (!ps.length) { if (live) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); live = false; } return; }
    live = true; g.setTransform(R, 0, 0, R, 0, 0); g.clearRect(0, 0, W, H);
    ps = ps.filter(p => {
      p.t += dt; if (p.t >= p.L || p.y > H + 40) return false;
      const f = Math.exp(-p.k * dt); p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      const q = p.t / p.L; g.save(); g.globalAlpha = q > .7 ? (1 - q) / .3 : 1; g.translate(p.x, p.y); g.fillStyle = p.c;
      if (p.shape === 'dot') { g.beginPath(); g.arc(0, 0, p.s * (1 - q * .6), 0, 7); g.fill(); }
      else if (p.shape === 'blob') { g.rotate(Math.atan2(p.vy, p.vx)); g.beginPath(); g.ellipse(0, 0, p.s * 1.25, p.s * .85, 0, 0, 7); g.fill(); g.lineWidth = p.s * .22; g.strokeStyle = '#4a2c17'; g.stroke(); }
      else if (p.shape === 'star') { g.rotate(p.r * .3); star(p.s); }
      else if (p.shape === 'scrap') { g.rotate(p.r); g.beginPath(); g.moveTo(-p.s, p.s * .25); g.quadraticCurveTo(-p.s * .2, -p.s * 1.05, p.s, -p.s * .35); g.lineTo(p.s * .55, -p.s * .02); g.lineTo(p.s * .62, p.s * .3); g.lineTo(p.s * .12, p.s * .1); g.lineTo(-p.s * .1, p.s * .55); g.lineTo(-p.s * .45, p.s * .2); g.closePath(); g.fill(); g.lineWidth = p.s * .14; g.strokeStyle = 'rgba(20,28,60,.75)'; g.stroke(); }
      else { g.rotate(p.r); g.scale(1, Math.cos(p.r * 2.3)); g.fillRect(-p.s / 2, -p.s * .35, p.s, p.s * .7); }
      g.restore(); return true;
    });
  }
  return { el: cv, size, burst, firework, frame };
}
