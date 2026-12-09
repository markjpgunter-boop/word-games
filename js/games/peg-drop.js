'use strict';
/* ===================== PEG DROP (Dec 2026) =====================
   Idea from Baamboozle's Plink-oh! (mechanics only; own look, sounds and name).
   Teams take turns. A picture comes up and the team says the word; the teacher taps
   Right or Wrong. Right: the class shouts a number, the teacher taps it, and the
   team's ball drops from there down a board of pegs. Every peg it touches pops and
   scores 1 (gold pegs 5), then it lands in a bucket (10–50). The buckets move every
   turn and get bigger in later rounds. Some turns offer a power-up first
   (two balls, big ball, gold rush). Most points after everyone's turns wins.
   Physics: own simple circle-vs-peg code in board units (BW × BH), drawn on a canvas. */
/* Winter look (9 Dec 2026): Gemini night-sky background, snowball pegs, gold baubles, present buckets */
const PD_ART = { winter: 'pics/peg-drop/winter.webp' };
Games.register((() => {
  let c = null, st = null, T = null;
  const BW = 100, BH = 132, ZONES = 7, BUCKET_H = 16, ROWS = 8, PEG_R = 1.35, BALL_R = 2.7, G = 95;
  const POWERS = [
    { k: 'two', name: 'Two balls', icon: 'two' },
    { k: 'big', name: 'Big ball', icon: 'big' },
    { k: 'gold', name: 'Gold rush', icon: 'gold' }
  ];

  /* ----- board ----- */
  function newBoard(round) {
    const pegs = [], top = 22, bottom = BH - BUCKET_H - 9, gap = (bottom - top) / (ROWS - 1);
    for (let r = 0; r < ROWS; r++) {
      const odd = r % 2, n = odd ? 7 : 8, sx = BW / 8;
      for (let i = 0; i < n; i++) {
        const x = (odd ? sx : sx / 2) + i * sx + (Math.random() - 0.5) * 1.2;
        pegs.push({ x, y: top + r * gap, gold: false, hit: false, pop: 0 });
      }
    }
    const golds = round >= 3 ? 2 : 1;
    shuffle(pegs.slice(8)).slice(0, golds).forEach(p => { p.gold = true; });
    const nb = round <= 1 ? 3 : round === 2 ? 4 : 5;
    const vals = shuffle([10, 20, 30, 40, 50].slice(0, nb));
    st.board = { pegs, buckets: vals.map((v, i) => ({ v, x0: i * BW / nb, x1: (i + 1) * BW / nb, lit: 0 })) };
    st.balls = []; st.turnPts = 0; st.flyers = [];
    draw();
  }
  /* ----- layout + drawing ----- */
  function layout() {
    if (!st) return;
    const a = st.area, zh = 0.085;   // zone row height as a share of the board height
    const hgt = Math.max(60, Math.min(a.clientHeight, a.clientWidth * 0.9 * BH / BW / (1 - zh)));
    const boardH = hgt * (1 - zh), w = boardH / BH * BW;
    st.wrap.style.width = w + 'px'; st.wrap.style.height = hgt + 'px';
    st.zones.style.height = hgt * zh + 'px';
    const dpr = window.devicePixelRatio || 1;
    st.cv.style.width = w + 'px'; st.cv.style.height = boardH + 'px';
    const cw = Math.round(w * dpr), ch = Math.round(boardH * dpr);
    if (st.cv.width !== cw || st.cv.height !== ch) { st.cv.width = cw; st.cv.height = ch; }
    st.k = st.cv.width / BW;
    draw();
  }
  function draw() {
    if (!st || !st.board || !st.k) return;
    const x = st.ctx2, k = st.k, b = st.board;
    x.setTransform(k, 0, 0, k, 0, 0);
    const win = st.winter;
    x.fillStyle = '#24407a'; x.fillRect(0, 0, BW, BH);
    if (win && st.bg && st.bg.complete && st.bg.naturalWidth) {
      const ir = st.bg.naturalWidth / st.bg.naturalHeight, br = BW / BH;
      const sw = ir > br ? st.bg.naturalHeight * br : st.bg.naturalWidth, sh = ir > br ? st.bg.naturalHeight : st.bg.naturalWidth / br;
      x.drawImage(st.bg, (st.bg.naturalWidth - sw) / 2, (st.bg.naturalHeight - sh) / 2, sw, sh, 0, 0, BW, BH);
    }
    // buckets
    b.buckets.forEach((bk, i) => {
      x.fillStyle = bk.lit > 0 ? '#ffd23f' : BRIGHT[[0, 4, 1, 3, 2][i]];
      x.fillRect(bk.x0 + 0.5, BH - BUCKET_H, bk.x1 - bk.x0 - 1, BUCKET_H);
      if (win) {   // a present: ribbon down the middle and a bow on top
        const mx = (bk.x0 + bk.x1) / 2;
        x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(bk.x0 + 0.5, BH - BUCKET_H + 2.2, bk.x1 - bk.x0 - 1, 1.8);
        x.beginPath(); x.ellipse(mx - 2, BH - BUCKET_H - 0.6, 2, 1.2, 0, 0, Math.PI * 2); x.ellipse(mx + 2, BH - BUCKET_H - 0.6, 2, 1.2, 0, 0, Math.PI * 2); x.fill();
      }
      x.fillStyle = '#1b2a4e'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '7px "Lilita One", sans-serif';
      x.fillText(String(bk.v), (bk.x0 + bk.x1) / 2, BH - BUCKET_H / 2 + (win ? 2 : 0.5));
    });
    x.fillStyle = '#ffffff';
    b.buckets.slice(1).forEach(bk => x.fillRect(bk.x0 - 0.6, BH - BUCKET_H - 4, 1.2, BUCKET_H + 4));
    // pegs
    b.pegs.forEach(p => {
      if (p.hit && p.pop <= 0) return;
      const r = p.hit ? PEG_R * (1 + (0.25 - p.pop) * 6) : PEG_R * (p.gold ? 1.35 : 1);
      x.globalAlpha = p.hit ? Math.max(0, p.pop / 0.25) : 1;
      x.fillStyle = p.gold ? '#ffd23f' : win ? '#ffffff' : '#dfe8ff';
      x.beginPath(); x.arc(p.x, p.y, r, 0, Math.PI * 2); x.fill();
      if (win) {
        x.strokeStyle = p.gold ? '#b8860b' : '#9cc3e6'; x.lineWidth = 0.35; x.stroke();
        if (p.gold) { x.fillStyle = '#b8860b'; x.fillRect(p.x - 0.5, p.y - r - 0.7, 1, 0.8); }   // a bauble's cap
      }
      x.globalAlpha = 1;
    });
    // balls
    st.balls.forEach(bl => {
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(bl.x, bl.y, bl.r + 0.6, 0, Math.PI * 2); x.fill();
      x.fillStyle = bl.col; x.beginPath(); x.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2); x.fill();
    });
    // little "+1" numbers that float up from popped pegs
    x.font = '5px "Lilita One", sans-serif';
    st.flyers.forEach(f => { x.globalAlpha = Math.max(0, f.t); x.fillStyle = f.gold ? '#ffd23f' : '#ffffff'; x.fillText('+' + f.n, f.x, f.y); });
    x.globalAlpha = 1;
    // running total for this turn
    if (st.balls.length) {
      x.font = '11px "Lilita One", sans-serif'; x.fillStyle = '#ffffff';
      x.fillText('+' + st.turnPts, BW / 2, 10);
    }
  }
  /* ----- physics ----- */
  function step(dt) {
    if (!st || !st.dropping) return;
    const sub = 6, h1 = dt / sub, b = st.board;
    for (let s = 0; s < sub; s++) {
      st.balls.forEach(bl => {
        if (bl.done) return;
        bl.t += h1; bl.vy += G * h1;
        const sp = Math.hypot(bl.vx, bl.vy); if (sp > 120) { bl.vx *= 120 / sp; bl.vy *= 120 / sp; }
        bl.x += bl.vx * h1; bl.y += bl.vy * h1;
        if (bl.x < bl.r) { bl.x = bl.r; bl.vx = Math.abs(bl.vx) * 0.5; }
        if (bl.x > BW - bl.r) { bl.x = BW - bl.r; bl.vx = -Math.abs(bl.vx) * 0.5; }
        b.pegs.forEach(p => {
          if (p.hit && p.pop <= 0.18) return;   // a popped peg stops pushing a moment after it is hit
          const dx = bl.x - p.x, dy = bl.y - p.y, d = Math.hypot(dx, dy), min = bl.r + PEG_R;
          if (d >= min || d === 0) return;
          const nx = dx / d, ny = dy / d; bl.x = p.x + nx * min; bl.y = p.y + ny * min;
          const vn = bl.vx * nx + bl.vy * ny;
          if (vn < 0) { bl.vx -= 1.5 * vn * nx; bl.vy -= 1.5 * vn * ny; bl.vx += (Math.random() - 0.5) * 14; }
          if (!p.hit) {
            p.hit = true; p.pop = 0.25;
            const n = (p.gold ? 5 : 1) * (st.power === 'gold' ? 2 : 1);
            st.turnPts += n; st.flyers.push({ x: p.x, y: p.y - 2, n, t: 1, gold: p.gold });
            c.sfx(p.gold ? 'magic' : 'drop');
          }
        });
        // bucket walls (thin posts between buckets)
        b.buckets.slice(1).forEach(bk => {
          const top = BH - BUCKET_H - 4;
          if (bl.y < top - bl.r) return;
          const py = Math.max(bl.y, top), dx = bl.x - bk.x0, dy = bl.y - py, d = Math.hypot(dx, dy), min = bl.r + 0.6;
          if (d >= min || d === 0) return;
          const nx = dx / d, ny = dy / d; bl.x = bk.x0 + nx * min; bl.y = py + ny * min;
          const vn = bl.vx * nx + bl.vy * ny; if (vn < 0) { bl.vx -= 1.4 * vn * nx; bl.vy -= 1.4 * vn * ny; }
        });
        // stuck on a peg? give it a little push
        if (Math.hypot(bl.vx, bl.vy) < 6) { bl.still += h1; if (bl.still > 0.5) { bl.vx = (Math.random() < 0.5 ? -1 : 1) * 25; bl.still = 0; } } else bl.still = 0;
        if (bl.y > BH - bl.r - 1 || bl.t > 14) land(bl);
      });
    }
    b.pegs.forEach(p => { if (p.hit && p.pop > 0) p.pop -= dt; });
    st.flyers.forEach(f => { f.t -= dt * 1.2; f.y -= dt * 9; }); st.flyers = st.flyers.filter(f => f.t > 0);
    b.buckets.forEach(bk => { if (bk.lit > 0) bk.lit -= dt; });
    draw();
    if (st.balls.every(bl => bl.done) && !st.flyers.length) turnDone();
  }
  function land(bl) {
    bl.done = true; bl.y = BH - bl.r - 1;
    const bk = st.board.buckets.find(k => bl.x >= k.x0 && bl.x < k.x1) || st.board.buckets[st.board.buckets.length - 1];
    bk.lit = 1.2; st.turnPts += bk.v; bl.bucket = bk.v;
    st.flyers.push({ x: (bk.x0 + bk.x1) / 2, y: BH - BUCKET_H - 5, n: bk.v, t: 1.3, gold: true });
    c.sfx(bk.v >= 40 ? 'jackpot' : 'ding');
  }
  /* ----- turns ----- */
  const chip = i => h('span', { class: 'pd-who', style: '--tc:' + T.cols[i] });
  function nextTurn() {
    if (st.turn >= st.total) return over();
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; st.round = Math.floor((st.turn - 1) / T.n) + 1;
    T.setTurn(st.team); st.power = null;
    newBoard(st.round);
    st.it = st.deck[(st.turn - 1) % st.deck.length];
    const word = c.word(st.it), show = c.g.show || 'pic', p = hasPic(st.it);
    st.card.replaceChildren(show === 'word' || !p ? h('div', { class: 'bc-word solo' }, word) : pic(st.it, 'pfill bc-pic'));
    if (show === 'both' && p) st.card.append(h('div', { class: 'bc-word' }, word));
    st.wordShown = show === 'word' || show === 'both' || !p;
    st.q.classList.add('on');
    st.msg.replaceChildren(chip(st.team), T.names[st.team]);
    st.set(!st.wordShown && h('button', { class: 'g-btn pd-show', onclick: showWord }, 'Word'), gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function showWord() {
    if (st.wordShown) return; st.wordShown = true;
    st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); c.say(st.it);
    const b = st.btns.querySelector('.pd-show'); if (b) b.remove();
  }
  function wrong() {
    c.record(st.it, false); c.sfx('aww');
    st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'Oops!');
    c.later(nextTurn, 1300);
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('correct');
    st.q.classList.remove('on'); st.set();
    const mine = Math.floor((st.turn - 1) / T.n);   // this team's turn number (0 = first)
    if (c.g.power !== 'off' && mine % 2 === 1) return offerPower();
    pickZone();
  }
  function offerPower() {
    st.msg.replaceChildren(chip(st.team), 'Power-up!'); c.sfx('magic');
    st.set(...shuffle(POWERS.slice()).map(pw => h('button', { class: 'g-btn pd-pw', onclick: () => { st.power = pw.k; c.sfx('select'); pickZone(); } },
      h('span', { class: 'pd-ic ' + pw.icon, style: '--tc:' + T.cols[st.team] }), pw.name)),
    h('button', { class: 'g-btn', onclick: () => pickZone() }, 'No thanks'));
  }
  function pickZone() {
    st.msg.replaceChildren(chip(st.team), 'Pick a number!');
    st.set(); st.zones.classList.add('on');
  }
  function drop(z) {
    if (!st.zones.classList.contains('on')) return;
    st.zones.classList.remove('on'); c.sfx('swish');
    const x0 = (z + 0.5) * BW / ZONES, col = T.cols[st.team], r = BALL_R * (st.power === 'big' ? 1.6 : 1);
    const ball = (x, delay) => ({ x: x + (Math.random() - 0.5) * 0.6, y: 5 - delay, vx: 0, vy: 0, r, col, t: 0, still: 0, done: false });
    st.balls = [ball(x0, 0)];
    if (st.power === 'two') st.balls.push(ball(clamp(x0 + (z < ZONES - 1 ? 1 : -1) * BW / ZONES, 4, BW - 4), 12));
    st.msg.replaceChildren(chip(st.team), T.names[st.team]);
    st.dropping = true;
  }
  function turnDone() {
    st.dropping = false;
    const pts = st.turnPts, dbl = T.mult > 1;
    T.add(st.team, pts);
    st.msg.replaceChildren(chip(st.team), T.names[st.team] + '  +' + pts + (dbl ? ' ×2' : ''));
    c.sfx(pts >= 50 ? 'win' : 'done');
    c.later(nextTurn, 2200);
  }
  function over() {
    T.setTurn(-1); st.msg.textContent = 'Last ball!';
    c.later(() => c.finish(), 900);
  }

  return {
    id: 'pegdrop', name: 'Peg drop', icon: '🔵', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Teams take turns. Say the word, pick a number, drop your ball. Every peg it pops scores!',
    options: [
      { key: 'turns', label: 'Turns', choices: [['3', '3 each'], ['5', '5 each'], ['8', '8 each']], def: '5' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' },
      { key: 'power', label: 'Power-ups', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'look', label: 'Look', choices: [['classic', 'Classic'], ['winter', 'Winter']], def: 'classic' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, deck: shuffle(c.items.slice()), dropping: false, balls: [], flyers: [] };
      st.total = T.n * (+c.g.turns || 5);
      st.winter = c.g.look === 'winter';
      if (st.winter) { st.bg = new Image(); st.bg.onload = () => draw(); st.bg.src = PD_ART.winter; }
      st.msg = h('div', { class: 'mm-msg pd-msg' });
      st.cv = h('canvas', { class: 'pd-cv' }); st.ctx2 = st.cv.getContext('2d');
      st.zones = h('div', { class: 'pd-zones' }, Array.from({ length: ZONES }, (_, z) => h('button', { class: 'pd-z', onclick: () => drop(z) }, String(z + 1))));
      st.wrap = h('div', { class: 'pd-wrap' }, st.zones, st.cv);
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.wrap, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      // the button row changes height between steps, so watch the board's space itself
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
      c.loop(step);
    },
    start() {
      layout();
      if (document.fonts && document.fonts.load) document.fonts.load('10px "Lilita One"').then(() => draw()).catch(() => {});
      nextTurn();
    },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
