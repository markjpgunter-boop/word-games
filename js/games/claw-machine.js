'use strict';
/* ===================== CLAW MACHINE (Dec 2026; new rules 10 Dec 2026) =====================
   Idea from Blooket's Claw Mania (via the Gemini platforms report; mechanics only, own look).
   Mark, 10 Dec: the grip was just luck. Now the answers make the grip:
   1. Power up: the team says three words from the set. Each right one = one more grip (1 at least, 3 at most).
   2. The claw swings, the class shouts "Stop! Drop!", the teacher taps Drop.
   3. Small toys need grip 1 (+1 point), medium toys 2 (+2), the giant toy 3 (+3). Enough grip = the toy is won, always.
      Not enough = it lifts a little and falls back ("Too heavy!"). No luck in the grip: only answers and aim.
   Won toys go on the team's shelf and a new toy drops into the gap.
   Pictures: Gemini (pics/claw/: machine inside, claw open and shut, nine soft toys). */
const CW_TOYS = ['dragon', 'octopus', 'whale', 'unicorn', 'dinosaur', 'teddy', 'fox', 'duck', 'koala'];
const CW_ART = (() => { const o = { bg: 'pics/claw/machine.webp', open: 'pics/claw/claw-open.webp', shut: 'pics/claw/claw-shut.webp' }; CW_TOYS.forEach(t => { o[t] = 'pics/claw/toy-' + t + '.webp'; }); return o; })();
Games.register((() => {
  let c = null, st = null, T = null;
  const RAIL = 23, UP = RAIL + 6, FLOOR = 90, CHUTE_X = 21, MIN_X = 36, MAX_X = 89;   // % of the machine (x of width, y of height)
  const SIZE = { 1: ['Small', 10], 2: ['Medium', 14.5], 3: ['Giant', 21] }, ASKS = 3;      // toy width in % of the machine
  const toyH = p => SIZE[p.size][1] * 16 / 9;                                            // height in % (the picture sits at the bottom of a square)

  function layout() {
    if (!st) return;
    const a = st.mid, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.box.style.width = w + 'px'; st.box.style.height = w * 9 / 16 + 'px'; st.fx.size(st.area.clientWidth, st.area.clientHeight);
  }
  function placeClaw() {
    st.cable.style.left = st.cx + '%'; st.cable.style.top = RAIL + '%'; st.cable.style.height = (st.cy - RAIL) + '%';
    st.hand.style.left = st.cx + '%'; st.hand.style.top = st.cy + '%';
    if (st.held) { st.held.el.style.left = (st.cx + st.hold) + '%'; st.held.el.style.top = (st.cy + 7) + '%'; }
  }
  const put = p => { p.el.style.left = p.x + '%'; p.el.style.top = (FLOOR - toyH(p)) + '%'; };
  function newToy(slot, fall) {
    const inside = st.toys.map(t => t.who), who = shuffle(CW_TOYS.filter(t => !inside.includes(t)))[0];
    const el = h('div', { class: 'cw-toy', style: 'width:' + SIZE[slot.size][1] + '%' }, h('img', { src: CW_ART[who], alt: '', draggable: 'false' }), h('b', null, '+' + slot.size));
    const p = { who, size: slot.size, x: slot.x, slot, el }; st.toys.push(p); st.box.insertBefore(el, st.cable);
    put(p); if (fall) { el.style.top = '-5%'; void el.offsetWidth; c.later(() => put(p), 60); c.later(() => c.sfx('drop'), 420); }
  }

  /* ----- 1. power up: three words ----- */
  function nextItem() { if (!st.deck.length) { st.deck = shuffle(c.items.slice()); if (st.deck.length > 1 && st.deck[st.deck.length - 1] === st.last) st.deck.reverse(); } return (st.last = st.deck.pop()); }
  function setGrip(n, pop) { st.grip = n; st.rows.forEach((r, i) => { r.classList.toggle('lit', i < n); if (pop && i === n - 1) { r.classList.remove('pop'); void r.offsetWidth; r.classList.add('pop'); } }); }
  function ask() {
    if (!st) return;
    if (st.asked >= ASKS) { st.q.classList.remove('on'); return c.later(swing, 450); }
    const it = nextItem(); st.asked++; st.open = true;
    st.card.replaceChildren(hasPic(it) ? pic(it, 'pfill bc-pic') : h('div', { class: 'bc-word solo' }, clueText(it) || c.word(it)));
    st.q.classList.add('on'); st.msg.replaceChildren(chip(st.team), 'Power up! Word ' + st.asked + ' of ' + ASKS);
    const word = () => { if (!st.card.querySelector('.bc-word:not(.solo)')) st.card.append(h('div', { class: 'bc-word' }, c.word(it))); };
    const answer = ok => {
      if (!st.open) return; st.open = false; st.set(); c.record(it, ok); c.say(it); word();
      if (ok) { st.right++; c.sfx(st.right === ASKS ? 'jackpot' : 'ding'); setGrip(Math.max(1, st.right), true); } else c.sfx('aww');
      c.later(ask, 1250);
    };
    st.set(gbtn('Word', () => { c.say(it); word(); }), gbtn('Wrong', () => answer(false)), gbtn('Right', () => answer(true), true));
  }

  /* ----- 2. the claw ----- */
  function swing() {
    if (!st) return;
    st.cx = MIN_X + Math.random() * (MAX_X - MIN_X); st.dir = Math.random() < .5 ? -1 : 1; st.mode = 'swing'; st.hand.classList.remove('off');
    st.toys.forEach(p => p.el.classList.toggle('ok', p.size <= st.grip));
    st.msg.replaceChildren(chip(st.team), 'Grip ' + st.grip + '! Shout “Stop! Drop!”');
    const b = gbtn('Drop!', tapDrop, true); b.classList.add('sq-big'); st.set(b);
  }
  function step(dt) {
    if (!st) return; st.fx.frame(dt); const m = st.mode;
    if (m === 'swing') {
      st.cx += st.dir * st.speed * dt;
      if (st.cx > MAX_X) { st.cx = MAX_X; st.dir = -1; }
      if (st.cx < MIN_X) { st.cx = MIN_X; st.dir = 1; }
    } else if (m === 'down') {
      st.cy = Math.min(st.ty, st.cy + 50 * dt);
      if (st.cy >= st.ty) { st.mode = 'wait'; c.later(grab, 300); }
    } else if (m === 'up') {
      st.cy = Math.max(UP, st.cy - (st.weak ? 14 : 38) * dt);
      if (st.held && st.weak && st.cy < st.slipAt) slip();
      if (st.cy <= UP) { st.mode = st.held ? 'home' : 'wait'; if (!st.held) c.later(endTurn, 900); }
    } else if (m === 'home') {
      st.cx = Math.max(CHUTE_X, st.cx - 36 * dt);
      if (st.cx <= CHUTE_X) { st.mode = 'wait'; c.later(release, 250); }
    }
    placeClaw();
  }
  function tapDrop() {
    if (st.mode !== 'swing') return;
    c.sfx('select'); st.set();
    const p = st.target = st.toys.slice().sort((a, b) => Math.abs(a.x - st.cx) - SIZE[a.size][1] / 2 - (Math.abs(b.x - st.cx) - SIZE[b.size][1] / 2))[0];
    st.ty = FLOOR - toyH(p) - 7; st.mode = 'down';
    st.msg.replaceChildren(chip(st.team), 'Down it goes…');
  }
  function grab() {
    if (!st) return;
    const p = st.held = st.target; st.clawImg.src = CW_ART.shut; c.sfx('lock'); p.el.classList.add('held');
    st.hold = clamp(p.x - st.cx, -2, 2); st.weak = st.grip < p.size; st.slipAt = st.cy - 11;
    if (st.weak) { p.el.classList.add('shaky'); st.msg.replaceChildren(chip(st.team), 'Uh-oh… it’s heavy!'); }
    c.later(() => { if (st) st.mode = 'up'; }, 350);
  }
  function slip() {
    const p = st.held; st.held = null; st.weak = false; p.el.classList.remove('held', 'shaky'); put(p); c.sfx('boing'); st.clawImg.src = CW_ART.open;
    st.msg.replaceChildren(chip(st.team), 'Too heavy! That toy needs grip ' + p.size + '.');
  }
  function release() {
    if (!st) return;
    const p = st.held; st.held = null; st.clawImg.src = CW_ART.open; c.sfx('drop');
    p.el.classList.remove('held'); p.el.classList.add('chute'); p.el.style.top = '88%';
    c.later(() => won(p), 550);
  }

  /* ----- 3. the prize ----- */
  function won(p) {
    if (!st) return;
    const pts = p.size * (T.mult || 1), img = h('img', { src: CW_ART[p.who], alt: '', draggable: 'false' });
    st.toys.splice(st.toys.indexOf(p), 1); p.el.remove(); T.add(st.team, p.size); c.sfx(p.size === 3 ? 'fanfare' : 'jackpot');
    const W = st.area.clientWidth, H = st.area.clientHeight;
    st.win.style.setProperty('--tc', T.cols[st.team]); st.win.replaceChildren(img, h('b', null, '+' + pts)); st.win.classList.add('on');
    st.fx.burst({ x: W / 2, y: H / 2, n: 20 + p.size * 25, cols: [T.cols[st.team], '#ffd23f', '#ffffff', '#ff8fab', '#70d6ff'], sp: H * 1.1, up: H * .3, size: H * .03, life: 1.8, g: H * 1.1 });
    st.msg.replaceChildren(chip(st.team), 'You win the ' + p.who + '!');
    c.later(() => {
      st.win.classList.remove('on');
      st.shelves[st.team].append(h('img', { class: 's' + p.size, src: CW_ART[p.who], alt: '', draggable: 'false' })); newToy(p.slot, true);
    }, 2000);
    c.later(endTurn, 2700);
  }

  /* ----- turns ----- */
  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] + ';margin-right:.3em' });
  function endTurn() { if (!st) return; st.cy = UP; st.mode = 'idle'; st.target = null; st.clawImg.src = CW_ART.open; nextTurn(); }
  function nextTurn() {
    if (!st) return;
    st.toys.forEach(p => p.el.classList.remove('ok'));
    if (st.turn >= st.total) { T.setTurn(-1); st.msg.textContent = 'Game over!'; c.sfx('fanfare'); return c.later(() => c.finish(), 1800); }
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; T.setTurn(st.team); st.side.style.setProperty('--tc', T.cols[st.team]);
    st.asked = 0; st.right = 0; setGrip(1); ask();
  }

  return {
    id: 'claw', name: 'Claw machine', icon: '', minItems: 3, noScore: true, noTimer: true, usable: hasVisual,
    blurb: 'Say the words to make the claw stronger, then shout “Stop! Drop!”. Bigger toys need a stronger grip!',
    options: [
      { key: 'turns', label: 'Turns', choices: [['3', '3 each'], ['5', '5 each'], ['8', '8 each']], def: '3' },
      { key: 'speed', label: 'Claw speed', choices: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, cx: 60, cy: UP, dir: 1, mode: 'idle', hold: 0, deck: [], last: null, toys: [], grip: 1 };
      st.total = T.n * (+c.g.turns || 3);
      st.speed = { slow: 15, normal: 24, fast: 38 }[c.g.speed] || 24;
      st.msg = h('div', { class: 'mm-msg' });
      st.cable = h('div', { class: 'cw-cable' });
      st.clawImg = h('img', { class: 'cw-claw', src: CW_ART.open, alt: '', draggable: 'false' });
      st.hand = h('div', { class: 'cw-hand' }, st.clawImg);
      st.box = h('div', { class: 'cw-box', style: 'background-image:url(' + CW_ART.bg + ')' }, st.cable, st.hand);
      let x = 33; shuffle([1, 1, 2, 2, 3]).forEach(size => { const w = SIZE[size][1] * .83; newToy({ size, x: x + w / 2 }); x += w; });
      st.rows = [1, 2, 3].map(n => h('div', { class: 'cw-row r' + n }, h('i'), h('img', { src: CW_ART.teddy, alt: '', draggable: 'false' }), h('b', null, '+' + n)));
      st.shelves = T.names.map((_, i) => h('div', { class: 'cw-shelf', style: '--sc:' + T.cols[i] }));
      st.side = h('div', { class: 'cw-side' }, h('h3', null, 'Grip'), h('div', { class: 'cw-meter' }, st.rows.slice().reverse()), h('div', { class: 'cw-shelves' }, st.shelves));
      st.card = h('div', { class: 'bc-card cw-card' }); st.q = h('div', { class: 'cw-q' }, st.card); st.win = h('div', { class: 'cw-win' });
      st.mid = h('div', { class: 'cw-mid' }, st.box, st.q, st.win);
      st.area = h('div', { class: 'bc-area cw-area' }, st.mid, st.side); st.fx = makeParticles(st.area);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
      placeClaw(); c.loop(step);
    },
    start() { layout(); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
