'use strict';
/* ---------- 12j. WATCH AND MEMORISE ---------- */
/* Some words flash up one at a time. Then a bigger grid appears and the children
   tap the ones they saw. Ten points for each one remembered, 20 bonus for all. */
Games.register((() => {
  let c = null, st = null;
  const SPEED = { slow: 3000, normal: 2000, fast: 1200 };
  function round() {
    if (st.r >= st.rounds) return c.finish();
    c.progress(st.r + 1, st.rounds);
    const n = c.items.length, k = clamp(+c.g.count || 4, 2, n - 2);
    // words that have not been shown yet come first, so every round feels new
    const deck = shuffle(c.items.slice()).sort((a, b) => (st.seen.has(a.id) ? 1 : 0) - (st.seen.has(b.id) ? 1 : 0));
    const shown = deck.slice(0, k); shown.forEach(it => st.seen.add(it.id));
    const others = shuffle(c.items.filter(it => !shown.includes(it))).slice(0, clamp(k, 2, 16 - k));
    st.cur = { shown, grid: shuffle(shown.concat(others)), k, sel: new Set(), phase: 'watch', cards: [] };
    st.msg.textContent = 'Watch carefully! Remember ' + k + ' things.';
    countdown(3);
  }
  function countdown(left) {
    if (!left) return showItem(0);
    st.body.innerHTML = ''; st.body.append(h('div', { class: 'mm-show' }, h('div', { class: 'mm-count' }, left)));
    c.sfx('tick'); c.later(() => countdown(left - 1), 700);
  }
  function showItem(i) {
    const cur = st.cur; if (i >= cur.shown.length) return pick();
    const it = cur.shown[i], p = hasPic(it);
    st.msg.textContent = (i + 1) + ' of ' + cur.k;
    st.body.innerHTML = ''; st.body.append(h('div', { class: 'mm-show' }, p && pic(it, 'pfill mm-pic'), h('div', { class: 'mm-word' + (p ? '' : ' solo') }, c.word(it))));
    c.sfx('place'); c.say(it);
    c.later(() => { st.body.innerHTML = ''; c.later(() => showItem(i + 1), 250); }, SPEED[c.g.speed] || 2000);
  }
  function pick() {
    const cur = st.cur; cur.phase = 'pick';
    st.msg.textContent = 'Which ' + cur.k + ' did you see? Tap them.';
    const n = cur.grid.length, rows = n <= 4 ? 1 : n <= 10 ? 2 : 3, cols = Math.ceil(n / rows);
    const grid = h('div', { class: 'mm-grid', style: 'grid-template-columns:repeat(' + cols + ',1fr);grid-template-rows:repeat(' + rows + ',1fr)' });
    cur.cards = cur.grid.map(it => {
      const card = { it }, p = hasPic(it);
      card.el = h('button', { class: 'mm-card', onclick: () => toggle(card) }, p ? [pic(it, 'pfill'), h('span', { class: 'mm-lab' }, c.word(it))] : c.word(it));
      grid.append(card.el); return card;
    });
    cur.check = h('button', { class: 'g-btn pri', disabled: true, onclick: check }, 'Pick ' + cur.k);
    st.body.innerHTML = ''; st.body.append(grid, cur.check);
  }
  function toggle(card) {
    const cur = st.cur; if (!cur || cur.phase !== 'pick') return;
    if (cur.sel.has(card)) { cur.sel.delete(card); card.el.classList.remove('sel'); c.sfx('back'); }
    else if (cur.sel.size < cur.k) { cur.sel.add(card); card.el.classList.add('sel'); c.sfx('place'); }
    else return c.sfx('wrong');   // already picked enough: un-pick one first
    const more = cur.k - cur.sel.size;
    cur.check.disabled = more !== 0; cur.check.textContent = more ? 'Pick ' + more + ' more' : 'Check ✓';
  }
  function check() {
    const cur = st.cur; if (!cur || cur.phase !== 'pick' || cur.sel.size !== cur.k) return;
    cur.phase = 'done';
    let right = 0;
    cur.cards.forEach(card => {
      const was = cur.shown.includes(card.it), sel = cur.sel.has(card);
      card.el.classList.remove('sel');
      card.el.classList.add(was && sel ? 'good' : sel ? 'bad' : was ? 'miss' : 'fade');
      if (was && sel) right++;
      if (was) c.record(card.it, sel, sel ? '' : 'forgotten');
    });
    const perfect = right === cur.k;
    c.addScore(right * 10 + (perfect ? 20 : 0)); c.sfx(perfect ? 'correct' : right ? 'done' : 'wrong');
    st.msg.textContent = perfect ? 'Perfect! You remembered all ' + cur.k + '!' : 'You remembered ' + right + ' out of ' + cur.k + '.';
    cur.check.remove(); st.r++; c.advance(round, 3400);
  }
  return {
    id: 'memory', name: 'Watch and memorise', icon: '👀', minItems: 4, allItems: true, listAnswered: true,
    blurb: 'Watch the words flash by, then pick the ones you saw. How many can you remember?',
    options: [
      { key: 'count', label: 'To remember', choices: [[3, '3'], [4, '4'], [5, '5'], [6, '6'], [8, '8']], def: 4 },
      { key: 'speed', label: 'Speed', choices: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' },
      { key: 'rounds', label: 'Rounds', choices: [[1, '1'], [3, '3'], [5, '5']], def: 3 }
    ],
    init(ctx) {
      c = ctx; st = { r: 0, rounds: +c.g.rounds || 3, seen: new Set(), cur: null };
      st.msg = h('div', { class: 'mm-msg' }); st.body = h('div', { class: 'mm-body' });
      c.stage.append(h('div', { class: 'mm-wrap' }, st.msg, st.body));
    },
    start() { round(); },
    destroy() { c = null; st = null; }
  };
})());
