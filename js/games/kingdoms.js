'use strict';
/* ===================== KINGDOMS (Dec 2026) =====================
   Idea from Kahoot's Color Kingdoms (territory; mechanics only, own look and name).
   A board of picture squares. Teams take turns: tap a square, say its word. Right = the
   square turns your colour. You may also take another team's square, but only one that
   touches yours. Score = your biggest kingdom (squares joined side by side), so join up
   your squares and cut the other teams' kingdoms in two! */
Games.register((() => {
  let c = null, st = null, T = null;
  const SIZES = { s: [5, 4], m: [6, 4], l: [7, 5] };

  function layout() {
    if (!st) return;
    const a = st.area, cell = Math.min(a.clientWidth / st.C, (a.clientHeight - 4) / st.R);
    st.board.style.width = cell * st.C + 'px'; st.board.style.height = cell * st.R + 'px';
  }
  const at = (x, y) => (x >= 0 && y >= 0 && x < st.C && y < st.R) ? st.cells[y * st.C + x] : null;
  const nbrs = k => [at(k.x + 1, k.y), at(k.x - 1, k.y), at(k.x, k.y + 1), at(k.x, k.y - 1)].filter(Boolean);
  /** The biggest group of joined squares a team owns. */
  function kingdom(team) {
    const seen = new Set(); let best = 0, bestSet = [];
    st.cells.forEach(k => {
      if (k.owner !== team || seen.has(k)) return;
      const group = [], todo = [k]; seen.add(k);
      while (todo.length) { const q = todo.pop(); group.push(q); nbrs(q).forEach(n => { if (n.owner === team && !seen.has(n)) { seen.add(n); todo.push(n); } }); }
      if (group.length > best) { best = group.length; bestSet = group; }
    });
    return { size: best, cells: bestSet };
  }
  function rescore() {
    st.cells.forEach(k => k.el.classList.remove('crown'));
    T.names.forEach((_, i) => {
      const kd = kingdom(i), diff = kd.size - st.shown[i];
      if (diff) { T.add(i, diff, true); st.shown[i] = kd.size; }
      kd.cells.forEach(k => k.el.classList.add('crown'));
    });
  }
  const canTake = k => k.owner < 0 || (k.owner !== st.team && nbrs(k).some(n => n.owner === st.team));
  function markTakeable() { st.cells.forEach(k => k.el.classList.toggle('can', st.picking && canTake(k))); }

  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  function nextTurn() {
    if (!st) return;
    if (st.turn >= st.total) return gameOver();
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; T.setTurn(st.team);
    st.board.style.setProperty('--tc', T.cols[st.team]);
    st.picking = true; markTakeable();
    if (!st.cells.some(canTake)) { st.msg.replaceChildren(chip(st.team), 'No squares to take!'); return c.later(nextTurn, 1200); }
    st.msg.replaceChildren(chip(st.team), T.names[st.team] + ', choose a square!');
    st.set();
  }
  function tap(k) {
    if (!st.picking || !canTake(k)) return;
    st.picking = false; markTakeable(); st.k = k; c.sfx('select');
    k.el.classList.add('pick');
    st.card.replaceChildren(hasPic(k.it) ? pic(k.it, 'pfill bc-pic') : h('div', { class: 'bc-word solo' }, clueText(k.it) || c.word(k.it)));
    st.q.classList.add('on');
    st.msg.replaceChildren(chip(st.team), k.owner >= 0 ? 'Take it from ' + T.names[k.owner] + '!' : 'What is it?');
    st.set(gbtn('Word', () => { c.say(k.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(k.it))); }),
      gbtn('Wrong', () => judge(false)), gbtn('Right', () => judge(true), true));
  }
  function judge(ok) {
    const k = st.k; st.q.classList.remove('on'); st.set(); k.el.classList.remove('pick');
    c.record(k.it, ok);
    if (ok) {
      const stolen = k.owner >= 0;
      k.owner = st.team; k.el.style.setProperty('--oc', T.cols[st.team]); k.el.classList.add('own');
      k.el.classList.remove('flip'); void k.el.offsetWidth; k.el.classList.add('flip');
      c.say(k.it); c.sfx(stolen ? 'jackpot' : 'stamp');
      rescore();
      st.msg.replaceChildren(chip(st.team), stolen ? 'Taken!' : 'Yours!');
    } else { c.sfx('aww'); st.msg.replaceChildren(chip(st.team), 'Not this time!'); }
    c.later(nextTurn, 1200);
  }
  function gameOver() {
    T.setTurn(-1); st.picking = false; markTakeable();
    st.msg.textContent = 'The biggest kingdom wins!'; c.sfx('fanfare');
    c.later(() => c.finish(), 1600);
  }

  return {
    id: 'kingdoms', name: 'Kingdoms', icon: '🏰', minItems: 2, noScore: true, noTimer: true, usable: hasVisual, teamTricks: false,
    blurb: 'Tap a square and say the word to make it yours. Join your squares: the biggest kingdom wins!',
    options: [
      { key: 'size', label: 'Board', choices: [['s', '5 × 4'], ['m', '6 × 4'], ['l', '7 × 5']], def: 'm' },
      { key: 'turns', label: 'Turns', choices: [['5', '5 each'], ['8', '8 each'], ['12', '12 each']], def: '8' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      const [C, R] = SIZES[c.g.size] || SIZES.m;
      st = { turn: 0, C, R, shown: T.names.map(() => 0) };
      st.total = T.n * (+c.g.turns || 8);
      const pool = shuffle(c.pool.filter(hasVisual)), items = [];
      while (items.length < C * R) items.push(...shuffle(pool.slice()));
      st.board = h('div', { class: 'kg-board', style: 'grid-template-columns:repeat(' + C + ',1fr)' });
      st.cells = items.slice(0, C * R).map((it, i) => {
        const k = { x: i % C, y: Math.floor(i / C), it, owner: -1 };
        k.el = h('button', { class: 'kg-cell', onclick: () => tap(k) }, hasPic(it) ? pic(it, 'pfill') : h('span', null, c.word(it)));
        st.board.append(k.el); return k;
      });
      st.msg = h('div', { class: 'mm-msg' });
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.board, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
