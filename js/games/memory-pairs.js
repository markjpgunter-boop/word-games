'use strict';
/* ---------- 12m. MEMORY PAIRS ---------- */
/* Pelmanism. Cards face down; turn two over. A pair stays up. With teams, a team
   that finds a pair gets a point and goes again; otherwise the turn passes on. */
Games.register((() => {
  let c = null, st = null, T = null;
  function layout() { if (st) fitCards(st.grid, st.area, st.cards.length, 0.16); }
  function flip(card) {
    if (!st || st.busy || card.up || card.done) return;
    card.up = true; card.el.classList.add('up'); c.sfx('place');
    st.open.push(card);
    if (st.open.length < 2) return;
    const [a, b] = st.open; st.open = []; st.busy = true; st.moves++;
    if (a.it === b.it) {
      c.later(() => {
        a.done = b.done = true; a.el.classList.add('done'); b.el.classList.add('done');
        c.sfx('correct'); c.say(a.it); c.record(a.it, true);
        if (T) T.add(T.turn, 1);
        st.found++; c.progress(st.found, st.pairs); st.busy = false;
        st.msg.textContent = 'A pair! ' + c.word(a.it) + (T ? ' – ' + T.names[T.turn] + ' goes again.' : '');
        if (st.found >= st.pairs) c.later(() => c.finish(), 1400);
      }, 500);
    } else {
      c.later(() => {
        c.sfx('wrong');
        a.up = b.up = false; a.el.classList.remove('up'); b.el.classList.remove('up');
        st.busy = false;
        if (T) { T.nextTurn(); st.msg.textContent = T.names[T.turn] + ', your turn!'; }
        else st.msg.textContent = 'Not a pair. Try again!';
      }, 1300);
    }
  }
  return {
    id: 'pairs', teamTricks: false, name: 'Memory pairs', icon: '🃏', minItems: 3, allItems: true, noScore: true, listAnswered: true,
    usable: hasPic,
    blurb: 'Turn over two cards. Find the pairs! Play as a class or in teams.',
    options: [
      { key: 'pairs', label: 'Pairs', choices: [[3, '3'], [4, '4'], [6, '6'], [8, '8'], [10, '10']], def: 6 },
      { key: 'match', label: 'Match', choices: [['same', 'Picture + picture'], ['word', 'Picture + word']], def: 'same' },
      { key: 'teams', label: 'Teams', choices: [['off', 'Whole class'], ['on', 'Teams']], def: 'off' }
    ],
    init(ctx) {
      c = ctx; T = c.g.teams === 'on' ? c.teams() : null;
      const seen = new Set(), chosen = [];
      for (const it of shuffle(c.items.slice())) {
        const k = c.word(it).toLowerCase(); if (seen.has(k)) continue;
        seen.add(k); chosen.push(it); if (chosen.length >= (+c.g.pairs || 6)) break;
      }
      st = { pairs: chosen.length, found: 0, moves: 0, open: [], busy: false, cards: [] };
      st.grid = h('div', { class: 'wc-grid' }); st.area = h('div', { class: 'wc-area' }, st.grid);
      const deck = shuffle(chosen.flatMap(it => [{ it, side: 'pic' }, { it, side: c.g.match === 'word' ? 'word' : 'pic' }]));
      deck.forEach((d, i) => {
        const face = d.side === 'pic' ? wordCard(d.it, c.word(d.it), false, 'mp-face') : h('div', { class: 'wc txt mp-face' }, h('span', { class: 'wc-word' }, c.word(d.it)));
        const card = { it: d.it, up: false, done: false };
        card.el = h('button', { class: 'mp-card', 'aria-label': 'Card ' + (i + 1), onclick: () => flip(card) },
          h('div', { class: 'mp-in' }, h('div', { class: 'mp-back', style: '--bc:' + BRIGHT[i % BRIGHT.length] }, h('span', null, i + 1)), face));
        st.cards.push(card); st.grid.append(card.el);
      });
      st.msg = h('div', { class: 'mm-msg' }, T ? T.names[0] + ', your turn!' : 'Find the pairs!');
      c.stage.append(h('div', { class: 'tm-wrap' }, T && T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area)));
      if (T) T.setTurn(0);
      c.onResize(layout); layout(); c.progress(0, st.pairs);
    },
    start() {},
    destroy() { c = null; st = null; T = null; }
  };
})());
