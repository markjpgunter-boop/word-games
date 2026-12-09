'use strict';
/* ===================== SECRET CARD (Dec 2026) =====================
   Information gap, from Kahoot's Submarine Squad (mechanics only; own look and name).
   The iPad is mirrored to the TV, so the secret lives on paper: print the numbered secret
   cards ("Print secret cards"; the same set always gives the same numbers). A child takes a
   card and describes it ("It's grey. It's big. It has a long nose."); the teacher taps the
   card's number (the number means nothing to the class). The class guesses from the pictures
   on the TV; the teacher taps each guess. Every wrong guess, the shark swims closer to the
   submarine. Find the secret first and the submarine gets away (+1 star).
   Pictures: Gemini (pics/secret/: submarine, shark). */
const SC_ART = { sub: 'pics/secret/submarine.webp', shark: 'pics/secret/shark.webp', card: 'pics/secret/envelope.webp' };
Games.register((() => {
  let c = null, st = null;
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = s => { let x = 7; for (const ch of String(s)) x = (x * 31 + ch.charCodeAt(0)) | 0; return x; };
  const poolOf = set => validItems(set).filter(hasPic);
  /** Card numbers for a set: always the same order, so printed cards stay right. */
  function deckOf(set) {
    const a = poolOf(set), r = rng(hash(set.id || set.title));
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, 40);
  }
  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.box.style.width = w + 'px'; st.box.style.height = w * 9 / 16 + 'px';
  }
  function placeShark() {
    const f = st.steps / st.lives;   // 0 = far away, 1 = at the submarine
    st.shark.style.left = (4 + f * 72) + '%';
  }
  function round() {
    if (!st) return;
    if (st.n >= st.total) return c.finish();
    st.n++; c.progress(st.n, st.total);
    st.steps = 0; placeShark(); st.sub.classList.remove('away', 'caught');
    st.grid.replaceChildren(h('img', { class: 'sc-env', src: SC_ART.card, alt: '' }));
    st.msg.textContent = 'Take a secret card. Describe it!';
    st.set(gbtn('Card number', pickCard, true));
  }
  async function pickCard() {
    const n = st.deck.length;
    const k = await modal({ title: 'Which card?', body: 'Tap the number on the secret card.', wide: true,
      buttons: Array.from({ length: n }, (_, i) => ({ label: String(i + 1), value: i + 1 })).concat([{ label: 'Cancel', value: null }]) });
    if (!k || !st) return;
    st.secret = st.deck[k - 1];
    const others = shuffle(st.deck.filter(it => it !== st.secret)).slice(0, (+c.g.pics || 12) - 1);
    st.cards = shuffle([st.secret, ...others]);
    st.grid.replaceChildren(...st.cards.map(it => {
      const el = h('button', { class: 'sc-pic', onclick: () => guess(it, el) }, pic(it, 'pfill'));
      return el;
    }));
    st.grid.style.setProperty('--cols', st.cards.length > 9 ? 4 : 3);
    st.msg.textContent = 'Listen and guess! Which one is it?';
    st.set(); st.live = true; c.sfx('magic');
  }
  function guess(it, el) {
    if (!st.live || el.classList.contains('no')) return;
    if (it === st.secret) {
      st.live = false; el.classList.add('yes'); c.say(it); c.sfx('fanfare'); c.addScore(1); c.record(it, true);
      st.sub.classList.add('away');
      st.msg.textContent = 'Found it! The submarine gets away!';
      return st.set(gbtn(st.n >= st.total ? 'Finish' : 'Next', round, true));
    }
    el.classList.add('no'); c.sfx('pass');
    st.steps++; placeShark();
    if (st.steps >= st.lives) {
      st.live = false; c.sfx('chomp'); st.sub.classList.add('caught'); c.record(st.secret, false);
      st.cards.forEach((q, i) => { if (q === st.secret) st.grid.children[i].classList.add('yes'); });
      c.say(st.secret);
      st.msg.textContent = 'The shark got there first! It was ' + c.word(st.secret) + '.';
      st.set(gbtn(st.n >= st.total ? 'Finish' : 'Next', round, true));
    } else st.msg.textContent = 'Not that one! The shark is coming…';
  }
  return {
    id: 'secretcard', name: 'Secret card', icon: '✉️', minItems: 6, noTimer: true, usable: hasPic,
    blurb: 'Print the secret cards. One child describes a card; the class finds it on the TV before the shark arrives!',
    printLabel: 'Print secret cards',
    options: [
      { key: 'rounds', label: 'Rounds', choices: [['4', '4'], ['6', '6'], ['8', '8']], def: '6' },
      { key: 'pics', label: 'Pictures on the TV', choices: [['6', '6'], ['9', '9'], ['12', '12']], def: '9' },
      { key: 'lives', label: 'Shark', choices: [['5', 'Slow (5 guesses)'], ['3', 'Fast (3 guesses)']], def: '5' },
      { key: 'word', label: 'Word on the printed card', choices: [['on', 'Yes'], ['off', 'No']], def: 'on' }
    ],
    init(ctx) {
      c = ctx;
      st = { n: 0, deck: deckOf(c.set), total: +c.g.rounds || 6, lives: +c.g.lives || 5 };
      st.msg = h('div', { class: 'mm-msg' });
      st.sub = h('img', { class: 'sc-sub', src: SC_ART.sub, alt: '', draggable: 'false' });
      st.shark = h('img', { class: 'sc-shark', src: SC_ART.shark, alt: '', draggable: 'false' });
      st.grid = h('div', { class: 'sc-grid' });
      st.box = h('div', { class: 'sc-box' }, h('div', { class: 'sc-sea' }, st.shark, st.sub), st.grid);
      st.area = h('div', { class: 'bc-area' }, st.box);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'wc-wrap' }, st.msg, st.area, st.btns));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); round(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; },
    print(p) {
      const deck = deckOf(p.set), sheet = h('div', { class: 'pr-secret' });
      deck.forEach((it, k) => sheet.append(h('div', { class: 'pr-scard' },
        h('div', { class: 'pr-snum' }, 'Card ' + (k + 1)), pic(it),
        p.g.word !== 'off' ? h('div', { class: 'pr-sword' }, p.word(it)) : null)));
      return { sheet, key: h('div'), instruction: 'Cut out the cards. Keep your card secret! Describe it to the class.' };
    }
  };
})());
