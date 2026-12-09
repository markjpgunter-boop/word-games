'use strict';
/* ===================== MARBLE RACE (Dec 2026) =====================
   Idea from Kahoot's Marble Race (mechanics only; own look and name).
   Part 1: teams take turns to answer (picture card, say the word). Every right answer
   puts one marble in the team colour at the start (every team always gets at least one).
   Part 2: the gate opens and all the marbles race down a zig-zag marble run with bumps
   and pegs. Luck decides the race, so more marbles = more chances, but a team with one
   marble can still win. Score = marbles + race prizes (1st marble home +5, 2nd +3, 3rd +1).
   Own canvas physics (circles, pegs, sloping ramps). */
Games.register((() => {
  let c = null, st = null, T = null;
  const W = 160, H = 90, R = 2.3, G = 220;
  const PRIZES = [5, 3, 1];

  /* ----- the marble run ----- */
  function track() {
    // ramps: [x1, y1, x2, y2]; even ones run down to the right, odd ones down to the left
    const ramps = [[0, 14, 138, 26], [160, 36, 22, 47], [0, 57, 138, 68], [160, 76, 0, 87]];
    const segs = ramps.map(r => ({ x1: r[0], y1: r[1], x2: r[2], y2: r[3] }));
    segs.push({ x1: 0, y1: -20, x2: 0, y2: H }, { x1: W, y1: -20, x2: W, y2: 77 });
    const pegs = [];
    [[144, 29.5], [152, 29.5], [7, 50.5], [15, 50.5], [145, 69.5], [153, 69.5]].forEach(([x, y]) => pegs.push({ x: x + (Math.random() - 0.5) * 1.2, y, r: 1.4 }));
    // the last ramp runs to the left; the finish line is at its low end
    return { segs, pegs, finishX: 8 };
  }

  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * W / H), hh = w * H / W;
    const dpr = window.devicePixelRatio || 1;
    st.cv.style.width = w + 'px'; st.cv.style.height = hh + 'px';
    const cw = Math.round(w * dpr), ch = Math.round(hh * dpr);
    if (st.cv.width !== cw || st.cv.height !== ch) { st.cv.width = cw; st.cv.height = ch; }
    st.k = st.cv.width / W; draw();
  }
  function draw() {
    if (!st || !st.k) return;
    const x = st.ctx2, k = st.k;
    x.setTransform(k, 0, 0, k, 0, 0);
    x.fillStyle = '#cfe8f7'; x.fillRect(0, 0, W, H);
    // finish line: black and white squares at the bottom left
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#1b2a4e' : '#fff'; x.fillRect(st.tr.finishX - 2 + j * 1.5, 76 + i * 1.5, 1.5, 1.5); }
    // start gate
    x.fillStyle = st.racing ? 'rgba(232,134,43,.25)' : '#e8862b'; x.fillRect(46, 2, 1.6, 13.5);
    // ramps
    x.lineCap = 'round'; x.strokeStyle = '#8a5a2b'; x.lineWidth = 2.4;
    st.tr.segs.forEach(s => { if (s.x1 === s.x2) return; x.beginPath(); x.moveTo(s.x1, s.y1 + 1.2); x.lineTo(s.x2, s.y2 + 1.2); x.stroke(); });
    // pegs and bumps
    st.tr.pegs.forEach(p => { x.fillStyle = p.bump ? '#8a5a2b' : '#ffffff'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, Math.PI * 2); x.fill(); if (!p.bump) { x.strokeStyle = '#1b2a4e'; x.lineWidth = 0.4; x.stroke(); } });
    // marbles
    st.marbles.forEach(m => {
      x.fillStyle = '#1b2a4e'; x.beginPath(); x.arc(m.x, m.y, R + 0.35, 0, Math.PI * 2); x.fill();
      x.fillStyle = T.cols[m.team]; x.beginPath(); x.arc(m.x, m.y, R, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(m.x - 0.7, m.y - 0.8, 0.65, 0, Math.PI * 2); x.fill();
      if (m.place) { x.fillStyle = '#1b2a4e'; x.font = '3.2px "Lilita One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(m.place), m.x, m.y + 4.6); }
    });
  }
  /** Where the marbles wait before the race: in a heap behind the gate, top left. */
  function waiting() {
    st.marbles.forEach((m, i) => { m.x = 4 + (i % 9) * 4.6; m.y = 13.5 - Math.floor(i / 9) * 4.4; m.vx = m.vy = 0; });
    draw();
  }
  /* ----- physics ----- */
  function collideSeg(m, s) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1, L2 = dx * dx + dy * dy;
    let t = ((m.x - s.x1) * dx + (m.y - s.y1) * dy) / L2; t = Math.max(0, Math.min(1, t));
    const px = s.x1 + dx * t, py = s.y1 + dy * t, ex = m.x - px, ey = m.y - py, d = Math.hypot(ex, ey);
    if (d >= R || d === 0) return;
    const nx = ex / d, ny = ey / d; m.x = px + nx * R; m.y = py + ny * R;
    const vn = m.vx * nx + m.vy * ny;
    if (vn < 0) { m.vx -= 1.25 * vn * nx; m.vy -= 1.25 * vn * ny; }
    m.vx *= 0.9995; m.vy *= 0.9995;
  }
  function step(dt) {
    if (!st || !st.racing) return;
    dt = Math.min(dt, 0.04); st.time += dt;
    const sub = 8, h1 = dt / sub, ms = st.marbles.filter(m => !m.done);
    for (let s = 0; s < sub; s++) {
      ms.forEach(m => {
        m.vy += G * h1;
        const sp = Math.hypot(m.vx, m.vy); if (sp > 85) { m.vx *= 85 / sp; m.vy *= 85 / sp; }
        m.x += m.vx * h1; m.y += m.vy * h1;
        st.tr.segs.forEach(sg => collideSeg(m, sg));
        st.tr.pegs.forEach(p => {
          const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy), min = R + p.r;
          if (d >= min || d === 0) return;
          const nx = dx / d, ny = dy / d; m.x = p.x + nx * min; m.y = p.y + ny * min;
          const vn = m.vx * nx + m.vy * ny;
          if (vn < 0) { m.vx -= 1.55 * vn * nx; m.vy -= 1.55 * vn * ny; m.vx += (Math.random() - 0.5) * 10; if (Math.abs(vn) > 12 && Math.random() < 0.3) c.sfx('tick'); }
        });
      });
      // marbles bump into each other
      for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
        const a = ms[i], b = ms[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= 2 * R || d === 0) continue;
        const nx = dx / d, ny = dy / d, o = (2 * R - d) / 2;
        a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv < 0) { const imp = -0.9 * rv; a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny; }
      }
    }
    ms.forEach(m => {
      if (m.y > H + 4 || m.x < -4 || m.x > W + 4 || m.y < -30) { m.x = 10 + Math.random() * 20; m.y = 6; m.vx = 4; m.vy = 0; }   // lost? back to the start
      if (m.x < st.tr.finishX && m.y > 74) finishLine(m);
      if (Math.hypot(m.vx, m.vy) < 2) { m.still = (m.still || 0) + dt; if (m.still > 0.6) { m.vx += (level(m) % 2 ? -1 : 1) * 20; m.vy -= 10; m.still = 0; } } else m.still = 0;
    });
    // commentary: who is in front?
    st.say -= dt;
    if (st.say <= 0 && !st.order.length) {
      st.say = 1.6;
      const lead = ms.slice().sort((a, b) => prog(b) - prog(a))[0];
      if (lead && lead.team !== st.lastLead) { st.lastLead = lead.team; st.msg.replaceChildren(chip(lead.team), T.names[lead.team] + ' is in front!'); }
    }
    draw();
    if (st.order.length >= Math.min(3, st.marbles.length) || st.time > 45) endRace();
  }
  /** How far along the run a marble is. */
  const level = m => m.y < 30 ? 0 : m.y < 51 ? 1 : m.y < 71 ? 2 : 3;
  function prog(m) {
    const lv = level(m);
    return lv * 200 + (lv % 2 ? W - m.x : m.x);
  }
  function finishLine(m) {
    m.done = true; st.order.push(m); m.place = st.order.length;
    m.x = W - 6 - (st.order.length - 1) * 7; m.y = 7; m.vx = m.vy = 0;
    c.sfx(m.place === 1 ? 'fanfare' : 'ding');
    st.msg.replaceChildren(chip(m.team), (m.place === 1 ? 'First home: ' : m.place === 2 ? 'Second: ' : 'Third: ') + T.names[m.team] + '!');
  }
  function endRace() {
    if (st.ended) return;
    st.ended = true; st.racing = false;
    st.order.forEach((m, i) => T.add(m.team, PRIZES[i] || 0));
    const w = st.order[0];
    c.later(() => {
      if (!st) return;
      st.msg.replaceChildren(...(w ? [chip(w.team), T.names[w.team] + ' wins the race! +' + PRIZES[0]] : ['What a race!']));
      st.set(gbtn('Finish', () => c.finish(), true));
    }, 1200);
  }

  /* ----- part 1: questions ----- */
  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  function nextTurn() {
    if (!st) return;
    if (st.turn >= st.total) return readyRace();
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; T.setTurn(st.team);
    st.it = st.deck[(st.turn - 1) % st.deck.length];
    const show = c.g.show || 'pic';
    st.card.replaceChildren(...[
      show !== 'word' && hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : null,
      show !== 'pic' || !hasPic(st.it) ? h('div', { class: 'bc-word' + (show === 'word' || !hasPic(st.it) ? ' solo' : '') }, clueText(st.it) || c.word(st.it)) : null].filter(Boolean));
    st.q.classList.add('on');
    st.msg.replaceChildren(chip(st.team), T.names[st.team]);
    st.set(gbtn('Word', () => { c.say(st.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); }),
      gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function wrong() {
    c.record(st.it, false); c.sfx('aww'); st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'No marble this time!');
    c.later(nextTurn, 1300);
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('pop'); st.q.classList.remove('on'); st.set();
    addMarble(st.team);
    st.msg.replaceChildren(chip(st.team), 'A marble for ' + T.names[st.team] + '!');
    c.later(nextTurn, 1300);
  }
  function addMarble(team) { st.marbles.push({ team, x: 0, y: 0, vx: 0, vy: 0 }); T.add(team, 1); waiting(); }
  function readyRace() {
    T.setTurn(-1);
    for (let i = 0; i < T.n; i++) if (!st.marbles.some(m => m.team === i)) addMarble(i);   // everyone races
    st.marbles = shuffle(st.marbles); waiting();
    st.msg.textContent = st.marbles.length + ' marbles. Ready?';
    c.sfx('fanfare');
    st.set(gbtn('Race!', race, true));
  }
  function race() {
    st.set(); st.racing = true; st.time = 0; st.say = 0.4; st.order = []; st.lastLead = -1;
    st.marbles.forEach(m => { m.vx = 6 + Math.random() * 6; m.vy = 0; });
    c.sfx('whistle'); st.msg.textContent = 'Go!';
  }

  return {
    id: 'marblerace', name: 'Marble race', icon: '🔵', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual, teamTricks: false,
    blurb: 'Every right answer wins a marble for your team. Then all the marbles race! More marbles, more chances.',
    options: [
      { key: 'turns', label: 'Questions', choices: [['3', '3 each'], ['5', '5 each'], ['8', '8 each']], def: '5' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, deck: shuffle(c.items.slice()), marbles: [], order: [], tr: track() };
      st.total = T.n * (+c.g.turns || 5);
      st.msg = h('div', { class: 'mm-msg' });
      st.cv = h('canvas', { class: 'mr-cv' }); st.ctx2 = st.cv.getContext('2d');
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.cv, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
      c.loop(step);
    },
    start() { layout(); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
