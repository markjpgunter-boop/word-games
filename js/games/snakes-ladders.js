'use strict';
/* ===================== SNAKES AND LADDERS (Dec 2026) =====================
   With Baamboozle's December 2026 twist (mechanics only; own look): a team that
   reaches the end scores a point and goes back to the start, and the whole board
   SHAKES and the snakes and ladders move to new places. Star squares hold power-ups
   (Roll again, Jump 3, Snake shield); when the last one is taken they all come back.
   Turn: tap the die → a picture → the team says the word → Right = roll and move,
   Wrong = stay. Game length = turns per team; most points (finishes) wins. */
/* Gemini animal tokens (9 Dec 2026), one per team, standing on a disc in the team colour */
const SL_TOKENS = ['pics/snakes/lion.webp', 'pics/snakes/frog.webp', 'pics/snakes/monkey.webp', 'pics/snakes/pig.webp'];
Games.register((() => {
  let c = null, st = null, T = null;
  const COLS = 6;
  const POWERS = [{ k: 'again', name: 'Roll again!' }, { k: 'jump', name: 'Jump 3!' }, { k: 'shield', name: 'Snake shield!' }];
  const SNAKE_COLS = ['#3fae49', '#8b3fe0', '#e8862b', '#e23d4f'];

  /* ----- board geometry: square n (1-based) → column/row (row 0 = bottom), zig-zag ----- */
  const cell = n => { const r = Math.floor((n - 1) / COLS), k = (n - 1) % COLS; return { r, col: r % 2 ? COLS - 1 - k : k }; };
  const centre = n => { const p = cell(n); return { x: p.col + 0.5, y: st.rows - p.r - 0.5 }; };   // board units (1 = a square), y down
  function makeLayout() {
    const N = st.N, used = new Set([1, N]), links = {}, out = [];
    const free = n => !used.has(n);
    const tryAdd = (kind) => {
      for (let t = 0; t < 200; t++) {
        const a = 2 + Math.floor(Math.random() * (N - 2)), b = 2 + Math.floor(Math.random() * (N - 2));
        const from = kind === 'ladder' ? Math.min(a, b) : Math.max(a, b), to = kind === 'ladder' ? Math.max(a, b) : Math.min(a, b);
        if (!free(from) || !free(to) || cell(from).r === cell(to).r) continue;
        if (Math.abs(cell(from).r - cell(to).r) > 3) continue;
        if (Math.abs(cell(from).col - cell(to).col) > (kind === 'ladder' ? 2 : 3)) continue;
        used.add(from); used.add(to); links[from] = to; out.push({ kind, from, to }); return;
      }
    };
    const n = st.rows <= 4 ? 3 : 4;
    for (let i = 0; i < n; i++) { tryAdd('ladder'); tryAdd('snake'); }
    const stars = shuffle(Array.from({ length: N - 2 }, (_, i) => i + 2).filter(free)).slice(0, 3);
    return { links, list: out, stars: new Set(stars) };
  }
  /* ----- drawing ----- */
  function drawBoard() {
    const R = st.rows, N = st.N;
    st.grid.innerHTML = ''; st.grid.style.gridTemplateRows = 'repeat(' + R + ',1fr)';
    for (let r = R - 1; r >= 0; r--) for (let k = 0; k < COLS; k++) {
      const n = r * COLS + (r % 2 ? COLS - 1 - k : k) + 1;
      const sq = h('div', { class: 'sl-sq' + ((r + k) % 2 ? ' alt' : '') + (n === N ? ' end' : '') + (n === 1 ? ' start' : '') }, h('span', null, n === N ? '' : String(n)));
      if (st.lay.stars.has(n)) sq.append(h('i', { class: 'sl-star' }));
      st.grid.append(sq);
    }
    drawLinks();
  }
  function svgEl(tag, attrs) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
  function drawLinks() {
    const svg = st.svg; svg.innerHTML = ''; svg.setAttribute('viewBox', '0 0 ' + COLS + ' ' + st.rows);
    let si = 0;
    st.lay.list.forEach(l => {
      const a = centre(l.from), b = centre(l.to);
      if (l.kind === 'ladder') {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), nx = -dy / len * 0.17, ny = dx / len * 0.17;
        const g = svgEl('g', { class: 'sl-ladder' });
        [[1], [-1]].forEach(([s]) => g.append(svgEl('line', { x1: a.x + nx * s, y1: a.y + ny * s, x2: b.x + nx * s, y2: b.y + ny * s })));
        const rungs = Math.max(2, Math.round(len * 3));
        for (let i = 1; i < rungs; i++) { const t = i / rungs, x = a.x + dx * t, y = a.y + dy * t; g.append(svgEl('line', { class: 'rung', x1: x + nx, y1: y + ny, x2: x - nx, y2: y - ny })); }
        svg.append(g);
      } else {
        const col = SNAKE_COLS[si++ % SNAKE_COLS.length], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), px = -dy / len, py = dx / len;
        const waves = Math.max(2, Math.round(len * 1.4)), pts = [];
        for (let i = 0; i <= 24; i++) { const t = i / 24, w = Math.sin(t * Math.PI * waves) * 0.22 * (1 - t * 0.5); pts.push((a.x + dx * t + px * w).toFixed(3) + ',' + (a.y + dy * t + py * w).toFixed(3)); }
        const g = svgEl('g', { class: 'sl-snake' });
        g.append(svgEl('polyline', { class: 'out', points: pts.join(' ') }), svgEl('polyline', { class: 'body', points: pts.join(' '), stroke: col }));
        g.append(svgEl('circle', { class: 'head', cx: a.x, cy: a.y, r: 0.2, fill: col }));
        g.append(svgEl('circle', { class: 'eye', cx: a.x - 0.07, cy: a.y - 0.05, r: 0.05 }), svgEl('circle', { class: 'eye', cx: a.x + 0.07, cy: a.y - 0.05, r: 0.05 }));
        g.append(svgEl('circle', { class: 'pupil', cx: a.x - 0.065, cy: a.y - 0.045, r: 0.022 }), svgEl('circle', { class: 'pupil', cx: a.x + 0.075, cy: a.y - 0.045, r: 0.022 }));
        svg.append(g);
      }
    });
  }
  function placeTokens(anim) {
    const byPos = {};
    st.pos.forEach((p, i) => (byPos[p] = byPos[p] || []).push(i));
    st.tokens.forEach((tk, i) => {
      const p = st.pos[i], group = byPos[p], j = group.indexOf(i), m = group.length, c0 = centre(p);
      const off = m > 1 ? [(j % 2 - 0.5) * 0.36, (Math.floor(j / 2) - (m > 2 ? 0.5 : 0)) * 0.34] : [0, 0];
      tk.style.transition = anim === false ? 'none' : '';
      tk.style.left = ((c0.x + off[0]) / COLS * 100) + '%'; tk.style.top = ((c0.y + off[1]) / st.rows * 100) + '%';
      tk.classList.toggle('turn', i === st.team);
    });
  }
  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth * 0.66, a.clientHeight * COLS / st.rows);
    st.board.style.width = w + 'px'; st.board.style.height = w * st.rows / COLS + 'px';
    st.board.style.setProperty('--sq', w / COLS + 'px');
    st.die.style.width = st.die.style.height = Math.min(w / COLS * 1.5, a.clientWidth * 0.14) + 'px';
  }
  /* ----- die ----- */
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function face(n) { st.pips.replaceChildren(...Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[n].includes(i) ? 'on' : '' }))); }
  function rollDie(done) {
    let k = 0; const n = 1 + Math.floor(Math.random() * 6);
    st.die.classList.add('rolling');
    const spin = () => {
      if (!st) return;
      if (k++ < 9) { face(1 + Math.floor(Math.random() * 6)); c.sfx('wtick'); return c.later(spin, 70 + k * 12); }
      face(n); st.die.classList.remove('rolling'); c.sfx('reelstop'); c.later(() => done(n), 450);
    };
    spin();
  }
  /* ----- turns ----- */
  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  function nextTurn() {
    if (st.turn >= st.total) { T.setTurn(-1); st.msg.textContent = 'Game over!'; return c.later(() => c.finish(), 1300); }
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; T.setTurn(st.team); placeTokens();
    st.die.style.setProperty('--tc', T.cols[st.team]); st.die.classList.add('ready');
    st.msg.replaceChildren(chip(st.team), T.names[st.team] + ': tap the die!');
    st.set();
  }
  function tapDie() {
    if (!st.die.classList.contains('ready')) return;
    st.die.classList.remove('ready'); c.sfx('select');
    st.it = st.deck[st.qi++ % st.deck.length];
    st.card.replaceChildren(hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : h('div', { class: 'bc-word solo' }, clueText(st.it) || c.word(st.it)));
    st.q.classList.add('on');
    st.msg.replaceChildren(chip(st.team), 'What is it?');
    st.set(gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function wrong() {
    c.record(st.it, false); c.sfx('aww'); st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'Stay there!');
    c.later(nextTurn, 1300);
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('correct'); st.q.classList.remove('on'); st.set();
    c.later(() => rollDie(n => move(n)), 450);
  }
  /** Walk n squares one at a time, then ladders/snakes/stars/finish. */
  function move(n) {
    const t = st.team;
    st.msg.replaceChildren(chip(t), String(n) + '!');
    const step = () => {
      if (!st) return;
      if (n <= 0 || st.pos[t] >= st.N) return landed();
      st.pos[t]++; n--; placeTokens(); c.sfx('place');
      c.later(step, 300);
    };
    c.later(step, 200);
  }
  function landed() {
    const t = st.team, p = st.pos[t];
    if (p >= st.N) return finished();
    const to = st.lay.links[p];
    if (to) {
      if (to > p) { st.msg.replaceChildren(chip(t), 'Up the ladder!'); c.sfx('magic'); }
      else if (st.shield[t]) { st.shield[t] = false; st.msg.replaceChildren(chip(t), 'Snake shield!'); c.sfx('ding'); return c.later(nextTurn, 1500); }
      else { st.msg.replaceChildren(chip(t), 'Oh no, a snake!'); c.sfx('swish'); }
      return c.later(() => { st.pos[t] = to; placeTokens(); c.later(() => to > p ? landed() : c.later(nextTurn, 900), 700); }, 600);
    }
    if (st.lay.stars.has(p)) return star(p);
    c.later(nextTurn, 1000);
  }
  function star(p) {
    const t = st.team;
    st.lay.stars.delete(p);
    const sq = st.grid.querySelectorAll('.sl-star'); sq.forEach(s => { if (s.parentNode === squareEl(p)) s.remove(); });
    if (!st.lay.stars.size) c.later(respawnStars, 1600);
    const pw = POWERS[Math.floor(Math.random() * POWERS.length)];
    st.msg.replaceChildren(chip(t), pw.name); c.sfx('jackpot');
    if (pw.k === 'again') return c.later(() => rollDie(n => move(n)), 1100);
    if (pw.k === 'jump') return c.later(() => move(3), 900);
    st.shield[t] = true; st.tokens[t].classList.add('shield');
    c.later(nextTurn, 1500);
  }
  function squareEl(n) {
    const p = cell(n), idx = (st.rows - 1 - p.r) * COLS + p.col;
    return st.grid.children[idx];
  }
  function respawnStars() {
    if (!st) return;
    const busy = new Set([1, st.N, ...Object.keys(st.lay.links).map(Number), ...Object.values(st.lay.links), ...st.pos]);
    st.lay.stars = new Set(shuffle(Array.from({ length: st.N - 2 }, (_, i) => i + 2).filter(n => !busy.has(n))).slice(0, 3));
    st.lay.stars.forEach(n => squareEl(n).append(h('i', { class: 'sl-star new' })));
    c.sfx('magic');
  }
  function finished() {
    const t = st.team;
    T.add(t, 1); c.sfx('fanfare');
    st.msg.replaceChildren(chip(t), T.names[t] + ' made it! +1');
    c.later(() => {   // back to the start, the board shakes and everything moves
      st.pos[t] = 1; placeTokens();
      st.board.classList.add('shake'); c.sfx('boing');
      c.later(() => { st.lay = makeLayout(); st.shield = st.shield.map(() => false); st.tokens.forEach(tk => tk.classList.remove('shield')); drawBoard(); }, 450);
      c.later(() => { st.board.classList.remove('shake'); st.msg.replaceChildren(chip(t), 'New board!'); c.later(nextTurn, 1300); }, 1000);
    }, 1600);
  }

  return {
    id: 'snakes', name: 'Snakes and ladders', icon: '🐍', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Say the word, roll the die. Reach the end for a point, then the board shakes and everything moves!',
    options: [
      { key: 'turns', label: 'Turns', choices: [['6', '6 each'], ['10', '10 each'], ['15', '15 each']], def: '10' },
      { key: 'size', label: 'Board', choices: [['4', 'Small (24)'], ['5', 'Medium (30)'], ['6', 'Big (36)']], def: '4' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, qi: 0, deck: shuffle(c.items.slice()), rows: clamp(+c.g.size || 4, 4, 6) };
      st.N = st.rows * COLS; st.total = T.n * (+c.g.turns || 10);
      st.pos = Array(T.n).fill(1); st.shield = Array(T.n).fill(false);
      st.msg = h('div', { class: 'mm-msg sl-msg' });
      st.grid = h('div', { class: 'sl-grid' });
      st.svg = svgEl('svg', { class: 'sl-svg', preserveAspectRatio: 'none' });
      st.tokens = T.cols.map((col, i) => h('div', { class: 'sl-tok', style: '--tc:' + col }, h('img', { src: SL_TOKENS[i % SL_TOKENS.length], alt: '', draggable: 'false' })));
      st.board = h('div', { class: 'sl-board' }, st.grid, st.svg, st.tokens);
      st.pips = h('div', { class: 'sl-pips' });
      st.die = h('button', { class: 'sl-die', 'aria-label': 'Roll', onclick: tapDie }, st.pips);
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area sl-area' }, st.board, st.die, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { st.lay = makeLayout(); drawBoard(); layout(); face(6); placeTokens(false); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
