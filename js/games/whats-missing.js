'use strict';
/* ===================== 12k–12m. GAMES FOR THE YOUNGEST (4–6) =====================
   What's missing?, Quick flash and Memory pairs. All three are teacher-paced:
   the children shout the answer and the teacher taps to reveal, so there is no
   star score (noScore). They draw square cards sized to fit the stage. */

/** Lay n square cards out in the grid at the biggest size that fits in area. */
function fitCards(grid, area, n, gapSu) {
  const su = parseFloat(getComputedStyle(grid).getPropertyValue('--su')) || 40, gap = su * (gapSu == null ? 0.22 : gapSu);
  const W = area.clientWidth - gap * 2, H = area.clientHeight - gap * 2;
  let best = 1, cs = 0;
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols), s = Math.min((W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows);
    if (s > cs) { cs = s; best = cols; }
  }
  cs = Math.max(30, Math.floor(cs));
  grid.style.gridTemplateColumns = 'repeat(' + best + ',' + cs + 'px)'; grid.style.gap = gap + 'px'; grid.style.setProperty('--cs', cs + 'px');
}
/** A white picture card (picture + optional word underneath). */
function wordCard(it, word, label, cls) {
  const p = hasPic(it);
  return h('div', { class: 'wc ' + (cls || '') + (p ? '' : ' txt') + (p && label ? ' lab' : '') },
    p ? pic(it, 'pfill wc-pic') : h('span', { class: 'wc-word' }, word), p && label && h('span', { class: 'wc-lab' }, word));
}

/* ---------- 12k. WHAT'S MISSING? ---------- */
/* Look at the pictures, close your eyes, one disappears. What's missing?
   "Leave a gap" keeps the other pictures in place; "Shuffle" moves them too (harder). */
Games.register((() => {
  let c = null, st = null;
  function layout() { if (st && st.cards) fitCards(st.grid, st.area, st.cards.length); }
  function draw(list, gapAt) {
    st.grid.innerHTML = ''; st.cards = [];
    list.forEach((it, i) => {
      const el = i === gapAt ? h('div', { class: 'wc wm-gap' }, '?') : wordCard(it, c.word(it), c.g.labels !== 'off');
      st.cards.push(el); st.grid.append(el);
    });
    layout();
  }
  function round() {
    if (st.r >= st.rounds) return c.finish();
    c.progress(st.r + 1, st.rounds);
    const k = clamp(+c.g.count || 6, 3, Math.min(12, c.items.length));
    // a word that has not been the missing one yet goes missing this time
    const fresh = shuffle(c.items.filter(it => !st.gone.has(it.id))), pool = fresh.length ? fresh : shuffle(c.items.slice());
    const miss = pool[0]; st.gone.add(miss.id);
    const shown = shuffle([miss, ...shuffle(c.items.filter(it => it !== miss)).slice(0, k - 1)]);
    st.cur = { miss, shown, at: shown.indexOf(miss) };
    st.msg.textContent = 'Look carefully! Remember the ' + k + ' pictures.';
    st.area.hidden = false; st.eyes.hidden = true; draw(shown, -1);
    setBtns(h('button', { class: 'g-btn pri', onclick: closeEyes }, '🙈 Close your eyes!'));
  }
  function closeEyes() {
    st.area.hidden = true; st.eyes.hidden = false; setBtns();
    st.msg.textContent = 'Close your eyes!'; c.sfx('open');
    let left = 3; const tick = () => {
      st.count.textContent = left; c.sfx('tick');
      if (left-- > 0) return c.later(tick, 900);
      openEyes();
    };
    tick();
  }
  function openEyes() {
    const cur = st.cur, rest = cur.shown.filter(it => it !== cur.miss);
    st.eyes.hidden = true; st.area.hidden = false; c.sfx('place');
    st.msg.textContent = "Open your eyes! What's missing?";
    if (c.g.mode === 'shuffle') { cur.after = shuffle(rest); draw(cur.after, -1); }
    else { cur.after = cur.shown; draw(cur.shown, cur.at); }
    setBtns(h('button', { class: 'g-btn pri', onclick: reveal }, '👀 Show the answer'));
  }
  function reveal() {
    const cur = st.cur, card = wordCard(cur.miss, c.word(cur.miss), true, 'wm-found');
    if (c.g.mode === 'shuffle') { st.cards.forEach(el => el.classList.add('fade')); st.grid.append(card); st.cards.push(card); layout(); }
    else { st.cards[cur.at].replaceWith(card); st.cards[cur.at] = card; }
    st.msg.textContent = 'It was… ' + c.word(cur.miss) + '!';
    c.sfx('correct'); c.say(cur.miss); c.record(cur.miss, true);
    st.r++;
    setBtns(h('button', { class: 'g-btn pri', onclick: round }, st.r >= st.rounds ? 'Finish ✓' : 'Next round ▶'));
  }
  function setBtns(...b) { st.btns.innerHTML = ''; st.btns.append(...b); }
  return {
    id: 'missing', name: "What's missing?", icon: '🙈', minItems: 4, allItems: true, noScore: true, listAnswered: true,
    blurb: 'Look at the pictures, close your eyes… one has gone! Shout out what is missing.',
    options: [
      { key: 'count', label: 'Pictures', choices: [[4, '4'], [5, '5'], [6, '6'], [8, '8'], [10, '10']], def: 6 },
      { key: 'mode', label: 'After', choices: [['gap', 'Leave a gap'], ['shuffle', 'Shuffle (harder)']], def: 'gap' },
      { key: 'labels', label: 'Words', choices: [['on', 'Show words'], ['off', 'Pictures only']], def: 'on' },
      { key: 'rounds', label: 'Rounds', choices: [[3, '3'], [5, '5'], [8, '8'], [10, '10']], def: 5 }
    ],
    init(ctx) {
      c = ctx; st = { r: 0, rounds: +c.g.rounds || 5, gone: new Set(), cards: [] };
      st.msg = h('div', { class: 'mm-msg' });
      st.grid = h('div', { class: 'wc-grid' }); st.area = h('div', { class: 'wc-area' }, st.grid);
      st.count = h('div', { class: 'wm-count' });
      st.eyes = h('div', { class: 'wm-eyes', hidden: true }, h('div', { class: 'wm-emoji' }, '🙈'), st.count);
      st.btns = h('div', { class: 'wc-btns' });
      c.stage.append(h('div', { class: 'wc-wrap' }, st.msg, st.area, st.eyes, st.btns));
      c.onResize(layout);
    },
    start() { round(); },
    destroy() { c = null; st = null; }
  };
})());
