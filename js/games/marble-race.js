'use strict';
/* ===================== MARBLE RACE (Dec 2026) =====================
   Idea from Kahoot's Marble Race (mechanics only; own look and name).
   Part 1: teams take turns to answer (picture card, say the word). Every right answer drops one more racer in the team colour
   behind the gate (every team always gets at least one).
   Part 2: the gate opens and they all race. Luck decides it, so more racers = more chances, but a team with one can still win.
   Score = racers + race prizes (1st home +5, 2nd +3, 3rd +1).
   New look (10 Dec 2026): the Hamster Grand Prix. A long course, new every time, through a giant bedroom, a garden and a funfair
   (pieces and physics: hamster-course.js, from Mark's own Gravity Picker), two Pit Stops where the leaders wait for the others,
   a grumpy cat before the finish, a slow-motion finish, a live leader board and a podium. Race length is an option (Normal ≈ 40 s).
   Pictures pics/marble-race/ (MR_ART) + hamsters (js/core/hamsters.js); sounds/marble/; Lily's calls voices/ham-*.mp3. */
const MR_ART = (() => { const o = {}; ['bed', 'garden', 'fair', 'button', 'beachball', 'daisy', 'sunflower', 'bulb', 'drum', 'wheel', 'mint', 'flag', 'cat-sleep', 'cat-grump', 'cat-meow'].forEach(k => { o[k] = 'pics/marble-race/' + k + '.webp'; }); return o; })();
const RaceAudio = makeGameAudio('marble', { race: [1.88, 31.8868], warm: [1.6, 29.2884] });
Games.register((() => {
  let c = null, st = null, T = null;
  const PRIZES = [5, 3, 1], INK = '#16213f', SAY = ['Red', 'Blue', 'Green', 'Purple'], pics = canvasPics(MR_ART), between = (v, a, b) => Math.max(a, Math.min(b, v));
  /* picture size and middle of the round part, in radiuses: [width, height, x, y] */
  const DISC = { button: [2.077, 2.077, 1.038, 1.038], beachball: [2.07, 2.077, 1.031, 1.039], daisy: [2.664, 2.664, 1.332, 1.322], sunflower: [2.315, 2.324, 1.153, 1.162], bulb: [2.021, 2.021, 1.011, 1.011], drum: [2.109, 2.116, 1.051, 1.058], wheel: [2.07, 2.07, 1.035, 1.035], mint: [2.069, 2.077, 1.031, 1.038] };
  const LOOK = { bed: { peg: 'button', bump: 'beachball', hub: 'wheel', arm: ['#4aa3e8', '#a6d8ff'] }, garden: { peg: 'daisy', bump: 'sunflower', hub: 'wheel', arm: ['#b9773a', '#e3ad6d'] }, fair: { peg: 'bulb', bump: 'drum', hub: 'mint', arm: ['#ffd23f', '#fff0a8'] } };
  const music = () => (st.mode === 'race' || st.mode === 'end' ? 'full' : 'soft');
  /** Lily. She never talks over herself unless it matters (must). */
  function line(t, must) { if (!O.sound || (st.talk && !must)) return; const my = st.talk = {}; RaceAudio.mix('low'); ChunkVoice.say('narrator', t).then(() => { if (st && st.talk === my) { st.talk = null; RaceAudio.mix(music()); } }); }

  /* ----- camera ----- */
  function layout() {
    if (!st) return; const W = st.box.clientWidth, H = st.box.clientHeight, R = Math.min(window.devicePixelRatio || 1, 1.6); if (!W || !H) return;
    st.W = W; st.H = H; st.Rt = R; st.cv.width = Math.round(W * R); st.cv.height = Math.round(H * R); st.fx.size(W, H); hamFit(st.card); camera(1);
  }
  function camera(dt) {
    const s = st, W = s.W, H = s.H; let k, cx, y;
    if (s.mode === 'ask') { k = Math.min(W * .47 / 600, H / 560); cx = W - 310 * k - W * .01; y = s.R.C.gate - H * .17 / k; }
    else {
      const run = s.R.balls.filter(b => !b.done).sort((a, b) => b.y - a.y), lead = run[0], lo = H / 690, hi = Math.min(H / 520, W * .74 / 620); cx = Math.max(310 * lo, (W - s.lead.offsetWidth) / 2);
      if (!lead || s.R.home) { k = hi; y = s.R.C.finish + 60; }
      else if (s.slow) { k = hi * 1.12; y = s.R.C.finish - 60; }
      else { const b = run[Math.min(run.length - 1, Math.ceil(run.length * .6))], span = between(lead.y - b.y, 60, 620); k = between(H / (span + 380), lo, hi); y = lead.y + 130 / k * .8 - H * .16 / k; }
      y = Math.min(y, s.R.C.H - H / 2 / k);
    }
    const f = dt >= 1 || !s.cam ? 1 : 1 - Math.exp(-dt * (s.mode === 'race' ? 6 : 3)), fz = dt >= 1 || !s.cam ? 1 : 1 - Math.exp(-dt * 2.2); s.cam = s.cam || { k, cx, y }; s.cam.k += (k - s.cam.k) * fz; s.cam.cx += (cx - s.cam.cx) * fz; s.cam.y += (y - s.cam.y) * f;
  }
  const px = x => st.cam.cx + (x - 300) * st.cam.k, py = y => st.H / 2 + (y - st.cam.y) * st.cam.k;

  /* ----- drawing ----- */
  function disc(g, k, x, y, r, a) { const im = pics(k), d = DISC[k]; g.save(); g.translate(x, y); if (a) g.rotate(a); if (im) g.drawImage(im, -d[2] * r, -d[3] * r, d[0] * r, d[1] * r); else { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); } g.restore(); }
  function bar(g, w, r, cols) { [[r * 2 + 5, INK], [r * 2, cols[0]]].forEach(([lw, col]) => { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(w.ax, w.ay); g.lineTo(w.bx, w.by); g.stroke(); }); }
  /** A bar of the course: a pencil in the bedroom, a log in the garden, a striped pole at the funfair. */
  function beam(g, w) {
    const L = Math.hypot(w.bx - w.ax, w.by - w.ay), a = Math.atan2(w.by - w.ay, w.bx - w.ax), r = w.r; g.save(); g.translate(w.ax, w.ay); g.rotate(a); g.lineCap = 'round';
    const seg = (x0, x1, y, lw, col) => { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); }; seg(0, L, 0, r * 2 + 5, INK);
    if (w.zone === 'bed') { seg(0, L, 0, r * 2, '#ff8fab'); g.lineCap = 'butt'; seg(r * 1.2, L - r * 1.8, 0, r * 2, '#ffb703'); seg(r * 1.2, L - r * 1.8, -r * .62, r * .55, '#ffd966'); seg(r * 1.2, L - r * 1.8, r * .7, r * .6, '#e08e00'); seg(r * 1.2, r * 2.4, 0, r * 2, '#c9d3e0'); seg(L - r * 1.8, L, 0, r * 2, '#f3d3a0'); g.lineCap = 'round'; seg(L - .1, L, 0, r * 1.5, '#37425f'); }
    else if (w.zone === 'garden') { seg(0, L, 0, r * 2, '#9a5f2c'); seg(r * .6, L - r * .6, -r * .45, r * .5, '#c98a4a'); g.setLineDash([r * 2.4, r * 2.8]); seg(r, L - r, r * .4, r * .28, '#6f4019'); g.setLineDash([]); [0, L].forEach(x => { g.fillStyle = '#f0cf9a'; g.beginPath(); g.arc(x, 0, r * .78, 0, 7); g.fill(); g.lineWidth = r * .2; g.strokeStyle = '#b9773a'; g.beginPath(); g.arc(x, 0, r * .4, 0, 7); g.stroke(); }); }
    else { seg(0, L, 0, r * 2, '#ffffff'); g.lineCap = 'butt'; g.setLineDash([r * 2.2, r * 2.2]); seg(0, L, 0, r * 2, '#e23d4f'); g.setLineDash([]); g.lineCap = 'round'; seg(r * .3, L - r * .3, -r * .5, r * .3, 'rgba(255,255,255,.65)'); }
    g.restore();
  }
  const SIDE = { bed: ['#ffb703', '#ffd966'], garden: ['#9a5f2c', '#c98a4a'], fair: ['#e23d4f', '#ffffff'] };
  function draw() {
    if (!st || !st.cam || !st.W) return; const s = st, g = s.g, { C, balls } = s.R, k = s.cam.k, hv = s.H / 2 / k, y0 = s.cam.y - hv, y1 = s.cam.y + hv, see = (y, m) => y > y0 - m && y < y1 + m;
    g.setTransform(s.Rt, 0, 0, s.Rt, 0, 0); g.globalAlpha = 1;
    // the room behind the course: a slow pan, and one place melts into the next
    const w = Math.max(s.W, s.H * 1.12); C.zones.forEach((zn, i) => { if (s.cam.y < zn.y0 - 260 || s.cam.y > zn.y1 + 260) return; const p = between((s.cam.y - zn.y0) / (zn.y1 - zn.y0), 0, 1); g.globalAlpha = i ? between((s.cam.y - zn.y0 + 130) / 260, 0, 1) : 1; if (!g.globalAlpha) return; const im = pics(zn.k); if (im) g.drawImage(im, (s.W - w) / 2, (s.H - w) * p, w, w); else { g.fillStyle = '#9fd4f2'; g.fillRect(0, 0, s.W, s.H); } }); g.globalAlpha = 1;
    g.setTransform(s.Rt * k, 0, 0, s.Rt * k, s.Rt * px(0), s.Rt * py(0)); g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = 'rgba(16,28,64,.34)'; g.fillRect(10, y0, 580, y1 - y0);
    C.zones.forEach(zn => { const a = Math.max(zn.y0, y0) - (zn.y0 ? 0 : 900), b = Math.min(zn.y1, y1 + 20); if (b < a) return; [4, 596].forEach(x => { g.fillStyle = INK; g.fillRect(x - 10, a, 20, b - a); g.fillStyle = SIDE[zn.k][0]; g.fillRect(x - 7, a, 14, b - a); g.fillStyle = SIDE[zn.k][1]; if (zn.k === 'fair') for (let y = Math.floor(a / 44) * 44; y < b; y += 44) g.fillRect(x - 7, Math.max(y, a), 14, Math.min(22, b - y, y + 22 - Math.max(y, a))); else g.fillRect(x - 5, a, 4, b - a); }); });
    // the finish line
    if (see(C.finish, 80)) { for (let i = 0; i < 29; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? INK : '#fff'; g.fillRect(14 + i * 19.72, C.finish + j * 18, 19.8, 18); } const fl = pics('flag'); if (fl) { const q = Math.sin(s.clock * 5) * .07; [[95, 1], [505, -1]].forEach(([x, d]) => { g.save(); g.translate(x, C.finish - 4); g.scale(d, 1); g.rotate(q); g.drawImage(fl, -22, -122, 132, 122); g.restore(); }); } }
    C.walls.forEach(q => {
      if (q.by < y0 - 60 && q.ay < y0 - 60 || q.ay > y1 + 60 && q.by > y1 + 60 || q.k === 'side') return;
      if (q.k === 'wall') return beam(g, q);
      if (q.k === 'floor') { g.fillStyle = INK; g.fillRect(10, q.ay - 15, 580, 400); g.fillStyle = '#7fd069'; g.fillRect(10, q.ay - 11, 580, 400); return; }
      if (q.k === 'belt') { bar(g, q, q.r, ['#4b5878']); g.save(); g.lineWidth = q.r * .7; g.strokeStyle = '#ffd23f'; g.lineCap = 'butt'; g.setLineDash([16, 22]); g.lineDashOffset = -s.R.t * q.v * .8 % 38; g.beginPath(); g.moveTo(q.ax, q.ay); g.lineTo(q.bx, q.by); g.stroke(); g.restore(); [q.ax, q.bx].forEach(x => { g.fillStyle = INK; g.beginPath(); g.arc(x, q.ay, q.r * .75, 0, 7); g.fill(); g.fillStyle = '#c9d3e0'; g.beginPath(); g.arc(x, q.ay, q.r * .4, 0, 7); g.fill(); }); return; }
      if (q.k === 'pad') { q.flash = Math.max(0, (q.flash || 0) - .05); const d = Math.sin(q.flash * 6) * 13 * q.flash; g.lineWidth = 6; g.strokeStyle = INK; for (const x of [q.ax + 12, q.bx - 12]) { g.beginPath(); g.moveTo(x, q.ay); g.lineTo(x + (x < (q.ax + q.bx) / 2 ? -8 : 8), q.ay + 34); g.stroke(); } [[q.r * 2 + 5, INK], [q.r * 2, '#2b6fe8'], [q.r * .6, '#8fc0ff']].forEach(([lw, col]) => { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(q.ax, q.ay); g.quadraticCurveTo((q.ax + q.bx) / 2, q.ay + d * 2, q.bx, q.by); g.stroke(); }); return; }
      // the gate and the Pit Stop: a barrier in two halves that swing open
      const open = q.k === 'gate' ? s.R.open : q.pit.open; q.sw = between((q.sw || 0) + (open ? .07 : 0), 0, 1); if (q.sw >= 1) return;
      [[q.ax, 1], [q.bx, -1]].forEach(([x, d]) => { g.save(); g.translate(x, q.ay); g.rotate(d * q.sw * 1.5); const L = (q.bx - q.ax) / 2; [[q.r * 2 + 6, INK, []], [q.r * 2, '#fff', []], [q.r * 2, q.k === 'gate' ? INK : '#e23d4f', [22, 22]]].forEach(([lw, col, ds]) => { g.lineWidth = lw; g.strokeStyle = col; g.lineCap = 'butt'; g.setLineDash(ds); g.beginPath(); g.moveTo(0, 0); g.lineTo(d * L, 0); g.stroke(); }); g.setLineDash([]); g.restore(); });
      if (q.pit) { const p = q.pit, y = q.ay + 46, lit = p.openAt ? 1 : 0; g.fillStyle = INK; g.fillRect(205, y - 22, 190, 44); ['#e23d4f', '#ffb703', '#2fbf5b'].forEach((col, i) => { g.globalAlpha = i === lit ? 1 : .22; g.fillStyle = col; g.beginPath(); g.arc(240 + i * 60, y, 16, 0, 7); g.fill(); }); g.globalAlpha = 1; }
    });
    C.pegs.forEach(p => { if (see(p.y, 30)) disc(g, LOOK[p.zone].peg, p.x, p.y, p.r * (1.25 + p.hit * .3), p.a); });
    C.spinners.forEach(p => { if (!see(p.y, 130)) return; const L = LOOK[p.zone]; for (let i = 0; i < p.arms; i++) { const a = p.a + i * Math.PI / 2, ux = Math.cos(a) * p.len, uy = Math.sin(a) * p.len; [[21, INK], [15, L.arm[0]], [4, L.arm[1]]].forEach(([lw, col]) => { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(p.x - ux, p.y - uy); g.lineTo(p.x + ux, p.y + uy); g.stroke(); }); } disc(g, L.hub, p.x, p.y, 18, p.a); });
    C.flippers.forEach(f => { if (!see(f.y, 130)) return; const x = f.x + Math.cos(f.a) * f.len, y = f.y + Math.sin(f.a) * f.len; [[25, INK], [19, '#e23d4f'], [5, '#ff9aa6']].forEach(([lw, col]) => { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(x, y); g.stroke(); }); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(f.x, f.y, 6, 0, 7); g.fill(); });
    C.bumpers.forEach(u => { if (!see(u.y, 90)) return; if (u.boss) { const near = balls.some(b => b.y > u.y - 700), im = pics(u.flash > 0 || s.meow > 0 ? 'cat-meow' : near ? 'cat-grump' : 'cat-sleep'), q = 2.75 * u.r * (1 + u.flash * .12); if (im) g.drawImage(im, u.x - q / 2, u.y - q * .45, q, q * .836); return; } disc(g, u.sway ? 'mint' : LOOK[u.zone].bump, u.x, u.y, u.r * (1 + u.flash * .16), u.sway ? s.clock * 2 : u.ph); });
    balls.forEach(b => { if (see(b.y, 40)) hamBall(g, b.team, b.pose || 'thumb', b.x, b.y, b.r, b.a, b.flip); });
    if (s.slow) { g.setTransform(s.Rt, 0, 0, s.Rt, 0, 0); g.fillStyle = INK; const q = s.H * .07 * Math.min(1, s.bars += .06); g.fillRect(0, 0, s.W, q); g.fillRect(0, s.H - q, s.W, q); }
  }
  /* ----- every frame ----- */
  const chip = i => h('span', { class: 'pd-who', style: '--tc:' + T.cols[i] }), say = (...a) => st.msg.replaceChildren(...a), quiet = {};
  const sound = (f, v, r, gap) => { if (st.clock - (quiet[f] || -9) < gap && st.clock >= (quiet[f] || 0)) return; quiet[f] = st.clock; RaceAudio.play(f, v, r); };
  function mood(b, dt) {
    b.hold = (b.hold || 0) - dt; if (b.hold > 0) return; const v = Math.hypot(b.vx, b.vy), was = b.pose;
    b.pose = b.done ? (b.place <= 3 ? 'joy' : 'thumb') : b.scare > 0 ? (b.hits > 1 ? 'dizzy' : 'scared') : v < 40 ? 'thumb' : b.vy > 420 ? 'joy' : 'run'; b.flip = b.pose === 'run' && b.vx < 0; if (b.pose !== was) b.hold = .3;
  }
  function frame(dt) {
    if (!st || !st.W) return; dt = Math.min(dt, .05); const s = st, R = s.R; s.clock += dt; s.fx.frame(dt); if (s.mode === 'end') return; s.meow = Math.max(0, (s.meow || 0) - dt);
    const first = R.open && !R.home ? R.balls.reduce((a, b) => (b.y > a.y ? b : a)) : null, was = s.slow; s.slow = !!first && first.y > R.C.finish - 105 && first.vy > -40; if (s.slow && !was) s.bars = 0;
    s.left = (s.left || 0) + dt * (s.slow ? .3 : 1); while (s.left > 1 / 240) { s.left -= 1 / 240; HamCourse.step(R, 1 / 240); }
    R.ev.splice(0).forEach(([e, o]) => {
      if (e === 'bump') sound('boing', .28, 1 + Math.random() * .35, .13); else if (e === 'pad') sound('spring', .28, 1 + Math.random() * .25, .3);
      else if (e === 'boss') { s.meow = .6; sound('cat', .5, .9 + Math.random() * .2, .7); s.fx.burst({ x: px(o.x), y: py(o.y), n: 9, cols: ['#ffd23f', '#fff6c9'], sp: s.H * .4, size: s.H * .018, life: .6, g: 0, shape: 'star', drag: 2 }); }
      else if (e === 'stop') { say('Pit stop!'); line('Pit stop! Wait for your friends!'); } else if (e === 'go') { RaceAudio.play('gate', .5); RaceAudio.play('whee', .35); say('Go!'); s.called = R.t - 1.4; s.front = -1; }
      else if (e === 'home') home(o);
    });
    R.balls.forEach(b => mood(b, dt));
    if (s.mode === 'race') {
      if (!s.cat && first && first.y > R.C.boss.y - 620) { s.cat = true; line('Look out for the cat!', true); say('Look out for the cat!'); s.called = R.t; }
      if ((s.tick = (s.tick || 0) - dt) <= 0) { s.tick = .4; board(); }
      if (!s.ended && (R.home >= Math.min(3, R.balls.length) || R.t - s.t0 > 170)) endRace();
    }
    camera(dt); draw();
  }
  /** The live leader board, and who is in front. */
  function board() {
    const s = st, order = s.R.balls.slice().sort((a, b) => (a.place || 99) - (b.place || 99) || b.y - a.y), rows = Math.min(6, order.length);
    order.forEach((b, i) => { if (!b.row) { b.row = h('div', { class: 'mr-row', style: '--tc:' + T.cols[b.team] }, b.no = h('b'), h('img', { src: HAM_ART[HAM_COLS[b.team] + '-run'], alt: '' }), h('span', null, T.names[b.team])); s.lead.append(b.row); } b.no.textContent = i + 1; b.row.style.transform = 'translateY(' + Math.min(i, rows) * 112 + '%)'; b.row.style.opacity = i < rows ? 1 : 0; b.row.classList.toggle('home', !!b.place); });
    const f = order[0]; if (s.R.home || s.slow || s.R.t - s.t0 < 1.5 || f.team === s.front || s.R.t - s.called < 3 || s.R.C.pits.some(p => p.t0 && !p.open)) return;
    s.front = f.team; s.called = s.R.t; say(chip(f.team), T.names[f.team] + ' is in front!'); line(SAY[f.team] + '\'s in front!');
  }
  function home(b) {
    const s = st, x = px(b.x), y = py(s.R.C.finish); if (b.place > 3) return; const first = b.place === 1;
    RaceAudio.play(first ? 'bigcrowd' : 'crowd', first ? .45 : .35); if (first) line(SAY[b.team] + ' wins the race!', true);
    s.fx.burst({ x, y, n: first ? 70 : 24, cols: [T.cols[b.team], '#ffd23f', '#ffffff', '#70d6ff'], sp: s.H * .95, up: s.H * .35, size: s.H * .02, life: 1.9, g: s.H * .8, drag: 1.5 });
    say(chip(b.team), (first ? 'First home: ' : b.place === 2 ? 'Second: ' : 'Third: ') + T.names[b.team] + '!');
  }
  function endRace() {
    const s = st; s.ended = true; s.R.balls.filter(b => !b.place).sort((a, b) => b.y - a.y).forEach(b => { if (s.R.home < 3) { b.place = ++s.R.home; b.done = true; } });
    const top = s.R.balls.filter(b => b.place && b.place <= 3).sort((a, b) => a.place - b.place); top.forEach((b, i) => T.add(b.team, PRIZES[i])); board();
    c.later(() => { if (!st) return; s.mode = 'end'; s.msg.classList.add('hide'); s.lead.classList.remove('on'); hamPodium({ c, box: s.box, fx: s.fx, audio: RaceAudio, list: top.map(b => ({ team: b.team, name: T.names[b.team] })), title: T.names[top[0].team] + ' wins the race!', col: T.cols[top[0].team] }); c.later(() => { if (st) line('What a race!', true); }, 2600); }, 2300);
  }

  /* ----- part 1: questions ----- */
  function nextTurn() {
    if (!st) return; if (st.turn >= st.total) return readyRace();
    st.turn++; c.progress(st.turn, st.total); st.team = (st.turn - 1) % T.n; T.setTurn(st.team); st.it = st.deck[(st.turn - 1) % st.deck.length]; const show = c.g.show || 'pic';
    st.card.replaceChildren(...[show !== 'word' && hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : null, show !== 'pic' || !hasPic(st.it) ? h('div', { class: 'bc-word' + (show === 'word' || !hasPic(st.it) ? ' solo' : '') }, clueText(st.it) || c.word(st.it)) : null].filter(Boolean));
    st.q.classList.add('on'); hamFit(st.card); say(chip(st.team), T.names[st.team]);
    st.set(gbtn('Word', () => { c.say(st.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); hamFit(st.card); }), gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function wrong() { c.record(st.it, false); c.sfx('aww'); st.q.classList.remove('on'); st.set(); say(chip(st.team), 'No hamster this time!'); c.later(nextTurn, 1300); }
  function right() { c.record(st.it, true); c.say(st.it); RaceAudio.play('pop1', .5); st.q.classList.remove('on'); st.set(); add(st.team); say(chip(st.team), 'A hamster for ' + T.names[st.team] + '!'); c.later(nextTurn, 1500); }
  /** One more racer: it drops in from above and lands on the others. */
  function add(team) { const b = HamCourse.racer(team, st.R.balls.length, st.size, 120 + Math.random() * 360, st.cam ? st.cam.y - st.H / 2 / st.cam.k - 30 : -300); b.vx = (Math.random() - .5) * 120; b.pose = 'joy'; b.hold = 1.1; st.R.balls.push(b); T.add(team, 1); RaceAudio.play('giggle', .35, .92 + Math.random() * .25); }
  function readyRace() {
    T.setTurn(-1); st.set(); let wait = 0; for (let i = 0; i < T.n; i++) if (!st.R.balls.some(m => m.team === i)) c.later(() => add(i), 300 * ++wait);   // everyone races
    c.later(() => { say(st.R.balls.length + ' hamsters. Ready?'); line('Hamsters, get ready!'); st.set(gbtn('Race!', race, true)); }, 300 * wait + 500);
  }
  function race() {
    st.set(); st.box.classList.add('go'); T.el.classList.remove('turns'); st.mode = 'ready'; st.lead.classList.add('on'); board(); say('Ready, steady…'); RaceAudio.stopMusic(.5); line('Ready, steady, go!', true);
    c.later(() => { const s = st; s.mode = 'race'; s.R.open = true; s.t0 = s.R.t; s.called = s.R.t; s.front = -1; s.R.balls.forEach(b => { b.vx += (Math.random() - .5) * 160; }); say('Go!'); RaceAudio.play('gate', .55); RaceAudio.play('horn', .35); RaceAudio.music('race'); }, 1200);
  }

  return {
    id: 'marblerace', name: 'Marble race', icon: '', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual, teamTricks: false,
    blurb: 'Every right answer wins a racing hamster for your team. Then they all race! More hamsters, more chances.',
    options: [
      { key: 'turns', label: 'Questions', choices: [['3', '3 each'], ['5', '5 each'], ['8', '8 each']], def: '5' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' },
      { key: 'length', label: 'Race', choices: [['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']], def: 'normal' },
      { key: 'music', label: 'Music', choices: [['on', 'On'], ['off', 'Off']], def: 'on', more: true }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0); st = { turn: 0, deck: shuffle(c.items.slice()), mode: 'ask', clock: 0, R: { C: HamCourse.build(c.g.length || 'normal'), balls: [], t: 0, open: false, home: 0, ev: [] } }; st.total = T.n * (+c.g.turns || 5); st.size = HamCourse.size(st.total);
      st.msg = h('div', { class: 'mm-msg pd-msg' }); st.cv = h('canvas', { class: 'pd-cv' }); st.g = st.cv.getContext('2d'); st.lead = h('div', { class: 'mr-lead' });
      st.card = h('div', { class: 'bc-card pd-card' }); st.q = h('div', { class: 'pd-q mr-q' }, st.card); st.area = h('div', { class: 'bc-area pd-area' }, st.q); st.btns = h('div', { class: 'wc-btns' }); st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      st.box = h('div', { class: 'wc-wrap in-tm pd-box mr-box' }, st.cv, st.lead, st.msg, st.area, st.btns); c.stage.append(h('div', { class: 'tm-wrap' }, T.el, st.box)); st.fx = makeParticles(st.box);
      c.onResize(layout); c.loop(frame); ChunkVoice.preload('ham-'); RaceAudio.open(c.g.music !== 'off', ['pop1', 'boing', 'spring', 'cat', 'horn', 'gate', 'giggle', 'whee', 'crowd', 'bigcrowd', 'firework', 'music-warm', 'music-race', 'music-podium']);
    },
    start() { layout(); nextTurn(); RaceAudio.music('warm'); RaceAudio.mix('soft'); },
    destroy() { RaceAudio.close(); ChunkVoice.stop(); c = null; st = null; T = null; }
  };
})());
