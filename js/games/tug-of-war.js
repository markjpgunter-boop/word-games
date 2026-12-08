'use strict';
/* ---------- 12h. TUG OF WAR ---------- */
/* Two teams answer the same question at the same time, one half of the screen each.
   Every button listens for pointerdown, so two children can tap together (multi-touch).
   The rope position is simply score B − score A, so the +/- buttons move it too. */
Games.register((() => {
  let c = null, st = null, T = null;
  const LEN = { short: 3, medium: 5, long: 7 };
  const same = (a, b) => c.word(a).toLowerCase() === c.word(b).toLowerCase();
  function nextItem() {
    if (!st.deck.length) { st.deck = shuffle(c.items.slice()); if (st.deck.length > 1 && st.deck[st.deck.length - 1] === st.last) st.deck.reverse(); }
    return (st.last = st.deck.pop());
  }
  function rope() {
    if (!st) return;
    const p = clamp(T.scores[1] - T.scores[0], -st.N, st.N);
    st.ropeEl.style.transform = 'translateX(' + (p / st.N * st.field.clientWidth * 0.15) + 'px)';
    if (!st.over && Math.abs(p) >= st.N) win(p < 0 ? 0 : 1);
  }
  function fit() { if (!st) return; const q = st.cur; if (q && q.promptPic) fitBox(q.promptPic, q.promptPic._box || st.qbox, 4 / 3); rope(); }
  function win(i) {
    st.over = true; T.winner = i; c.sfx('win');
    st.qbox.innerHTML = ''; st.qbox.append(h('div', { class: 'gs-banner', style: 'background:' + T.cols[i] + ';color:#fff' }, '🏆', h('small', null, 'Winner: ' + T.names[i] + '!')));
    c.later(() => c.finish(), 2000);
  }
  function round() {
    if (!st || st.over) return;
    const q = makeQuestion(nextItem(), c.pool, c.word, c.g.qtype, +c.g.choices || 3), pics = q.type === 'w2p';
    const cur = st.cur = { q, done: false, lock: [0, 0], sides: [] };
    const prompt = questionPrompt(q, c.word); cur.promptPic = q.type === 'p2w' ? prompt : prompt._pic || null;
    st.qbox.innerHTML = ''; st.qbox.append(prompt);
    // the same answers on both sides, but in a different order so nobody can copy
    const orderA = q.options.slice(); let orderB = shuffle(q.options.slice());
    for (let t = 0; t < 12 && orderB.length > 1 && orderB.every((o, i) => o === orderA[i]); t++) orderB = shuffle(q.options.slice());
    [orderA, orderB].forEach((order, side) => {
      const el = st.sides[side]; el.innerHTML = '';
      const btns = order.map(o => {
        const b = h('button', { class: 'tg-opt' + (!pics && c.word(o).length > 9 ? ' long' : ''), onpointerdown: e => { e.preventDefault(); tap(side, o, b); } }, pics ? pic(o, 'pfill pabs') : c.word(o));
        b._o = o; return b;
      });
      el.append(...btns); cur.sides.push(btns);
    });
    fit();
  }
  function tap(side, o, b) {
    const cur = st && st.cur; if (!cur || cur.done || st.over || b._dead || performance.now() < cur.lock[side]) return;
    if (same(o, cur.q.item)) {
      cur.done = true; c.sfx('correct'); c.sfx('pull');
      cur.sides.forEach(bs => bs.forEach(x => x.classList.add(same(x._o, cur.q.item) ? 'good' : 'dim')));
      c.say(cur.q.item);
      T.add(side, 1);   // T.onChange moves the rope and checks for a winner
      if (!st.over) c.later(round, 1500);
    } else {   // wrong: that answer is crossed out and the team waits 2 seconds
      b._dead = true; b.classList.add('dead'); c.sfx('wrong');
      cur.lock[side] = performance.now() + 2000;
      const lock = h('div', { class: 'tg-lock' }, '✗', h('i')); st.sides[side].append(lock);
      c.later(() => lock.remove(), 2000);
    }
  }
  return {
    id: 'tug', teamTricks: false, name: 'Tug of war', icon: '🪢', minItems: 3, allItems: true, noScore: true,
    blurb: 'Two teams, one question, one half of the screen each. Every right answer pulls the rope your way!',
    usable: hasVisual,
    options: [
      { key: 'qtype', label: 'Questions', choices: QTYPES, def: 'mix' },
      { key: 'choices', label: 'Answers', choices: [[2, '2'], [3, '3'], [4, '4']], def: 3 },
      { key: 'length', label: 'Game length', choices: [['short', 'Short'], ['medium', 'Medium'], ['long', 'Long']], def: 'medium' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(2);
      st = { deck: [], last: null, cur: null, over: false, N: LEN[c.g.length] || 5, sides: [] };
      const men = (cls, i) => h('div', { class: 'tg-men ' + cls, style: '--tc:' + T.cols[i] }, h('i'), h('i'), h('i'));
      st.ropeEl = h('div', { class: 'tg-rope' }, men('a', 0), h('div', { class: 'tg-flag' }), men('b', 1));
      st.field = h('div', { class: 'tg-field' }, h('div', { class: 'tg-centre' }),
        h('div', { class: 'tg-line', style: 'left:35%;--tc:' + T.cols[0] }), h('div', { class: 'tg-line', style: 'left:65%;--tc:' + T.cols[1] }), st.ropeEl);
      st.sides = [0, 1].map(i => h('div', { class: 'tg-side', style: '--tc:' + T.cols[i] }));
      st.qbox = h('div', { class: 'tg-qbox' });
      const skip = h('button', { class: 'g-btn sm', onclick: () => { if (st && !st.over && st.cur && !st.cur.done) round(); } }, '⏭ Skip');
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, st.field, h('div', { class: 'tg-main' }, st.sides[0], h('div', { class: 'tg-q' }, st.qbox, skip), st.sides[1])));
      T.onChange = () => rope();
      c.onResize(fit);
    },
    start() { round(); },
    destroy() { c = null; st = null; T = null; }
  };
})());
