'use strict';
/* ---------- 12i. JEOPARDY BOARD ---------- */
/* Categories × 100–500. Bigger numbers = harder question types:
   100 choose from 3 · 200 choose from 4 · 300 say it · 400 unscramble · 500 spell it.
   The teacher taps "Show the answer" and gives the points to a team (or nobody).
   Categories: the current set split into groups, or up to five chosen word sets. */
Games.register((() => {
  let c = null, st = null, T = null;
  const VALUES = [100, 200, 300, 400, 500], KINDS = ['choose3', 'choose4', 'say', 'unscramble', 'spell'];
  const NAMES = ['⭐ Stars', '🌙 Moon', '☀️ Sun', '🌈 Rainbow', '⚡ Flash'];
  const cfg = () => (O.game.jeopardy = O.game.jeopardy || {});
  const chosenSets = () => (cfg().sets || []).map(id => APP.sets.find(s => s.id === id)).filter(s => s && validItems(s).length >= 5).slice(0, 5);
  /** Question type for a tile: the row decides, then it is adjusted to what the item can do. */
  function kindFor(it, row, speak) {
    const vis = hasVisual(it), letters = [...norm(it.word)].filter(isLetterCh).length >= 2;
    let k = KINDS[row];
    if ((k === 'choose3' || k === 'choose4' || k === 'say') && !vis) k = letters ? 'unscramble' : 'read';
    if (k === 'spell' && !vis && !speak) k = letters ? 'unscramble' : 'read';
    if (k === 'unscramble' && !letters) k = vis ? 'say' : 'read';
    return k;
  }
  function buildBoard(set, g, speak) {
    const cats = [], sets = g.cats === 'sets' ? chosenSets() : [];
    if (sets.length >= 2) sets.forEach(s => { const v = shuffle(validItems(s)); cats.push({ name: s.title, items: v.slice(0, 5), pool: v }); });
    else {   // split one set: each category gets five different words; small sets reuse words in other categories
      const v = shuffle(validItems(set)), n = v.length, C = clamp(Math.floor(n / 2), 2, 5);
      for (let ci = 0; ci < C; ci++) cats.push({ name: NAMES[ci], items: shuffle(VALUES.map((_, r) => v[(5 * ci + r) % n])), pool: v });
    }
    cats.forEach(cat => { cat.tiles = cat.items.map((it, r) => ({ cat, item: it, value: VALUES[r], kind: kindFor(it, r, speak), pool: cat.pool, used: false })); });
    return cats;
  }
  async function pickSets() {
    const chosen = new Set(cfg().sets || []);
    const rows = APP.sets.slice().sort((a, b) => a.title.localeCompare(b.title)).map(s => {
      const n = validItems(s).length, ok = n >= 5, cb = h('input', { type: 'checkbox', checked: ok && chosen.has(s.id), disabled: !ok });
      return { id: s.id, ok, cb, el: h('label', { class: 'chk' }, cb, s.title + ' (' + plural(n, 'word') + (ok ? ')' : ', needs 5)')) };
    });
    const limit = () => { const full = rows.filter(r => r.cb.checked).length >= 5; rows.forEach(r => { if (r.ok && !r.cb.checked) r.cb.disabled = full; }); };
    rows.forEach(r => r.cb.addEventListener('change', limit)); limit();
    const ok = await modal({
      title: 'Choose 2 to 5 category sets', wide: true,
      body: h('div', null, h('p', null, 'Each word set you tick becomes one category on the board. A set needs at least 5 words.'), rows.map(r => r.el)),
      buttons: [{ label: 'Cancel', value: null }, { label: 'Save', value: 1, kind: 'primary' }]
    });
    if (!ok) return;
    cfg().sets = rows.filter(r => r.cb.checked).map(r => r.id);
    cfg().cats = cfg().sets.length >= 2 ? 'sets' : 'auto';
    if (cfg().sets.length === 1) toast('Tick at least 2 sets to use them as categories.');
    saveOpts();
  }
  const same = (a, b) => c.word(a).toLowerCase() === c.word(b).toLowerCase();
  function openTile(t) {
    if (!st || st.open || t.used) return;
    st.open = t; c.sfx('open');
    const it = t.item, w = c.word(it), k = t.kind, p = hasPic(it), clue = clueText(it);
    const body = h('div', { class: 'jp-body' }), answer = h('div', { class: 'jp-answer' });
    const visual = () => p ? pic(it, 'pfill jp-pic') : clue ? h('div', { class: 'q-clue' }, clue) : null;
    let task, optBtns = [];
    const reveal = () => {
      if (t.revealed) return; t.revealed = true;
      answer.textContent = w; optBtns.forEach(b => b.classList.add(b._ok ? 'good' : 'dim')); showBtn.remove();
      c.sfx('done'); c.say(it);
    };
    if (k === 'choose3' || k === 'choose4') {
      task = 'What is it? Say the letter and the word!';
      optBtns = shuffle([it, ...pickItems(it, t.pool, k === 'choose3' ? 2 : 3, c.word)]).map((o, i) => {
        const b = h('button', { class: 'jp-opt', onclick: () => { if (t.revealed) return; if (b._ok) reveal(); else { b.classList.add('bad'); b.disabled = true; c.sfx('wrong'); } } }, h('span', { class: 'jp-l' }, 'ABCD'[i]), h('span', { class: 'jp-w' }, c.word(o)));
        b._ok = same(o, it); return b;
      });
      add(body, visual(), h('div', { class: 'jp-opts' }, optBtns));
    } else if (k === 'unscramble') {
      task = 'Unscramble the word!'; body.classList.add('col');
      const letters = h('div', { class: 'jp-letters' });
      scrambleParts(wordParts(w)).forEach((wd, i) => { if (i) letters.append(h('span', { class: 'sp' })); wd.forEach(x => letters.append(h('span', { class: x.fixed ? 'fx' : '' }, x.ch))); });
      add(body, letters, clue && h('div', { class: 'q-clue' }, clue));
    } else if (k === 'say') { task = 'What is it? Say the word!'; add(body, visual()); }
    else if (k === 'spell') { task = 'How do you spell it? No peeking!'; add(body, visual() || h('div', { class: 'q-clue' }, 'Listen, then spell the word.')); }
    else { task = 'Read it aloud!'; body.append(h('div', { class: 'q-word' }, w)); }
    const showBtn = h('button', { class: 'g-btn pri', onclick: reveal }, 'Show the answer');
    const close = used => {
      over.remove(); st.open = null;
      if (!used) return;
      t.used = true; t.el.classList.add('used'); t.el.disabled = true; st.used++; c.progress(st.used, st.total); T.nextTurn();
      if (st.used >= st.total) c.later(() => c.finish(), 800);
    };
    const over = h('div', { class: 'jp-q' },
      h('div', { class: 'jp-head' }, h('button', { class: 'g-btn sm', onclick: () => close(false) }, '↩ Back'), h('span', null, t.cat.name), h('div', { class: 'jp-task' }, task), h('b', null, t.value)),
      body, !optBtns.length && answer,   // choose questions show the answer by turning the right button green
      h('div', { class: 'jp-foot' }, k === 'spell' && c.canSpeak && h('button', { class: 'g-btn', onclick: () => c.say(it) }, art('sound', 'bi'), 'Listen'), showBtn,
        T.awardRow(t.value, () => close(true))));
    st.area.append(over);
    if (k === 'spell' && !p && !clue) c.say(it);
  }
  return {
    id: 'jeopardy', teamTricks: false, name: 'Jeopardy board', icon: '💯', minItems: 5, allItems: true, noScore: true,
    blurb: 'Pick a category and a number of points. Bigger numbers are harder questions. Most points wins!',
    options: [{ key: 'cats', label: 'Categories', choices: [['auto', 'Split this set'], ['sets', 'My chosen sets']], def: 'auto' }],
    hubExtra(set, rerender) {
      const n = chosenSets().length;
      return h('button', { class: 'btn sm', onclick: async () => { await pickSets(); rerender(); } }, '📚 Choose category sets (' + (n ? n + ' chosen' : 'none yet') + ')');
    },
    init(ctx) {
      c = ctx; T = c.teams(0, { step: 100, min: -99900 });
      if (c.g.cats === 'sets' && chosenSets().length < 2) toast('Choose 2 to 5 category sets first. Using this set for now.');
      st = { cats: buildBoard(c.set, c.g, c.canSpeak), open: null, used: 0 };
      st.total = st.cats.length * 5;
      st.board = h('div', { class: 'jp-board', style: 'grid-template-columns:repeat(' + st.cats.length + ',1fr)' }, st.cats.map(cat => h('div', { class: 'jp-cat' }, cat.name)));
      VALUES.forEach((v, r) => st.cats.forEach(cat => {
        const t = cat.tiles[r]; t.el = h('button', { class: 'jp-tile', onclick: () => openTile(t) }, v); st.board.append(t.el);
      }));
      st.area = h('div', { class: 'tm-area' }, st.board);
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, st.area));
      T.setTurn(0); c.progress(0, st.total);
    },
    start() {},
    destroy() { c = null; st = null; T = null; },
    printLabel: 'Print board + answers',
    print(p) {
      const cats = buildBoard(p.set, p.g, false), key = h('div');
      const table = h('table', { class: 'pr-jp' }, h('tr', null, cats.map(cat => h('th', null, cat.name))));
      VALUES.forEach((v, r) => table.append(h('tr', null, cats.map(cat => {
        const t = cat.tiles[r], it = t.item, k = t.kind, vis = () => hasPic(it) ? pic(it) : h('div', { class: 'pr-sm' }, clueText(it));
        const td = h('td', null, h('b', null, v));
        if (k === 'choose3' || k === 'choose4') add(td, vis(), h('div', { class: 'pr-sm' }, shuffle([it, ...pickItems(it, t.pool, k === 'choose3' ? 2 : 3, p.word)]).map(o => p.word(o)).join('  /  ')));
        else if (k === 'unscramble') add(td, h('div', { class: 'pr-big' }, scrambleParts(wordParts(p.word(it))).map(wd => wd.map(x => x.ch).join(' ')).join('   ')), h('div', { class: 'pr-task' }, 'Unscramble the word'));
        else if (k === 'read') add(td, h('div', { class: 'pr-big' }, p.word(it)), h('div', { class: 'pr-task' }, 'Read it aloud'));
        else add(td, vis(), h('div', { class: 'pr-task' }, k === 'say' ? 'Say the word' : 'Spell the word'));
        return td;
      }))));
      cats.forEach(cat => key.append(h('p', { class: 'pr-mid' }, cat.name + ':  ' + cat.tiles.map(t => t.value + ' ' + p.word(t.item)).join('   ·   '))));
      return { sheet: table, key, instruction: 'Quiz board: pick a category and a number of points. Bigger numbers are harder questions.' };
    }
  };
})());
