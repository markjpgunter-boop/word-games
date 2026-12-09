'use strict';
/* ===================== STORY DICE (Dec 2026) =====================
   Idea from Baamboozle's Story Dice, plus Mark's twist: two dice land and together
   make the question. 1–6 big picture dice tumble and land on the set's pictures.
   Tap one die to roll just that one again. No score: a speaking prompt.
   Options (hub panel): "Second die" = this set or ANOTHER set (e.g. die 1 animals,
   die 2 actions), and a sentence frame typed by the teacher, e.g. "Can a [1] [2]?":
   after a roll the Sentence button shows it with the dice words filled in and says it. */
Games.register((() => {
  let c = null, st = null;
  const FACE_ROT = [[0, 0], [0, 180], [0, -90], [0, 90], [-90, 0], [90, 0]];   // front, back, right, left, top, bottom
  const MAX = 6;
  const set2 = () => { const id = (O.game.storydice || {}).set2; return id ? APP.sets.find(s => s.id === id) : null; };
  const frame = () => norm((O.game.storydice || {}).frame || '');
  function poolFor(k) {
    const s = set2();
    if (k % 2 === 1 && s) { const p = validItems(s).filter(hasVisual); if (p.length) return p; }
    return st.pool;
  }
  const face = it => h('div', { class: 'sd-face' }, hasPic(it) ? pic(it, 'pfill') : h('span', { class: 'sd-w' }, c.word(it)));
  function build() {
    st.row.innerHTML = '';
    st.dice = Array.from({ length: st.n }, (_, k) => {
      const cube = h('div', { class: 'sd-cube' }), die = h('button', { class: 'sd-die', onclick: () => roll([k]) }, cube), word = h('div', { class: 'sd-word' });
      const d = { k, cube, die, word, rx: 0, ry: 0, it: null }; st.row.append(h('div', { class: 'sd-slot' }, die, word));
      return d;
    });
    layout();
  }
  function layout() {
    if (!st) return;
    const a = st.area, n = st.n, gap = c.size().su * 0.5;
    const cols = n <= 3 ? n : Math.ceil(n / 2), rows = n <= 3 ? 1 : 2;
    const side = Math.max(50, Math.min((a.clientWidth - gap * (cols + 1)) / cols * 0.8, (a.clientHeight - rows * c.size().su * 1.1) / rows - gap) * 0.92);
    st.row.style.gridTemplateColumns = 'repeat(' + cols + ',auto)';
    st.dice.forEach(d => { d.die.style.width = d.die.style.height = side + 'px'; d.cube.style.setProperty('--d', side / 2 + 'px'); });
  }
  function roll(which) {
    if (!st) return;
    which = which || st.dice.map(d => d.k);
    st.taken = [];
    st.sentence.classList.remove('on');
    which.forEach((k, j) => {
      const d = st.dice[k], pool = poolFor(k);
      const showing = new Set(st.dice.filter(x => x !== d && !which.includes(x.k)).map(x => x.it).concat(st.taken));
      const fresh = pool.filter(x => x !== d.it && !showing.has(x));
      const it = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))];
      st.taken.push(it);
      const f = Math.floor(Math.random() * 6), faces = Array.from({ length: 6 }, (_, i) => i === f ? it : pool[Math.floor(Math.random() * pool.length)]);
      d.cube.replaceChildren(...faces.map((x, i) => { const el = face(x); el.classList.add('f' + i); return el; }));
      d.it = it; d.word.textContent = '';
      d.rx = Math.ceil(d.rx / 360) * 360 + 720 + FACE_ROT[f][0];
      d.ry = Math.ceil(d.ry / 360) * 360 + 1080 + FACE_ROT[f][1];
      d.die.classList.remove('land'); void d.die.offsetWidth; d.die.classList.add('rolling');
      d.cube.style.transitionDuration = (1.3 + j * 0.25) + 's';
      d.cube.style.transform = 'translateZ(calc(var(--d) * -1)) rotateX(' + d.rx + 'deg) rotateY(' + d.ry + 'deg)';
      c.later(() => { d.die.classList.remove('rolling'); d.die.classList.add('land'); c.sfx('reelstop'); if (c.g.words === 'on') d.word.textContent = c.word(it); }, (1.3 + j * 0.25) * 1000);
    });
    for (let t = 0; t < 1100; t += 130) c.later(() => c.sfx('wtick'), t);
    c.sfx('swish');
  }
  function showSentence() {
    const f = frame(); if (!f || !st.dice.every(d => d.it)) return;
    const txt = f.replace(/\[(\d)\]/g, (m, k) => { const d = st.dice[+k - 1]; return d && d.it ? c.word(d.it) : '…'; });
    st.sentence.textContent = txt; st.sentence.classList.add('on');
    if (c.canSpeak) Speech.say(txt); else c.sfx('ding');
  }
  function setN(n) { st.n = clamp(n, 1, MAX); build(); roll(); buttons(); }
  function buttons() {
    st.set(h('button', { class: 'g-btn sd-pm', disabled: st.n <= 1, onclick: () => setN(st.n - 1) }, '−'), gbtn('Roll', () => roll(), true),
      h('button', { class: 'g-btn sd-pm', disabled: st.n >= MAX, onclick: () => setN(st.n + 1) }, '+'),
      frame() && gbtn('Sentence', showSentence));
  }

  return {
    id: 'storydice', teamTricks: false, name: 'Story dice', icon: '🎲', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Roll picture dice and make a sentence, a question or a story with what lands. Tap one die to roll it again.',
    options: [
      { key: 'dice', label: 'Dice', choices: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['6', '6']], def: '2' },
      { key: 'words', label: 'Words', choices: [['off', 'Hidden'], ['on', 'Under the dice']], def: 'off' }
    ],
    hubExtra(set, rerender) {
      const g = O.game.storydice = O.game.storydice || {};
      const sets = APP.sets.filter(s => s !== set && validItems(s).some(hasVisual)).sort((a, b) => a.title.localeCompare(b.title));
      const sel = h('select', { class: 'sd-sel', onchange: () => { g.set2 = sel.value || null; saveOpts(); } },
        h('option', { value: '' }, 'Dice 2, 4, 6: this set'), sets.map(s => h('option', { value: s.id, selected: s.id === g.set2 }, 'Dice 2, 4, 6: ' + s.title)));
      const inp = h('input', { class: 'sd-frame', type: 'text', placeholder: 'Sentence (optional), e.g. Can a [1] [2]?', value: g.frame || '',
        oninput: () => { g.frame = inp.value; saveOpts(); } });
      return h('div', { class: 'sd-extra' }, sel, inp);
    },
    init(ctx) {
      c = ctx;
      st = { pool: c.pool.filter(hasVisual), n: clamp(+c.g.dice || 2, 1, MAX) };
      st.row = h('div', { class: 'sd-row' });
      st.sentence = h('div', { class: 'sd-sentence' });
      st.area = h('div', { class: 'bc-area sd-area' }, st.row);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'wc-wrap' }, st.sentence, st.area, st.btns));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { build(); buttons(); roll(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; }
  };
})());
