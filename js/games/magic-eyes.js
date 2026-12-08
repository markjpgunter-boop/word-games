'use strict';
/* ===== MAGIC EYES (GrapeSEED READ W2 idea; any set with pictures) — 8 Dec 2026 =====
   3–8 cards in a row. A beat plays and Bouncy hops along the cards, one card a beat, while the class
   chants them. Mark taps ✓ and one card vanishes with a poof (a random one, or always the first).
   Bouncy still lands on the gaps and looks puzzled: the class says the missing word.
   When every card has gone, Bouncy hops along empty air in sunglasses: "You've got magic eyes!" */
const ME_ART = { wave: 'pics/bouncy/wave.webp', stand: 'pics/bouncy/stand.webp', squash: 'pics/bouncy/squash.webp', stretch: 'pics/bouncy/stretch.webp', puzzled: 'pics/bouncy/puzzled.webp', happy: 'pics/bouncy/happy.webp', cool: 'pics/bouncy/cool.webp' };
const ME_BPM = { slow: 70, normal: 88, fast: 108 };

Games.register((() => {
  let c = null, K = null, st = null;
  const alive = gen => st && gen === st.gen;
  /* ---------- a simple beat (Web Audio) ---------- */
  function drum(t, kick) {
    const a = Sfx.ac; if (!a || !O.sound) return;
    const out = Sfx.out || a.destination;
    if (kick) {
      const o = a.createOscillator(), g = a.createGain();
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
      g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.23);
    }
    const n = Math.floor(a.sampleRate * 0.05), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g2 = a.createGain();
    f.type = 'highpass'; f.frequency.value = 6000; g2.gain.value = kick ? 0.12 : 0.2;
    s.buffer = buf; s.connect(f); f.connect(g2); g2.connect(out); s.start(t);
  }
  function build() {
    K.scene.innerHTML = ''; K.ctl = null; K.ban = null;
    K.scene.classList.add('me-scene');
    st.row = h('div', { class: 'me-row' }); K.scene.append(st.row);
    st.bob = h('div', { class: 'me-bob' }, st.bimg = h('img', { src: ME_ART.stand, alt: '', draggable: 'false' }));
    K.scene.append(st.bob);
    ckHandOver(K);
  }
  const pose = p => { st.bimg.src = ME_ART[p] || ME_ART.stand; };
  /** Where card i is (centre x %, top y %), using the laid-out cards. */
  function spot(i) {
    const card = st.cards[i], sc = K.scene.getBoundingClientRect(), r = card.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - sc.left) / sc.width * 100, y: (r.top - sc.top) / sc.height * 100 };
  }
  function deal() {
    const pool = shuffle(c.items.filter(it => it.image));
    const n = Math.min(+c.g.cards || 4, pool.length);
    st.items = pool.slice(0, n); st.gone = [];
    st.row.innerHTML = ''; st.row.style.setProperty('--n', n);
    st.cards = st.items.map(it => {
      const el = h('div', { class: 'me-card' }, h('div', { class: 'me-pic' }, pic(it, 'pfill')), c.g.words !== 'off' ? h('b', { class: 'me-word' }, norm(it.word)) : null);
      st.row.append(el); return el;
    });
    st.cards.forEach((el, i) => el.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, delay: i * 90, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' }));
    requestAnimationFrame(() => { const p = spot(0); place(-8, p.y); pose('stand'); });
  }
  function place(x, y) { Object.assign(st.bob.style, { left: x + '%', top: y + '%' }); st.bx = x; st.by = y; }
  /** One hop from where Bouncy is to (x, y), lasting ms. */
  function hop(x, y, ms) {
    const x0 = st.bx, y0 = st.by, top = Math.min(y0, y) - 14;
    pose('stretch');
    st.bob.animate([
      { left: x0 + '%', top: y0 + '%' },
      { left: (x0 + x) / 2 + '%', top: top + '%', offset: 0.5 },
      { left: x + '%', top: y + '%' }
    ], { duration: ms, easing: 'ease-in-out' });
    place(x, y);
    c.later(() => { if (st) pose('squash'); }, ms * 0.85);
  }
  /** Bounce along every card (gone or not) on the beat. */
  async function pass(gen) {
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    const all = st.gone.length === st.cards.length;
    K.banner(all ? 'Magic eyes!' : 'Chant along!');
    const beat = 60000 / (ME_BPM[c.g.speed] || 88), n = st.cards.length;
    if (Sfx.ac && Sfx.ac.state !== 'running') Sfx.unlock();
    const a = Sfx.ac, t0 = a ? a.currentTime + 0.05 : 0;
    const p0 = spot(0); place(-8, p0.y); pose('stand');
    // count-in: two beats, then one card a beat
    for (let b = 0; b < n + 3; b++) if (a) drum(t0 + b * beat / 1000, b % 2 === 0);
    await ckSleep(beat * 2); if (!alive(gen)) return;
    for (let i = 0; i < n; i++) {
      const p = spot(i);
      hop(p.x, p.y, beat * 0.9);
      await ckSleep(beat * 0.9); if (!alive(gen)) return;
      const gone = st.gone.includes(i);
      pose(all ? 'cool' : gone ? 'puzzled' : 'squash');
      st.cards[i].classList.add('hit'); c.later(() => st && st.cards[i] && st.cards[i].classList.remove('hit'), beat * 0.5);
      await ckSleep(beat * 0.1); if (!alive(gen)) return;
      if (!gone && !all) c.later(() => { if (st) pose('stand'); }, beat * 0.25);
    }
    if (all) { hop(108, p0.y, beat * 0.9); await ckSleep(beat); if (!alive(gen)) return; return finale(gen); }
    hop(50, p0.y - 3, beat * 0.9);
    await ckSleep(beat); if (!alive(gen)) return;
    pose(st.gone.length ? 'wave' : 'happy');
    after(gen);
  }
  function after(gen) {
    K.banner(st.gone.length ? 'Say the missing ' + (st.gone.length === 1 ? 'one' : 'ones') + ' too!' : 'Well done!');
    ckCtl(K, { ok: () => vanish(gen), again: () => pass(gen) });
  }
  async function vanish(gen) {
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    const left = st.cards.map((_, i) => i).filter(i => !st.gone.includes(i));
    const i = c.g.which === 'first' ? left[0] : left[Math.floor(Math.random() * left.length)];
    st.gone.push(i);
    const card = st.cards[i];
    card.classList.add('poof'); c.sfx('magic');
    card.append(h('i', { class: 'me-puff' }));
    await ckSleep(700); if (!alive(gen)) return;
    card.classList.add('gone');
    pass(gen);
  }
  async function finale(gen) {
    pose('cool'); const p = spot(0); place(50, p.y - 6);
    st.bob.animate([{ transform: 'translate(-50%,-100%) scale(1)' }, { transform: 'translate(-50%,-100%) scale(1.25)' }, { transform: 'translate(-50%,-100%) scale(1)' }], { duration: 700, iterations: 2 });
    c.sfx('fanfare');
    K.banner('“You\'ve got magic eyes!”');
    await ChunkVoice.say('narrator', 'You\'ve got magic eyes!'); if (!alive(gen)) return;
    st.cards.forEach((el, i) => { el.classList.remove('poof', 'gone'); const pf = el.querySelector('.me-puff'); if (pf) pf.remove(); el.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 350, delay: i * 80, fill: 'backwards' }); });
    K.point(3);
    ckCtl(K, { okLabel: '✓ Finish', ok: () => c.finish(), mid: [gsBtn('↺ New cards', 'me-again', () => { const g = ++st.gen; deal(); ready(g); })] });
  }
  function ready(gen) {
    K.banner('Chant along!');
    ckCtl(K, { okLabel: '▶ Go', ok: () => pass(gen) });
  }
  return {
    id: 'magiceyes', name: 'Magic eyes', icon: '👀', minItems: 3, noTimer: true, noScore: true,
    blurb: 'Bouncy hops along the cards to a beat while you chant them. One card vanishes each time… can you still say them all?',
    usable: hasPic,
    options: [
      { key: 'cards', label: 'Cards', choices: [['3', '3'], ['4', '4'], ['6', '6'], ['8', '8']], def: '4' },
      { key: 'speed', label: 'Beat', choices: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' },
      { key: 'which', label: 'Which card goes', choices: [['random', 'Any'], ['first', 'From the start']], def: 'random' },
      { key: 'words', label: 'Words', choices: [['on', 'Show'], ['off', 'Pictures only']], def: 'on' }
    ],
    init(ctx) { c = ctx; K = gKit(c); st = { gen: 0 }; build(); deal(); c.onResize(() => { if (st && st.cards && st.bx < 0) { const p = spot(0); place(-8, p.y); } }); },
    start() { ready(st.gen); },
    destroy() { ChunkVoice.stop(); if (st) st.gen = -1; c = K = st = null; }
  };
})());
