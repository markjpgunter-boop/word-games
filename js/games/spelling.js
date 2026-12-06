'use strict';
/* ---------- 12b2. SPELLING (see it, hear it, tap the letters) ----------
   One letter at a time on a big A–Z keyboard. A wrong letter is not accepted: the key shakes.
   Blanks for the letter count appear after 2 mistakes (or from the start, by option);
   after 3 wrong taps in a row on the same letter, that letter is shown. */
Games.register((() => {
  let c = null, st = null;
  const isLetter = ch => /[\p{L}\p{N}]/u.test(ch);
  const ABC = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const bump = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 450); };
  function layout() {
    const q = st && st.cur; if (!q) return;
    const { W, H } = c.size(), n = Math.max(q.slots.length, 5);
    c.stage.style.setProperty('--sp', clamp(Math.floor(Math.min(H * 0.1, (W * 0.94) / n / 1.12)), 20, 110) + 'px');
    const ratio = W / H, cols = ratio < 0.9 ? 7 : ratio < 1.6 ? 9 : 13, rows = Math.ceil(ABC.length / cols);
    c.stage.style.setProperty('--sk', clamp(Math.floor(Math.min((W * 0.97) / cols / 1.1, (H * (ratio < 0.9 ? 0.4 : 0.34)) / rows / 1.15)), 26, 96) + 'px');
    q.kb.style.gridTemplateColumns = 'repeat(' + cols + ', var(--sk))';
    if (q.picEl) {   // fit a 4:3 picture box into the height left above the letters
      q.picEl.style.width = q.picEl.style.height = '0px';
      const th = q.top.clientHeight, pw = Math.min(W * 0.9, th * 4 / 3);
      q.picEl.style.width = pw + 'px'; q.picEl.style.height = Math.min(th, pw * 3 / 4) + 'px';
    }
  }
  function markNext() {
    const q = st.cur; q.slots.forEach(s => s.el.classList.remove('next'));
    if (q.pos < q.slots.length) q.slots[q.pos].el.classList.add('next');
  }
  /** Spaces, hyphens and apostrophes fill themselves in. */
  function skipFixed() {
    const q = st.cur;
    while (q.pos < q.slots.length && q.slots[q.pos].fixed) { const s = q.slots[q.pos]; s.el.textContent = s.ch === ' ' ? '' : s.ch; s.el.classList.add('full'); q.pos++; }
    markNext();
    if (q.pos >= q.slots.length) solved();
  }
  function fill(s, locked) { s.el.textContent = s.ch; s.el.classList.add('full'); if (locked) s.el.classList.add('locked'); s.el.classList.remove('no'); }
  function showBlanks() { const q = st.cur; if (q.shown) return; q.shown = true; q.slotsEl.classList.remove('hide'); layout(); }
  function key(k, btn) {
    const q = st && st.cur; if (!q || q.busy || q.pos >= q.slots.length) return;
    const s = q.slots[q.pos];
    if (k === s.ch.toLowerCase()) {
      fill(s); q.pos++; q.run = 0; c.sfx('place'); skipFixed();
    } else {
      q.misses++; q.run++; c.sfx('wrong'); bump(btn, 'no'); bump(s.el, 'no');
      if (q.misses >= 2) showBlanks();
      if (q.run >= 3) giveLetter();
    }
  }
  /** Show the next letter (hint button, or after 3 wrong taps in a row). */
  function giveLetter() {
    const q = st && st.cur; if (!q || q.busy || q.pos >= q.slots.length) return;
    showBlanks(); fill(q.slots[q.pos], true); q.pos++; q.hints++; q.run = 0; c.sfx('place'); skipFixed();
  }
  function solved() {
    const q = st.cur; q.busy = true; q.kb.classList.add('off'); q.top.classList.remove('nopic');
    q.slotsEl.classList.remove('hide'); q.slots.forEach(s => s.el.classList.add('ok', 'win'));
    c.addScore(Math.max(10, 100 - 15 * q.misses - 25 * q.hints));
    const note = [q.misses && plural(q.misses, 'mistake'), q.hints && plural(q.hints, 'letter') + ' shown'].filter(Boolean).join(', ');
    c.record(q.item, !q.misses && !q.hints, note);
    c.sfx('correct'); c.say(q.item); st.i++; c.advance(round);
  }
  function skip() {
    const q = st && st.cur; if (!q || q.busy) return;
    q.busy = true; q.kb.classList.add('off'); q.top.classList.remove('nopic'); q.slotsEl.classList.remove('hide');
    q.slots.forEach((s, i) => { if (i >= q.pos) { s.el.textContent = s.ch === ' ' ? '' : s.ch; s.el.classList.add('full', 'bad'); } s.el.classList.remove('next'); });
    c.record(q.item, false, 'skipped'); c.sfx('wrong'); c.say(q.item); st.i++; c.advance(round, 2600);
  }
  function round() {
    if (st.i >= c.items.length) return c.finish();
    const item = c.items[st.i]; c.progress(st.i + 1, c.items.length); c.stage.innerHTML = '';
    const text = c.word(item), upper = O.letterCase === 'upper';
    const slotsEl = h('div', { class: 'sp-slots' + (c.g.blanks === 'always' ? '' : ' hide') });
    const slots = [...text].map(ch => {
      const s = { ch, fixed: !isLetter(ch) };
      s.el = h('div', { class: 'sp-slot' + (ch === ' ' ? ' sp' : s.fixed ? ' fx' : '') }); slotsEl.append(s.el); return s;
    });
    const kb = h('div', { class: 'sp-kb' }, ABC.map(k => {
      const b = h('button', { class: 'sp-key', onpointerdown: e => { e.preventDefault(); key(k, b); } }, upper ? k.toUpperCase() : k);
      return b;
    }));
    const clue = clueText(item), picEl = hasPic(item) ? pic(item, 'an-pic') : null;
    const top = h('div', { class: 'an-top' + (st.showPic ? '' : ' nopic') }, picEl || (clue ? h('div', { class: 'an-clue' }, clue) : c.canSpeak ? h('button', { class: 'an-say', onclick: () => c.say(item) }, '🔊', h('small', null, 'Listen')) : null));
    const ctrl = h('div', { class: 'an-ctrl' },
      c.canSpeak && h('button', { class: 'an-btn', onclick: () => c.say(item) }, art('sound', 'bi'), 'Listen'),
      hasVisual(item) && h('button', { class: 'an-btn', onclick: () => { st.showPic = !st.showPic; top.classList.toggle('nopic', !st.showPic); } }, hasPic(item) ? '🖼 Picture' : '💬 Clue'),
      h('button', { class: 'an-btn', onclick: giveLetter }, '💡 Letter'),
      h('button', { class: 'an-btn', onclick: skip }, '⏭ Skip'));
    c.stage.append(h('div', { class: 'an-wrap sp-wrap' }, top, slotsEl, kb, ctrl));
    st.cur = { item, text, slots, slotsEl, kb, top, picEl, pos: 0, misses: 0, hints: 0, run: 0, busy: false, shown: c.g.blanks === 'always' };
    layout(); skipFixed();
    if (c.g.speak !== 'off') c.later(() => c.say(item), 400);
  }
  return {
    id: 'spell', name: 'Spelling test', icon: '✏️', minItems: 1,
    blurb: 'See the picture and hear the word, then tap the letters to spell it.',
    usable: it => [...norm(it.word)].some(isLetter),
    options: [
      { key: 'speak', label: 'Say the word', choices: [['on', 'Yes'], ['off', 'No']], def: 'on' },
      { key: 'picture', label: 'Picture', choices: [['on', 'Show'], ['off', 'Hide']], def: 'on' },
      { key: 'blanks', label: 'Letter spaces', choices: [['help', 'After 2 mistakes'], ['always', 'From the start']], def: 'help' }
    ],
    init(ctx) { c = ctx; st = { i: 0, cur: null, showPic: c.g.picture !== 'off' }; c.onResize(layout); },
    start() { round(); },
    destroy() { c = null; st = null; },
    printLabel: 'Print spelling test',
    print(p) {
      const sheet = h('div'), key = h('ol', { class: 'pr-key' });
      p.items.forEach((it, n) => {
        const text = p.word(it), boxes = h('div', { class: 'pr-boxes' });
        text.split(' ').forEach(w => boxes.append(h('span', { class: 'pr-wd' }, [...w].map(ch => /[\p{L}\p{N}]/u.test(ch) ? h('span', { class: 'pr-box' }) : h('span', { class: 'pr-box fx' }, ch)))));
        sheet.append(h('div', { class: 'pr-row' }, h('b', { class: 'pr-num' }, n + 1),
          hasPic(it) ? pic(it) : clueText(it) ? h('div', { class: 'pr-clue' }, clueText(it)) : null,
          h('div', { class: 'pr-col' }, boxes)));
        key.append(h('li', null, text));
      });
      return { sheet, key, instruction: 'Listen and look. Write one letter in each box.' };
    }
  };
})());
