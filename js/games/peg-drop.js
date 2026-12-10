'use strict';
/* ===================== PEG DROP (Dec 2026) =====================
   Idea from Baamboozle's Plink-oh! (mechanics only; own look, sounds and name).
   Teams take turns. A picture comes up and the team says the word; the teacher taps Right or Wrong. Right: the class shouts a
   number, the teacher taps it, and the team's hamster drops from there. Every fruit it touches bursts and scores 1 (golden apples 5),
   then a monster eats it (10–50), burps and gives it back. The monsters change places every turn and there are more of them in later
   rounds. Some turns offer a power-up first (two balls, big ball, gold rush). Most points after everyone's turns wins.
   New look (10 Dec 2026): Hungry Monsters. The whole board shows while the class picks a number, then the camera follows the hamster
   down. Mushrooms bounce, wooden arms spin (no points), and each drop has one Nudge (left or right; can be turned off).
   Own circle physics in board units (BW × BH) on a canvas. Pictures pics/peg-drop/ (PD_ART) + hamsters (js/core/hamsters.js); sounds/pegdrop/. */
const PD_FRUIT = { cherry: ['#d3123a', '#ff6f86'], orange: ['#ff8a12', '#ffc163'], lemon: ['#ffdc2e', '#fff3a0'], apple: ['#62bd2b', '#b7ea7d'], blueberry: ['#3c57a8', '#8fa8ef'], plum: ['#7a2f86', '#c98ad6'] };
const PD_ART = (() => { const o = {}; ['jungle', 'gold', 'mushroom', 'splat'].concat(Object.keys(PD_FRUIT), [1, 2, 3, 4, 5].flatMap(n => ['open', 'chew', 'burp'].map(f => 'm' + n + '-' + f))).forEach(k => { o[k] = 'pics/peg-drop/' + k + '.webp'; }); return o; })();
const PegAudio = makeGameAudio('pegdrop', { drop: [12.84, 38.5654] });
Games.register((() => {
  let c = null, st = null, T = null;
  const BW = 160, BH = 190, TOP = -15, ZONES = 7, ROWS = 8, PEG_R = 4.2, BALL_R = 6.3, G = 95, VMAX = 102, pics = canvasPics(PD_ART), rnd = Math.random, clamp1 = (v, a, b) => Math.max(a, Math.min(b, v));
  /* picture size and middle of the round part, in peg radiuses: [width, height, x, y] */
  const DISC = { cherry: [2.104, 2.52, 1.052, 1.479], orange: [2.128, 2.388, 1.059, 1.339], lemon: [2.349, 2.433, 1.058, 1.365], apple: [2.277, 2.542, 1.205, 1.459], blueberry: [2.104, 2.17, 1.057, 1.123], plum: [2.259, 2.522, 1.13, 1.437], gold: [2.458, 2.536, 1.279, 1.455], mushroom: [2.103, 2.085, 1.051, 1.042] };
  const POWERS = [{ k: 'two', name: 'Two balls', icon: 'two' }, { k: 'big', name: 'Big ball', icon: 'big' }, { k: 'gold', name: 'Gold rush', icon: 'gold' }];
  const line = t => { if (O.sound) { PegAudio.mix('low'); ChunkVoice.say('narrator', t).then(() => { if (st) PegAudio.mix(st.mode === 'drop' ? 'full' : 'soft'); }); } };

  /* ----- board ----- */
  function newBoard(round) {
    const pegs = [], top = 20, bottom = BH - 56, gap = (bottom - top) / (ROWS - 1), kinds = Object.keys(PD_FRUIT), sx = BW / 8, mush = [], spins = [];
    for (let r = 0; r < ROWS; r++) for (let i = 0; i < (r % 2 ? 7 : 8); i++) pegs.push({ x: (r % 2 ? sx : sx / 2) + i * sx + (rnd() - .5) * 1.6, y: top + r * gap, row: r, i, k: kinds[(i + r * 2 + Math.floor(rnd() * 2)) % 6], gold: false, hit: false, pop: 0, ph: rnd() * 6 });
    // some fruit makes room for mushrooms (they bounce the ball) and spinning arms: never in the same row or next to a wall
    const rows = shuffle([1, 2, 3, 4, 5, 6]), take = r => { const L = pegs.filter(p => p.row === r && p.i > 0 && p.i < (r % 2 ? 6 : 7)), p = L[Math.floor(rnd() * L.length)]; pegs.splice(pegs.indexOf(p), 1); return p; };
    rows.slice(0, 3).forEach(r => { const p = take(r); mush.push({ x: p.x, y: p.y, r: 5.4, flash: 0 }); }); rows.slice(3, 5).forEach(r => { const p = take(r); spins.push({ x: p.x, y: p.y, len: 9.5, w: (rnd() < .5 ? -1 : 1) * 2.4, a: rnd() * 3 }); });
    shuffle(pegs.filter(p => p.row > 0)).slice(0, round >= 3 ? 2 : 1).forEach(p => { p.gold = true; });
    const nb = round <= 1 ? 3 : round === 2 ? 4 : 5, vals = shuffle([10, 20, 30, 40, 50].slice(0, nb)), looks = shuffle([1, 2, 3, 4, 5]), slot = BW / nb;
    st.board = { pegs, mush, spins, mons: vals.map((v, i) => { const w = Math.min(slot * 1.04, 47); return { v, n: looks[i], x0: i * slot, x1: (i + 1) * slot, x: (i + .5) * slot, w, h: w * .87, face: 'open', t: 0, jump: 0, ph: rnd() * 6 }; }) };
    st.balls = []; st.eats = []; st.turnPts = 0; st.chain = 0; st.flyers = []; st.splats = [];
  }
  /* ----- camera: the whole board, or close to the ball ----- */
  function layout() {
    if (!st) return; const W = st.box.clientWidth, H = st.box.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 1.6), zh = st.zh = Math.max(44, H * .085); if (!W || !H) return;
    st.W = W; st.H = H; st.R = dpr; st.cv.width = Math.round(W * dpr); st.cv.height = Math.round(H * dpr); st.fx.size(W, H);
    st.z0 = Math.min((H - zh - 6) / BH, W / (BW + 8)); st.z1 = Math.max(st.z0, W / (BW + 4));
    const bw = BW * st.z0; st.zones.style.cssText = 'left:' + (W - bw) / 2 + 'px;width:' + bw + 'px;height:' + zh + 'px;font-size:' + zh * .68 + 'px'; hamFit(st.card); st.box.style.setProperty('--gut', Math.max(0, (W - bw) / 2) + 'px');
    camera(1);
  }
  function camera(dt) {
    const s = st, near = s.mode === 'drop', live = s.balls.filter(b => b.state !== 'out'), goZ = near ? s.z1 : s.z0, half = s.H / 2 / goZ;
    let y = BH - half; if (near) { const b = live.slice().sort((p, q) => q.y - p.y)[0]; y = clamp1(b ? b.y + (b.vy > 0 ? 9 : 4) : BH, TOP + half, BH - half); }
    const f = dt >= 1 || !s.cam ? 1 : 1 - Math.exp(-dt * (near && s.t > .9 ? 7 : 4.2)); s.cam = s.cam || { z: goZ, y, p: 1 };
    s.cam.z += (goZ - s.cam.z) * f; s.cam.y += (y - s.cam.y) * f; const p = near ? clamp1((y - TOP - half) / Math.max(1, BH - TOP - 2 * half), 0, 1) : 1; s.cam.p += (p - s.cam.p) * f;
  }
  const sx = x => st.W / 2 + (x - BW / 2) * st.cam.z, sy = y => st.H / 2 + (y - st.cam.y) * st.cam.z;
  function disc(g, k, x, y, r) { const im = pics(k), d = DISC[k]; if (im) g.drawImage(im, x - d[2] * r, y - d[3] * r, d[0] * r, d[1] * r); else { g.fillStyle = (PD_FRUIT[k] || ['#ffd23f'])[0]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }
  function label(g, t, x, y, size, col) { g.font = size + 'px "Lilita One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .24; g.strokeStyle = '#16213f'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); }
  function draw() {
    if (!st || !st.board || !st.cam || !st.W) return; const s = st, g = s.g, b = s.board, z = s.cam.z, now = s.clock;
    g.setTransform(s.R, 0, 0, s.R, 0, 0); g.fillStyle = '#12304a'; g.fillRect(0, 0, s.W, s.H);
    const bg = pics('jungle'); if (bg) { const w = Math.max(s.W, s.H * 1.15); g.drawImage(bg, (s.W - w) / 2, (s.H - w) * s.cam.p, w, w); }
    g.setTransform(s.R * z, 0, 0, s.R * z, s.R * sx(0), s.R * sy(0));
    // two tree-trunk rails
    [-2.2, BW + 2.2].forEach(x => { g.fillStyle = '#16213f'; g.fillRect(x - 2.6, TOP - 60, 5.2, BH + 90); g.fillStyle = '#9a5f2c'; g.fillRect(x - 2, TOP - 60, 4, BH + 90); g.fillStyle = '#c98a4a'; g.fillRect(x - 1.4, TOP - 60, 1, BH + 90); });
    s.splats.forEach(p => { const im = pics('splat'); if (im) { g.globalAlpha = clamp1(p.t * 2.2, 0, .85); g.drawImage(im, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); } }); g.globalAlpha = 1;
    b.pegs.forEach(p => { if (p.hit) return; const r = PEG_R * (p.gold ? 1.22 + Math.sin(now * 4) * .05 : 1), y = p.y + Math.sin(now * 2 + p.ph) * .25; if (s.power === 'gold' && !p.gold) { g.lineWidth = .9; g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(p.x, y, r + .7, 0, 7); g.stroke(); } disc(g, p.gold ? 'gold' : p.k, p.x, y, r); });
    b.mush.forEach(m => { const q = 1 + Math.sin(m.flash * 9) * m.flash * .3; disc(g, 'mushroom', m.x, m.y, m.r * q); });
    b.spins.forEach(p => { g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.lineCap = 'round'; [[5.2, '#16213f'], [3.8, '#f2a33a'], [1, '#ffd48a']].forEach(([w, col], i) => { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(-p.len, i > 1 ? -.9 : 0); g.lineTo(p.len, i > 1 ? -.9 : 0); g.stroke(); }); g.fillStyle = '#16213f'; g.beginPath(); g.arc(0, 0, 2.9, 0, 7); g.fill(); g.fillStyle = '#e23d4f'; g.beginPath(); g.arc(0, 0, 2.1, 0, 7); g.fill(); g.restore(); });
    const inside = s.eats.filter(e => e.t < .2).map(e => e.b);
    b.mons.forEach(m => {
      const im = pics('m' + m.n + '-' + m.face), chew = m.face === 'chew', k = chew ? Math.sin(now * 22) * .035 : Math.sin(now * 2.2 + m.ph) * .012 + m.jump * .06, w = m.w * (1 - k), hh = m.h * (1 + k) * (m.near ? 1.05 : 1);
      if (im) g.drawImage(im, m.x - w / 2, BH + 1 - hh, w, hh);
      const sw = Math.min(m.w * .52, 21), sh = sw * .5, y = BH - sh - 1.2, lit = m.jump > 0; g.fillStyle = '#16213f'; rr(g, m.x - sw / 2 - .8, y - .8, sw + 1.6, sh + 1.6, 2.6); g.fill(); g.fillStyle = lit ? '#ffd23f' : '#ffffff'; rr(g, m.x - sw / 2, y, sw, sh, 2); g.fill();
      g.font = sh * .94 + 'px "Lilita One", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#16213f'; g.fillText(String(m.v), m.x, y + sh * .54);
    });
    b.mons.slice(1).forEach(m => { g.fillStyle = '#16213f'; rr(g, m.x0 - 1.5, BH - 33, 3, 40, 1.5); g.fill(); g.fillStyle = '#c98a4a'; rr(g, m.x0 - .8, BH - 32.3, 1.6, 40, .8); g.fill(); });
    s.balls.forEach(bl => { if (bl.state === 'in' && inside.indexOf(bl) < 0) return; hamBall(g, s.team, bl.pose, bl.x, bl.y, bl.r * (bl.k || 1), bl.a, bl.flip); });
    s.flyers.forEach(f => { g.globalAlpha = clamp1(f.t * 1.6, 0, 1); label(g, '+' + f.n, f.x, f.y, f.big ? 15 : f.gold ? 9 : 6.2, f.gold ? '#ffd23f' : '#ffffff'); }); g.globalAlpha = 1;
  }
  function rr(g, x, y, w, hh, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  /* ----- physics ----- */
  const pose = (b, k, s) => { b.pose = k; b.hold = s || .4; };
  function bounce(bl, px, py, rad, e) { const dx = bl.x - px, dy = bl.y - py, d = Math.hypot(dx, dy), min = bl.r + rad; if (d >= min || d === 0) return null; const nx = dx / d, ny = dy / d; bl.x = px + nx * min; bl.y = py + ny * min; const vn = bl.vx * nx + bl.vy * ny; if (vn < 0) { bl.vx -= (1 + e) * vn * nx; bl.vy -= (1 + e) * vn * ny; } return [nx, ny, vn]; }
  function move(bl, h1) {
    const b = st.board; bl.t += h1; bl.vy += G * h1; const sp = Math.hypot(bl.vx, bl.vy); if (sp > VMAX) { bl.vx *= VMAX / sp; bl.vy *= VMAX / sp; }
    bl.x += bl.vx * h1; bl.y += bl.vy * h1; bl.a += bl.vx / bl.r * h1;
    if (bl.x < bl.r) { bl.x = bl.r; bl.vx = Math.abs(bl.vx) * .6; } if (bl.x > BW - bl.r) { bl.x = BW - bl.r; bl.vx = -Math.abs(bl.vx) * .6; }
    b.pegs.forEach(p => {
      if (p.hit || Math.abs(p.y - bl.y) > 14) return; if (!bounce(bl, p.x, p.y, PEG_R, .62)) return; bl.vx += (rnd() - .5) * 13;
      p.hit = true; const n = (p.gold ? 5 : 1) * (st.power === 'gold' ? 2 : 1), cols = p.gold ? ['#ffd23f', '#fff0a8'] : PD_FRUIT[p.k], u = st.cam.z;
      st.turnPts += n; st.chain++; total(); st.flyers.push({ x: p.x, y: p.y - 3, n, t: 1, gold: p.gold }); st.splats.push({ x: p.x, y: p.y, r: PEG_R * 1.5, t: .45 });
      st.fx.burst({ x: sx(p.x), y: sy(p.y), n: p.gold ? 18 : 11, cols, sp: u * 42, up: u * 8, size: u * (p.gold ? 1.5 : 1.05), life: .7, g: u * 110, shape: p.gold ? 'star' : 'dot', drag: 1.5 });
      if (p.gold) { PegAudio.play('gold', .5); pose(bl, 'joy', .9); } else { PegAudio.play(st.chain % 2 ? 'pop1' : 'pop2', .5, .8 + Math.min(st.chain, 16) * .05); if (bl.hold <= 0) pose(bl, rnd() < .5 ? 'joy' : 'run', .45); }
    });
    b.mush.forEach(m => { const r = bounce(bl, m.x, m.y, m.r, .4); if (!r) return; const v = bl.vx * r[0] + bl.vy * r[1]; if (bl.boings < 7 && v < 46) { bl.vx += r[0] * (46 - v); bl.vy += r[1] * (46 - v); } if (m.flash < .5) { bl.boings++; PegAudio.play('spring', .3, 1 + rnd() * .2); pose(bl, 'scared', .8); } m.flash = 1; });
    b.spins.forEach(p => { if (Math.hypot(bl.x - p.x, bl.y - p.y) > p.len + bl.r + 3) return; const ux = Math.cos(p.a), uy = Math.sin(p.a), t = clamp1((bl.x - p.x) * ux + (bl.y - p.y) * uy, -p.len, p.len), r = bounce(bl, p.x + ux * t, p.y + uy * t, 1.9, .3); if (r) { const push = p.w * t; bl.vx += -uy * push * .5; bl.vy += ux * push * .5; if (bl.hold <= 0) { pose(bl, 'dizzy', .7); PegAudio.play('boing', .25, 1.2); } } });
    b.mons.slice(1).forEach(m => { if (bl.y > BH - 33 - bl.r) bounce(bl, m.x0, Math.max(bl.y, BH - 32), 1.4, .4); });
    if (Math.hypot(bl.vx, bl.vy) < 5) { bl.still += h1; if (bl.still > .45) { bl.vx = (rnd() < .5 ? -1 : 1) * 28; bl.vy = -14; bl.still = 0; } } else bl.still = 0;   // stuck? a little push
    if (bl.t > 14 && bl.y < BH - 60) { bl.y += 30 * h1; }
    const m = b.mons.find(k => bl.x >= k.x0 && bl.x < k.x1) || b.mons[b.mons.length - 1]; if (bl.y > BH - m.h * .72 && bl.state === 'fall') { bl.state = 'in'; st.eats.push({ b: bl, m, t: 0, x: bl.x, y: bl.y, step: 0 }); PegAudio.play('gulp', .6); st.nudge.classList.remove('on'); }
  }
  /** Gulp, chew, burp: the hamster comes back out and sits on the monster's head. */
  function eat(e, dt) {
    e.t += dt; const { b, m } = e, mx = m.x, my = BH - m.h * .47, head = BH - m.h - b.r * .6;
    if (e.t < .2) { const f = e.t / .2; b.x = e.x + (mx - e.x) * f; b.y = e.y + (my - e.y) * f; b.k = 1 - f * .55; b.pose = 'scared'; return; }
    if (!e.step) { e.step = 1; m.face = 'chew'; }
    if (e.t > 1.15 && e.step === 1) {
      e.step = 2; m.face = 'burp'; m.jump = 1; PegAudio.play('burp', .65, .9 + rnd() * .25); st.turnPts += m.v; total(); b.state = 'up'; b.pose = 'dizzy'; st.flyers.push({ x: m.x, y: BH - m.h - 14, n: m.v, t: 1.7, gold: true, big: true });
      const u = st.cam.z; st.fx.burst({ x: sx(mx), y: sy(BH - m.h), n: 8 + m.v / 2, cols: ['#ffd23f', '#fff6c9', TEAM_COLS[st.team]], sp: u * 60, up: u * 25, size: u * 1.7, life: 1.2, g: u * 90, shape: 'star', drag: 1.3 }); if (m.v >= 40) PegAudio.play('crowd', .4);
    }
    if (e.step >= 2) { const f = Math.min(1, (e.t - 1.15) / .5); b.x = mx; b.y = my + (head - my) * f - Math.sin(f * Math.PI) * 17; b.k = .45 + .55 * Math.min(1, f * 1.6); if (f >= 1 && e.step === 2) { e.step = 3; b.pose = m.v >= 30 ? 'joy' : 'thumb'; PegAudio.play('giggle', .3); } }
    if (e.t > 2.25) b.state = 'out';
  }
  function frame(dt) {
    if (!st || !st.W) return; dt = Math.min(dt, .04); const s = st, b = s.board; s.clock += dt; s.fx.frame(dt); if (!b || s.fin) return;
    b.spins.forEach(p => { p.a += p.w * dt; }); b.mush.forEach(m => { m.flash = Math.max(0, m.flash - dt * 2.5); }); b.mons.forEach(m => { m.jump = Math.max(0, m.jump - dt); m.near = s.balls.some(k => k.state === 'fall' && k.y > BH - 75 && k.x > m.x0 && k.x < m.x1); });
    s.splats.forEach(p => { p.t -= dt; p.y += dt * 4; }); s.splats = s.splats.filter(p => p.t > 0); s.flyers.forEach(f => { f.t -= dt * 1.15; f.y -= dt * (f.big ? 5 : 9); }); s.flyers = s.flyers.filter(f => f.t > 0);
    if (s.mode === 'drop') {
      s.t += dt; s.balls.forEach(bl => { bl.hold -= dt; if (bl.hold <= 0 && bl.state === 'fall') { bl.pose = 'run'; } if (Math.abs(bl.vx) > 6) bl.flip = bl.pose === 'run' && bl.vx < 0; });
      if (s.t > .85) { if (!s.went) { s.went = true; PegAudio.play('whee', .4); if (c.g.nudge !== 'off') s.nudge.classList.add('on'); } for (let i = 0; i < 6; i++) s.balls.forEach(bl => { if (bl.state !== 'fall') return; if (bl.wait > 0) { bl.wait -= dt / 6; return; } move(bl, dt / 6); }); }
      s.eats.forEach(e => eat(e, dt)); if (s.balls.length && s.balls.every(bl => bl.state === 'out') && !s.over) { s.over = true; turnDone(); }
    }
    camera(dt); draw();
  }
  /* ----- turns ----- */
  const chip = i => h('span', { class: 'pd-who', style: '--tc:' + T.cols[i] }), total = () => { st.msg.replaceChildren(chip(st.team), '+' + st.turnPts); }, say = (...a) => { st.msg.className = 'mm-msg pd-msg'; st.msg.replaceChildren(...a); };
  function nextTurn() {
    if (st.turn >= st.total) return over();
    st.turn++; c.progress(st.turn, st.total); st.team = (st.turn - 1) % T.n; st.round = Math.floor((st.turn - 1) / T.n) + 1; st.mode = 'ask'; PegAudio.mix('soft');
    T.setTurn(st.team); st.power = null; newBoard(st.round); st.it = st.deck[(st.turn - 1) % st.deck.length];
    const word = c.word(st.it), show = c.g.show || 'pic', p = hasPic(st.it);
    st.card.replaceChildren(show === 'word' || !p ? h('div', { class: 'bc-word solo' }, word) : pic(st.it, 'pfill bc-pic'));
    if (show === 'both' && p) st.card.append(h('div', { class: 'bc-word' }, word));
    st.wordShown = show === 'word' || show === 'both' || !p; st.q.classList.add('on'); hamFit(st.card); say(chip(st.team), T.names[st.team]);
    st.set(!st.wordShown && h('button', { class: 'g-btn pd-show', onclick: showWord }, 'Word'), gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function showWord() {
    if (st.wordShown) return; st.wordShown = true; st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); hamFit(st.card); c.say(st.it); const b = st.btns.querySelector('.pd-show'); if (b) b.remove();
  }
  function wrong() { c.record(st.it, false); c.sfx('aww'); st.q.classList.remove('on'); st.set(); say(chip(st.team), 'Oops!'); c.later(nextTurn, 1300); }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('correct'); st.q.classList.remove('on'); st.set();
    if (c.g.power !== 'off' && Math.floor((st.turn - 1) / T.n) % 2 === 1) return offerPower();   // this team's 2nd, 4th… turn
    pickZone();
  }
  function offerPower() {
    say(chip(st.team), 'Power-up!'); PegAudio.play('gold', .45);
    st.set(...shuffle(POWERS.slice()).map(pw => h('button', { class: 'g-btn pd-pw', onclick: () => { st.power = pw.k; c.sfx('select'); pickZone(); } }, h('span', { class: 'pd-ic ' + pw.icon, style: '--tc:' + T.cols[st.team] }), pw.name)), h('button', { class: 'g-btn', onclick: () => pickZone() }, 'No thanks'));
  }
  function pickZone() {
    st.set(); st.mode = 'pick'; st.msg.className = 'mm-msg pd-msg side'; st.msg.replaceChildren('Pick a number!'); st.ham.src = HAM_ART[HAM_COLS[st.team] + '-cheer']; st.ham.classList.add('on'); st.zones.classList.add('on'); c.later(() => { if (st.mode === 'pick') line('Pick a number!'); }, 900);
  }
  function drop(n) {
    if (st.mode !== 'pick') return; st.zones.classList.remove('on'); st.ham.classList.remove('on');
    const x0 = (n + .5) * BW / ZONES, r = BALL_R * (st.power === 'big' ? 1.45 : 1), ball = (x, wait) => ({ x: x + (rnd() - .5) * .8, y: -2 - r * .4, vx: 0, vy: 0, a: 0, r, t: 0, still: 0, boings: 0, wait, state: 'fall', pose: 'thumb', hold: 1.2, k: 1 });
    st.balls = [ball(x0, 0)]; if (st.power === 'two') st.balls.push(ball(x0 + (n < ZONES - 1 ? 1 : -1) * BW / ZONES, .5));
    say(chip(st.team), T.names[st.team]); st.t = 0; st.went = false; st.over = false; st.mode = 'drop'; PegAudio.mix('full'); PegAudio.play('boing', .3);
  }
  function push(dir) {
    if (!st.nudge.classList.contains('on')) return; st.nudge.classList.remove('on'); PegAudio.play('nudge', .6);
    st.balls.forEach(b => { if (b.state !== 'fall') return; b.vx = dir * 58; b.vy = Math.min(b.vy, 4) - 10; b.pose = 'joy'; b.hold = .6; const u = st.cam.z; st.fx.burst({ x: sx(b.x - dir * b.r), y: sy(b.y), n: 10, cols: ['#ffffff', '#d3f3ff'], sp: u * 50, size: u * 1.2, life: .5, g: 0, shape: 'dot', drag: 3, spread: dir > 0 ? [2.6, 3.7] : [-.55, .55] }); });
  }
  function turnDone() {
    const pts = st.turnPts, dbl = T.mult > 1; T.add(st.team, pts); say(chip(st.team), T.names[st.team] + '  +' + pts + (dbl ? ' ×2' : '')); c.sfx(pts >= 50 ? 'win' : 'done'); c.later(nextTurn, 1900);
  }
  function over() {
    T.setTurn(-1); st.mode = 'end'; st.fin = true; st.set(); st.msg.classList.add('hide'); const list = T.names.map((name, team) => ({ team, name, s: T.scores[team] })).sort((a, b) => b.s - a.s), top = list.filter(x => x.s === list[0].s);
    hamPodium({ c, box: st.box, fx: st.fx, audio: PegAudio, list, title: top.length > 1 ? 'It\'s a draw!' : list[0].name + ' wins!', col: top.length > 1 ? '#1b2a4e' : T.cols[list[0].team] });
  }

  return {
    id: 'pegdrop', name: 'Peg drop', icon: '', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Say the word, pick a number and drop your hamster. Burst the fruit, then feed the monsters!',
    options: [
      { key: 'turns', label: 'Turns', choices: [['3', '3 each'], ['5', '5 each'], ['8', '8 each']], def: '5' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' },
      { key: 'power', label: 'Power-ups', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'nudge', label: 'Nudge', choices: [['on', 'On'], ['off', 'Off']], def: 'on', more: true },
      { key: 'music', label: 'Music', choices: [['on', 'On'], ['off', 'Off']], def: 'on', more: true }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0); st = { turn: 0, deck: shuffle(c.items.slice()), mode: 'ask', balls: [], eats: [], flyers: [], splats: [], clock: 0, t: 0, team: 0 }; st.total = T.n * (+c.g.turns || 5);
      st.msg = h('div', { class: 'mm-msg pd-msg' }); st.cv = h('canvas', { class: 'pd-cv' }); st.g = st.cv.getContext('2d');
      st.zones = h('div', { class: 'pd-zones' }, Array.from({ length: ZONES }, (_, z) => h('button', { class: 'pd-z', onclick: () => drop(z) }, String(z + 1)))); st.ham = h('img', { class: 'pd-ham', alt: '' });
      st.nudge = h('div', { class: 'pd-nudge' }, h('button', { class: 'l', 'aria-label': 'Nudge left', onpointerdown: () => push(-1) }, h('i'), 'Nudge'), h('button', { class: 'r', 'aria-label': 'Nudge right', onpointerdown: () => push(1) }, h('i'), 'Nudge'));
      st.card = h('div', { class: 'bc-card pd-card' }); st.q = h('div', { class: 'pd-q' }, st.card); st.area = h('div', { class: 'bc-area pd-area' }, st.q); st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      st.box = h('div', { class: 'wc-wrap in-tm pd-box' }, st.cv, st.ham, st.zones, st.nudge, st.msg, st.area, st.btns); c.stage.append(h('div', { class: 'tm-wrap' }, T.el, st.box)); st.fx = makeParticles(st.box);
      c.onResize(layout); c.loop(frame); ChunkVoice.preload('ham-pick');
      PegAudio.open(c.g.music !== 'off', ['pop1', 'pop2', 'gold', 'spring', 'boing', 'gulp', 'burp', 'giggle', 'whee', 'nudge', 'crowd', 'bigcrowd', 'music-drop', 'music-podium']);
    },
    start() { layout(); if (document.fonts && document.fonts.load) document.fonts.load('10px "Lilita One"').catch(() => {}); nextTurn(); layout(); PegAudio.music('drop'); },
    destroy() { PegAudio.close(); ChunkVoice.stop(); c = null; st = null; T = null; }
  };
})());
