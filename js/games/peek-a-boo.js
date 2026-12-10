'use strict';
/* ===================== 12n–12q. MORE GAMES FOR THE YOUNGEST (4–6) =====================
   Stop the squares (was Peek-a-boo door), Mystery box, Shadow match and Lucky dip. Teacher-paced like
   batch 1 (the class shouts, the teacher taps to reveal), so no star score. */

/** One big picture card that fills its area (used by all four games). */
function bigCard(it, word, showWord) {
  const p = hasPic(it);
  return h('div', { class: 'bc-card' }, p ? pic(it, 'pfill bc-pic') : h('div', { class: 'bc-word solo' }, word), p && showWord && h('div', { class: 'bc-word' }, word));
}
/** Shared shell: message, square-ish stage area, button row. */
function shell(c, cls) {
  const s = { msg: h('div', { class: 'mm-msg' }), area: h('div', { class: 'bc-area ' + (cls || '') }), btns: h('div', { class: 'wc-btns' }) };
  s.set = (...b) => { s.btns.innerHTML = ''; s.btns.append(...b.filter(Boolean)); };
  c.stage.append(h('div', { class: 'wc-wrap' }, s.msg, s.area, s.btns));
  return s;
}
const gbtn = (label, fn, pri) => h('button', { class: 'g-btn' + (pri ? ' pri' : ''), onclick: fn }, label);

/* ---------- 12n. STOP THE SQUARES ---------- */
/* 10 Dec 2026 (Mark's idea; it replaces the Peek-a-boo door, same id 'peek'). The picture hides behind coloured squares.
   A light jumps from square to square, the class shouts "Stop!", the teacher taps Stop! and that square slowly
   dissolves. Go! starts the light again; Show it clears the rest. Every square is a tiny canvas (SQ_PX × SQ_PX blocks):
   dissolving rubs the blocks out in a random order. */
const SQ_COLS = ['#e23d4f', '#2b6fe8', '#3fae49', '#ff8c42', '#9b5de5', '#00a6a6'];
Games.register((() => {
  let c = null, st = null;
  const SQ_PX = 14, STEP = { slow: .5, normal: .3, fast: .17 };
  function layout() { if (st && st.box) fitBox(st.box, st.ui.area, 1); }
  function square(i, n) {
    const cv = h('canvas', { width: SQ_PX, height: SQ_PX }), g = cv.getContext('2d'), row = Math.floor(i / n);
    g.fillStyle = SQ_COLS[(i % n + row * 2) % SQ_COLS.length]; g.fillRect(0, 0, SQ_PX, SQ_PX);
    const el = h('div', { class: 'sq-cell' }, cv, h('i'));
    return { el, g, gone: false, blocks: null, k: 0 };
  }
  function dissolve(q, secs) {
    q.gone = true; q.el.classList.add('going'); q.k = 0; q.secs = secs;
    q.blocks = shuffle(Array.from({ length: SQ_PX * SQ_PX }, (_, i) => i));
  }
  function light(i) { st.cells.forEach((q, k) => q.el.classList.toggle('on', k === i)); st.at = i; }
  function hop() {
    const left = st.cells.map((q, i) => i).filter(i => !st.cells[i].gone); if (!left.length) return;
    if (c.g.order === 'order') return light(left.find(i => i > st.at) ?? left[0]);
    const pool = left.length > 1 ? left.filter(i => i !== st.at) : left; light(pool[rnd(pool.length)]);
  }
  function frame(dt) {
    if (!st || !st.cells) return;
    if (st.mode === 'flash' && (st.t += dt) >= st.step) { st.t = 0; hop(); }
    st.cells.forEach(q => {
      if (!q.blocks) return; q.k = Math.min(1, q.k + dt / q.secs);
      const keep = Math.floor((1 - q.k) * SQ_PX * SQ_PX);
      while (q.blocks.length > keep) { const b = q.blocks.pop(); q.g.clearRect(b % SQ_PX, Math.floor(b / SQ_PX), 1, 1); }
      if (q.k === 1) { q.blocks = null; q.el.classList.add('gone'); if (st.mode === 'melt' && q === st.cells[st.at]) look(); }
    });
  }
  function go() {
    st.mode = 'flash'; st.t = 0; hop(); st.ui.msg.textContent = 'Shout “Stop!”';
    st.ui.set(gbtn('Show it', reveal), big('Stop!', stopIt));
  }
  const big = (t, f) => { const b = gbtn(t, f, true); b.classList.add('sq-big'); return b; };
  function stopIt() {
    if (st.mode !== 'flash') return;
    st.mode = 'melt'; st.opened++; c.sfx('select'); { const b = big('Stop!', () => {}); b.disabled = true; st.ui.set(gbtn('Show it', reveal), b); }
    c.later(() => { if (st && st.mode === 'melt') { dissolve(st.cells[st.at], 1.7); c.sfx('magic'); } }, 450);
  }
  function look() {
    st.cells[st.at].el.classList.remove('on');
    if (st.cells.every(q => q.gone)) return reveal();
    st.mode = 'look'; st.ui.msg.textContent = 'What is it?';
    st.ui.set(gbtn('Show it', reveal), big('Go!', go));
  }
  function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i], n = +c.g.grid || 4; st.it = it; st.at = -1; st.opened = 0;
    c.progress(st.i + 1, c.items.length);
    // the squares go up BEFORE the new picture goes behind them, so the answer is never seen
    st.cells = Array.from({ length: n * n }, (_, i) => square(i, n));
    st.grid.style.gridTemplate = 'repeat(' + n + ',1fr)/repeat(' + n + ',1fr)'; st.grid.replaceChildren(...st.cells.map(q => q.el));
    st.inside.replaceChildren(pic(it, 'pfill')); st.ui.msg.classList.remove('sq-word');
    go(); layout();
  }
  function reveal() {
    if (st.mode === 'done') return;
    st.mode = 'done'; st.cells.forEach(q => { q.el.classList.remove('on'); if (!q.gone) dissolve(q, .5 + Math.random() * .6); else if (q.blocks) q.secs = .5; });
    c.sfx('correct'); c.say(st.it); c.record(st.it, true, plural(st.opened, 'square') + ' opened');
    st.ui.msg.textContent = c.word(st.it); st.ui.msg.classList.add('sq-word'); st.ui.msg.style.setProperty('--len', Math.max(...c.word(st.it).split(' ').map(x => x.length))); st.i++;
    st.ui.set(big(st.i >= c.items.length ? 'Finish' : 'Next picture', next));
  }
  return {
    id: 'peek', name: 'Stop the squares', icon: '', minItems: 1, noScore: true, listAnswered: true, usable: hasPic,
    blurb: 'A picture hides behind flashing squares. Shout “Stop!” and that square melts away. What is it?',
    options: [
      { key: 'grid', label: 'Squares', choices: [[3, '9'], [4, '16'], [5, '25']], def: 4 },
      { key: 'order', label: 'The light moves', choices: [['random', 'Anywhere'], ['order', 'In order']], def: 'random' },
      { key: 'speed', label: 'Speed', choices: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' }
    ],
    init(ctx) {
      c = ctx; st = { i: 0, mode: 'idle', step: STEP[c.g.speed] || STEP.normal };
      st.ui = shell(c, 'sq-area');
      st.inside = h('div', { class: 'sq-inside' }); st.grid = h('div', { class: 'sq-grid' });
      st.box = h('div', { class: 'sq-box' }, st.inside, st.grid);
      st.ui.area.append(st.box); c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.ui.area); }
    },
    start() { next(); c.loop(frame); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; }
  };
})());
