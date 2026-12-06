'use strict';
/* ---------- 12b3. SENTENCE BUILDER (whole class, on the TV) ----------
   Each word set item is one sentence in `word`. Optional `clue` = the reply, shown after the sentence is built
   (e.g. "Can I have some juice, please?" -> "Sure."). The words are jumbled; tap them in order. */
Games.register((() => {
  let c = null, st = null;
  const split = text => text.split(' ').filter(Boolean);
  /** Shuffle the words; never return the right order when that is possible. */
  function mix(toks) {
    const orig = toks.join('\u0001');
    for (let t = 0; t < 40; t++) { const r = shuffle(toks.slice()); if (r.join('\u0001') !== orig) return r; }
    const rev = toks.slice().reverse();
    return rev.join('\u0001') !== orig ? rev : toks;
  }
  /** Biggest text size at which the sentence bar and the word pool still fit on the screen. */
  function fit() {
    const q = st && st.cur; if (!q) return;
    const { W, H, su } = c.size(), wrap = q.wrap;
    const picH = q.picEl ? Math.round(H * 0.24) : 0;
    if (q.picEl) { q.picEl.style.height = picH + 'px'; q.picEl.style.width = Math.min(W * 0.9, picH * 4 / 3) + 'px'; }
    const replyH = Math.round(H * 0.07);
    q.reply.style.minHeight = replyH + 'px';
    const kids = wrap.children.length;
    const avail = wrap.clientHeight - su * 0.5 - su * 0.2 * (kids - 1) - q.ctrl.offsetHeight - picH - replyH - 14;
    let fs = Math.min(Math.floor(H * 0.1), 110);
    for (; fs >= 16; fs -= 2) {
      wrap.style.setProperty('--sb', fs + 'px');
      if (q.bar.offsetHeight + q.pool.offsetHeight <= avail) break;
    }
  }
  const setTile = (s, t) => { s.tile = t; t.slot = s; s.el.textContent = t.text; s.el.classList.add('full'); t.el.classList.add('used'); };
  const clearSlot = s => { const t = s.tile; if (!t) return; t.slot = null; s.tile = null; s.el.textContent = ''; s.el.classList.remove('full', 'bad', 'ok'); t.el.classList.remove('used'); };
  function place(t) {
    const q = st && st.cur; if (!q || q.busy || t.slot) return;
    const s = q.slots.find(x => !x.tile); if (!s) return;
    setTile(s, t); c.sfx('place'); if (q.slots.every(x => x.tile)) check();
  }
  function unplace(s) { const q = st && st.cur; if (!q || q.busy || s.locked || !s.tile) return; clearSlot(s); c.sfx('back'); }
  function check() {
    const q = st.cur, wrong = q.slots.filter(s => s.tile.text !== s.text);
    if (!wrong.length) return solved();
    q.mistakes++; q.busy = true; c.sfx('wrong');
    q.slots.forEach(s => s.el.classList.add(wrong.includes(s) ? 'bad' : 'ok'));
    c.later(() => { if (!st || q !== st.cur) return; wrong.forEach(clearSlot); q.slots.forEach(s => s.el.classList.remove('ok')); q.busy = false; }, 900);
  }
  function showReply(q) {
    const r = norm(q.item.clue); if (!r) return;
    q.reply.textContent = '→ ' + r; q.reply.classList.add('on');
  }
  function solved() {
    const q = st.cur; q.busy = true; q.done = true;
    q.slots.forEach(s => s.el.classList.add('ok', 'win')); q.pool.classList.add('off'); showReply(q);
    if (!st.rec.has(q.item.id)) {
      st.rec.add(q.item.id);
      c.addScore(Math.max(10, 100 - 20 * q.mistakes - 25 * q.hints));
      c.record(q.item, !q.hints, [q.mistakes && plural(q.mistakes, 'mistake'), q.hints && plural(q.hints, 'word') + ' shown'].filter(Boolean).join(', '));
    }
    c.sfx('correct'); if (c.g.speak !== 'off') c.say(q.item);
    q.next.classList.add('go');
    if (O.advance === 'auto') c.later(() => { if (st && st.cur === q) go(1); }, 3200);
  }
  /** Hint: put the next correct word in place and lock it. */
  function hint() {
    const q = st && st.cur; if (!q || q.busy) return;
    const s = q.slots.find(x => !x.locked && (!x.tile || x.tile.text !== x.text)); if (!s) return;
    if (s.tile) clearSlot(s);
    let t = q.tiles.find(x => !x.slot && x.text === s.text);
    if (!t) {
      const o = q.slots.find(x => x !== s && !x.locked && x.tile && x.tile.text === s.text); if (!o) return;
      t = o.tile; clearSlot(o);
    }
    setTile(s, t); s.locked = true; s.el.classList.add('locked'); q.hints++; c.sfx('place');
    if (q.slots.every(x => x.tile)) check();
  }
  function answer() {
    const q = st && st.cur; if (!q || q.done) return;
    q.busy = true; q.done = true;
    q.slots.forEach(s => { s.el.textContent = s.text; s.el.classList.remove('locked', 'ok'); s.el.classList.add('full', 'bad'); });
    q.pool.classList.add('off'); showReply(q);
    if (!st.rec.has(q.item.id)) { st.rec.add(q.item.id); c.record(q.item, false, 'answer shown'); }
    c.sfx('wrong'); if (c.g.speak !== 'off') c.say(q.item);
    q.next.classList.add('go');
  }
  function go(d) {
    if (!st || !st.cur) return;
    const n = st.i + d;
    if (n < 0) return;
    if (n >= c.items.length) return c.finish();
    st.i = n; round();
  }
  function round() {
    const item = c.items[st.i]; c.progress(st.i + 1, c.items.length); c.stage.innerHTML = '';
    const text = c.word(item), toks = split(text);
    const slots = toks.map(tx => {
      const s = { text: tx, tile: null, locked: false };
      s.el = h('button', { class: 'sb-slot', style: 'min-width:calc(var(--sb)*' + Math.max(1.5, tx.length * 0.58 + 0.7).toFixed(2) + ')', 'aria-label': 'Word space',
        onpointerdown: e => { e.preventDefault(); unplace(s); } });
      return s;
    });
    const tiles = mix(toks).map(tx => {
      const t = { text: tx, slot: null };
      t.el = h('button', { class: 'sb-tile', onpointerdown: e => { e.preventDefault(); place(t); } }, tx);
      return t;
    });
    const bar = h('div', { class: 'sb-bar' }, slots.map(s => s.el));
    const pool = h('div', { class: 'sb-pool' }, tiles.map(t => t.el));
    const reply = h('div', { class: 'sb-reply' });
    const picEl = hasPic(item) && st.showPic ? pic(item, 'an-pic') : null;
    const top = picEl ? h('div', { class: 'sb-top' }, picEl) : null;
    const hints = c.g.hints === 'on';
    const prev = h('button', { class: 'an-btn', onclick: () => go(-1) }, '◀ Back');
    if (st.i === 0) prev.style.opacity = '.4';
    const next = h('button', { class: 'an-btn sb-next', onclick: () => go(1) }, st.i >= c.items.length - 1 ? 'Finish ▶' : 'Next ▶');
    const ctrl = h('div', { class: 'an-ctrl' }, prev,
      hints && c.canSpeak && h('button', { class: 'an-btn', onclick: () => c.say(item) }, '🔊 Listen'),
      hints && h('button', { class: 'an-btn', onclick: hint }, '💡 Word'),
      h('button', { class: 'an-btn', onclick: answer }, '👀 Answer'),
      h('button', { class: 'an-btn', onclick: () => round() }, '🔀 Mix again'),
      next);
    const wrap = h('div', { class: 'sb-wrap' }, top, bar, reply, pool, ctrl);
    c.stage.append(wrap);
    st.cur = { item, text, toks, slots, tiles, bar, pool, reply, ctrl, wrap, picEl, next, mistakes: 0, hints: 0, busy: false, done: false };
    if (c.g.first === 'on') {   // easier: the first word is already in place
      const t0 = tiles.find(t => t.text === toks[0]);
      if (t0 && toks.length > 2) { setTile(slots[0], t0); slots[0].locked = true; slots[0].el.classList.add('locked'); }
    }
    fit();
  }
  return {
    id: 'sentence', name: 'Sentence builder', icon: '🧩', minItems: 1,
    blurb: 'The words of a sentence are mixed up. Tap them in the right order.',
    usable: it => split(norm(it.word)).length >= 3,
    options: [
      { key: 'picture', label: 'Picture', choices: [['on', 'Show'], ['off', 'Hide']], def: 'on' },
      { key: 'hints', label: 'Hint buttons', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'first', label: 'First word given', choices: [['off', 'No'], ['on', 'Yes']], def: 'off' },
      { key: 'speak', label: 'Read the sentence aloud', choices: [['on', 'Yes'], ['off', 'No']], def: 'on' }
    ],
    init(ctx) { c = ctx; st = { i: 0, cur: null, rec: new Set(), showPic: c.g.picture !== 'off' }; c.onResize(fit); },
    start() { round(); },
    destroy() { c = null; st = null; },
    printLabel: 'Print sentence worksheet',
    print(p) {
      const sheet = h('div'), key = h('ol', { class: 'pr-key' });
      p.items.forEach((it, n) => {
        const text = p.word(it), mixed = mix(split(text));
        sheet.append(h('div', { class: 'pr-row' }, h('b', { class: 'pr-num' }, n + 1),
          hasPic(it) ? pic(it) : null,
          h('div', { class: 'pr-col' }, h('div', { class: 'pr-letters', style: 'letter-spacing:0;word-spacing:0' }, mixed.join('  /  ')), h('div', { class: 'pr-line' }))));
        key.append(h('li', null, text + (norm(it.clue) ? '  → ' + norm(it.clue) : '')));
      });
      return { sheet, key, instruction: 'Put the words in the right order. Write the sentence on the line.' };
    }
  };
})());
