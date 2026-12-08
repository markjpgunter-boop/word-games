'use strict';
/* ===================== HUNGRY CROCODILE (Dec 2026) =====================
   Rebuilt from the Gemini draft. Spell the word (picture or clue as the hint) by
   tapping letters. Each wrong letter makes the child hop one stone closer to the
   crocodile. Nobody gets eaten: on the last stone the crocodile snaps, misses,
   and the child jumps back to the bank. Ages 6–12, like Anagram and Spelling. */
/* Gemini pictures for Hungry Crocodile (8 Dec 2026) */
const HC_ART = { river: 'pics/croc/river.webp', stone: 'pics/croc/stone.webp', shut: 'pics/croc/croc-shut.webp', open: 'pics/croc/croc-open.webp', sleep: 'pics/croc/croc-sleep.webp', stand: 'pics/croc/kid-stand.webp', hop: 'pics/croc/kid-hop.webp', cheer: 'pics/croc/kid-cheer.webp' };
Games.register((() => {
  let c = null, st = null;
  const KEYS = ['abcdefghijklm', 'nopqrstuvwxyz'];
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
    st.set(c.canSpeak && gbtn('Hear it', () => c.say(it)), gbtn('Show the word', giveUp));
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
    st.set(gbtn(st.i >= c.items.length ? 'Finish' : 'Next', next, true));
  }

  return {
    id: 'croc', name: 'Hungry Crocodile', icon: '🐊', minItems: 1, listAnswered: true,
    usable: it => hasVisual(it) && [...norm(it.word)].filter(isAZ).length >= 2,
    blurb: 'Spell the word before you reach the crocodile! Every wrong letter is one hop closer.',
    options: [
      { key: 'stones', label: 'Stones', choices: [['6', '6'], ['8', '8'], ['10', '10']], def: '8' }
    ],
    init(ctx) {
      c = ctx; st = { i: 0, n: +c.g.stones || 8 };
      st.hint = h('div', { class: 'hc-hint' });
      st.word = h('div', { class: 'hc-word' });
      const upper = O.letterCase === 'upper';
      st.keys = h('div', { class: 'hc-keys' }, KEYS.map(row => h('div', { class: 'hc-row' }, [...row].map(ch => {
        const b = h('button', { class: 'hc-key', onclick: () => press(ch, b) }, upper ? ch.toUpperCase() : ch);
        return b;
      }))));
      st.btns = h('div', { class: 'wc-btns hc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'hc-wrap' },
        h('div', { class: 'hc-top-row' }, st.hint, st.word),
        h('div', { class: 'hc-river' }, scene(st.n)),
        st.keys, st.btns));
    },
    start() { next(); },
    destroy() { c = null; st = null; }
  };
})());
