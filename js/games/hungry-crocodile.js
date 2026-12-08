'use strict';
/* ===================== HUNGRY CROCODILE (Dec 2026) =====================
   Rebuilt from the Gemini draft. Spell the word (picture or clue as the hint) by
   tapping letters. Each wrong letter makes the child hop one stone closer to the
   crocodile. Nobody gets eaten: on the last stone the crocodile snaps, misses,
   and the child jumps back to the bank. Ages 6–12, like Anagram and Spelling.
   9 Dec 2026 (after its first class): much bigger square keys in 4 rows (option: 3 rows), sized to the screen;
   "Show the word" moved to the top-right corner, well away from the keys; "Hear it" and "Next" in the bottom corners. */
/* Gemini pictures for Hungry Crocodile (8 Dec 2026) */
const HC_ART = { river: 'pics/croc/river.webp', stone: 'pics/croc/stone.webp', shut: 'pics/croc/croc-shut.webp', open: 'pics/croc/croc-open.webp', sleep: 'pics/croc/croc-sleep.webp', stand: 'pics/croc/kid-stand.webp', hop: 'pics/croc/kid-hop.webp', cheer: 'pics/croc/kid-cheer.webp' };
Games.register((() => {
  let c = null, st = null;
  const KEY_ROWS = { 4: ['abcdefg', 'hijklmn', 'opqrst', 'uvwxyz'], 3: ['abcdefghi', 'jklmnopqr', 'stuvwxyz'] };
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); kids.forEach(k => e.append(k)); return e; };
  const isAZ = ch => /^[a-z]$/i.test(ch);

  /* ----- the river picture (viewBox 1000 × 250, Gemini art 8 Dec 2026): river, stones, child, crocodile ----- */
  const BANK = 70, CROC_X = 865, WATER_Y = 182;
  const stoneX = (i, n) => 200 + i * (520 / Math.max(1, n - 1));   // i = 0 … n-1
  const img = (href, x, y, w, hgt, cls) => sv('image', { href, x, y, width: w, height: hgt, class: cls || '', preserveAspectRatio: 'xMidYMid meet' });
  function scene(n) {
    const svg = sv('svg', { viewBox: '0 0 1000 250', class: 'hc-scene', 'aria-hidden': 'true' });
    svg.append(img(HC_ART.river, 0, 0, 1000, 250));
    st.stones = [];
    const sw = Math.min(96, 560 / n);
    for (let i = 0; i < n; i++) {
      const s = img(HC_ART.stone, stoneX(i, n) - sw / 2, WATER_Y - sw * 0.42, sw, sw, 'hc-stone');
      st.stones.push(s); svg.append(s);
    }
    // crocodile, in the water on the right, facing left (pictures: shut / open / asleep)
    st.crocImg = img(HC_ART.shut, -125, -170, 250, 250);
    st.croc = sv('g', { class: 'hc-croc', transform: 'translate(' + CROC_X + ' ' + (WATER_Y + 25) + ')' }, sv('g', { class: 'hc-body' }, st.crocImg));
    // the child
    st.kidImg = img(HC_ART.stand, -75, -146, 150, 150);
    st.kid = sv('g', { class: 'hc-kid' }, sv('g', { class: 'hc-hop' }, st.kidImg));
    svg.append(st.croc, st.kid);
    return svg;
  }
  const kidPic = k => st.kidImg.setAttribute('href', HC_ART[k]);
  const crocPic = k => st.crocImg.setAttribute('href', HC_ART[k]);
  /** Where the child stands: 0 = bank, 1 … n = stones. */
  function placeKid(step, quick) {
    const n = st.n, x = step === 0 ? BANK : stoneX(step - 1, n), y = step === 0 ? 178 : WATER_Y - 2;
    st.kid.classList.toggle('quick', !!quick);
    st.kid.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    const hop = st.kid.firstChild; hop.classList.remove('go');
    if (!quick) { kidPic('hop'); c.later(() => st && !st.kid.classList.contains('cheer') && kidPic('stand'), 380); }
    requestAnimationFrame(() => hop.classList.add('go'));
    st.stones.forEach((s, i) => s.classList.toggle('on', i === step - 1));
    // the crocodile opens its mouth when the child comes close
    if (!st.croc.classList.contains('sleep')) crocPic(step / n >= 0.5 ? 'open' : 'shut');
  }

  function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i], w = c.word(it); st.it = it; st.done = false; st.step = 0; st.miss = 0;
    c.progress(st.i + 1, c.items.length);
    st.need = new Set([...w.toLowerCase()].filter(isAZ));
    st.got = new Set();
    // hint: picture, or the clue sentence
    st.hint.innerHTML = '';
    st.hint.append(hasPic(it) ? pic(it, 'pfill') : h('div', { class: 'q-clue hc-clue' }, clueText(it)));
    // blanks (spaces split words, punctuation shown)
    st.word.innerHTML = ''; st.slots = [];
    w.split(' ').forEach((part, k) => {
      if (k) st.word.append(h('span', { class: 'hc-gap' }));
      const grp = h('span', { class: 'hc-grp' });
      [...part].forEach(ch => {
        const az = isAZ(ch), s = h('span', { class: 'hc-slot' + (az ? '' : ' fx') }, az ? '' : ch);
        if (az) st.slots.push({ ch, el: s });
        grp.append(s);
      });
      st.word.append(grp);
    });
    st.word.classList.toggle('long', w.length > 9);
    st.keys.querySelectorAll('button').forEach(b => { b.disabled = false; b.className = 'hc-key'; });
    st.croc.classList.remove('snap', 'sleep'); crocPic('shut'); st.kid.classList.remove('cheer'); kidPic('stand');
    placeKid(0, true);
    st.put(st.left, c.canSpeak && gbtn('Hear it', () => c.say(it)));
    st.put(st.top, gbtn('Show the word', giveUp));
    st.put(st.right);
  }
  /** Keys as big as the screen allows (square, in 4 or 3 rows), then the picture and the river in the space above. */
  function layout() {
    if (!st || !st.wrap) return;
    const { W, H, su } = c.size(), pad = su * 0.2, gap = su * 0.14, g = Math.max(6, Math.round(su * 0.12));
    const rows = st.rows, cols = KEY_ROWS[rows][0].length, narrow = W < H;
    const K = Math.floor(Math.min(((narrow ? W * 0.96 : W * 0.62) - (cols - 1) * g) / cols, (H * (rows === 4 ? 0.47 : 0.4) - (rows - 1) * g) / rows, su * 1.4));
    const kh = rows * K + (rows - 1) * g;
    st.wrap.style.setProperty('--hk', K + 'px'); st.wrap.style.setProperty('--hg', g + 'px');
    st.wrap.classList.toggle('narrow', narrow);
    const topH = Math.max(su * 2, H - 2 * pad - kh - gap);
    const hint = Math.max(su * 1.5, Math.min(topH, W * 0.34));
    Object.assign(st.hint.style, { width: hint + 'px', height: hint + 'px' });
    const colW = W - 2 * pad - hint - su * 0.6;
    st.river.style.width = Math.max(su * 4, Math.min(colW, (topH - su * 1.4 - gap) * 4)) + 'px';
  }
  function press(ch, b) {
    if (st.done) return;
    b.disabled = true;
    if (st.need.has(ch)) {
      b.classList.add('good'); st.got.add(ch); c.sfx('tile');
      st.slots.forEach(s => { if (s.ch.toLowerCase() === ch) { s.el.textContent = s.ch; s.el.classList.add('in'); } });
      if ([...st.need].every(x => st.got.has(x))) solved();
    } else {
      b.classList.add('bad'); st.miss++; st.step++; c.sfx('bounce');
      placeKid(st.step);
      if (st.step >= st.n) { st.done = true; st.keys.querySelectorAll('button').forEach(k => k.disabled = true); c.later(snap, 520); }
    }
  }
  function solved() {
    st.done = true; c.sfx('win'); c.say(st.it); c.addScore(1);
    c.record(st.it, true, st.miss ? plural(st.miss, 'wrong letter') : '');
    st.kid.classList.add('cheer'); kidPic('cheer'); st.croc.classList.add('sleep'); crocPic('sleep');
    
    end();
  }
  /** Last stone: the crocodile snaps … and misses. The child jumps back to the bank. */
  function snap() {
    if (!st) return;
    st.croc.classList.add('snap'); crocPic('open'); c.later(() => st && crocPic('shut'), 300); c.sfx('chomp');
    c.later(() => { placeKid(0); c.sfx('boing'); }, 380);
    c.later(() => st && c.sfx('yawn'), 1250);
    c.later(() => { st.croc.classList.remove('snap'); st.croc.classList.add('sleep'); crocPic('sleep'); }, 1200);
    showAll(); c.record(st.it, false, 'crocodile'); c.say(st.it);
    end();
  }
  function giveUp() {
    if (st.done) return;
    st.done = true; showAll(); c.say(st.it); c.record(st.it, false, 'shown'); c.sfx('back');
    end();
  }
  function showAll() { st.slots.forEach(s => { if (!s.el.textContent) { s.el.textContent = s.ch; s.el.classList.add('shown'); } }); }
  function end() {
    st.keys.querySelectorAll('button').forEach(b => b.disabled = true);
    st.i++;
    st.put(st.top);
    st.put(st.right, gbtn(st.i >= c.items.length ? 'Finish' : 'Next', next, true));
  }

  return {
    id: 'croc', name: 'Hungry Crocodile', icon: '🐊', minItems: 1, listAnswered: true,
    usable: it => hasVisual(it) && [...norm(it.word)].filter(isAZ).length >= 2,
    blurb: 'Spell the word before you reach the crocodile! Every wrong letter is one hop closer.',
    options: [
      { key: 'stones', label: 'Stones', choices: [['6', '6'], ['8', '8'], ['10', '10']], def: '8' },
      { key: 'keys', label: 'Keyboard', choices: [['4', '4 rows (biggest keys)'], ['3', '3 rows']], def: '4' }
    ],
    init(ctx) {
      c = ctx; st = { i: 0, n: +c.g.stones || 8, rows: c.g.keys === '3' ? 3 : 4 };
      st.hint = h('div', { class: 'hc-hint' });
      st.word = h('div', { class: 'hc-word' });
      const upper = O.letterCase === 'upper';
      st.keys = h('div', { class: 'hc-keys' }, KEY_ROWS[st.rows].map(row => h('div', { class: 'hc-row' }, [...row].map(ch => {
        const b = h('button', { class: 'hc-key', onclick: () => press(ch, b) }, upper ? ch.toUpperCase() : ch);
        return b;
      }))));
      // buttons: "Show the word" alone in the top-right corner (away from the keys), "Hear it" bottom left, "Next" bottom right
      st.top = h('div', { class: 'hc-corner t' }); st.left = h('div', { class: 'hc-corner l' }); st.right = h('div', { class: 'hc-corner r' });
      st.put = (box, ...b) => { box.innerHTML = ''; box.append(...b.filter(Boolean)); };
      st.river = h('div', { class: 'hc-river' }, scene(st.n));
      st.wrap = h('div', { class: 'hc-wrap' },
        h('div', { class: 'hc-top-row' }, st.hint, h('div', { class: 'hc-col' }, st.word, st.river)),
        h('div', { class: 'hc-bottom' }, st.left, st.keys, st.right), st.top);
      c.stage.append(st.wrap);
      c.onResize(layout); layout();
    },
    start() { next(); },
    destroy() { c = null; st = null; }
  };
})());
