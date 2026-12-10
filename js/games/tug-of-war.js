'use strict';
/* ---------- 12h. TUG OF WAR ---------- */
/* Two teams answer the same question at the same time, one half of the screen each.
   Every button listens for pointerdown, so two children can tap together (multi-touch).
   The rope position is simply score B − score A, so the +/- buttons move it too.

   New look (10 Dec 2026): a sports day field with a mud pit. Red = chicken, pig, gorilla; blue = penguin, frog, bear
   (Gemini, pics/tug/<animal>-<pose>.webp, all facing right; blue is drawn mirrored). One canvas draws the mud, the rope,
   the animals and the flying mud. Each animal holds its own point of the rope: the pictures have no rope in them, so the
   rope is drawn behind the animal, again between its two fists, and then the fists on top.
   TUG_POSE (made when the pictures were cut out), in units of the animal's standing height:
   [width, height, middle of the body x, feet y, near fist x, y, far fist x, y].
   Sounds and music: sounds/tug/ (ElevenLabs), TugAudio. */
const TUG_POSE = {
  gorilla: { ready: [.839, 1.023, .421, 1.013, .358, .587, .753, .538], strain: [.825, 1.009, .414, .998, .57, .533, .739, .499], heave: [.844, 1.011, .423, 1.0, .591, .511, .757, .477], slip: [.823, 1.033, .413, 1.022, .565, .519, .738, .485], worry: [.819, 1.044, .411, 1.033, .362, .59, .731, .549], cheer: [.854, 1.023, .428, 1.013], dance: [.911, 1.046, .457, 1.035], fly: [1.191, .815, .597, .803], mud: [1.074, .972, .539, .95] },
  pig: { ready: [.757, 1.024, .38, 1.013, .509, .583, .697, .564], strain: [.853, 1.028, .427, 1.017, .617, .558, .778, .535], heave: [.913, 1.034, .458, 1.022, .651, .565, .804, .531], slip: [.928, 1.059, .464, 1.049, .667, .563, .82, .536], worry: [.828, 1.057, .435, 1.045, .597, .597, .758, .574], cheer: [.828, 1.049, .415, 1.037], dance: [.884, 1.076, .443, 1.064], fly: [1.092, .83, .547, .818], mud: [.928, .965, .463, .955] },
  chicken: { ready: [.77, 1.023, .386, 1.012, .511, .605, .702, .558], strain: [.846, .99, .424, .981, .598, .545, .771, .505], heave: [.856, .975, .429, .965, .61, .525, .771, .489], slip: [.842, 1.002, .422, .991, .59, .551, .77, .508], worry: [.803, 1.035, .403, 1.025, .558, .568, .73, .536], cheer: [.836, 1.021, .419, 1.011], dance: [.877, 1.06, .439, 1.049], fly: [1.004, .877, .503, .867], mud: [.864, .955, .432, .944] },
  bear: { ready: [.759, 1.023, .38, 1.013, .529, .572, .691, .538], strain: [.825, 1.009, .413, .998, .606, .53, .745, .504], heave: [.902, 1.011, .452, 1.0, .659, .521, .806, .495], slip: [.839, 1.033, .42, 1.022, .593, .511, .756, .48], worry: [.831, 1.033, .446, 1.022, .593, .552, .755, .522], cheer: [.861, 1.05, .432, 1.039], dance: [.88, 1.046, .441, 1.035], fly: [1.125, .839, .564, .827], mud: [.902, .941, .452, .93] },
  penguin: { ready: [.886, 1.024, .444, 1.013, .623, .558, .828, .543], strain: [.941, .996, .472, .985, .664, .529, .836, .518], heave: [.961, .99, .482, .978, .684, .503, .859, .473], slip: [.931, .998, .466, .987, .662, .542, .852, .513], worry: [.897, 1.028, .449, 1.018, .639, .562, .818, .536], cheer: [.882, 1.077, .442, 1.066], dance: [.919, 1.071, .461, 1.06], fly: [1.085, .844, .544, .832], mud: [.888, .994, .445, .984] },
  frog: { ready: [.792, 1.025, .397, 1.013, .536, .504, .669, .473], strain: [.882, 1.018, .442, 1.007, .592, .494, .721, .456], heave: [.926, 1.018, .464, 1.007, .591, .507, .72, .469], slip: [.907, 1.01, .455, 1.0, .6, .486, .729, .452], worry: [.897, 1.039, .495, 1.028, .642, .501, .771, .475], cheer: [.95, .979, .476, .968], dance: [.862, 1.072, .432, 1.061], fly: [1.165, .806, .583, .794], mud: [.992, .915, .496, .904] }
};
const TUG_ART = (() => {
  const P = 'pics/tug/', o = { bg: P + 'field.webp', mud: P + 'mud.webp', splash: P + 'splash.webp', ribbon: P + 'ribbon.webp', cup: P + 'cup.webp', dust: P + 'dust.webp' };
  Object.keys(TUG_POSE).forEach(a => Object.keys(TUG_POSE[a]).forEach(p => { o[a + '-' + p] = P + a + '-' + p + '.webp'; }));
  return o;
})();
const TugAudio = makeGameAudio('tug', { field: [1.29, 26.105], fast: [11.08, 28.4412] });
const TUG_TEAMS = [[['chicken', .78], ['pig', .88], ['gorilla', 1]], [['penguin', .78], ['frog', .9], ['bear', 1]]];   // front to back, [animal, size]

Games.register((() => {
  let c = null, st = null, T = null;
  const LEN = { short: 3, medium: 5, long: 7 }, PULL = 1.25;   // PULL: seconds the rope takes to move after a right answer
  const same = (a, b) => c.word(a).toLowerCase() === c.word(b).toLowerCase();
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t), rand = (a, b) => a + Math.random() * (b - a);
  const line = t => { if (O.sound) { TugAudio.mix('low'); ChunkVoice.say('narrator', t).then(() => { if (st) TugAudio.mix(st.over || st.pull ? 'full' : 'soft'); }); } };
  function nextItem() {
    if (!st.deck.length) { st.deck = shuffle(c.items.slice()); if (st.deck.length > 1 && st.deck[st.deck.length - 1] === st.last) st.deck.reverse(); }
    return (st.last = st.deck.pop());
  }

  /* ----- the rope: scores → target position ----- */
  function rope(side, pts) {
    if (!st || st.over) return;
    const p = clamp(T.scores[1] - T.scores[0], -st.N, st.N), was = st.p; st.p = p;
    if (p === was) return;
    const w = p < was ? 0 : 1; st.from = st.off; st.to = p / st.N; st.pull = { t: 0, w }; st.slack = [0, 0];
    // a low "heave" and feet in the grass: the first creak, heave and skid were too screechy (Mark, 10 Dec)
    TugAudio.mix('full'); TugAudio.play(st.heaveN++ % 2 ? 'pull2' : 'pull1', .3); TugAudio.play('slide', .4);
    if (Math.abs(p) >= st.N) return win(w);
    c.later(() => TugAudio.play('crowd', .34), 950);
    const near = Math.abs(p) === st.N - 1 && st.N > 1;
    if (near !== st.near) { st.near = near; c.later(() => { if (st && !st.over) TugAudio.music(st.near ? 'fast' : 'field'); }, 500); if (near && !st.warned) { st.warned = true; c.later(() => { if (st && !st.over && st.near) line('One more pull!'); }, 1750); } }
  }
  function fit() {
    if (!st) return; const { W, H } = c.size(), q = st.cur;
    st.W = W; st.H = H; st.R = Math.min(window.devicePixelRatio || 1, st.lowRes ? 1 : 2);
    st.cv.width = Math.round(W * st.R); st.cv.height = Math.round(H * st.R); st.fx.size(W, H);
    if (q && q.promptPic) fitBox(q.promptPic, q.promptPic._box || st.qbox, 1);
  }

  /* ----- drawing ----- */
  const im = k => { const i = st.im[k]; return i && i.complete && i.naturalWidth ? i : null; };
  const u = () => Math.min(st.H * .3, st.W * .2);                       // standing height of an animal of size 1
  const groundY = () => st.H * .935, X = v => st.W * (.5 + v);          // v: distance from the middle, in stage widths
  const SPAN = .088, SLOT = [.16, .25, .342];                         // how far the rope travels; where each animal holds it (from the knot)
  const MUD = .085;
  /** Where animal a is now: pose, rope hand position, size, tilt. */
  function place(a) {
    const s = a.side ? 1 : -1, P = TUG_POSE[a.who][a.pose] || [1, 1, .5, 1], k = u() * a.size, m = a.side ? -1 : 1;   // m: mirrored for blue
    const knot = st.off * SPAN + st.jig, hx = P[4] == null ? P[2] : (P[4] + P[6]) / 2;
    const gx = a.free ? X(a.x) : X(knot + s * SLOT[a.i] * st.squeeze), gy = groundY() + (a.i === 1 ? .012 : 0) * st.H - (a.y || 0);
    return { P, k, m, gx, gy, hx, left: hx * k, top: P[3] * k, rot: (a.rot || 0) * m };
  }
  function drawAnimal(g, a, q, fists) {
    const i = im(a.who + '-' + a.pose); if (!i) return;
    const { P, k, m } = q; g.save(); g.translate(q.gx, q.gy); g.scale(m, 1);
    if (a.free) { g.translate(0, -P[1] * k * .45); g.rotate(a.rot || 0); g.translate(0, P[1] * k * .45); } else g.rotate(a.rot || 0);
    g.scale(a.sx || 1, a.sy || 1);
    if (fists) {
      g.beginPath(); const r = .064 * k * (a.who === 'gorilla' ? 1.15 : 1);
      [[P[4], P[5]], [P[6], P[7]]].forEach(([x, y]) => { const px = x * k - q.left, py = y * k - q.top; g.moveTo(px + r, py); g.arc(px, py, r, 0, 7); }); g.clip();
    }
    g.drawImage(i, -q.left, -q.top, P[0] * k, P[1] * k); g.restore();
  }
  /** A point of the animal's picture → the stage. */
  function pt(a, q, x, y) {
    const lx = x * q.k - q.left, ly = y * q.k - q.top, r = a.rot || 0, cx = Math.cos(r), sn = Math.sin(r);
    return [q.gx + q.m * (lx * cx - ly * sn), q.gy + lx * sn + ly * cx];
  }
  /** A twisted rope through these points. flat = square ends (the piece between two fists). */
  function ropeLine(g, pts, w, flat) {
    const P = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) {   // smooth the corners into short straight pieces
      const a = P[P.length - 1], b = pts[i], e = i === pts.length - 2 ? pts[i + 1] : [(b[0] + pts[i + 1][0]) / 2, (b[1] + pts[i + 1][1]) / 2];
      for (let k = 1; k <= 8; k++) { const t = k / 8, q = 1 - t; P.push([q * q * a[0] + 2 * q * t * b[0] + t * t * e[0], q * q * a[1] + 2 * q * t * b[1] + t * t * e[1]]); }
    }
    if (pts.length === 2) P.push(pts[1]);
    g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.lineJoin = 'round'; g.lineCap = flat ? 'butt' : 'round';
    g.lineWidth = w * 1.45; g.strokeStyle = '#3a2413'; g.stroke(); g.lineWidth = w; g.strokeStyle = '#dcab62'; g.stroke();
    const gap = w * .95; let next = mod((st.off * SPAN + st.jig) * st.W - P[0][0], gap); g.beginPath();   // the twist moves with the rope
    for (let i = 1, d = 0; i < P.length; i++) {
      const [x0, y0] = P[i - 1], dx = P[i][0] - x0, dy = P[i][1] - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      while (next <= d + L) { const t = next - d, x = x0 + ux * t, y = y0 + uy * t, a = w * .34, b = w * .44; g.moveTo(x - ux * a - uy * b, y - uy * a + ux * b); g.lineTo(x + ux * a + uy * b, y + uy * a - ux * b); next += gap; } d += L;
    }
    g.lineCap = 'butt'; g.lineWidth = Math.max(1, w * .17); g.strokeStyle = '#8f5c2a'; g.stroke();
  }
  function draw() {
    const g = st.g, W = st.W, w = Math.max(6, u() * .055); g.setTransform(st.R, 0, 0, st.R, 0, 0); g.clearRect(0, 0, W, st.H);
    const gy = groundY(), mud = im('mud'), mw = W * MUD * 2.35, mh = mud ? mw * mud.naturalHeight / mud.naturalWidth : 0, mx = X(0) - mw / 2, my = gy - mh * .52;
    if (mud) g.drawImage(mud, mx, my, mw, mh);
    const A = st.animals, Q = A.map(place);
    A.forEach((a, i) => { if (!a.free || a.y < 2) { g.fillStyle = 'rgba(20,60,20,.22)'; g.beginPath(); g.ellipse(X((Q[i].gx / W) - .5) - Q[i].m * Q[i].k * (a.free ? 0 : .3), Q[i].gy, Q[i].k * .33, Q[i].k * .045, 0, 0, 7); if (!a.inMud) g.fill(); } });
    // the rope: blue's back animal … knot … red's back animal, with a loose end on the grass
    const grip = i => pt(A[i], Q[i], (Q[i].P[4] + Q[i].P[6]) / 2, (Q[i].P[5] + Q[i].P[7]) / 2), held = A.map((a, i) => (a.free ? null : grip(i)));
    const L = held.slice(0, 3).filter(Boolean), Rr = held.slice(3).filter(Boolean), knotX = X(st.off * SPAN + st.jig);
    let pts = null;
    if (!st.dropped) {
      const ky = ((L[0] || [0, gy])[1] + (Rr[0] || L[0] || [0, gy])[1]) / 2 + (st.pull ? 0 : u() * .03);
      const tail = (e, d) => [[e[0] + d * u() * .42, e[1] + u() * .1], [e[0] + d * u() * .62, gy - u() * .04], [e[0] + d * u() * .95, gy]];
      pts = [].concat(L.length ? tail(L[L.length - 1], -1).reverse() : [], L.slice().reverse(), [[knotX, ky]], Rr, Rr.length ? tail(Rr[Rr.length - 1], 1) : [[knotX + (L.length ? 1 : -1) * u() * .6, gy]]);
      if (!L.length) pts = [[knotX - u() * .6, gy]].concat(pts);
      ropeLine(g, pts, w);
    } else { const y = gy + u() * .05; ropeLine(g, [-.42, -.3, -.2, -.1, .02, .12, .22, .33, .43].map((v, i) => [X(v), y + (i % 2 ? 1 : -1) * u() * .03]), w); }
    // animals behind first (the back ones are the biggest), the muddy ones inside the pit
    const order = A.map((a, i) => i).sort((a, b) => A[b].i - A[a].i);
    order.filter(i => !A[i].inMud).forEach(i => {
      const a = A[i], q = Q[i]; drawAnimal(g, a, q);
      if (!a.free) { const n = pt(a, q, q.P[4], q.P[5]), f = pt(a, q, q.P[6], q.P[7]); ropeLine(g, [n, f], w, true); drawAnimal(g, a, q, true); }
    });
    if (A.some(a => a.inMud)) {
      order.filter(i => A[i].inMud).forEach(i => drawAnimal(g, A[i], Q[i]));
      if (mud) { const f = .6; g.drawImage(mud, 0, mud.naturalHeight * f, mud.naturalWidth, mud.naturalHeight * (1 - f), mx, my + mh * f, mw, mh * (1 - f)); }   // the front rim hides their feet
    }
    const rb = im('ribbon'); if (rb && pts) { const rh = u() * .36, rw = rh * rb.naturalWidth / rb.naturalHeight, ky = ((L[0] || Rr[0])[1] + (Rr[0] || L[0])[1]) / 2; g.save(); g.translate(knotX, ky - rh * .12); g.rotate(Math.sin(st.t * 3) * .06 - st.vel * 5); g.drawImage(rb, -rw / 2, -rh * .12, rw, rh); g.restore(); }
    st.puffs = st.puffs.filter(p => p.t < 1); const du = im('dust'); if (du) st.puffs.forEach(p => { g.globalAlpha = (1 - p.t) * .9; const z = u() * p.z * (.5 + p.t * .8); g.drawImage(du, p.x - z / 2, p.y - z * .75, z, z * du.naturalHeight / du.naturalWidth); g.globalAlpha = 1; });
    const sp = im('splash'); if (sp) st.splashes = st.splashes.filter(p => p.t < 1 && (g.globalAlpha = p.t > .6 ? (1 - p.t) / .4 : 1, ((z, hh) => g.drawImage(sp, p.x - z / 2, gy - hh + u() * .08, z, hh))(u() * 1.5, u() * 1.15 * Math.sin(Math.min(1, p.t * 1.5) * Math.PI * .62)), g.globalAlpha = 1, true));
    const cup = im('cup'); if (st.cup && cup) { const z = u() * .46; g.save(); g.translate(X(st.cup.x), st.cup.y); g.rotate(Math.sin(st.t * 5) * .09); g.drawImage(cup, -z / 2, -z, z, z * cup.naturalHeight / cup.naturalWidth); g.restore(); }
  }

  /* ----- movement ----- */
  function frame(dt) {
    if (!st) return; st.t += dt; st.frames.push(dt); if (st.frames.length === 90) { if (!st.lowRes && st.frames.reduce((a, b) => a + b, 0) / 90 > .027) { st.lowRes = true; fit(); } st.frames.length = 0; }   // an old iPad: fewer pixels, same speed
    const was = st.off;
    if (st.pull) {
      const p = st.pull; p.t += dt / (p.slow || PULL); const t = Math.min(1, p.t), n = 3, a = Math.floor(t * n), f = (a + ease((t * n - a) * 1.25)) / n;   // three heaves
      st.off = st.from + (st.to - st.from) * Math.min(1, f);
      if (a !== p.a && a < n) { p.a = a; st.animals.filter(x => x.side !== p.w && !x.free).forEach(x => { const q = place(x); st.puffs.push({ x: q.gx, y: q.gy, t: 0, z: .42 }); }); }
      if (p.t >= 1) { st.off = st.to; st.done = { t: 0, w: p.w }; st.pull = null; if (!st.over) TugAudio.mix(st.cur && !st.cur.done ? 'soft' : 'full'); }
    }
    if (st.done && (st.done.t += dt) > 1) st.done = null;
    st.slack = st.slack.map(v => Math.max(0, v - dt));
    const give = (st.slack[0] > 0 ? 1 : 0) - (st.slack[1] > 0 ? 1 : 0);   // a wrong answer: that team wobbles and the rope gives a little (looks only)
    st.give += (give * .014 - st.give) * Math.min(1, dt * 7);
    st.jig = st.give + (st.dropped ? 0 : Math.sin(st.t * 2.1) * .0035 + Math.sin(st.t * 5.3) * .0016);
    st.vel = st.off - was; st.puffs.forEach(p => { p.t += dt * 1.6; }); st.splashes.forEach(p => { p.t += dt * 1.15; });
    st.animals.forEach(a => {
      if (a.step) { a.step(dt); return; }
      const t = st.t * (st.near ? 1.5 : 1) + a.ph, lead = st.p * (a.side ? 1 : -1), danger = st.near && lead < 0;
      let pose, rot;
      if (st.pull) { if (st.pull.w === a.side) { pose = (st.pull.t * 3) % 1 < .62 ? 'heave' : 'strain'; rot = -.1 * Math.sin(((st.pull.t * 3) % 1) * Math.PI); } else { pose = 'slip'; rot = .07 + Math.sin(st.t * 26 + a.ph) * .025; } }
      else if (st.slack[a.side] > 0) { pose = 'slip'; rot = Math.sin(st.t * 9 + a.ph) * .12; }
      else if (st.done && st.done.w === a.side) { pose = 'ready'; rot = -.03; a.y = Math.abs(Math.sin(st.done.t * 9 + a.ph)) * u() * .05; }
      else { const k = Math.floor(t / 1.7) % 3; pose = danger ? (k === 1 ? 'strain' : 'worry') : lead <= -2 && k === 0 ? 'worry' : k === 1 ? 'strain' : 'ready'; rot = Math.sin(t * 2.6) * .028 + (pose === 'strain' ? -.035 + Math.sin(st.t * 21 + a.ph) * .008 : 0); }
      if (!st.done) a.y = 0;
      a.pose = pose; a.rot += (rot - a.rot) * Math.min(1, dt * 14); a.sy = 1 + Math.sin(t * 2.6) * .012;
    });
    st.fx.frame(dt); draw();
  }

  /* ----- the ending ----- */
  function win(w) {
    st.over = true; T.winner = w; c.stopClock(); st.pull.slow = 1.5; st.wrap.style.setProperty('--pan', (w ? -8 : 8) + '%'); st.wrap.classList.add('fin'); TugAudio.stopMusic(.6);
    const losers = st.animals.filter(a => a.side !== w), winners = st.animals.filter(a => a.side === w), s = w ? -1 : 1;   // s: which way the losers' side lies
    c.later(() => {   // the last heave throws them off their feet
      TugAudio.play('fly', .5);
      losers.forEach((a, n) => {
        const q = place(a), x0 = q.gx / st.W - .5, x1 = [.0, -.052, .052][n], hi = st.H * (.2 + n * .045), D = .85 + n * .12; let t = -n * .16;
        Object.assign(a, { free: true, pose: 'fly', rot: 0, x: x0, y: 0 });
        a.step = dt => {
          t += dt; const k = clamp(t / D, 0, 1); a.x = x0 + (x1 - x0) * k; a.y = Math.sin(k * Math.PI) * hi + (1 - k) * u() * .1; a.rot = -.35 + k * .95;
          if (k === 1) splash(a, n);
        };
      });
    }, 1150);
    c.later(() => {   // the winners let go: they cheer, run to the mud and dance
      st.dropped = true; TugAudio.music('win'); TugAudio.play('bigcrowd', .42);
      winners.forEach((a, n) => {
        const q = place(a), x0 = q.gx / st.W - .5 - (a.side ? -1 : 1) * .03, x1 = -s * [.155, .255, .37][n]; let t = -n * .12;
        Object.assign(a, { free: true, x: x0 });
        a.step = dt => {
          t += dt; const k = ease(t / 1.1), b = Math.max(0, t) * 3.1 + n * .9, beat = Math.floor(b / Math.PI); a.x = x0 + (x1 - x0) * k;
          const j = Math.abs(Math.sin(b)); a.pose = beat % 4 < 2 ? 'cheer' : 'dance'; a.y = j * u() * (a.pose === 'cheer' ? .24 : .07); a.rot = a.pose === 'dance' ? Math.sin(b * 2) * .07 : 0; a.sy = .95 + j * .08; a.sx = 1.04 - j * .06;
        };
      });
    }, 2300);
    c.later(() => {
      st.banner = h('div', { class: 'tg-win', style: '--tc:' + T.cols[w] }, T.names[w] + ' wins!'); st.wrap.append(st.banner);
      const x = -s * .155, y1 = groundY() - u() * .78; let t = 0; st.cup = { x, y: -u() };
      const a = winners[0], old = a.step; a.step = dt => { old(dt); t += dt; const k = Math.min(1, t / .8); st.cup.x = a.x; st.cup.y = -u() + (y1 + u()) * (k < 1 ? k * k : 1) - a.y; };
      const party = n => { if (!st || n <= 0) return; st.fx.burst({ x: rand(.15, .85) * st.W, y: -10, w: st.W * .3, n: 22, cols: [T.cols[w], '#ffd23f', '#ffffff', '#ff8fab', '#70d6ff'], sp: st.H * .25, size: st.W * .014, life: 3, g: st.H * .34, drag: .9 }); c.later(() => party(n - 1), 420); }; party(14);
    }, 3300);
    c.later(() => { st.wrap.append(h('button', { class: 'g-btn pri tg-next', onclick: () => c.finish() }, 'Scores')); }, 4300);
    c.later(() => c.finish(), 14500);
  }
  function splash(a, n) {
    const q = X(a.x); a.inMud = true; a.pose = 'mud'; a.y = 0; a.rot = 0; let t = 0;
    st.splashes.push({ x: q, t: 0 }); TugAudio.play('mudsplash', .75, 1 - n * .07); if (n === 2) c.later(() => TugAudio.play('mudlaugh', .42), 650);
    const Z = 1.28, pan = T.winner ? -.08 : .08;   // the particles are in front of the zoomed scene
    st.fx.burst({ x: st.W / 2 + Z * (q - st.W / 2 + pan * st.W), y: st.H - Z * (st.H - groundY() + u() * .15), n: 16, cols: ['#8a5a32', '#75481f', '#a06d40'], sp: st.H * .55, up: st.H * .3, size: st.W * .008, life: 1.3, g: st.H * 1.5, shape: 'blob', drag: .4, spread: [Math.PI, Math.PI * 2] });
    st.wrap.classList.remove('bump'); void st.wrap.offsetWidth; st.wrap.classList.add('bump');
    a.step = dt => { t += dt; const k = Math.min(1, t / .55), e = 1 + Math.sin(k * Math.PI * 2.2) * .16 * (1 - k); a.sy = t < .12 ? .35 : e; a.sx = 2 - a.sy > 1.5 ? 1.2 : 2 - e; a.y = -u() * .02; if (t > .6) { a.sy = 1 + Math.abs(Math.sin(t * 7 + n)) * .045; a.sx = 1; a.rot = Math.sin(t * 4 + n * 2) * .04; } };
  }

  /* ----- the questions (as before) ----- */
  function round() {
    if (!st || st.over) return;
    const q = makeQuestion(nextItem(), c.pool, c.word, c.g.qtype, +c.g.choices || 3), pics = q.type === 'w2p';
    const cur = st.cur = { q, done: false, lock: [0, 0], sides: [] };
    const prompt = questionPrompt(q, c.word); cur.promptPic = q.type === 'p2w' ? prompt : prompt._pic || null;
    st.qbox.innerHTML = ''; st.qbox.append(prompt); st.qbox.classList.toggle('txt', !cur.promptPic); TugAudio.mix('soft');
    // the same answers on both sides, but in a different order so nobody can copy
    const orderA = q.options.slice(); let orderB = shuffle(q.options.slice());
    for (let t = 0; t < 12 && orderB.length > 1 && orderB.every((o, i) => o === orderA[i]); t++) orderB = shuffle(q.options.slice());
    [orderA, orderB].forEach((order, side) => {
      const el = st.sides[side]; el.innerHTML = ''; el.className = 'tg-side' + (pics ? ' pics n' + order.length : '');
      const btns = order.map(o => {
        const b = h('button', { class: 'tg-opt' + (!pics && c.word(o).length > 9 ? ' long' : '') + (!pics && c.word(o).length > 18 ? ' xlong' : ''), onpointerdown: e => { e.preventDefault(); tap(side, o, b); } }, pics ? pic(o, 'pfill pabs') : c.word(o));
        b._o = o; return b;
      });
      el.append(...btns); cur.sides.push(btns);
    });
    fit();
  }
  function tap(side, o, b) {
    const cur = st && st.cur; if (!cur || cur.done || st.over || b._dead || performance.now() < cur.lock[side]) return;
    if (same(o, cur.q.item)) {
      cur.done = true; c.sfx('correct');
      cur.sides.forEach(bs => bs.forEach(x => x.classList.add(same(x._o, cur.q.item) ? 'good' : 'dim')));
      c.say(cur.q.item);
      T.add(side, 1);   // T.onChange moves the rope and checks for a winner
      if (!st.over) c.later(round, 2500);
    } else {   // wrong: that answer is crossed out and the team waits 2 seconds
      b._dead = true; b.classList.add('dead'); TugAudio.play('wobble', .5);
      cur.lock[side] = performance.now() + 2000; st.slack[side] = 2;
      const lock = h('div', { class: 'tg-lock' }, 'Wait!', h('i')); st.sides[side].append(lock);
      c.later(() => lock.remove(), 2000);
    }
  }
  return {
    id: 'tug', teamTricks: false, name: 'Tug of war', icon: '', minItems: 3, allItems: true, noScore: true,
    blurb: 'Two teams, one question, one half of the screen each. Every right answer pulls the other team closer to the mud!',
    usable: hasVisual,
    options: [
      { key: 'qtype', label: 'Questions', choices: QTYPES, def: 'mix' },
      { key: 'choices', label: 'Answers', choices: [[2, '2'], [3, '3'], [4, '4']], def: 3 },
      { key: 'length', label: 'Game length', choices: [['short', 'Short'], ['medium', 'Medium'], ['long', 'Long']], def: 'medium' },
      { key: 'music', label: 'Music', choices: [['on', 'On'], ['off', 'Off']], def: 'on', more: true }
    ],
    init(ctx) {
      c = ctx; T = c.teams(2);
      st = { deck: [], last: null, cur: null, over: false, N: LEN[c.g.length] || 5, sides: [], p: 0, off: 0, from: 0, to: 0, jig: 0, give: 0, vel: 0, t: 0, squeeze: 1, slack: [0, 0], puffs: [], splashes: [], frames: [], heaveN: 0, im: {} };
      Object.keys(TUG_ART).forEach(k => { if (k !== 'bg') { const i = new Image(); i.src = TUG_ART[k]; st.im[k] = i; } });
      st.animals = TUG_TEAMS.flatMap((team, side) => team.map(([who, size], i) => ({ who, size, side, i, pose: 'ready', rot: 0, y: 0, ph: i * 1.1 + side * .6 })));
      st.cv = h('canvas', { class: 'tg-cv' }); st.g = st.cv.getContext('2d');
      st.sides = [0, 1].map(i => h('div', { class: 'tg-side', style: '--tc:' + T.cols[i] }));
      st.qbox = h('div', { class: 'tg-qbox' });
      const skip = h('button', { class: 'g-btn sm tg-skip', onclick: () => { if (st && !st.over && st.cur && !st.cur.done) round(); } }, 'Skip');
      st.scene = h('div', { class: 'tg-scene' }, h('img', { class: 'tg-bg', src: TUG_ART.bg, alt: '', draggable: 'false' }), st.cv);
      st.main = h('div', { class: 'tg-main' }, h('div', { class: 'tg-col', style: '--tc:' + T.cols[0] }, st.sides[0]), h('div', { class: 'tg-q' }, st.qbox, skip), h('div', { class: 'tg-col', style: '--tc:' + T.cols[1] }, st.sides[1]));
      st.wrap = h('div', { class: 'tg-wrap' }, st.scene, T.el, st.main); c.stage.append(st.wrap); st.fx = makeParticles(st.wrap);
      T.onChange = rope; c.onResize(fit);
      TugAudio.open(c.g.music !== 'off', ['pull1', 'pull2', 'slide', 'wobble', 'crowd', 'fly', 'mudsplash', 'mudlaugh', 'bigcrowd', 'music-field', 'music-fast', 'music-win']); ChunkVoice.preload('tug-');
    },
    start() { round(); c.loop(frame); TugAudio.music('field'); c.later(() => { if (st && !st.over) line('Ready? Pull!'); }, 350); },
    destroy() { TugAudio.close(); ChunkVoice.stop(); c = null; st = null; T = null; }
  };
})());
