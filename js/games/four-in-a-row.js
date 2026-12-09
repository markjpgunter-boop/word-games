'use strict';
/* ===================== FOUR IN A ROW (Dec 2026) =====================
   Two teams. The team whose turn it is shouts a column; the teacher taps it.
   A picture comes up and the team says the word: Right = their counter drops into
   that column, Wrong = the turn passes. Four in a row (across, up or diagonal) wins
   the board and a point. Idea from Baamboozle's Four in a Row (usual game rules). */
Games.register((() => {
  let c = null, st = null, T = null;
  const COLS = 7, ROWS = 6;

  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth * 0.95, a.clientHeight * COLS / (ROWS + 0.9));
    st.board.style.width = w + 'px'; st.board.style.height = w * ROWS / COLS + 'px';
    st.board.style.setProperty('--cell', w / COLS + 'px');
  }
  function newBoard() {
    st.grid = Array.from({ length: COLS }, () => []); st.over = false; st.n++;
    st.board.querySelectorAll('.fr-disc').forEach(d => d.remove());
    $('#g-progress').textContent = 'Board ' + st.n;
    turn(st.first); st.first = 1 - st.first;
  }
  function turn(i) {
    T.setTurn(i); st.col = -1; st.busy = false;
    st.board.classList.add('pick'); st.board.style.setProperty('--tc', T.cols[i]);
    st.msg.replaceChildren(h('span', { class: 'fr-who', style: '--tc:' + T.cols[i] }), T.names[i] + ': pick a column!');
    st.set();
  }
  function pick(col) {
    if (st.over || st.busy || st.grid[col].length >= ROWS) return;
    st.busy = true; st.col = col; c.sfx('select');
    st.board.classList.remove('pick');
    st.cols.forEach((b, k) => b.classList.toggle('sel', k === col));
    st.it = st.deck[st.qi++ % st.deck.length];
    st.card.replaceChildren(hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : h('div', { class: 'bc-word solo' }, clueText(st.it) || c.word(st.it)));
    st.q.classList.add('on');
    st.msg.replaceChildren(h('span', { class: 'fr-who', style: '--tc:' + T.cols[T.turn] }), 'What is it?');
    st.set(gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function wrong() {
    c.sfx('aww'); c.record(st.it, false);
    st.q.classList.remove('on'); st.cols.forEach(b => b.classList.remove('sel'));
    c.later(() => turn(1 - T.turn), 600);
  }
  function right() {
    const t = T.turn, col = st.col, row = st.grid[col].length;
    c.record(st.it, true); c.say(st.it); c.sfx('correct');
    st.q.classList.remove('on'); st.cols.forEach(b => b.classList.remove('sel')); st.set();
    st.grid[col].push(t);
    const d = h('div', { class: 'fr-disc', style: '--tc:' + T.cols[t] + ';left:calc(var(--cell) * ' + col + ');--row:' + (ROWS - 1 - row) });
    d.dataset.c = col; d.dataset.r = row;
    st.board.append(d); void d.offsetWidth; d.classList.add('in');
    c.later(() => c.sfx('drop'), 420);
    const line = winLine(col, row, t);
    c.later(() => {
      if (line) return win(t, line);
      if (st.grid.every(cl => cl.length >= ROWS)) return draw();
      turn(1 - t);
    }, 700);
  }
  function at(col, row) { return col >= 0 && col < COLS && row >= 0 && row < ROWS ? st.grid[col][row] : undefined; }
  function winLine(col, row, t) {
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const cells = [[col, row]];
      for (const s of [1, -1]) for (let k = 1; at(col + dx * k * s, row + dy * k * s) === t; k++) cells.push([col + dx * k * s, row + dy * k * s]);
      if (cells.length >= 4) return cells;
    }
    return null;
  }
  function win(t, line) {
    st.over = true; T.add(t, 1); c.sfx('fanfare');
    const discs = [...st.board.querySelectorAll('.fr-disc')];
    discs.forEach(d => { if (line.some(([x, y]) => x === +d.dataset.c && y === +d.dataset.r)) d.classList.add('line'); });
    st.msg.replaceChildren(h('span', { class: 'fr-who', style: '--tc:' + T.cols[t] }), T.names[t] + ' wins!');
    ends();
  }
  function draw() { st.over = true; c.sfx('done'); st.msg.textContent = 'A draw!'; ends(); }
  function ends() {
    T.setTurn(-1); T.el.classList.remove('turns'); st.board.classList.remove('pick');
    st.set(gbtn('Finish', () => c.finish()), gbtn('New board', newBoard, true));
  }

  return {
    id: 'fourrow', teamTricks: false, name: 'Four in a row', icon: '🔴', minItems: 3, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Two teams. Pick a column, say the word, drop your counter. Four in a row wins!',
    init(ctx) {
      c = ctx; T = c.teams(2);
      st = { n: 0, first: 0, qi: 0, deck: shuffle(c.items.slice()) };
      st.msg = h('div', { class: 'mm-msg fr-msg' });
      st.cols = Array.from({ length: COLS }, (_, k) => h('button', { class: 'fr-col', style: 'left:calc(var(--cell) * ' + k + ')', onclick: () => pick(k) }));
      st.board = h('div', { class: 'fr-board' }, st.cols, h('div', { class: 'fr-front' }));
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.board, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); newBoard(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
