'use strict';
/* ===================== SPINNER SNAP (Dec 2026) =====================
   Rebuilt from the Gemini draft. Two picture spinners turn side by side and stop
   one after the other. Same picture? Teams race to shout "Snap!" and the teacher
   taps the team that was first (then everyone says the word). Different? Spin again.
   Up to 8 pictures per spinner; fewer pictures = more snaps. */
Games.register((() => {
  let c = null, st = null, T = null;
  const CELLS = 18;   // pictures that roll past before a spinner stops

  function layout() {
    if (!st) return;
    const a = st.area, gap = c.size().su * 0.5;
    const side = Math.max(60, Math.min((a.clientWidth - gap) / 2, a.clientHeight));
    st.reels.forEach(r => { r.win.style.width = r.win.style.height = side + 'px'; r.win.style.setProperty('--ss-h', (side - 2 * parseFloat(getComputedStyle(r.win).borderTopWidth)) + 'px'); place(r, r.at, false); });
  }
  const cell = it => h('div', { class: 'ss-cell' }, hasPic(it) ? pic(it, 'pfill') : h('div', { class: 'q-clue' }, clueText(it) || c.word(it)));
  /** Show cell number k of the strip in the window. */
  function place(r, k, anim, ms) {
    r.at = k; const hgt = r.win.clientHeight;
    r.strip.style.transition = anim ? 'transform ' + ms + 'ms cubic-bezier(.15,.6,.25,1.04)' : 'none';
    r.strip.style.transform = 'translateY(' + (-k * hgt) + 'px)';
  }
  /** Fill the strip: what is showing now, then random pictures, then the stop picture. */
  function load(r, stopAt) {
    const now = r.cur || st.deck[0], cells = [now];
    for (let i = 1; i < CELLS + r.extra; i++) cells.push(st.deck[Math.floor(Math.random() * st.deck.length)]);
    cells.push(stopAt);
    r.strip.innerHTML = ''; cells.forEach(it => r.strip.append(cell(it)));
    r.cur = stopAt; place(r, 0, false); void r.strip.offsetWidth;
    return cells.length - 1;
  }
  /* ----- Tap to stop: the spinners keep turning until a child taps each one (or the teacher taps Stop) ----- */
  /* spin speed option: pictures per second at full speed (tap to stop), stop times (by itself) */
  const SPEEDS = { slow: { v: 5, ms: [2400, 3500] }, normal: { v: 9, ms: [1700, 2600] }, fast: { v: 14, ms: [1200, 1800] } };
  const spd = () => SPEEDS[c.g.spin] || SPEEDS.normal;
  /* luck option: how often the spinners match (by itself), or how often the last spinner tapped is nudged onto a match */
  const LUCK = { normal: 0.3, lucky: 0.5, very: 0.75 };
  const luck = () => LUCK[c.g.luck] || LUCK.normal;
  function spinTap() {
    if (st.busy) return;
    st.busy = true; st.round++; st.box.classList.remove('snap', 'nosnap');
    st.msg.textContent = 'Tap to stop!';
    st.reels.forEach(r => {
      let order = shuffle(st.deck.slice());
      const k = order.indexOf(r.cur); if (k > 0) order = order.slice(k).concat(order.slice(0, k));   // start on what is showing now
      r.order = order; r.cells = [];
      for (let i = 0; i < 12; i++) r.cells.push(...order);
      r.strip.innerHTML = ''; r.cells.forEach(it => r.strip.append(cell(it)));
      r.p = 0; r.v = 0; r.running = true; r.stopped = false; place(r, 0, false);
    });
    st.box.classList.add('tapping');
    const stopBtn = gbtn('Stop', () => { const r = st.reels.find(x => x.running); if (r) stopReel(r); }, true); stopBtn.classList.add('ss-stop'); st.set(stopBtn);
  }
  function tapTick(dt) {
    if (!st || !st.busy || c.g.stop !== 'tap') return;
    st.reels.forEach(r => {
      if (!r.running) return;
      r.v = Math.min(spd().v, r.v + dt * 18); r.p += r.v * dt;
      const L = r.order.length; if (r.p >= L * 7) r.p -= L * 4;
      place(r, r.p, false);
      const f = Math.floor(r.p); if (f !== r.last) { r.last = f; if (performance.now() - (st.tickAt || 0) > 60) { st.tickAt = performance.now(); c.sfx('wtick'); } }
    });
  }
  function stopReel(r) {
    if (!r.running) return;
    r.running = false;
    let target = Math.floor(r.p) + 2, ms = 700;
    // the last spinner to stop: lucky options nudge it onto the other spinner's picture
    const other = st.reels.find(x => x !== r);
    if (!other.running && c.g.luck && c.g.luck !== 'normal' && Math.random() < luck()) {
      for (let k = 0; k < r.order.length; k++) if (r.cells[target + k] === other.cur) { ms += k * 90; target += k; break; }
    }
    r.cur = r.cells[target]; place(r, target, true, ms);
    c.later(() => { c.sfx('reelstop'); r.stopped = true; if (st.reels.every(x => x.stopped)) { st.box.classList.remove('tapping'); stopped(st.reels[0].cur, st.reels[1].cur); } }, ms - 20);
    if (st.reels.every(x => !x.running)) st.set();
  }
  function spin() {
    if (c.g.stop === 'tap') return spinTap();
    if (st.busy) return;
    st.busy = true; st.round++; st.set(); st.box.classList.remove('snap', 'nosnap');
    st.msg.textContent = 'Spinning…';
    const a = st.deck[Math.floor(Math.random() * st.deck.length)];
    const match = Math.random() < luck();
    const b = match ? a : shuffle(st.deck.filter(x => x !== a))[0] || a;
    const ms = spd().ms;
    st.reels.forEach((r, i) => {
      const end = load(r, i ? b : a);
      place(r, end, true, ms[i]);
      c.later(() => c.sfx('reelstop'), ms[i] - 40);
    });
    // a little ticking while they turn
    for (let t = 0; t < ms[1] - 300; t += 110) c.later(() => c.sfx('wtick'), t);
    c.later(() => stopped(a, b), ms[1] + 80);
  }
  function stopped(a, b) {
    st.busy = false;
    if (a === b) {
      st.box.classList.add('snap'); c.sfx('jackpot');
      st.msg.textContent = 'Snap!';
      st.it = a;
      st.set(...T.names.map((nm, i) => h('button', { class: 'tm-give', style: '--tc:' + T.cols[i], onclick: () => award(i) }, nm)),
        h('button', { class: 'tm-give none', onclick: () => award(-1) }, 'Nobody'));
    } else {
      st.box.classList.add('nosnap'); c.sfx('aww');
      st.msg.textContent = 'No snap!';
      st.set(gbtn('Finish', () => c.finish()), gbtn('Spin', spin, true));
    }
  }
  function award(i) {
    if (i >= 0) { T.add(i, 1); c.sfx('place'); }
    c.say(st.it); c.record(st.it, i >= 0);
    st.msg.textContent = c.word(st.it) + '!';
    const goal = +c.g.goal || 0;
    if (i >= 0 && goal && T.scores[i] >= goal) { c.sfx('fanfare'); return c.later(() => c.finish(), 900); }
    st.set(gbtn('Finish', () => c.finish()), gbtn('Spin', spin, true));
  }

  return {
    id: 'snap', teamTricks: false, name: 'Spinner Snap', icon: '🎰', minItems: 2, noScore: true, noTimer: true, usable: hasPic,
    blurb: 'Two spinners stop (by themselves, or tap to stop them). Same picture? Shout "Snap!" Fastest team gets the point.',
    options: [
      { key: 'stop', label: 'Stop', choices: [['auto', 'By itself'], ['tap', 'Tap to stop']], def: 'auto' },
      { key: 'spin', label: 'Spin speed', choices: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' },
      { key: 'pics', label: 'Pictures', choices: [['4', '4'], ['6', '6'], ['8', '8']], def: '6' },
      { key: 'luck', label: 'Luck', choices: [['normal', 'Normal'], ['lucky', 'Lucky'], ['very', 'Very lucky']], def: 'normal' },
      { key: 'goal', label: 'Play to', choices: [['5', '5 points'], ['10', '10 points'], ['0', 'No limit']], def: '5' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { round: 0, busy: false, deck: c.items.slice(0, +c.g.pics || 6) };
      st.msg = h('div', { class: 'mm-msg ss-msg' });
      st.reels = [0, 1].map(i => {
        const strip = h('div', { class: 'ss-strip' }), win = h('div', { class: 'ss-win' }, strip);
        const r = { strip, win, at: 0, cur: st.deck[i % st.deck.length], extra: i * 6 };
        win.addEventListener('pointerdown', () => { if (st && st.busy && c.g.stop === 'tap') stopReel(r); });
        return r;
      });
      st.box = h('div', { class: 'ss-box' }, st.reels.map(r => r.win));
      st.area = h('div', { class: 'bc-area' }, st.box);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      st.reels.forEach(r => { r.strip.append(cell(r.cur)); });
      c.onResize(layout);
      c.loop(tapTick);
    },
    start() {
      layout();
      st.msg.textContent = 'Ready?';
      st.set(gbtn('Spin', spin, true));
    },
    destroy() { c = null; st = null; T = null; }
  };
})());
