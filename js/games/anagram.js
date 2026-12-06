'use strict';
/* ---------- 12b. ANAGRAM ---------- */
Games.register((() => {
  let c = null, st = null;
  const isLetter = ch => /[\p{L}\p{N}]/u.test(ch);
  /** "ice-cream van" -> [[{ch,fixed}...],[...]]  Spaces split words; punctuation stays fixed. */
  const parts = text => text.split(' ').map(w => [...w].map(ch => ({ ch, fixed: !isLetter(ch) })));
  /** Scramble the movable letters; never return them in the correct order (when that is possible). */
  function scramble(words, within) {
    const groups = words.map(w => w.filter(x => !x.fixed).map(x => x.ch)), flat = groups.flat(), orig = flat.join('\u0001');
    for (let t = 0; t < 40; t++) {
      const r = within ? groups.map(g => shuffle(g.slice())).flat() : shuffle(flat.slice());
      if (r.join('\u0001') !== orig) return r;
    }
    const rev = flat.slice().reverse();
    return rev.join('\u0001') !== orig ? rev : flat;
  }
  function layout() {
    const q = st && st.cur; if (!q) return;
    const { W, H } = c.size(), lens = q.words.map(w => w.length), longest = Math.max(...lens);
    const total = lens.reduce((a, b) => a + b, 0) + (lens.length - 1) * 0.7, n = total <= 14 ? total : Math.max(longest, 9);
    c.stage.style.setProperty('--an', clamp(Math.floor(Math.min(H * 0.15, (W * 0.93) / n / 1.1)), 24, 140) + 'px');
    if (q.picEl) {   // fit a 4:3 picture box into whatever height is left above the letters
      q.picEl.style.width = q.picEl.style.height = '0px';
      const th = q.top.clientHeight, pw = Math.min(W * 0.9, th * 4 / 3);
      q.picEl.style.width = pw + 'px'; q.picEl.style.height = Math.min(th, pw * 3 / 4) + 'px';
    }
  }
  const setTile = (s, t) => { s.tile = t; t.slot = s; s.el.textContent = t.ch; s.el.classList.add('full'); t.el.classList.add('used'); };
  const clearSlot = s => { const t = s.tile; if (!t) return; t.slot = null; s.tile = null; s.el.textContent = ''; s.el.classList.remove('full', 'bad', 'ok'); t.el.classList.remove('used'); };
  function place(t) {
    const q = st.cur; if (!q || q.busy || t.slot) return;
    const s = q.slots.find(x => !x.tile); if (!s) return;
    setTile(s, t); c.sfx('place'); if (q.slots.every(x => x.tile)) check();
  }
  function unplace(s) { const q = st.cur; if (!q || q.busy || s.locked || !s.tile) return; clearSlot(s); c.sfx('back'); }
  function check() {
    const q = st.cur, wrong = q.slots.filter(s => s.tile.ch !== s.ch);
    if (!wrong.length) return solved();
    q.mistakes++; q.busy = true; c.sfx('wrong');
    q.slots.forEach(s => s.el.classList.add(wrong.includes(s) ? 'bad' : 'ok'));
    c.later(() => { if (!st || q !== st.cur) return; wrong.forEach(clearSlot); q.slots.forEach(s => s.el.classList.remove('ok')); q.busy = false; }, 850);
  }
  function solved() {
    const q = st.cur; q.busy = true;
    q.slots.forEach(s => s.el.classList.add('ok', 'win')); q.top.classList.remove('nopic'); q.pool.classList.add('off');
    c.addScore(Math.max(10, 100 - 20 * q.mistakes - 25 * q.hints - 15 * q.peeks));
    c.record(q.item, true, q.mistakes ? plural(q.mistakes + 1, 'try').replace('trys', 'tries') : '');
    c.sfx('correct'); c.say(q.item); st.i++; c.advance(round);
  }
  /** Hint: put the next correct letter in place and lock it (first press = first letter). */
  function hintLetter() {
    const q = st.cur; if (!q || q.busy) return;
    const s = q.slots.find(x => !x.locked && (!x.tile || x.tile.ch !== x.ch)); if (!s) return;
    if (s.tile) clearSlot(s);
    let t = q.tiles.find(x => !x.slot && x.ch === s.ch);
    if (!t) {
      const o = q.slots.find(x => x !== s && !x.locked && x.tile && x.tile.ch === s.ch && x.ch !== s.ch) || q.slots.find(x => x !== s && !x.locked && x.tile && x.tile.ch === s.ch);
      if (!o) return; t = o.tile; clearSlot(o);
    }
    setTile(s, t); s.locked = true; s.el.classList.add('locked'); q.hints++; c.sfx('place');
    if (q.slots.every(x => x.tile)) check();
  }
  function peek() {
    const q = st.cur; if (!q || q.busy || q.peeking) return;
    q.peeking = true; q.peeks++;
    const el = h('div', { class: 'an-peek' }, q.text); c.stage.append(el);
    c.later(() => { el.remove(); q.peeking = false; }, 1500);
  }
  function skip() {
    const q = st.cur; if (!q || q.busy) return;
    q.busy = true;
    q.slots.forEach(s => { s.el.textContent = s.ch; s.el.classList.remove('locked', 'ok'); s.el.classList.add('full', 'bad'); });
    q.pool.classList.add('off'); q.top.classList.remove('nopic');
    c.record(q.item, false, 'skipped'); c.sfx('wrong'); c.say(q.item); st.i++; c.advance(round, 2400);
  }
  function round() {
    if (st.i >= c.items.length) return c.finish();
    const item = c.items[st.i]; c.progress(st.i + 1, c.items.length); c.stage.innerHTML = '';
    const text = c.word(item), words = parts(text), slots = [];
    const slotsEl = h('div', { class: 'an-slots' });
    words.forEach(w => {
      const we = h('div', { class: 'an-word' });
      w.forEach(x => {
        if (x.fixed) return we.append(h('div', { class: 'an-fixed' }, x.ch));
        const s = { ch: x.ch, tile: null, locked: false };
        s.el = h('button', { class: 'an-slot', 'aria-label': 'Letter space', onpointerdown: e => { e.preventDefault(); unplace(s); } });
        slots.push(s); we.append(s.el);
      });
      slotsEl.append(we);
    });
    const tiles = scramble(words, c.g.phrases === 'within').map(ch => {
      const t = { ch, slot: null };
      t.el = h('button', { class: 'an-tile', onpointerdown: e => { e.preventDefault(); place(t); } }, ch);
      return t;
    });
    if (c.g.phrases === 'within') {   // small gap in the letter pool between the words of a phrase
      let k = 0; words.slice(0, -1).forEach(w => { k += w.filter(x => !x.fixed).length; if (tiles[k]) tiles[k].el.classList.add('gapl'); });
    }
    const pool = h('div', { class: 'an-pool' }, tiles.map(t => t.el));
    const clue = clueText(item), picEl = hasPic(item) ? pic(item, 'an-pic') : null;
    const top = h('div', { class: 'an-top' + (st.showPic ? '' : ' nopic') }, picEl || (clue ? h('div', { class: 'an-clue' }, clue) : c.canSpeak ? h('button', { class: 'an-say', onclick: () => c.say(item) }, '🔊', h('small', null, 'Listen')) : null));
    const hints = c.g.hints === 'on';
    const ctrl = h('div', { class: 'an-ctrl' },
      hasVisual(item) && h('button', { class: 'an-btn', onclick: () => { st.showPic = !st.showPic; top.classList.toggle('nopic', !st.showPic); } }, hasPic(item) ? '🖼 Picture' : '💬 Clue'),
      c.canSpeak && h('button', { class: 'an-btn', onclick: () => c.say(item) }, art('sound', 'bi'), 'Listen'),
      hints && h('button', { class: 'an-btn', onclick: hintLetter }, '💡 Letter'),
      hints && h('button', { class: 'an-btn', onclick: peek }, '👀 Peek'),
      h('button', { class: 'an-btn', onclick: skip }, '⏭ Skip'));
    c.stage.append(h('div', { class: 'an-wrap' }, top, slotsEl, pool, ctrl));
    st.cur = { item, text, words, slots, tiles, pool, top, picEl, mistakes: 0, hints: 0, peeks: 0, busy: false, peeking: false };
    layout();
  }
  return {
    id: 'anagram', name: 'Anagram', icon: '🔤', minItems: 1,
    blurb: 'The letters are mixed up. Tap them in the right order to spell the word.',
    usable: it => [...norm(it.word)].filter(isLetter).length >= 2,
    options: [
      { key: 'picture', label: 'Picture hint', choices: [['on', 'Show'], ['off', 'Hide']], def: 'on' },
      { key: 'hints', label: 'Hint buttons', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'phrases', label: 'Phrases', choices: [['within', 'Mix each word'], ['all', 'Mix all letters']], def: 'within' }
    ],
    init(ctx) { c = ctx; st = { i: 0, cur: null, showPic: c.g.picture !== 'off' }; c.onResize(layout); },
    start() { round(); },
    destroy() { c = null; st = null; },
    print(p) {
      const sheet = h('div'), key = h('ol', { class: 'pr-key' });
      p.items.forEach((it, n) => {
        const text = p.word(it), words = parts(text), letters = scramble(words, p.g.phrases === 'within');
        const boxes = h('div', { class: 'pr-boxes' });
        words.forEach(w => boxes.append(h('span', { class: 'pr-wd' }, w.map(x => h('span', { class: 'pr-box' + (x.fixed ? ' fx' : '') }, x.fixed ? x.ch : '')))));
        let shown = letters.join('');
        if (p.g.phrases === 'within') { let k = 0; shown = words.map(w => { const n = w.filter(x => !x.fixed).length, part = letters.slice(k, k + n).join(''); k += n; return part; }).join(' '); }
        sheet.append(h('div', { class: 'pr-row' }, h('b', { class: 'pr-num' }, n + 1),
          hasPic(it) ? pic(it) : clueText(it) ? h('div', { class: 'pr-clue' }, clueText(it)) : null,
          h('div', { class: 'pr-col' }, h('div', { class: 'pr-letters' }, shown), boxes)));
        key.append(h('li', null, text));
      });
      return { sheet, key, instruction: 'Put the letters in the right order. Write one letter in each box.' };
    }
  };
})());
