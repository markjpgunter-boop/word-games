'use strict';
/* ---------- 12s. LISTEN AND TAP ---------- */
/* The teacher says a word; a child taps the picture.
   "You choose": the teacher says any word, the picture zooms up and the teacher
   taps ✓ or Try again. "Game chooses": the game picks the word and the teacher
   holds the 🤫 button to see it secretly; the game checks the tap. */
Games.register((() => {
  let c = null, st = null, T = null;
  function layout() { if (st && st.cards.length) fitCards(st.grid, st.area, st.cards.length); }
  function setup() {
    const k = clamp(+c.g.count || 6, 2, Math.min(12, c.items.length));
    const shown = shuffle(c.items.slice()).slice(0, k);
    st.grid.innerHTML = '';
    st.cards = shown.map(it => {
      const card = { it, done: false };
      card.el = h('button', { class: 'hs-card', onclick: () => tap(card) }, wordCard(it, c.word(it), c.g.labels === 'on'));
      st.grid.append(card.el); return card;
    });
    st.order = shuffle(st.cards.slice()); layout(); next();
  }
  const left = () => st.cards.filter(x => !x.done);
  function next() {
    st.busy = false;
    const n = st.cards.length - left().length; c.progress(n, st.cards.length);
    if (!left().length) return c.later(() => c.finish(), 900);
    if (st.secret) {
      st.target = st.order.find(x => !x.done);
      st.msg.textContent = 'Listen to your teacher… then tap the picture!';
      st.peek.hidden = false;
    } else st.msg.textContent = 'Teacher: say a word. Who can tap it?';
    if (T) st.msg.textContent = T.names[T.turn] + ': ' + st.msg.textContent;
  }
  function tap(card) {
    if (st.busy || card.done) return;
    if (st.secret) {
      if (card === st.target) {
        st.busy = true; card.done = true; card.el.classList.add('found'); c.sfx('correct'); c.record(card.it, !st.miss);
        st.msg.textContent = 'Yes! ' + c.word(card.it) + '!';
        if (T) { if (!st.miss) T.add(T.turn, 1); T.nextTurn(); }
        st.miss = false; c.later(next, 1500);
      } else {
        st.miss = true; c.sfx('wrong');
        card.el.classList.remove('nope'); void card.el.offsetWidth; card.el.classList.add('nope');
        if (T) { T.nextTurn(); st.msg.textContent = 'Not that one. ' + T.names[T.turn] + ', your turn!'; }
        else st.msg.textContent = 'Not that one. Listen again!';
      }
      return;
    }
    // You choose: show the tapped picture big; the teacher says if it was right
    st.busy = true; c.sfx('place');
    const over = h('div', { class: 'ob-over' }, h('div', { class: 'ob-card lt-card' },
      h('div', { class: 'ob-body' }, pic(card.it, 'pfill ob-pic'), h('div', { class: 'ob-word small' }, c.word(card.it))),
      h('div', { class: 'ob-foot' },
        h('button', { class: 'g-btn', onclick: () => { over.remove(); c.sfx('back'); if (T) T.nextTurn(); next(); } }, '↺ Try again'),
        h('button', { class: 'g-btn pri', onclick: () => {
          over.remove(); card.done = true; card.el.classList.add('found'); c.sfx('correct'); c.record(card.it, true);
          if (T) { T.add(T.turn, 1); T.nextTurn(); } next();
        } }, '✓ Right!'))));
    st.area.append(over);
  }
  return {
    id: 'listen', name: 'Listen and tap', icon: '👂', minItems: 2, allItems: true, noScore: true, listAnswered: true, usable: hasPic,
    blurb: 'The teacher says a word. Who can find it? Tap the picture! (No iPad voice – you say the words.)',
    options: [
      { key: 'count', label: 'Pictures', choices: [[3, '3'], [4, '4'], [6, '6'], [8, '8'], [9, '9'], [12, '12']], def: 6 },
      { key: 'who', label: 'The word', choices: [['teacher', 'You choose'], ['game', 'Game chooses (secret)']], def: 'teacher' },
      { key: 'labels', label: 'Words', choices: [['off', 'Pictures only'], ['on', 'Show words']], def: 'off' },
      { key: 'teams', label: 'Teams', choices: [['off', 'Whole class'], ['on', 'Teams']], def: 'off' }
    ],
    init(ctx) {
      c = ctx; T = c.g.teams === 'on' ? c.teams() : null;
      st = { cards: [], busy: false, miss: false, secret: c.g.who === 'game' };
      st.msg = h('div', { class: 'mm-msg' });
      st.grid = h('div', { class: 'wc-grid' }); st.area = h('div', { class: 'wc-area' }, st.grid);
      // the secret word shows only while the teacher holds the button down
      st.tip = h('div', { class: 'lt-tip', hidden: true });
      const showTip = e => { e.preventDefault(); if (st.target) { st.tip.textContent = c.word(st.target.it); st.tip.hidden = false; } };
      const hideTip = () => { st.tip.hidden = true; };
      st.peek = h('button', { class: 'g-btn sm lt-peek', hidden: true, onpointerdown: showTip, onpointerup: hideTip, onpointerleave: hideTip, onpointercancel: hideTip }, '🤫 Hold: teacher’s word');
      c.stage.append(h('div', { class: 'tm-wrap' }, T && T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, h('div', { class: 'wc-btns' }, st.peek, st.tip))));
      if (T) T.setTurn(0);
      c.onResize(layout);
    },
    start() { setup(); },
    destroy() { c = null; st = null; T = null; }
  };
})());
