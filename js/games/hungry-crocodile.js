'use strict';
/* ===================== HUNGRY CROCODILE (Dec 2026) =====================
   Rebuilt from the Gemini draft. Spell the word (picture or clue as the hint) by
   tapping letters. Each wrong letter makes the child hop one stone closer to the
   crocodile. Nobody gets eaten: on the last stone the crocodile snaps, misses,
   and the child jumps back to the bank. Ages 6–12, like Anagram and Spelling. */
Games.register((() => {
  let c = null, st = null;
  const KEYS = ['abcdefghijklm', 'nopqrstuvwxyz'];
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, a, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); kids.forEach(k => e.append(k)); return e; };
  const isAZ = ch => /^[a-z]$/i.test(ch);

  /* ----- the river picture (viewBox 1000 × 260): bank, stones, child, crocodile ----- */
  const BANK = 70, CROC_X = 900;
  const stoneX = (i, n) => 150 + i * (540 / Math.max(1, n - 1));   // i = 0 … n-1
  function scene(n) {
    const svg = sv('svg', { viewBox: '0 0 1000 260', class: 'hc-scene', 'aria-hidden': 'true' });
    svg.append(
      sv('rect', { x: 0, y: 0, width: 1000, height: 260, fill: '#bfe6ff' }),
      sv('rect', { x: 0, y: 150, width: 1000, height: 110, fill: '#3f9fe0' }),
      sv('path', { d: 'M0 150 H120 Q135 150 130 175 L118 260 H0 Z', fill: '#6cc04a' }),
      sv('path', { d: 'M0 150 H120 Q135 150 130 160 L0 160 Z', fill: '#4fa233' }));
    for (let k = 0; k < 6; k++) svg.append(sv('path', { class: 'hc-wave', d: 'M' + (170 + k * 130) + ' ' + (200 + (k % 2) * 30) + ' q15 -8 30 0 t30 0', fill: 'none', stroke: '#8fd0ff', 'stroke-width': 5, 'stroke-linecap': 'round' }));
    st.stones = [];
    for (let i = 0; i < n; i++) {
      const s = sv('ellipse', { cx: stoneX(i, n), cy: 166, rx: 42, ry: 15, fill: '#9aa3ad', stroke: '#6f7882', 'stroke-width': 4, class: 'hc-stone' });
      st.stones.push(s); svg.append(s);
    }
    // crocodile, half in the water, facing left
    const jaw = sv('g', { class: 'hc-jaw' },
      sv('path', { d: 'M0 0 L-128 8 Q-138 10 -132 22 L-30 30 Z', fill: '#2f9a4a', stroke: '#1e6b33', 'stroke-width': 5, 'stroke-linejoin': 'round' }),
      sv('path', { d: 'M-118 14 l10 -10 l8 12 l10 -12 l8 12 l10 -12 l8 12 l10 -12 l8 12', fill: '#fff', stroke: '#1e6b33', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
    const top = sv('g', { class: 'hc-top' },
      sv('path', { d: 'M0 0 L-135 -6 Q-150 -4 -146 12 L-30 22 L0 22 Z', fill: '#3cb35a', stroke: '#1e6b33', 'stroke-width': 5, 'stroke-linejoin': 'round' }),
      sv('path', { d: 'M-128 8 l10 10 l8 -10 l10 10 l8 -10 l10 10 l8 -10 l10 10 l8 -10', fill: '#fff', stroke: '#1e6b33', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
      sv('circle', { cx: -136, cy: 2, r: 4, fill: '#1e6b33' }));
    st.croc = sv('g', { class: 'hc-croc', transform: 'translate(' + CROC_X + ' 150)' }, sv('g', { class: 'hc-body' },
      sv('ellipse', { cx: 30, cy: 20, rx: 70, ry: 30, fill: '#3cb35a', stroke: '#1e6b33', 'stroke-width': 5 }),
      sv('g', { transform: 'translate(-10 8)' }, sv('g', { class: 'hc-jawwrap' }, jaw), top),
      sv('circle', { cx: -22, cy: -16, r: 17, fill: '#fff', stroke: '#1e6b33', 'stroke-width': 5 }),
      sv('circle', { class: 'hc-pupil', cx: -27, cy: -15, r: 7, fill: '#1b2a4e' }),
      sv('path', { class: 'hc-lid', d: 'M-40 -16 a18 18 0 0 1 36 0 Z', fill: '#3cb35a', stroke: '#1e6b33', 'stroke-width': 4 }),
      sv('rect', { x: -60, y: 22, width: 200, height: 40, fill: '#3f9fe0' })));   // water in front
    st.jaw = jaw;
    // the child (simple, no text): hair, face, T-shirt, legs
    st.kid = sv('g', { class: 'hc-kid' }, sv('g', { class: 'hc-hop' },
      sv('rect', { x: -14, y: -40, width: 10, height: 34, rx: 5, fill: '#1b2a4e' }),
      sv('rect', { x: 4, y: -40, width: 10, height: 34, rx: 5, fill: '#1b2a4e' }),
      sv('rect', { x: -22, y: -88, width: 44, height: 54, rx: 14, fill: '#ff8a1f' }),
      sv('rect', { x: -32, y: -84, width: 12, height: 36, rx: 6, fill: '#ffd7b0', class: 'hc-arm l' }),
      sv('rect', { x: 20, y: -84, width: 12, height: 36, rx: 6, fill: '#ffd7b0', class: 'hc-arm r' }),
      sv('circle', { cx: 0, cy: -112, r: 26, fill: '#ffd7b0' }),
      sv('path', { d: 'M-27 -114 a27 27 0 0 1 54 0 q-14 -10 -27 -6 q-14 -4 -27 6 Z', fill: '#5a3a22' }),
      sv('circle', { cx: -9, cy: -110, r: 3.5, fill: '#1b2a4e' }), sv('circle', { cx: 9, cy: -110, r: 3.5, fill: '#1b2a4e' }),
      sv('path', { class: 'hc-mouth', d: 'M-8 -99 q8 7 16 0', fill: 'none', stroke: '#1b2a4e', 'stroke-width': 3, 'stroke-linecap': 'round' })));
    svg.append(st.croc, st.kid);
    return svg;
  }
  /** Where the child stands: 0 = bank, 1 … n = stones. */
  function placeKid(step, quick) {
    const n = st.n, x = step === 0 ? BANK : stoneX(step - 1, n), y = step === 0 ? 150 : 162;
    st.kid.classList.toggle('quick', !!quick);
    st.kid.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    const hop = st.kid.firstChild; hop.classList.remove('go'); requestAnimationFrame(() => hop.classList.add('go'));
    st.stones.forEach((s, i) => s.classList.toggle('on', i === step - 1));
    // the crocodile gets interested as the child comes closer
    const near = step / n;
    st.croc.classList.toggle('awake', near >= 0.5);
    st.jaw.style.transform = 'rotate(' + -Math.round(near * near * 26) + 'deg)';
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
    st.croc.classList.remove('snap', 'sleep');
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
    st.kid.classList.add('cheer'); st.croc.classList.add('sleep');
    c.later(() => st && st.kid.classList.remove('cheer'), 1400);
    end();
  }
  /** Last stone: the crocodile snaps … and misses. The child jumps back to the bank. */
  function snap() {
    if (!st) return;
    st.croc.classList.add('snap'); c.sfx('chomp');
    c.later(() => { placeKid(0); c.sfx('boing'); }, 380);
    c.later(() => st && c.sfx('yawn'), 1250);
    c.later(() => { st.croc.classList.remove('snap'); st.croc.classList.add('sleep'); }, 1200);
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
