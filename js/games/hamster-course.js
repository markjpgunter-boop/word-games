'use strict';
/* ===================== HAMSTER COURSE (10 Dec 2026) =====================
   The race course and its physics for Marble race (the Hamster Grand Prix). No drawing and no page code in this
   file, so a simulation can run it on its own. The pieces come from Mark's own Gravity Picker: pegs, bumpers, ramps,
   belts, trampolines, flippers, spinners, the Pit Stop that lets everyone catch up, and the boss at the end.
   HamCourse.build(length)      → course: walls, pegs, bumpers, spinners, flippers, pits, zones, finish
   HamCourse.racer(team, id, r, x, y)  → one ball (drop it in above the gate, it falls into the heap); size(n) = its radius
   HamCourse.step(R, h)         → one small time step; R = { C, balls, t, open, home, ev } and R.ev collects what happened
   Units: the course is 600 wide. A new piece = one function in PIECES; each zone has its own pieces in ZONES.
   Times measured with 360 simulated races (first three home): Short about 25 s, Normal about 40 s, Long about 65 s. */
const HamCourse = (() => {
  const W = 600, G = 900, VMAX = 780, GATE = 190, rnd = Math.random, TAU = Math.PI * 2;
  let C = null, oy = 0, mir = false, zone = 'bed';
  const X = x => (mir ? W - x : x);
  const wall = (ax, ay, bx, by, r, o) => { const w = Object.assign({ ax: X(ax), ay: ay + oy, bx: X(bx), by: by + oy, r: r || 8, zone, k: 'wall' }, o); w.y0 = Math.min(w.ay, w.by) - 40; w.y1 = Math.max(w.ay, w.by) + 40; C.walls.push(w); return w; };
  const peg = (x, y, r) => C.pegs.push({ x: X(x), y: y + oy, r: r || 11, zone, a: rnd() * 6, hit: 0 });
  const bump = (x, y, r, o) => C.bumpers.push(Object.assign({ x: X(x), bx: X(x), y: y + oy, r, zone, flash: 0, sway: 0, ph: rnd() * 6 }, o));
  const spin = (x, y, len, w, arms) => C.spinners.push({ x: X(x), y: y + oy, len, w: mir ? -w : w, arms, a: rnd() * 3, zone });
  const flip = (x, y, len, rest, up, T, off) => { if (mir) { rest = Math.PI - rest; up = Math.PI - up; } C.flippers.push({ x: X(x), y: y + oy, len, rest, up, T, off, a: rest, w: 0, zone }); };
  const belt = (ax, y, bx, v) => wall(ax, y, bx, y, 10, { k: 'belt', v });
  const pad = (ax, y, bx) => wall(ax, y, bx, y, 8, { k: 'pad', flash: 0 });
  const PIECES = {
    pegs() { for (let i = 0; i < 5; i++) { const y = 50 + i * 68; if (i % 2) for (let x = 124; x <= 476; x += 88) peg(x, y); else for (let x = 80; x <= 520; x += 88) peg(x, y); } return 385; },
    zigzag() { wall(10, 25, 430, 105); bump(566, 112, 24); wall(590, 185, 170, 265); bump(34, 272, 24); wall(10, 345, 430, 425); return 470; },
    ramps() { for (let i = 0; i < 4; i++) { const y = 25 + i * 112; if (i % 2) wall(590, y, 175, y + 52); else wall(10, y, 425, y + 52); } return 465; },
    balls() { wall(10, 20, 175, 130); wall(590, 20, 425, 130); bump(300, 190, 34); bump(165, 300, 34); bump(435, 300, 34); bump(300, 410, 34); return 500; },
    tramps() { pad(95, 120, 235); pad(365, 120, 505); pad(225, 265, 375); peg(52, 210); peg(548, 210); peg(130, 300); peg(470, 300); return 375; },
    belts() { belt(120, 75, 480, 185); belt(588, 200, 235, 185); belt(12, 325, 365, 185); return 400; },
    flips() { wall(10, 30, 150, 190); wall(590, 30, 450, 190); flip(162, 205, 105, .45, -.5, 1.5, 0); flip(438, 205, 105, Math.PI - .45, Math.PI + .5, 1.5, .75); bump(300, 105, 24); return 330; },
    spins() { spin(175, 110, 82, 2.3, 1); spin(425, 110, 82, -2.3, 1); spin(300, 285, 105, 1.8, 2); peg(62, 240); peg(538, 240); return 420; },
    mill() { spin(300, 140, 112, -1.6, 2); bump(105, 90, 26); bump(495, 90, 26); for (const x of [75, 165, 255, 345, 435, 525]) peg(x, 290); return 340; },
    sway() { bump(190, 80, 27, { sway: 120 }); bump(410, 195, 27, { sway: 120 }); bump(300, 310, 27, { sway: 170 }); for (const x of [70, 530]) { peg(x, 140); peg(x, 255); } return 385; },
    ring() { for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .39; peg(300 + Math.cos(a) * 135, 185 + Math.sin(a) * 135); } bump(300, 185, 34); wall(10, 130, 70, 175); wall(590, 130, 530, 175); return 380; }
  };
  const ZONES = { bed: ['pegs', 'zigzag', 'tramps', 'balls', 'flips'], garden: ['ring', 'ramps', 'mill', 'sway', 'pegs'], fair: ['belts', 'spins', 'flips', 'balls', 'zigzag', 'sway'] };
  const LENGTH = { short: [1, 2, 2], normal: [3, 3, 4], long: [2, 2, 2, 2, 3, 3] };   // pieces in each place; Long goes round the three places twice
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function build(len) {
    C = { walls: [], pegs: [], bumpers: [], spinners: [], flippers: [], pits: [], zones: [], W, gate: GATE }; mir = false; let y = 0;
    const n = LENGTH[len] || LENGTH.normal, lapped = n.map((_, i) => ['bed', 'garden', 'fair'][i % 3]);
    lapped.forEach((z, i) => {
      zone = z; const y0 = y; oy = y; mir = false;
      if (!i) { wall(10, GATE, 590, GATE, 7, { k: 'gate' }); y += GATE + 30; }
      mix(ZONES[z].slice()).slice(0, n[i]).forEach(p => { oy = y; mir = rnd() < .5; y += PIECES[p](); });
      if (i < lapped.length - 1) { oy = y; mir = false; const p = { y: y + 210, open: false, t0: 0, openAt: 0, zone: z }; C.pits.push(p); wall(12, 210, 588, 210, 9, { k: 'pit', pit: p }); y += 250; }
      C.zones.push({ k: z, y0, y1: y });
    });
    // the cat sits in the last gap, then the finish line
    zone = 'fair'; oy = y; mir = false; wall(10, 10, 195, 170); wall(590, 10, 405, 170); wall(195, 170, 195, 262); wall(405, 170, 405, 262);
    bump(300, 118, 46, { boss: true }); C.boss = C.bumpers[C.bumpers.length - 1]; C.finish = y + 285; C.H = y + 530; wall(10, 480, 590, 480, 12, { k: 'floor' }); C.zones[C.zones.length - 1].y1 = C.H;
    wall(10, -600 - oy, 10, C.H - oy, 6, { k: 'side' }); wall(590, -600 - oy, 590, C.H - oy, 6, { k: 'side' }); C.walls.splice(-2).forEach(w => { w.y0 = -1e9; w.y1 = 1e9; });   // the sides are handled in step()
    const out = C; C = null; return out;
  }
  /** How big the balls are: smaller when there are a lot of them. */
  const size = n => (n > 22 ? 19 : n > 14 ? 23 : 27);
  const racer = (team, id, r, x, y) => ({ team, id, r, x, y, vx: 0, vy: 0, a: 0, done: false, maxY: 0, last: 0, slow: 0, hits: 0, scare: 0 });
  let CX = 0, CY = 0;
  function near(ax, ay, bx, by, px, py) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy; let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; CX = ax + dx * t; CY = ay + dy * t; }
  function hit(b, qx, qy, rad, e, sx, sy) {
    let dx = b.x - qx, dy = b.y - qy; const m = b.r + rad, d2 = dx * dx + dy * dy; if (d2 >= m * m) return null;
    let d = Math.sqrt(d2); if (d < 1e-4) { dx = 0; dy = -1; d = 1; } const nx = dx / d, ny = dy / d; b.x = qx + nx * m; b.y = qy + ny * m;
    const vn = (b.vx - sx) * nx + (b.vy - sy) * ny; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; } return { nx, ny, imp: -vn };
  }
  function step(R, h) {
    const C = R.C, ev = R.ev; R.t += h; const act = R.balls; let lead = 0, tail = 1e9; act.forEach(b => { if (b.done) return; if (b.y > lead) lead = b.y; if (b.y < tail) tail = b.y; });
    C.flippers.forEach(f => { const t = (R.t + f.off) % f.T; let p = 0, dp = 0; if (t < .1) { p = t / .1; dp = 10; } else if (t < .25) p = 1; else if (t < .55) { p = 1 - (t - .25) / .3; dp = -1 / .3; } f.a = f.rest + (f.up - f.rest) * p; f.w = (f.up - f.rest) * dp; });
    C.spinners.forEach(s => { s.a += s.w * h; });
    C.bumpers.forEach(u => { if (u.boss) u.x = u.bx + 62 * Math.sin(R.t * 1.25); else if (u.sway) u.x = Math.max(60, Math.min(540, u.bx + u.sway * Math.sin(R.t * .9 + u.ph))); u.flash = Math.max(0, u.flash - h * 4); });
    C.pegs.forEach(p => { if (p.hit > 0) p.hit = Math.max(0, p.hit - h * 5); });
    const pit = C.pits.find(p => !p.open) || null;
    act.forEach(b => {
      b.vy += G * (lead - b.y > 500 ? 1.22 : 1) * h; b.vx *= 1 - .25 * h; const v = Math.hypot(b.vx, b.vy); if (v > VMAX) { b.vx *= VMAX / v; b.vy *= VMAX / v; }
      b.x += b.vx * h; b.y += b.vy * h; b.a += b.vx / b.r * h; b.scare = Math.max(0, b.scare - h);
    });
    for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
      const a = act[i], c = act[j], dx = c.x - a.x, dy = c.y - a.y, m = a.r + c.r, d2 = dx * dx + dy * dy; if (d2 >= m * m || !d2) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = (m - d) / 2; a.x -= nx * o; a.y -= ny * o; c.x += nx * o; c.y += ny * o;
      const vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny; if (vn < 0) { const J = -1.5 * vn / 2; a.vx -= J * nx; a.vy -= J * ny; c.vx += J * nx; c.vy += J * ny; }
    }
    act.forEach(b => {
      const solid = !(b.ghost > R.t);
      C.walls.forEach(w => {
        if (b.y < w.y0 || b.y > w.y1 || (w.k === 'gate' && R.open) || (w.k === 'pit' && w.pit.open) || (!solid && w.k !== 'pit')) return; near(w.ax, w.ay, w.bx, w.by, b.x, b.y);
        if (w.k === 'belt') { const s = Math.sign(w.bx - w.ax) * w.v, r = hit(b, CX, CY, w.r, .15, s, 0); if (r && r.ny < -.4) b.vx += (s - b.vx) * Math.min(1, 12 * h); return; }
        const r = hit(b, CX, CY, w.r, .32, 0, 0); if (r && w.k === 'pad' && r.ny < -.5 && R.open && R.t - b.last < 4) { b.vy = -Math.max(470, Math.abs(b.vy)); b.vx += (rnd() - .5) * 330; w.flash = 1; ev.push(['pad', b]); }
      });
      if (solid) {
        C.pegs.forEach(p => { if (Math.abs(b.y - p.y) > 45) return; const r = hit(b, p.x, p.y, p.r, .45, 0, 0); if (r && r.imp > 60) { p.hit = 1; b.vx += (rnd() - .5) * 40; } });
        C.bumpers.forEach(u => {
          if (Math.abs(b.y - u.y) > 90) return; const r = hit(b, u.x, u.y, u.r, .5, 0, 0); if (!r) return; u.flash = 1;
          if (u.boss) { if (R.t - (b.lastBoss || -9) > .3) b.hits++; b.lastBoss = R.t; if (b.hits > 2) return; const ny = Math.min(r.ny, -.6), l = Math.hypot(r.nx, ny); b.vx = r.nx / l * 640; b.vy = ny / l * 640; b.scare = 1; ev.push(['boss', b]); return; }
          if (R.t - b.last > 4) return; const vn = b.vx * r.nx + b.vy * r.ny; if (vn < 400) { b.vx += r.nx * (400 - vn); b.vy += r.ny * (400 - vn); } b.scare = .5; ev.push(['bump', b]);
        });
      }
      C.spinners.forEach(s => { if (!solid || Math.abs(b.y - s.y) > s.len + 40) return; hit(b, s.x, s.y, 13, .4, 0, 0); for (let k = 0; k < s.arms; k++) { const a = s.a + k * Math.PI / 2, ux = Math.cos(a) * s.len, uy = Math.sin(a) * s.len; near(s.x - ux, s.y - uy, s.x + ux, s.y + uy, b.x, b.y); hit(b, CX, CY, 8, .45, -s.w * (CY - s.y), s.w * (CX - s.x)); } });
      C.flippers.forEach(f => { if (!solid || Math.abs(b.y - f.y) > f.len + 40) return; near(f.x, f.y, f.x + Math.cos(f.a) * f.len, f.y + Math.sin(f.a) * f.len, b.x, b.y); hit(b, CX, CY, 10, .3, -f.w * (CY - f.y), f.w * (CX - f.x)); });
      if (b.x < 16 + b.r) { b.x = 16 + b.r; if (b.vx < 0) b.vx *= -.5; } if (b.x > W - 16 - b.r) { b.x = W - 16 - b.r; if (b.vx > 0) b.vx *= -.5; }
      if (!R.open || b.done) { b.last = R.t; return; }
      if (b.y > b.maxY + 20) { b.maxY = b.y; b.last = R.t; }
      const wait = pit && b.y > pit.y - 320 && b.y < pit.y; if (wait) { b.last = R.t; b.slow = 0; return; }
      b.slow = Math.hypot(b.vx, b.vy) < 35 ? b.slow + h : Math.max(0, b.slow - h);
      if (R.t - b.last > 6) { b.ghost = R.t + .6; b.last = R.t; b.vx *= .3; b.vy = Math.max(b.vy, 260); ev.push(['ghost', b]); }   // trapped: it slips through
      if (b.slow > 1.2) { b.vy = -330; b.vx = (rnd() < .5 ? -1 : 1) * (150 + rnd() * 140); b.slow = 0; }
      if (b.y > C.finish) { b.done = true; b.place = ++R.home; b.time = R.t; ev.push(['home', b]); }
    });
    if (pit && R.open) {   // red light when the leader arrives, green when the last one is near (or after 3.5 seconds)
      if (!pit.t0 && lead > pit.y - 60) { pit.t0 = R.t; ev.push(['stop', pit]); }
      if (pit.t0 && !pit.openAt && ((R.t - pit.t0 > 1.3 && tail > pit.y - 330) || R.t - pit.t0 > 3.5)) { pit.openAt = R.t + .7; ev.push(['amber', pit]); }
      if (pit.openAt && R.t >= pit.openAt) { pit.open = true; act.forEach(b => { b.last = R.t; b.slow = 0; b.vx += (rnd() - .5) * 120; }); ev.push(['go', pit]); }
    }
  }
  return { W, build, size, racer, step };
})();
