'use strict';
/* ===================== BINGO (Dec 2026) =====================
   Idea from Baamboozle's Bingo (usual rules). Print the cards from the hub panel
   ("Print bingo cards": pictures for the youngest, words for readers, or blank grids
   the children fill in from the board). Each printed card has a number. On the TV the
   iPad calls the words one by one (picture + recorded voice). When a child shouts
   "Bingo!", tap Bingo!, then the card's number: the card comes up with the called
   squares marked, and the iPad says whether it has a line.
   The cards come from a saved seed (O.game.bingo.seed / .setId), so the iPad can
   rebuild card n later; printing again makes a new seed. */
Games.register((() => {
  let c = null, st = null;
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const sizeOf = g => g.grid === '4' ? 4 : 3;
  /** Card k for a pool: size×size different items, chosen by the seed. */
  function card(pool, seed, k, size) {
    const r = rng(seed * 1000 + k), a = pool.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, size * size);
  }
  const poolOf = set => validItems(set).filter(hasVisual);
  function lines(size) {
    const L = [];
    for (let i = 0; i < size; i++) { L.push(Array.from({ length: size }, (_, k) => i * size + k)); L.push(Array.from({ length: size }, (_, k) => k * size + i)); }
    L.push(Array.from({ length: size }, (_, k) => k * size + k)); L.push(Array.from({ length: size }, (_, k) => k * size + size - 1 - k));
    return L;
  }

  /* ----- caller ----- */
  function layout() { if (st && st.big) fitBox(st.big, st.area, 1.15); }
  function call() {
    if (!st.deck.length) { st.msg.textContent = 'All the words are called!'; return; }
    const it = st.deck.pop(); st.called.push(it);
    st.big.replaceChildren(bigCard(it, c.word(it), c.g.call !== 'pic'));
    if (c.g.call === 'listen') st.big.classList.add('hide'); else st.big.classList.remove('hide');
    st.big.classList.remove('pop'); void st.big.offsetWidth; st.big.classList.add('pop');
    c.say(it); c.sfx('ding');
    st.msg.textContent = 'Number ' + st.called.length;
    st.strip.prepend(h('div', { class: 'bg-mini' }, hasPic(it) ? pic(it, 'pfill') : h('span', null, c.word(it))));
    c.progress(st.called.length, st.pool.length);
    buttons();
  }
  function buttons() {
    st.set(gbtn('Finish', () => c.finish()), c.g.call === 'listen' && st.called.length && gbtn('Show', () => st.big.classList.remove('hide')),
      st.called.length && gbtn('Again', () => c.say(st.called[st.called.length - 1])),
      gbtn('Bingo!', bingo), gbtn(st.called.length ? 'Next' : 'Start', call, true));
  }
  /** "Bingo!": choose the card number, then see it with the called squares marked. */
  async function bingo() {
    const b = O.game.bingo || {}, n = +b.cards || 0;
    if (!b.seed || b.setId !== c.set.id || !n) return showCalled();
    c.sfx('select');
    const k = await modal({ title: 'Which card?', body: 'Tap the number on the child\'s card.', wide: true,
      buttons: Array.from({ length: n }, (_, k) => ({ label: String(k + 1), value: k + 1 })).concat([{ label: 'Cancel', value: null }]) });
    if (k && st) check(k - 1);
  }
  function check(k) {
    const b = O.game.bingo, size = +b.size || 3, items = card(poolOf(c.set), b.seed, k, size), got = new Set(st.called);
    const hit = items.map(it => got.has(it)), line = lines(size).find(l => l.every(i => hit[i]));
    const grid = h('div', { class: 'bg-check', style: 'grid-template-columns:repeat(' + size + ',1fr)' }, items.map((it, i) =>
      h('div', { class: 'bg-cell' + (hit[i] ? ' hit' : '') + (line && line.includes(i) ? ' line' : '') }, hasPic(it) ? pic(it, 'pfill') : h('span', null, c.word(it)))));
    st.big.classList.remove('hide');
    st.big.replaceChildren(h('div', { class: 'bg-checkbox' }, h('div', { class: 'bg-ct' }, 'Card ' + (k + 1)), grid));
    if (line) { st.msg.textContent = 'Bingo! Card ' + (k + 1); c.sfx('fanfare'); }
    else { st.msg.textContent = 'Not yet! Keep going.'; c.sfx('aww'); }
  }
  function showCalled() {
    st.big.classList.remove('hide');
    st.big.replaceChildren(h('div', { class: 'bg-checkbox' }, h('div', { class: 'bg-ct' }, 'Called so far'),
      h('div', { class: 'bg-check', style: 'grid-template-columns:repeat(' + Math.max(3, Math.ceil(Math.sqrt(st.called.length))) + ',1fr)' },
        st.called.map(it => h('div', { class: 'bg-cell hit' }, hasPic(it) ? pic(it, 'pfill') : h('span', null, c.word(it)))))));
    st.msg.textContent = 'Check the card!';
  }

  return {
    id: 'bingo', teamTricks: false, name: 'Bingo', icon: '🎱', minItems: 9, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Print the cards first. The iPad calls the words; the children cover them. A line wins!',
    printLabel: 'Print bingo cards',
    options: [
      { key: 'grid', label: 'Card size', choices: [['3', '3 × 3'], ['4', '4 × 4']], def: '3' },
      { key: 'face', label: 'Printed squares', choices: [['pic', 'Pictures'], ['word', 'Words'], ['both', 'Pictures + words'], ['blank', 'Blank (children write)']], def: 'pic' },
      { key: 'cards', label: 'Cards to print', choices: [['8', '8'], ['12', '12'], ['16', '16'], ['24', '24']], def: '12' },
      { key: 'call', label: 'Calling', choices: [['both', 'Picture + word'], ['pic', 'Picture'], ['listen', 'Listen only']], def: 'both' }
    ],
    init(ctx) {
      c = ctx;
      st = { pool: poolOf(c.set), called: [] };
      st.deck = shuffle(st.pool.slice());
      st.msg = h('div', { class: 'mm-msg bg-msg' }, 'Ready?');
      st.big = h('div', { class: 'bg-big' });
      st.area = h('div', { class: 'bc-area' }, st.big);
      st.strip = h('div', { class: 'bg-strip' });
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'wc-wrap' }, st.msg, st.area, st.strip, st.btns));
      c.onResize(layout);
      const b = O.game.bingo || {};
      if (b.setId !== c.set.id) toast('Tip: print the cards first (Print bingo cards in this game\'s options).');
    },
    start() { layout(); buttons(); },
    destroy() { c = null; st = null; },
    print(p) {
      const size = sizeOf(p.g), n = +p.g.cards || 12, pool = p.items;
      if (pool.length < size * size) return { sheet: h('p', null, 'This set needs at least ' + size * size + ' words for ' + size + ' × ' + size + ' cards.'), key: h('div'), instruction: '' };
      const seed = 1 + Math.floor(Math.random() * 1e6);
      const g = O.game.bingo = O.game.bingo || {}; Object.assign(g, { seed, setId: p.set.id, cards: n, size }); saveOpts();
      const sheet = h('div', { class: 'pr-bingo' }), key = h('div');
      for (let k = 0; k < n; k++) {
        const items = card(poolOf(p.set), seed, k, size);
        sheet.append(h('div', { class: 'pr-bcard' + (k && k % 2 === 0 ? ' pr-break' : '') },
          h('div', { class: 'pr-bhead' }, h('b', null, 'BINGO'), h('span', null, 'Card ' + (k + 1))),
          h('div', { class: 'pr-bgrid s' + size }, items.map(it => h('div', { class: 'pr-bcell' },
            p.g.face === 'blank' ? null : (p.g.face !== 'word' && hasPic(it)) ? pic(it) : null,
            p.g.face === 'word' || p.g.face === 'both' || (p.g.face !== 'blank' && !hasPic(it)) ? h('span', null, p.word(it)) : null)))));
      }
      if (p.g.face === 'blank') key.append(h('p', null, 'Words to write on the board: ' + poolOf(p.set).map(p.word).join(', ')));
      return { sheet, key, instruction: p.g.face === 'blank' ? 'Write ' + size * size + ' words from the board in your card.' : 'Listen. Cover the picture you hear. Shout "Bingo!" for a line.' };
    }
  };
})());
