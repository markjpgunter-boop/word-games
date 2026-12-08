'use strict';
/* ===================== NOUGHTS & CROSSES (Dec 2026) =====================
   Rebuilt from the Gemini draft. Two teams, a 3×3 board of the set's pictures
   (or, for older classes, a first letter and a clue). The team whose turn it is
   picks a square and says the word; the teacher taps Right (the square gets their
   X or O) or Wrong (the turn passes). Three in a row wins the board and a point. */
Games.register((() => {
  let c = null, st = null, T = null;
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const MARK = ['X', 'O'];

  function layout() { if (st && st.grid) fitBox(st.grid, st.area, 1.3); }
  /** Nine items for a board: unused ones first, repeats only when the set is small. */
  function boardItems() {
    let fresh = shuffle(c.pool.filter(it => !st.used.has(it)));
    if (fresh.length < 9) { st.used.clear(); fresh = fresh.concat(shuffle(c.pool.filter(it => !fresh.includes(it)))); }
    while (fresh.length < 9) fresh = fresh.concat(shuffle(c.pool.slice()));
    const out = fresh.slice(0, 9); out.forEach(it => st.used.add(it)); return out;
  }
  function face(it) {
    if (c.g.show === 'letter') {
      const w = c.word(it), first = [...w].find(isLetterCh) || w[0], clue = clueText(it);
      return h('div', { class: 'nc-face lt' }, h('b', { class: 'nc-letter' }, first),
        clue ? h('span', { class: 'nc-clue' }, clue) : hasPic(it) ? pic(it, 'pfill nc-mini') : null);
    }
    return h('div', { class: 'nc-face' }, hasPic(it) ? pic(it, 'pfill') : h('span', { class: 'nc-clue' }, clueText(it) || c.word(it)));
  }
  function newBoard() {
    st.board = Array(9).fill(-1); st.sel = -1; st.over = false; st.n++;
    st.items = boardItems(); st.grid.innerHTML = '';
    st.cells = st.items.map((it, i) => {
      const b = h('button', { class: 'nc-cell', onclick: () => pick(i) }, face(it));
      st.grid.append(b); return b;
    });
    $('#g-progress').textContent = 'Board ' + st.n;
    turn(st.first); st.first = 1 - st.first;   // the other team starts the next board
    layout();
  }
  function turn(i) {
    T.setTurn(i); st.sel = -1; st.cells.forEach(b => b.classList.remove('sel'));
    st.msg.replaceChildren(h('span', { class: 'nc-who', style: '--tc:' + T.cols[i] }, MARK[i]), T.names[i] + ': pick a square!');
    st.set();
  }
  function pick(i) {
    if (st.over || st.board[i] !== -1) return;
    st.sel = i; c.sfx('select');
    st.cells.forEach((b, j) => b.classList.toggle('sel', j === i));
    st.msg.replaceChildren(h('span', { class: 'nc-who', style: '--tc:' + T.cols[T.turn] }, MARK[T.turn]), 'What is it?');
    st.set(gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function wrong() {
    if (st.sel < 0) return;
    c.sfx('pass'); c.record(st.items[st.sel], false);
    turn(1 - T.turn);
  }
  function right() {
    if (st.sel < 0) return;
    const i = st.sel, t = T.turn, it = st.items[i], b = st.cells[i];
    st.board[i] = t; c.record(it, true); c.say(it); c.sfx('stamp');
    b.classList.remove('sel'); b.classList.add('taken'); b.disabled = true; b.style.setProperty('--tc', T.cols[t]);
    b.append(h('span', { class: 'nc-mark' }, MARK[t]), h('span', { class: 'nc-word' }, c.word(it)));
    const line = LINES.find(l => l.every(k => st.board[k] === t));
    if (line) return win(t, line);
    if (st.board.every(v => v !== -1)) return draw();
    turn(1 - t);
  }
  function win(t, line) {
    st.over = true; line.forEach(k => st.cells[k].classList.add('line'));
    c.later(() => c.sfx('fanfare'), 250); T.add(t, 1);
    st.msg.replaceChildren(h('span', { class: 'nc-who', style: '--tc:' + T.cols[t] }, MARK[t]), T.names[t] + ' wins!');
    ends();
  }
  function draw() {
    st.over = true; c.sfx('done');
    st.msg.textContent = 'A draw!';
    ends();
  }
  function ends() {
    T.setTurn(-1); T.el.classList.remove('turns');
    st.set(gbtn('Finish', () => c.finish()), gbtn('New board', newBoard, true));
  }

  return {
    id: 'noughts', teamTricks: false, name: 'Noughts & Crosses', icon: '⭕', minItems: 3, noScore: true, noTimer: true, usable: hasVisual,
    blurb: 'Two teams. Pick a square, say the word, get your X or O. Three in a row wins!',
    options: [
      { key: 'show', label: 'Squares', choices: [['pic', 'Pictures'], ['letter', 'First letter + clue']], def: 'pic' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(2);
      st = { used: new Set(), n: 0, first: 0 };
      st.msg = h('div', { class: 'mm-msg nc-msg' });
      st.grid = h('div', { class: 'nc-grid' });
      st.area = h('div', { class: 'bc-area' }, st.grid);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
    },
    start() { newBoard(); },
    destroy() { c = null; st = null; T = null; }
  };
})());
