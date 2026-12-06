'use strict';
/* ---------- 12a. IMAGE QUIZ ---------- */
Games.register((() => {
  let c = null, st = null;
  const GRID = { 12: [4, 3], 24: [6, 4], 48: [8, 6], 108: [12, 9], 192: [16, 12], 300: [20, 15], 432: [24, 18], 768: [32, 24] };
  // seconds for the whole picture to be revealed (old saved words still work)
  const secs = v => ({ slow: 30, normal: 18, fast: 10 })[v] || +v || 30;   // seconds for a full reveal
  const worthOf = q => Math.max(10, Math.round(100 * q.left.length / q.total / 5) * 5);
  function layout() {
    const q = st && st.cur; if (!q) return;
    const { W, H, su } = c.size(), land = W > H * 1.1;
    q.wrap.classList.toggle('port', !land);
    const fw = land ? Math.min(W * 0.6, (H - su * 0.9) * 4 / 3) : Math.min(W - su * 0.9, H * 0.52 * 4 / 3);
    q.frame.style.width = fw + 'px'; q.frame.style.height = (fw * 3 / 4) + 'px';
  }
  function round() {
    if (st.i >= c.items.length) return c.finish();
    const item = c.items[st.i]; c.progress(st.i + 1, c.items.length); c.stage.innerHTML = '';
    const [cols, rows] = GRID[c.g.grid] || GRID[300], total = cols * rows, tiles = [];
    const cover = h('div', { class: 'iq-cover', style: 'grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr)' });
    for (let k = 0; k < total; k++) { const t = h('div', { class: 'iq-tile' }); tiles.push(t); cover.append(t); }
    const cap = h('div', { class: 'iq-cap' }, c.word(item));
    const frame = h('div', { class: 'iq-frame' }, hasPic(item) ? pic(item, 'iq-pic') : h('div', { class: 'iq-clue' }, clueText(item)), cover, cap);
    const worth = h('div', { class: 'iq-worth' });
    const buzz = h('button', { class: 'iq-buzz', onpointerdown: e => { e.preventDefault(); doBuzz(false); } }, 'Buzz!');
    const side = h('div', { class: 'iq-side' }, h('div', { class: 'iq-q' }, 'What is it?'), worth, buzz);
    const wrap = h('div', { class: 'iq-wrap' }, frame, side);
    c.stage.append(wrap);
    st.cur = { item, tiles, left: shuffle(tiles.slice()), total, phase: 'reveal', frame, side, worth, buzz, wrap, points: 0 };
    layout(); st.cur.worth.textContent = 'Worth ' + worthOf(st.cur) + ' points'; tick();
  }
  function tick() {
    const q = st.cur;
    const ms = secs(c.g.speed) * 1000, per = Math.max(1, Math.ceil(q.total * 50 / ms));   // tiles per update
    const step = ms * per / q.total;   // so the whole picture takes exactly the chosen time
    c.later(() => {
      if (!st || q !== st.cur || q.phase !== 'reveal') return;
      for (let k = 0; k < per && q.left.length; k++) q.left.pop().classList.add('gone');
      q.ticks = (q.ticks || 0) + 1;
      if (q.ticks % Math.max(1, Math.round(250 / step)) === 0) c.sfx('tile');   // a steady click about 4 times a second
      q.worth.textContent = 'Worth ' + worthOf(q) + ' points';
      if (q.left.length) tick(); else doBuzz(true);
    }, step);
  }
  function doBuzz(auto) {
    const q = st.cur; if (!q || q.phase !== 'reveal') return;
    q.phase = 'answer'; q.points = worthOf(q); if (!auto) c.sfx('buzz');
    q.buzz.remove(); q.worth.textContent = 'For ' + q.points + ' points';
    const opts = pickOptions(q.item, c.pool, +c.g.choices, c.word);
    const box = h('div', { class: 'iq-opts' + (Math.max(...opts.map(w => w.length)) > 13 ? ' long' : '') });
    // The buzz finger is often still on the screen when the answers appear under it: answers are locked for a
    // moment, and a tap only counts if it both starts and ends on the same answer after they unlock.
    let ready = false;
    opts.forEach(w => {
      const b = h('button', { class: 'iq-opt', onpointerdown: () => { b._down = ready; }, onpointercancel: () => { b._down = false; },
        onclick: e => { if (!ready || (e.detail !== 0 && !b._down)) return; answer(w, b, box); } }, w);
      b._w = w; box.append(b);
    });
    box.classList.add('locked');
    c.later(() => { ready = true; box.classList.remove('locked'); }, 700);
    q.side.append(box);
  }
  function answer(w, btn, box) {
    const q = st.cur; if (!q || q.phase !== 'answer') return;
    q.phase = 'done';
    const right = c.word(q.item), ok = w.toLowerCase() === right.toLowerCase();
    q.tiles.forEach(t => t.classList.add('gone'));
    [...box.children].forEach(b => b.classList.add(b._w.toLowerCase() === right.toLowerCase() ? 'good' : b === btn ? 'bad' : 'dim'));
    q.frame.classList.add(ok ? 'right' : 'wrong');
    c.record(q.item, ok, ok ? '' : 'answered “' + w + '”');
    if (ok) { c.addScore(q.points); c.sfx('correct'); } else c.sfx('wrong');
    c.say(q.item);
    st.i++; c.advance(round);
  }
  return {
    id: 'imagequiz', name: 'Image quiz', icon: '🖼️', minItems: 4,
    blurb: 'The picture appears tile by tile. Buzz in when you know it. The faster you buzz, the more points you win.',
    usable: hasVisual,
    options: [
      { key: 'choices', label: 'Answers', choices: [[3, '3'], [4, '4']], def: 4 },
      { key: 'speed', label: 'Reveal time', choices: [[10, '10 s'], [20, '20 s'], [30, '30 s'], [45, '45 s'], [60, '1 min']], def: 30 },
      { key: 'grid', label: 'Squares', choices: [[48, '48'], [108, '108'], [192, '192'], [300, '300'], [432, '432'], [768, '768']], def: 300 }
    ],
    init(ctx) { c = ctx; st = { i: 0, cur: null }; c.onResize(layout); },
    start() { round(); },
    destroy() { c = null; st = null; },
    print(p) {
      const sheet = h('div'), key = h('ol', { class: 'pr-key' });
      p.items.forEach((it, n) => {
        sheet.append(h('div', { class: 'pr-card' }, h('b', { class: 'pr-num' }, n + 1),
          hasPic(it) ? pic(it) : h('div', { class: 'pr-clue' }, clueText(it)),
          h('div', { class: 'pr-choices' }, pickOptions(it, p.pool, 3, p.word).map(w => h('div', { class: 'pr-choice' }, h('span', { class: 'pr-o' }), w)))));
        key.append(h('li', null, p.word(it)));
      });
      return { sheet, key, instruction: 'Look at the picture. Colour the circle next to the correct word.' };
    }
  };
})());
