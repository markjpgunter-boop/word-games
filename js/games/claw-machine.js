'use strict';
/* ===================== CLAW MACHINE (Dec 2026) =====================
   Idea from Blooket's Claw Mania (via the Gemini platforms report; mechanics only, own look).
   The set's pictures are prizes in a toy claw machine. Teams take turns: the claw swings
   left and right, the class shouts "Stop! Drop!" and the teacher taps Drop. The claw goes
   down and tries to grab the prize below it (it can slip!). A prize that reaches the chute
   comes up big: the team says the word. Right = the team keeps it (+1). Wrong = it goes back.
   Pictures: Gemini (pics/claw/: machine inside, claw open and shut). */
const CW_ART = { bg: 'pics/claw/machine.webp', open: 'pics/claw/claw-open.webp', shut: 'pics/claw/claw-shut.webp' };
Games.register((() => {
  let c = null, st = null, T = null;
  const RAIL = 23, CHUTE_X = 21, MIN_X = 37, MAX_X = 87;   // % of the machine (x of width, y of height)
  const PW = 9, PH = PW * 16 / 9;                          // prize size: % of width / % of height
  const SLOTS = [];
  for (let i = 0; i < 6; i++) SLOTS.push({ x: 38 + i * 9.6, y: 89 - PH / 2, row: 0 });
  for (let i = 0; i < 5; i++) SLOTS.push({ x: 42.8 + i * 9.6, y: 89 - PH * 1.4, row: 1 });
  const COLS = ['#ff6b6b', '#ffd23f', '#4dabf7', '#69db7c', '#f783ac', '#ffa94d', '#9775fa'];

  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.box.style.width = w + 'px'; st.box.style.height = w * 9 / 16 + 'px';
  }
  function placeClaw() {
    st.cable.style.left = st.cx + '%'; st.cable.style.top = RAIL + '%'; st.cable.style.height = (st.cy - RAIL) + '%';
    st.hand.style.left = st.cx + '%'; st.hand.style.top = st.cy + '%';
    if (st.held) { st.held.el.style.left = st.cx + '%'; st.held.el.style.top = (st.cy + PH * 0.62) + '%'; }
  }
  function putPrize(p) { p.el.style.left = p.slot.x + '%'; p.el.style.top = p.slot.y + '%'; }

  /* ----- the claw's moves ----- */
  function step(dt) {
    if (!st) return;
    const m = st.mode;
    if (m === 'swing') {
      st.cx += st.dir * st.speed * dt;
      if (st.cx > MAX_X) { st.cx = MAX_X; st.dir = -1; }
      if (st.cx < MIN_X) { st.cx = MIN_X; st.dir = 1; }
    } else if (m === 'down') {
      st.cy = Math.min(st.ty, st.cy + 55 * dt);
      if (st.cy >= st.ty) { st.mode = 'wait'; c.later(grab, 300); }
    } else if (m === 'up') {
      st.cy = Math.max(RAIL + 6, st.cy - 45 * dt);
      if (st.held && st.slip && st.cy < st.slipAt) drop();
      if (st.cy <= RAIL + 6) {
        if (st.held) st.mode = 'home';
        else { st.mode = 'wait'; c.later(missed, 200); }
      }
    } else if (m === 'home') {
      st.cx = Math.max(CHUTE_X, st.cx - 40 * dt);
      if (st.cx <= CHUTE_X) { st.mode = 'wait'; c.later(release, 250); }
    }
    placeClaw();
  }
  function tapDrop() {
    if (st.mode !== 'swing') return;
    c.sfx('select'); st.set();
    // the prize under the claw: the nearest one, top row first
    const under = st.prizes.filter(p => !p.gone && Math.abs(p.slot.x - st.cx) < PW * 0.55)
      .sort((a, b) => b.slot.row - a.slot.row || Math.abs(a.slot.x - st.cx) - Math.abs(b.slot.x - st.cx))[0];
    st.target = under || null;
    st.ty = under ? under.slot.y - PH * 0.62 : 70;
    st.mode = 'down';
    st.msg.replaceChildren(chip(st.team), 'Down it goes…');
  }
  function grab() {
    if (!st) return;
    st.clawImg.src = CW_ART.shut; c.sfx('lock');
    if (st.target) {
      st.held = st.target; st.held.el.classList.add('held');
      st.slip = Math.random() > st.grip; st.slipAt = RAIL + 6 + Math.random() * (st.cy - RAIL - 10);
    }
    c.later(() => { if (st) st.mode = 'up'; }, 350);
  }
  function drop() {   // the prize slips out on the way up
    const p = st.held; st.held = null; st.slip = false;
    p.el.classList.remove('held'); putPrize(p); c.sfx('boing');
    st.clawImg.src = CW_ART.open;
    st.msg.replaceChildren(chip(st.team), 'Oh no, it slipped!');
  }
  function missed() {
    if (!st) return;
    st.clawImg.src = CW_ART.open;
    if (!st.target) st.msg.replaceChildren(chip(st.team), 'Nothing there!');
    c.sfx('aww');
    c.later(endTurn, 1300);
  }
  function release() {
    if (!st) return;
    const p = st.held; st.held = null;
    st.clawImg.src = CW_ART.open; c.sfx('drop');
    p.el.classList.remove('held'); p.el.classList.add('chute');
    p.el.style.top = '89%';
    c.later(() => {
      if (!st) return;
      p.el.classList.add('gone-hide'); st.prize = p;
      st.card.replaceChildren(hasPic(p.it) ? pic(p.it, 'pfill bc-pic') : h('div', { class: 'bc-word solo' }, clueText(p.it) || c.word(p.it)));
      st.q.classList.add('on'); c.sfx('magic');
      st.msg.replaceChildren(chip(st.team), 'What is it?');
      st.set(gbtn('Word', () => { c.say(p.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(p.it))); }),
        gbtn('Wrong', wrong), gbtn('Right', right, true));
    }, 500);
  }
  function right() {
    const p = st.prize; c.record(p.it, true); c.say(p.it); c.sfx('jackpot');
    p.gone = true; p.el.remove(); T.add(st.team, 1);
    st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'You keep it! +1');
    c.later(endTurn, 1300);
  }
  function wrong() {
    const p = st.prize; c.record(p.it, false); c.sfx('aww');
    p.el.classList.remove('chute', 'gone-hide'); putPrize(p);
    st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'Back it goes!');
    c.later(endTurn, 1300);
  }

  /* ----- turns ----- */
  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  function endTurn() { if (!st) return; st.cy = RAIL + 6; st.mode = 'idle'; st.target = null; nextTurn(); }
  function nextTurn() {
    if (!st) return;
    const left = st.prizes.filter(p => !p.gone).length;
    if (st.turn >= st.total || !left) {
      T.setTurn(-1); st.msg.textContent = left ? 'Game over!' : 'All the prizes are won!';
      c.sfx('fanfare'); return c.later(() => c.finish(), 1400);
    }
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; T.setTurn(st.team);
    st.hand.style.setProperty('--tc', T.cols[st.team]);
    st.cx = MIN_X + Math.random() * (MAX_X - MIN_X); st.dir = Math.random() < 0.5 ? -1 : 1;
    st.mode = 'swing';
    st.msg.replaceChildren(chip(st.team), T.names[st.team] + ': Stop! Drop!');
    st.set(gbtn('Drop!', tapDrop, true));
  }

  return {
    id: 'claw', name: 'Claw machine', icon: '🧸', minItems: 3, noScore: true, noTimer: true, usable: hasVisual,
    blurb: 'The claw swings. Shout "Stop! Drop!" to grab a prize, then say the word to keep it!',
    options: [
      { key: 'turns', label: 'Turns', choices: [['3', '3 each'], ['5', '5 each'], ['8', '8 each']], def: '5' },
      { key: 'speed', label: 'Claw speed', choices: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' },
      { key: 'grip', label: 'Grip', choices: [['easy', 'Strong (rarely slips)'], ['normal', 'Normal']], def: 'normal' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, cx: 50, cy: RAIL + 6, dir: 1, mode: 'idle' };
      st.total = T.n * (+c.g.turns || 5);
      st.speed = { slow: 16, normal: 26, fast: 40 }[c.g.speed] || 26;
      st.grip = c.g.grip === 'easy' ? 0.92 : 0.72;
      st.msg = h('div', { class: 'mm-msg' });
      const items = shuffle(c.pool.filter(hasVisual)).slice(0, SLOTS.length);
      st.prizes = items.map((it, i) => {
        const el = h('div', { class: 'cw-prize', style: '--pc:' + COLS[i % COLS.length] }, hasPic(it) ? pic(it, 'pfill') : h('span', null, c.word(it)));
        return { it, el, slot: SLOTS[i], gone: false };
      });
      st.prizes.forEach(putPrize);
      st.cable = h('div', { class: 'cw-cable' });
      st.clawImg = h('img', { class: 'cw-claw', src: CW_ART.open, alt: '', draggable: 'false' });
      st.hand = h('div', { class: 'cw-hand' }, st.clawImg);
      st.box = h('div', { class: 'cw-box', style: 'background-image:url(' + CW_ART.bg + ')' }, ...st.prizes.map(p => p.el), st.cable, st.hand);
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.box, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
      placeClaw();
      c.loop(step);
    },
    start() { layout(); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
