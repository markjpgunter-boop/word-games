'use strict';
/* ---------- 12u. ODD ONE OUT ---------- */
Games.register((() => {
  let c = null, st = null;
  function layout() { if (st && st.cards) fitCards(st.grid, st.area, st.cards.length); }
  function round() {
    if (st.r >= st.rounds) return c.finish();
    c.progress(st.r + 1, st.rounds);
    const k = +c.g.size || 4, big = st.names.filter(g => st.m.get(g).length >= k - 1);
    const A = big[rnd(big.length)], others = st.names.filter(g => g !== A), B = others[rnd(others.length)];
    const same = shuffle(st.m.get(A).slice()).slice(0, k - 1), odd = st.m.get(B)[rnd(st.m.get(B).length)];
    st.cur = { A, B, odd, done: false, miss: false };
    st.grid.innerHTML = '';
    st.cards = shuffle([...same, odd]).map(it => {
      const el = h('button', { class: 'hs-card', onclick: () => tap(it, el) }, wordCard(it, c.word(it), c.g.labels !== 'off'));
      st.grid.append(el); return el;
    });
    st.msg.textContent = 'Which one is different?';
    st.set(); layout();
  }
  function tap(it, el) {
    const cur = st.cur; if (cur.done) return;
    if (it !== cur.odd) { cur.miss = true; c.sfx('wrong'); el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); st.msg.textContent = 'Look again! Which one is different?'; return; }
    cur.done = true; el.classList.add('found'); c.sfx('correct'); c.say(it); c.record(it, !cur.miss);
    if (!cur.miss) c.addScore(10);
    st.cards.forEach(x => { if (x !== el) x.classList.add('same'); });
    st.msg.textContent = c.word(it) + ' is ' + groupLabel(cur.B) + '. The others are ' + groupLabel(cur.A) + '.';
    st.r++; st.set(h('button', { class: 'g-btn pri', onclick: round }, st.r >= st.rounds ? 'Finish ✓' : 'Next ▶'));
  }
  return {
    id: 'odd', name: 'Odd one out', icon: '🔍', minItems: 4, allItems: true, listAnswered: true,
    blurb: 'Which picture does not belong? Uses groups: Today’s lesson sets or groups typed in the editor.',
    options: [
      { key: 'size', label: 'Pictures', choices: [[3, '3'], [4, '4'], [5, '5']], def: 4 },
      { key: 'rounds', label: 'Rounds', choices: [[5, '5'], [8, '8'], [10, '10']], def: 5 },
      { key: 'labels', label: 'Words', choices: [['on', 'Show words'], ['off', 'Pictures only']], def: 'on' }
    ],
    init(ctx) {
      c = ctx;
      const m = groupsIn(c.pool), names = [...m.keys()], k = +c.g.size || 4;
      if (names.length < 2 || !names.some(g => m.get(g).length >= k - 1)) { st = null; return needGroups(c); }
      st = { r: 0, rounds: +c.g.rounds || 5, m, names, cards: [] };
      st.msg = h('div', { class: 'mm-msg' });
      st.grid = h('div', { class: 'wc-grid' }); st.area = h('div', { class: 'wc-area' }, st.grid);
      const btns = h('div', { class: 'wc-btns' }); st.set = (...b) => { btns.innerHTML = ''; btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'wc-wrap' }, st.msg, st.area, btns));
      c.onResize(layout);
    },
    start() { if (st) round(); },
    destroy() { c = null; st = null; }
  };
})());
