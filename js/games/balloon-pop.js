'use strict';
/* ---------- 12c. BALLOON POP ---------- */
Games.register((() => {
  let c = null, st = null;
  const SPEED = { slow: [19, 27], normal: [12.5, 18], fast: [8, 12] };   // seconds for train / balloons to cross the stage
  const COLS = ['#ffd23f', '#ff8fab', '#7ae582', '#70d6ff', '#ffb347', '#c8b6ff'];
  const same = (a, b) => a.id === b.id || c.word(a).toLowerCase() === c.word(b).toLowerCase();
  function resize() {
    const { W, H, su } = c.size(), ch = Math.min(H * 0.27, W * 0.2), d = st.d = { W, H, su, ch, cw: ch * 1.1, gh: H * 0.07, bh: Math.min(H * 0.2, W * 0.15) };
    const s = c.stage.style; s.setProperty('--cw', d.cw + 'px'); s.setProperty('--ch', d.ch + 'px'); s.setProperty('--gh', d.gh + 'px'); s.setProperty('--bh', d.bh + 'px');
    let max = d.bh;
    st.balloons.forEach(b => { b.btn.style.fontSize = (d.bh * clamp(0.3 * 7 / Math.max(7, b.len), 0.15, 0.3)) + 'px'; b.w = b.el.offsetWidth; max = Math.max(max, b.w); });
    st.sw = max + d.bh * 0.4;
  }
  function round() {
    const rest = c.items.slice(st.done); if (!rest.length) return c.finish();
    const batch = rest.slice(0, +c.g.carts);
    st.layer.innerHTML = ''; st.drops = []; st.tT = 0; st.tB = 0; st.left = batch.length;
    st.carts = batch.map((item, i) => {
      const el = h('div', { class: 'bp-cart' }, h('div', { class: 'bp-load' }, hasPic(item) ? pic(item) : h('div', { class: 'bp-clue' }, clueText(item))), h('div', { class: 'bp-tag' }));
      st.layer.append(el); return { item, i, el, x: 0, done: false };
    });
    st.balloons = shuffle(batch.slice()).map((item, i) => {
      const w = c.word(item), b = { item, i, len: w.length, x: 0, w: 0, cx: 0, cy: 0, out: false, gone: false, ph: Math.random() * 6.28 };
      b.btn = h('button', { class: 'bp-balloon', style: '--c:' + COLS[(i + st.round) % COLS.length], onpointerdown: e => { e.preventDefault(); pop(b); } }, w);
      b.el = h('div', { class: 'bp-b in' }, b.btn); st.layer.append(b.el); return b;
    });
    st.round++; resize(); frame(0);
  }
  function pop(b) {
    if (!st || b.out || b.gone) return;
    b.out = true; b.el.classList.add('out'); b.el.classList.remove('in'); c.sfx('pop');
    const burst = h('div', { class: 'bp-burst' }, '💥'); st.layer.append(burst);
    burst.style.transform = 'translate3d(' + (b.cx - st.d.bh * 0.35) + 'px,' + (b.cy - st.d.bh * 0.35) + 'px,0)';
    c.later(() => burst.remove(), 450);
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
      c.sfx('correct'); c.say(best.item);
      st.left--; st.done++; c.progress(st.done, c.items.length);
      if (!st.left) c.later(round, 1500);
    } else {
      st.miss.set(key, (st.miss.get(key) || 0) + 1);
      p.state = 'bounce'; p.vy = -d.H * 0.85; p.vx = (Math.random() - 0.5) * d.W * 0.25; p.life = 0.7; c.sfx('bounce');
      if (best) { const el = best.el; el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); }
    }
  }
  function frame(dt) {
    const d = st.d, [tt, tb] = SPEED[c.g.speed] || SPEED.normal; st.tT += dt; st.tB += dt;
    // train: carts travel left to right on a loop that is wider than the stage
    const n = st.carts.length, pitch = d.cw * 1.25, gap = Math.max(pitch, (d.W + pitch) / n), Lt = gap * n, cartTop = d.H - d.gh * 0.6 - d.ch;
    for (const k of st.carts) { k.x = mod(k.i * gap + (d.W / tt) * st.tT, Lt) - pitch + d.cw * 0.125; k.el.style.transform = 'translate3d(' + k.x + 'px,' + cartTop + 'px,0)'; }
    // balloons: evenly spaced conveyor moving right to left, in two bobbing rows (they never overlap)
    const nb = st.balloons.length, sw = st.sw, Lb = Math.max(d.W + sw, sw * nb), minY = d.su * 0.25, rowGap = clamp(cartTop - d.bh * 1.5 - d.su * 0.3 - minY, 0, d.bh * 0.95);
    for (const b of st.balloons) {
      const x = mod(b.i * (Lb / nb) - (d.W / tb) * st.tB, Lb) - sw + (sw - b.w) / 2, y = minY + (b.i % 2) * rowGap + Math.sin(st.tB * 1.6 + b.ph) * d.su * 0.12;
      b.cx = x + b.w / 2; b.cy = y + d.bh / 2; b.el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    }
    // falling / bouncing words
    st.drops = st.drops.filter(p => {
      p.vy += d.H * 2.4 * dt; p.y += p.vy * dt; p.x += p.vx * dt;
      if (p.state === 'fall' && p.y + p.h >= cartTop + d.ch * 0.14) land(p);
      if (p.state === 'stuck') { p.el.remove(); return false; }
      if (p.state === 'bounce') {
        p.life -= dt; p.el.style.opacity = Math.max(0, p.life / 0.7);
        if (p.life <= 0) { p.el.remove(); p.b.out = false; p.b.el.classList.remove('out'); p.b.el.classList.add('in'); return false; }
      }
      p.el.style.transform = 'translate3d(' + p.x + 'px,' + p.y + 'px,0)';
      return true;
    });
  }
  return {
    id: 'balloon', name: 'Balloon pop', icon: '🎈', minItems: 2,
    blurb: 'Pop a balloon at the right moment to drop its word onto the matching picture on the train.',
    usable: hasVisual,
    options: [
      { key: 'carts', label: 'Pictures at once', choices: [[3, '3'], [4, '4'], [5, '5']], def: 4 },
      { key: 'speed', label: 'Speed', choices: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' }
    ],
    init(ctx) {
      c = ctx; st = { done: 0, round: 0, carts: [], balloons: [], drops: [], miss: new Map(), d: null, sw: 0, tT: 0, tB: 0, left: 0 };
      st.layer = h('div', { class: 'bp-layer' });
      c.stage.append(h('div', { class: 'bp-ground' }), h('div', { class: 'bp-rail' }), st.layer, h('div', { class: 'bp-hint' }, 'Pop a balloon to drop its word onto the matching picture!'));
      c.onResize(resize); c.progress(0, c.items.length);
    },
    start() { round(); c.loop(frame); },
    destroy() { c = null; st = null; },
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
