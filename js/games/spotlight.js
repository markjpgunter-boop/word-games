'use strict';
/* ===================== SPOTLIGHT (Dec 2026) =====================
   Mark's keyhole idea, rebuilt from the Gemini draft. The picture sits in the dark
   and a round torch beam drifts slowly over it (or the teacher drags it). The class
   shouts the word; Wider makes the beam bigger, Reveal lights the whole picture.
   Teacher-paced like the other ★ Youngest reveal games, so no star score.
   Uses bigCard / shell / gbtn from peek-a-boo.js (loaded earlier). */
Games.register((() => {
  let c = null, st = null;
  /* beam radius as a share of the box width */
  const SIZES = { s: 0.13, m: 0.19, l: 0.27 }, WIDER = 1.4, MAX_R = 0.5;
  const SPEED = { slow: 0.07, normal: 0.12 };   // box widths per second

  function layout() {
    if (!st || !st.box) return;
    fitBox(st.box, st.ui.area, 1.15);
    draw();
  }
  /** Put the beam where st says (fractions of the box), in pixels. */
  function draw() {
    if (!st || !st.box) return;
    const W = st.box.clientWidth, H = st.box.clientHeight;
    const r = (st.lit ? 1.6 : st.r) * W;
    const b = st.beam.style;   // centred on (left, top) by CSS, so widening grows from the middle
    b.width = b.height = (2 * r) + 'px';
    b.left = (st.x * W) + 'px'; b.top = (st.y * H) + 'px';
  }
  /** Keep the beam's centre over the picture (a little in from the edges). */
  function clampPos() {
    const m = Math.min(0.42, st.r * 0.6);
    st.x = Math.max(m, Math.min(1 - m, st.x)); st.y = Math.max(m, Math.min(1 - m, st.y));
  }
  function newTarget() {
    const m = Math.min(0.42, st.r * 0.6);
    let tx, ty, n = 0;
    do { tx = m + Math.random() * (1 - 2 * m); ty = m + Math.random() * (1 - 2 * m); n++; }
    while (n < 8 && Math.hypot(tx - st.x, ty - st.y) < 0.3);   // go somewhere new, not next door
    st.tx = tx; st.ty = ty;
  }
  /** Slow, smooth wander: steer towards a target point, pick a new one on arrival. */
  function tick(dt) {
    if (!st || st.lit || st.drag || !st.drift || performance.now() < st.pauseUntil) { if (st) st.vx = st.vy = 0; return; }
    const dx = st.tx - st.x, dy = st.ty - st.y, d = Math.hypot(dx, dy);
    if (d < 0.04) return newTarget();
    const sp = SPEED[c.g.speed] || SPEED.slow, k = Math.min(1, dt * 1.6);
    st.vx += (dx / d * sp - st.vx) * k; st.vy += (dy / d * sp - st.vy) * k;
    st.x += st.vx * dt; st.y += st.vy * dt; clampPos(); draw();
  }

  /* ----- the teacher can drag the beam (drift pauses, then carries on from there) ----- */
  function pointAt(e) {
    const rc = st.box.getBoundingClientRect();
    st.x = (e.clientX - rc.left) / rc.width; st.y = (e.clientY - rc.top) / rc.height; clampPos(); draw();
  }
  function down(e) {
    if (!st || st.lit) return;
    st.drag = e.pointerId; st.box.setPointerCapture && st.box.setPointerCapture(e.pointerId);
    st.beam.classList.add('moving'); pointAt(e); e.preventDefault();
  }
  function move(e) { if (st && st.drag === e.pointerId) pointAt(e); }
  function up(e) {
    if (!st || st.drag !== e.pointerId) return;
    st.drag = null; st.beam.classList.remove('moving');
    st.pauseUntil = performance.now() + 1500; st.vx = st.vy = 0; newTarget();
  }

  function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i]; st.it = it; st.lit = false; st.widened = 0;
    st.r = SIZES[c.g.beam] || SIZES.m;
    c.progress(st.i + 1, c.items.length);
    st.box.classList.add('snap'); st.box.classList.remove('lit');   // the dark comes back at once
    st.inside.innerHTML = ''; st.inside.append(bigCard(it, c.word(it), false));
    st.x = 0.2 + Math.random() * 0.6; st.y = 0.2 + Math.random() * 0.6; clampPos(); newTarget();
    st.pauseUntil = performance.now() + 400;
    draw(); void st.box.offsetWidth; st.box.classList.remove('snap');
    st.ui.msg.textContent = 'What is it?';
    buttons(); layout();
  }
  function buttons() {
    st.ui.set(
      gbtn('Wider', wider),
      gbtn('Reveal', reveal, true));
    st.ui.btns.firstChild.disabled = st.r * WIDER > MAX_R + 0.001;
  }
  function wider() {
    if (st.lit) return;
    st.r = Math.min(MAX_R, st.r * WIDER); st.widened++; clampPos(); draw(); c.sfx('place');
    buttons();
  }
  function reveal() {
    if (st.lit) return;
    st.lit = true; st.box.classList.add('lit'); draw();
    st.inside.innerHTML = ''; st.inside.append(bigCard(st.it, c.word(st.it), true));
    c.sfx('win'); c.say(st.it); c.record(st.it, true, st.widened ? '' : 'small beam');
    st.ui.msg.textContent = c.word(st.it) + '!'; st.i++;
    st.ui.set(gbtn(st.i >= c.items.length ? 'Finish' : 'Next', next, true));
  }

  return {
    id: 'spotlight', name: 'Spotlight', icon: '🔦', minItems: 1, noScore: true, listAnswered: true, usable: hasPic,
    blurb: 'The picture is in the dark. A torch beam moves over it. What is it?',
    options: [
      { key: 'beam', label: 'Beam', choices: [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']], def: 'm' },
      { key: 'move', label: 'Move', choices: [['drift', 'Drifts'], ['drag', 'I drag it']], def: 'drift' },
      { key: 'speed', label: 'Speed', choices: [['slow', 'Slow'], ['normal', 'Normal']], def: 'slow' }
    ],
    init(ctx) {
      c = ctx; st = { i: 0, x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0, r: SIZES.m, drag: null, pauseUntil: 0, drift: c.g.move !== 'drag' };
      st.ui = shell(c, 'sl-area');
      st.inside = h('div', { class: 'sl-inside' });
      st.beam = h('div', { class: 'sl-beam' });
      st.box = h('div', { class: 'sl-box' }, st.inside, h('div', { class: 'sl-dark' }, st.beam));
      st.box.addEventListener('pointerdown', down);
      st.box.addEventListener('pointermove', move);
      st.box.addEventListener('pointerup', up);
      st.box.addEventListener('pointercancel', up);
      st.ui.area.append(st.box); c.onResize(layout); layout();
      c.loop(tick);
    },
    start() { next(); },
    destroy() { c = null; st = null; }
  };
})());
