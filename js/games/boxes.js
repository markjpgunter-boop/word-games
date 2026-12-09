'use strict';
/* ===================== BOXES (Dec 2026) =====================
   Dots and boxes for the older classes (the mode is in Baamboozle's list as "Boxes";
   built from the usual rules, own look). Teams take turns: say the word, then draw a line
   between two dots. Close a box = it's yours (+1, star boxes +2) and you draw again.
   The game ends when every line is drawn (or Finish). Strategy: don't draw the third
   side of a box! */
const BX_ART = { star: 'pics/boxes/star.webp' };
Games.register((() => {
  let c = null, st = null, T = null;
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); return e; };
  const SIZES = { s: [3, 3], m: [4, 3], l: [5, 4] };
  const G = 100, PAD = 24;

  function layout() {
    if (!st) return;
    const a = st.area, vw = st.C * G + PAD * 2, vh = st.R * G + PAD * 2;
    const w = Math.min(a.clientWidth, (a.clientHeight - 8) * vw / vh);
    st.svg.style.width = w + 'px'; st.svg.style.height = w * vh / vw + 'px';
  }
  function build() {
    const [C, R] = SIZES[c.g.size] || SIZES.m;
    st.C = C; st.R = R;
    st.svg = sv('svg', { viewBox: [0, 0, C * G + PAD * 2, R * G + PAD * 2].join(' '), class: 'bx-svg' });
    const gBox = sv('g', {}), gLine = sv('g', {}), gDot = sv('g', {});
    st.svg.append(gBox, gLine, gDot);
    st.boxes = [];
    const bonus = new Set(c.g.bonus === 'off' ? [] : shuffle([...Array(C * R).keys()]).slice(0, Math.max(1, Math.round(C * R / 5))));
    for (let r = 0; r < R; r++) for (let q = 0; q < C; q++) {
      const x = PAD + q * G, y = PAD + r * G, i = r * C + q;
      const rect = sv('rect', { x: x + 6, y: y + 6, width: G - 12, height: G - 12, rx: 8, class: 'bx-box' });
      gBox.append(rect);
      let star = null;
      if (bonus.has(i)) { star = sv('image', { href: BX_ART.star, x: x + 25, y: y + 25, width: 50, height: 50, class: 'bx-star' }); gBox.append(star); }
      st.boxes.push({ r, q, rect, star, bonus: bonus.has(i), owner: -1 });
    }
    st.lines = [];
    const edge = (x1, y1, x2, y2, key) => {
      const vis = sv('line', { x1, y1, x2, y2, class: 'bx-line' });
      const hit = sv('line', { x1, y1, x2, y2, class: 'bx-hit' });
      const L = { key, vis, hit, done: false };
      hit.addEventListener('click', () => tap(L));
      gLine.append(vis, hit); st.lines.push(L);
    };
    for (let r = 0; r <= R; r++) for (let q = 0; q < C; q++) edge(PAD + q * G, PAD + r * G, PAD + (q + 1) * G, PAD + r * G, 'h' + r + '_' + q);
    for (let r = 0; r < R; r++) for (let q = 0; q <= C; q++) edge(PAD + q * G, PAD + r * G, PAD + q * G, PAD + (r + 1) * G, 'v' + r + '_' + q);
    st.byKey = Object.fromEntries(st.lines.map(L => [L.key, L]));
    for (let r = 0; r <= R; r++) for (let q = 0; q <= C; q++) gDot.append(sv('circle', { cx: PAD + q * G, cy: PAD + r * G, r: 9, class: 'bx-dot' }));
  }
  const sides = b => ['h' + b.r + '_' + b.q, 'h' + (b.r + 1) + '_' + b.q, 'v' + b.r + '_' + b.q, 'v' + b.r + '_' + (b.q + 1)].map(k => st.byKey[k]);

  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  const drawn = () => st.lines.filter(L => L.done).length;
  function nextTurn(same) {
    if (!st) return;
    if (drawn() === st.lines.length) return gameOver();
    if (!same) { st.turnNo++; st.team = (st.turnNo - 1) % T.n; }
    T.setTurn(st.team);
    st.it = st.deck[st.q++ % st.deck.length];
    const show = c.g.show || 'pic';
    st.card.replaceChildren(...[
      show !== 'word' && hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : null,
      show !== 'pic' || !hasPic(st.it) ? h('div', { class: 'bc-word' + (show === 'word' || !hasPic(st.it) ? ' solo' : '') }, clueText(st.it) || c.word(st.it)) : null].filter(Boolean));
    st.q2.classList.add('on');
    st.msg.replaceChildren(chip(st.team), T.names[st.team]);
    st.set(gbtn('Finish', gameOver), gbtn('Word', () => { c.say(st.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); }),
      gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function wrong() {
    c.record(st.it, false); c.sfx('aww'); st.q2.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'No line this time!');
    c.later(() => nextTurn(), 1400);
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('correct'); st.q2.classList.remove('on');
    st.left = +c.g.lines || 1;
    canDraw();
  }
  function canDraw() {
    st.svg.classList.add('pick'); st.svg.style.setProperty('--tc', T.cols[st.team]);
    st.msg.replaceChildren(chip(st.team), st.left > 1 ? 'Draw ' + st.left + ' lines!' : 'Draw a line!');
    st.set(gbtn('Finish', gameOver));
  }
  function tap(L) {
    if (!st || L.done || !st.svg.classList.contains('pick')) return;
    L.done = true; L.vis.classList.add('on'); L.vis.style.stroke = T.cols[st.team];
    c.sfx('tile');
    c.progress(drawn(), st.lines.length);
    let got = 0, pts = 0;
    st.boxes.forEach(b => {
      if (b.owner >= 0 || !sides(b).every(s => s.done)) return;
      b.owner = st.team; got++; pts += b.bonus ? 2 : 1;
      b.rect.style.fill = T.cols[st.team]; b.rect.classList.add('own');
    });
    if (got) {
      T.add(st.team, pts); c.sfx(pts > got ? 'jackpot' : 'ding');
      if (drawn() === st.lines.length) { st.svg.classList.remove('pick'); return c.later(gameOver, 900); }
      st.msg.replaceChildren(chip(st.team), (got > 1 ? got + ' boxes!' : 'A box!') + ' +' + pts + ' Draw again!');
      return;
    }
    st.left--;
    if (st.left > 0 && drawn() < st.lines.length) { st.msg.replaceChildren(chip(st.team), 'One more line!'); return; }
    st.svg.classList.remove('pick'); st.set();
    c.later(() => nextTurn(), 600);
  }
  function gameOver() {
    if (!st || st.over) return;
    st.over = true; st.svg.classList.remove('pick'); st.q2.classList.remove('on'); st.set();
    T.setTurn(-1); st.msg.textContent = 'All done!'; c.sfx('fanfare');
    c.later(() => c.finish(), 1400);
  }

  return {
    id: 'dotboxes', name: 'Boxes', icon: '⬜', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual, teamTricks: false,
    blurb: 'Teams take turns. Say the word, then draw a line. Close a box to win it and draw again. Don\'t draw the third side!',
    options: [
      { key: 'size', label: 'Board', choices: [['s', 'Small (3 × 3)'], ['m', 'Medium (4 × 3)'], ['l', 'Large (5 × 4)']], def: 's' },
      { key: 'lines', label: 'Lines per right answer', choices: [['1', '1'], ['2', '2']], def: '1' },
      { key: 'bonus', label: 'Star boxes (+2)', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turnNo: 0, q: 0, team: 0, deck: shuffle(c.items.slice()) };
      st.msg = h('div', { class: 'mm-msg' });
      build();
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q2 = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area bx-area' }, st.svg, st.q2);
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
