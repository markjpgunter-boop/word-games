'use strict';
/* ===================== 12t–12u. SORTING, ODD ONE OUT =====================
   Groups come from the optional "group" box in the editor, or – in a Today's
   lesson mix – from the set each word came from. */

const groupOf = it => norm(it.group) || it.src || '';
/** Tidy a group name for a label: drop a leading emoji and a trailing "(song)". */
const groupLabel = g => g.replace(/^[^\p{L}\p{N}]+/u, '').replace(/\s*\([^)]*\)\s*$/, '') || g;
/** Map of group -> items (only words that have a group). */
function groupsIn(items) {
  const m = new Map();
  items.forEach(it => { const g = groupOf(it); if (!g) return; if (!m.has(g)) m.set(g, []); m.get(g).push(it); });
  return m;
}
/** Explain on the stage why a group game cannot start. */
function needGroups(c) {
  c.stage.append(h('div', { class: 'wc-wrap' }, h('div', { class: 'gr-need' },
    h('div', { class: 'gr-need-i' }, '🗂'),
    h('h2', null, 'This game needs two groups of words'),
    h('p', null, 'Either: tap 📋 Today’s lesson, tick two or three sets (for example Toys and Weather) and play this game – each set is a group.'),
    h('p', null, 'Or: open this set in the editor and type a group next to each word (for example “v” and “no v”).'))));
}

/* ---------- 12t. SORTING ---------- */
Games.register((() => {
  let c = null, st = null;
  function next() {
    if (st.i >= st.deck.length) return c.later(() => c.finish(), 700);
    const it = st.deck[st.i]; st.it = it; st.miss = false;
    c.progress(st.i + 1, st.deck.length);
    st.card.innerHTML = ''; st.card.append(bigCard(it, c.word(it), c.g.labels !== 'off'));
    st.card.classList.remove('fly'); void st.card.offsetWidth; st.card.classList.add('in');
    st.msg.textContent = 'Where does it go?';
    st.busy = false;
  }
  function drop(bin) {
    if (st.busy || !st.it) return;
    if (groupOf(st.it) !== bin.g) {
      st.miss = true; c.sfx('wrong'); bin.el.classList.remove('nope'); void bin.el.offsetWidth; bin.el.classList.add('nope');
      st.msg.textContent = 'Not there. Try again!'; return;
    }
    st.busy = true; c.sfx('correct'); c.say(st.it); c.record(st.it, !st.miss, st.miss ? 'not first try' : '');
    if (!st.miss) c.addScore(10);
    bin.n++; bin.count.textContent = bin.n;
    bin.shelf.append(pic(st.it, 'gr-mini'));
    bin.el.classList.remove('yes'); void bin.el.offsetWidth; bin.el.classList.add('yes');
    st.msg.textContent = 'Yes! ' + c.word(st.it) + ' → ' + bin.label;
    st.card.classList.add('fly'); st.i++; c.later(next, 900);
  }
  return {
    id: 'sort', name: 'Sorting', icon: '🗂', minItems: 2, allItems: true,
    blurb: 'Sort the pictures into groups. Use Today’s lesson (each set is a group) or type groups in the editor.',
    options: [
      { key: 'groups', label: 'Groups', choices: [[2, '2'], [3, '3']], def: 2 },
      { key: 'count', label: 'Pictures', choices: [[6, '6'], [8, '8'], [10, '10'], [12, '12'], ['all', 'All']], def: 8 },
      { key: 'labels', label: 'Words', choices: [['on', 'Show words'], ['off', 'Pictures only']], def: 'on' }
    ],
    init(ctx) {
      c = ctx;
      const m = groupsIn(c.pool), names = [...m.keys()].filter(g => m.get(g).length);
      if (names.length < 2) { st = null; return needGroups(c); }
      const pickG = shuffle(names.slice()).slice(0, clamp(+c.g.groups || 2, 2, 3)).sort((a, b) => names.indexOf(a) - names.indexOf(b));
      let deck = shuffle(pickG.flatMap(g => m.get(g)));
      if (c.g.count !== 'all') {   // keep every group in the deck when it is cut down
        const n = +c.g.count || 8, per = Math.ceil(n / pickG.length);
        deck = shuffle(pickG.flatMap(g => shuffle(m.get(g).slice()).slice(0, per))).slice(0, n);
      }
      st = { i: 0, deck, busy: false };
      st.msg = h('div', { class: 'mm-msg' });
      st.card = h('div', { class: 'gr-card' });
      st.bins = pickG.map((g, i) => {
        const b = { g, label: groupLabel(g), n: 0 };
        b.count = h('b', { class: 'gr-count' }, '0'); b.shelf = h('div', { class: 'gr-shelf' });
        b.el = h('button', { class: 'gr-bin', style: '--bc:' + BRIGHT[(i * 3) % BRIGHT.length], onclick: () => drop(b) }, h('span', { class: 'gr-name' }, b.label), b.shelf, b.count);
        return b;
      });
      c.stage.append(h('div', { class: 'wc-wrap gr-wrap' }, st.msg, h('div', { class: 'gr-top' }, st.card), h('div', { class: 'gr-bins' }, st.bins.map(b => b.el))));
    },
    start() { if (st) next(); },
    destroy() { c = null; st = null; }
  };
})());
