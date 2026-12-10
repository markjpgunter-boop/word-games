'use strict';
/* ---------- 12c. BALLOON POP ---------- */
/* Pop a balloon at the right moment to drop its word onto the matching picture on the train.
   New look (10 Dec 2026): the Balloon Express. Gemini pictures in pics/balloon/ (BAL_ART): valley, hippo's engine (3 faces),
   wagon frames in 9 colours (used as a CSS border-image, so the word picture can be big) + one set of wheels, 6 balloons,
   9 passengers who pop up when their wagon is right. When all the wagons are full the train drives off and the next one comes in.
   ending(): the funfair in the evening; every word of the game rolls past once for the class to say, with fireworks.
   Sounds and music: sounds/balloon/ (ElevenLabs), BalAudio. */
const BAL_COLS = [['yellow', '#ffd23f'], ['pink', '#f7709f'], ['green', '#7fd069'], ['blue', '#45a5e6'], ['orange', '#fb8a22'], ['purple', '#ad7bd6']];
const BAL_RIDERS = ['lion', 'panda', 'giraffe', 'monkey', 'rabbit', 'elephant', 'crocodile', 'sheep', 'owl'];
const BAL_ART = (() => {
  const P = 'pics/balloon/', o = {};
  ['valley', 'funfair', 'engine', 'engine-cheer', 'engine-oh', 'puff', 'base', 'burst', 'bunch'].concat(BAL_COLS.map(c => 'b-' + c[0]), BAL_RIDERS.map(r => 'p-' + r), [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => 'frame-' + n)).forEach(k => { o[k] = P + k + '.webp'; });
  return o;
})();
const BalAudio = makeGameAudio('balloon', { train: [15, 41.6738] });

Games.register((() => {
  let c = null, st = null;
  const SPEED = { slow: [19, 27], normal: [12.5, 18], fast: [8, 12] };   // seconds for train / balloons to cross the stage
  const same = (a, b) => a.id === b.id || c.word(a).toLowerCase() === c.word(b).toLowerCase();
  const img = (k, cls) => h('img', { class: cls || '', src: BAL_ART[k], alt: '', draggable: 'false' }), ease = t => t * t * (3 - 2 * t);
  const PAPER = ['#ffd23f', '#ff8fab', '#7ae582', '#70d6ff', '#ffffff'];
  const line = t => { if (O.sound) { BalAudio.mix('low'); ChunkVoice.say('narrator', t).then(() => { if (st) BalAudio.mix(st.fin ? 'full' : 'soft'); }); } };
  /** The biggest lettering that fits inside a balloon: tries 1–3 lines and wider balloons. Returns [font px, width px, lines]. */
  function fitWord(text, bh) {
    const key = text + '|' + Math.round(bh); if (st.fits[key]) return st.fits[key];
    const g = st.mt, ws = text.split(/\s+/), opts = [];
    for (let n = 1; n <= Math.min(4, ws.length); n++) {   // the most even way to share the words between n lines
      let best = null; const go = (i, left, acc) => { if (left === 1) { const L = acc.concat([ws.slice(i).join(' ')]), m = Math.max(...L.map(x => g.measureText(x).width)); if (!best || m < best[0]) best = [m, L]; return; } for (let j = i + 1; j <= ws.length - left + 1; j++) go(j, left - 1, acc.concat([ws.slice(i, j).join(' ')])); };
      if (ws.length <= 9) go(0, n, []); else { const per = Math.ceil(ws.length / n), L = []; for (let i = 0; i < ws.length; i += per) L.push(ws.slice(i, i + per).join(' ')); best = [0, L]; }
      opts.push(best[1]);
    }
    let win = null;
    for (const wide of [.82, .95, 1.1, 1.3, 1.55, 1.85]) for (const L of opts) {
      const a = bh * wide * .405, b = bh * .37; let lo = 8, hi = bh * .3;
      for (let k = 0; k < 14; k++) { const f = (lo + hi) / 2, lh = f * 1.06, ok = L.every((t, i) => { const y = Math.abs((i - (L.length - 1) / 2) * lh) + f * .36; return y < b && g.measureText(t).width * f / 100 / 2 <= a * Math.sqrt(1 - (y / b) ** 2); }); if (ok) lo = f; else hi = f; }
      const score = lo / bh - (wide - .82) * .14; if (!win || score > win[0]) win = [score, lo, bh * wide, L];
    }
    return (st.fits[key] = win.slice(1));
  }
  function resize() {
    const { W, H, su } = c.size(), ch = Math.min(H * 0.33, W * 0.22), d = st.d = { W, H, su, ch, cw: ch * 1.1, gh: H * 0.07, bh: Math.min(H * 0.235, W * 0.16) };
    const s = c.stage.style; s.setProperty('--cw', d.cw + 'px'); s.setProperty('--ch', d.ch + 'px'); s.setProperty('--gh', d.gh + 'px'); s.setProperty('--bh', d.bh + 'px');
    st.fx.size(W, H); let max = d.bh * .82;
    st.balloons.forEach(b => { const [f, w, L] = fitWord(c.word(b.item), d.bh); b.w = w; b.btn.style.width = w + 'px'; b.lab.style.fontSize = f + 'px'; b.lab.replaceChildren(...L.map(t => h('span', null, t))); max = Math.max(max, w); });
    st.sw = max + d.bh * 0.32;
    const n = st.carts.length + 1, pitch = d.cw * 1.25; st.gap = Math.max(pitch, (W + pitch) / n); s.setProperty('--rod', (st.gap - d.cw * .9) + 'px');
    if (st.par) parade();
  }
  function wagon(item, i, rider) {
    return h('div', { class: 'bp-cart' }, h('i', { class: 'bp-rod' }), img('p-' + rider, 'bp-rider'), img('base', 'bp-base'),
      h('div', { class: 'bp-load', style: 'border-image-source:url(' + BAL_ART['frame-' + (i % 9 + 1)] + ')' }, hasPic(item) ? pic(item) : h('div', { class: 'bp-clue' }, clueText(item))), h('div', { class: 'bp-tag' }));
  }
  const engine = () => h('div', { class: 'bp-engine' }, [0, 1, 2].map(i => h('img', { class: 'bp-smoke', src: BAL_ART.puff, alt: '', style: 'animation-delay:' + (-i * .6) + 's' })), st.face = img('engine', 'bp-loco'));
  function face(k, ms) { const f = st.face; f.src = BAL_ART[k]; f.classList.remove('hop'); void f.offsetWidth; f.classList.add('hop'); st.faceN = (st.faceN || 0) + 1; const my = st.faceN; c.later(() => { if (st && st.faceN === my) st.face.src = BAL_ART.engine; }, ms || 1100); }
  function round() {
    const rest = c.items.slice(st.done); if (!rest.length) return ending();
    const batch = rest.slice(0, +c.g.carts), riders = shuffle(BAL_RIDERS.slice());
    st.layer.innerHTML = ''; st.drops = []; st.tT = 0; st.tB = 0; st.left = batch.length; st.go = { t: 0, dir: 1 };
    st.carts = batch.map((item, i) => { const el = wagon(item, st.round * 4 + i, riders[i % 9]); st.layer.append(el); return { item, i, el, x: 0, done: false }; });
    st.eng = engine(); st.layer.append(st.eng);
    st.balloons = shuffle(batch.slice()).map((item, i) => {
      const [name, col] = BAL_COLS[(i + st.round) % BAL_COLS.length], b = { item, i, col, x: 0, w: 0, cx: 0, cy: 0, out: false, gone: false, ph: Math.random() * 6.28 };
      b.lab = h('span', { class: 'bp-word' }); b.btn = h('button', { class: 'bp-balloon', 'aria-label': c.word(item), onpointerdown: e => { e.preventDefault(); pop(b); } }, h('i', { class: 'bp-string' }), img('b-' + name), b.lab);
      b.el = h('div', { class: 'bp-b in' }, b.btn); st.layer.append(b.el); return b;
    });
    st.round++; resize(); frame(0); BalAudio.play('chuff', .3); BalAudio.mix('soft');
  }
  function pop(b) {
    if (!st || st.fin || b.out || b.gone) return;
    b.out = true; b.el.classList.add('out'); b.el.classList.remove('in'); BalAudio.play(st.pops++ % 3 === 2 ? 'pop2' : 'pop1', .8, .92 + Math.random() * .2);
    const d = st.d, burst = img('burst', 'bp-burst'); st.layer.append(burst); burst.style.left = b.cx + 'px'; burst.style.top = b.cy + 'px'; c.later(() => burst.remove(), 380);
    st.fx.burst({ x: b.cx, y: b.cy, n: 11, cols: [b.col], sp: d.H * .95, size: d.bh * .13, life: .9, g: d.H * 1.5, shape: 'scrap', drag: 2 });
    st.fx.burst({ x: b.cx, y: b.cy, n: 22, cols: PAPER, sp: d.H * .7, up: d.H * .1, size: d.bh * .075, life: 1.5, g: d.H * .7, drag: 2 });
    const el = h('div', { class: 'bp-drop' }, c.word(b.item)); st.layer.append(el);
    const w = el.offsetWidth, hh = el.offsetHeight;
    st.drops.push({ b, el, w, h: hh, x: b.cx - w / 2, y: b.cy - hh / 2, vx: 0, vy: 0, state: 'fall', life: 0 });
  }
  /** A dropped word reaches the train: does it land on the matching cart? */
  function land(p) {
    const d = st.d, cx = p.x + p.w / 2; let best = null, bd = 1e9;
    st.carts.forEach(k => { const dist = Math.abs(cx - (k.x + d.cw / 2)); if (!k.done && dist <= d.cw * 0.64 && dist < bd) { best = k; bd = dist; } });
    const key = c.word(p.b.item).toLowerCase();
    if (best && same(best.item, p.b.item)) {
      const miss = st.miss.get(key) || 0;
      best.done = true; best.el.classList.add('done'); best.el.querySelector('.bp-tag').textContent = c.word(best.item);
      p.b.gone = true; p.state = 'stuck';
      c.addScore(Math.max(25, 100 - 25 * miss)); c.record(best.item, miss === 0, miss ? plural(miss, 'miss').replace('misss', 'misses') : '');
      BalAudio.play('landed', .8); BalAudio.play('crowd', .2); c.say(best.item); face('engine-cheer', 1500);
      st.fx.burst({ x: best.x + d.cw / 2, y: st.top, n: 12, cols: ['#ffd23f', '#fff6c9', '#ffb703'], sp: d.H * .5, up: d.H * .25, size: d.bh * .085, life: 1.1, g: d.H * .9, shape: 'star', drag: 1.5 });
      st.left--; st.done++; c.progress(st.done, c.items.length);
      if (!st.left) {
        if (st.done >= c.items.length) c.stopClock();
        c.later(() => { BalAudio.play('toot', .42); BalAudio.play('chuff', .38); st.go = { t: 0, dir: -1 }; }, 900); c.later(round, 2150);
      }
    } else {
      st.miss.set(key, (st.miss.get(key) || 0) + 1);
      p.state = 'bounce'; p.vy = -d.H * 0.85; p.vx = (Math.random() - 0.5) * d.W * 0.25; p.life = 0.7; p.spin = (Math.random() < .5 ? -1 : 1) * 260; BalAudio.play('boing', .6); face('engine-oh', 1000);
      if (best) { const el = best.el; el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); }
    }
  }
  function frame(dt) {
    if (!st) return; const d = st.d, [tt, tb] = SPEED[c.g.speed] || SPEED.normal; st.tT += dt; st.tB += dt; st.fx.frame(dt);
    if (st.par) return rollPast(dt);
    if (st.fin) return;
    // the train drives in, then goes round on a loop that is wider than the stage; the engine has a place of its own
    let slide = 0; if (st.go) { st.go.t = Math.min(1, st.go.t + dt / 1.2); const far = d.W + d.cw * 1.6; slide = st.go.dir > 0 ? -far * (1 - ease(st.go.t)) ** 1.4 : far * st.go.t * st.go.t; if (st.go.t >= 1 && st.go.dir > 0) st.go = null; }
    const n = st.carts.length + 1, pitch = d.cw * 1.25, Lt = st.gap * n, cartTop = st.top = d.H - d.gh * 0.6 - d.ch;
    const at = i => mod(i * st.gap + (d.W / tt) * st.tT, Lt) - pitch + d.cw * 0.125 + slide, bob = i => Math.sin(st.tT * 9 + i * 1.7) * d.ch * .006;
    for (const k of st.carts) { k.x = at(k.i); k.el.style.transform = 'translate3d(' + k.x + 'px,' + (cartTop + bob(k.i)) + 'px,0)'; }
    st.eng.style.transform = 'translate3d(' + at(n - 1) + 'px,' + (cartTop + bob(n)) + 'px,0)';
    // balloons: evenly spaced conveyor moving right to left, in two bobbing rows (they never overlap)
    const nb = st.balloons.length, sw = st.sw, Lb = Math.max(d.W + sw, sw * nb), minY = d.su * 0.18, rowGap = clamp(cartTop - d.bh * 1.42 - d.su * 0.3 - minY, 0, d.bh * 0.95);
    for (const b of st.balloons) {
      const x = mod(b.i * (Lb / nb) - (d.W / tb) * st.tB, Lb) - sw + (sw - b.w) / 2, y = minY + (b.i % 2) * rowGap + Math.sin(st.tB * 1.6 + b.ph) * d.su * 0.12;
      b.cx = x + b.w / 2; b.cy = y + d.bh * .45; b.el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotate(' + (Math.sin(st.tB * 1.3 + b.ph) * 3.2) + 'deg)';
    }
    // falling / bouncing words
    st.drops = st.drops.filter(p => {
      p.vy += d.H * 2.4 * dt; p.y += p.vy * dt; p.x += p.vx * dt;
      if (p.state === 'fall' && p.y + p.h >= cartTop + d.ch * 0.14) land(p);
      if (p.state === 'stuck') { p.el.remove(); return false; }
      if (p.state === 'bounce') {
        p.life -= dt; p.el.style.opacity = Math.min(1, Math.max(0, p.life / 0.35));
        if (p.life <= 0) { p.el.remove(); p.b.out = false; p.b.el.classList.remove('out'); p.b.el.classList.add('in'); BalAudio.play('inflate', .3); return false; }
      }
      p.el.style.transform = 'translate3d(' + p.x + 'px,' + p.y + 'px,0) rotate(' + (p.state === 'bounce' ? (.7 - p.life) * p.spin : 0) + 'deg)';
      return true;
    });
  }

  /* ----- the ending: the train arrives at the funfair and every word rolls past ----- */
  function ending() {
    st.fin = true; c.stopClock(); st.layer.innerHTML = ''; st.drops = []; st.balloons = []; st.carts = []; c.stage.classList.add('fin');
    BalAudio.music('end'); BalAudio.mix('full'); BalAudio.play('bigcrowd', .35); BalAudio.play('toot', .4);
    const riders = shuffle(BAL_RIDERS.slice()); st.eng = engine(); st.face.src = BAL_ART['engine-cheer'];
    st.par = { x: 0, t: 0, els: c.items.map((it, i) => { const el = wagon(it, i, riders[i % 9]); el.classList.add('done'); el.querySelector('.bp-tag').textContent = c.word(it); return el; }) };
    for (let i = 0; i < 7; i++) st.layer.append(h('img', { class: 'bp-bunch', src: BAL_ART.bunch, alt: '', style: 'left:' + (3 + i * 14) + '%;animation-delay:' + (i * 37 % 10) / 7 + 's;animation-duration:' + (4.2 + (i * 53 % 10) / 6) + 's' }));
    st.layer.append(...st.par.els, st.eng); parade();
    c.stage.append(h('div', { class: 'bp-say' }, 'Say the words!'), h('button', { class: 'g-btn pri bp-next', onclick: () => c.finish() }, 'Scores'));
    c.later(() => line('We\'re here! Say the words!'), 700);
    const SKY = [['#ffd23f', '#fff0a8'], ['#ff8fab', '#ffd0de'], ['#70d6ff', '#d3f3ff'], ['#7ae582', '#d6ffd9'], ['#ffb347', '#ffe3bd'], ['#c8b6ff', '#efe9ff']];
    const bang = n => { if (!st) return; const d = st.d; st.fx.firework(d.W * (.1 + Math.random() * .8), d.H * (.13 + Math.random() * .24), SKY[n % 6]); if (n % 2 === 0) BalAudio.play('firework', .2, .85 + Math.random() * .3); c.later(() => bang(n + 1), 650 + Math.random() * 550); };
    c.later(() => bang(0), 900);
  }
  function parade() {   // sizes for the last ride (also after the screen turns)
    const d = st.d, P = st.par; P.pitch = d.cw * 1.14; c.stage.style.setProperty('--rod', (P.pitch - d.cw * .9) + 'px');
    P.len = d.W + d.cw * 1.4 + P.els.length * P.pitch; P.v = Math.max(d.W * .25, P.len / 32);   // never longer than about half a minute
  }
  function rollPast(dt) {
    const d = st.d, P = st.par, top = d.H - d.gh * .6 - d.ch; P.t += dt; P.x += P.v / d.W * dt; const x = P.x * d.W - d.cw * 1.3;
    st.eng.style.transform = 'translate3d(' + x + 'px,' + (top + Math.sin(P.t * 9) * 1.5) + 'px,0)';
    P.els.forEach((el, i) => { const ex = x - (i + 1) * P.pitch, on = ex > -d.cw * 1.6 && ex < d.W + d.cw; el.style.display = on ? '' : 'none'; if (on) el.style.transform = 'translate3d(' + ex + 'px,' + (top + Math.sin(P.t * 9 + i * 1.7) * 1.5) + 'px,0)'; });
    if (P.x * d.W > P.len && !P.over) { P.over = true; c.later(() => c.finish(), 300); }
  }
  return {
    id: 'balloon', name: 'Balloon pop', icon: '', minItems: 2,
    blurb: 'Pop a balloon at the right moment to drop its word onto the matching picture on the train.',
    usable: hasVisual,
    options: [
      { key: 'carts', label: 'Pictures at once', choices: [[3, '3'], [4, '4'], [5, '5']], def: 4 },
      { key: 'speed', label: 'Speed', choices: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' },
      { key: 'music', label: 'Music', choices: [['on', 'On'], ['off', 'Off']], def: 'on', more: true }
    ],
    init(ctx) {
      c = ctx; st = { done: 0, round: 0, carts: [], balloons: [], drops: [], miss: new Map(), fits: {}, pops: 0, d: null, sw: 0, gap: 0, tT: 0, tB: 0, left: 0 };
      st.mt = document.createElement('canvas').getContext('2d'); const fam = getComputedStyle(document.documentElement).getPropertyValue('--font-word') || 'sans-serif'; st.mt.font = '700 100px ' + fam;
      st.layer = h('div', { class: 'bp-layer' });
      c.stage.append(img('valley', 'bp-bg'), img('funfair', 'bp-bg bp-eve'), h('div', { class: 'bp-rail' }), st.layer, h('div', { class: 'bp-hint' }, 'Pop a balloon to drop its word onto the matching picture!')); st.fx = makeParticles(c.stage);
      try { document.fonts.load('700 40px Andika').then(() => { if (st && !st.fin) { st.fits = {}; resize(); } }); } catch (e) { /* ignore */ }
      c.onResize(resize); c.progress(0, c.items.length);
      BalAudio.open(c.g.music !== 'off', ['pop1', 'pop2', 'boing', 'landed', 'inflate', 'toot', 'chuff', 'crowd', 'bigcrowd', 'firework', 'music-train', 'music-end']); ChunkVoice.preload('bal-');
    },
    start() { round(); c.loop(frame); BalAudio.music('train'); c.later(() => { if (st && !st.fin) line('All aboard the Balloon Express!'); }, 350); },
    destroy() { BalAudio.close(); ChunkVoice.stop(); c = null; st = null; },
    print(p) {
      const sheet = h('div'), key = h('ol', { class: 'pr-key' }), L = 'abcdefghijklmnopqrstuvwxyz';
      for (let s = 0; s < p.items.length; s += 6) {
        const grp = p.items.slice(s, s + 6); let words = shuffle(grp.slice());
        if (grp.length > 1 && words.every((w, i) => w === grp[i])) words = words.slice(1).concat(words[0]);
        const block = h('div', { class: 'pr-match' + (s ? ' pr-break' : '') });
        grp.forEach((it, i) => block.append(h('div', { class: 'pr-mrow' },
          h('span', { class: 'pr-mw' }, (s + i + 1) + '. ' + p.word(words[i])), h('span', { class: 'pr-dot' }), h('span', { class: 'pr-gap' }), h('span', { class: 'pr-dot' }),
          h('span', { class: 'pr-ml' }, L[i]), hasPic(it) ? pic(it) : h('div', { class: 'pr-clue' }, clueText(it)))));
        words.forEach(w => key.append(h('li', null, p.word(w) + '  →  ' + L[grp.indexOf(w)])));
        sheet.append(block);
      }
      return { sheet, key, instruction: 'Draw a line from each word to its picture.' };
    }
  };
})());
