'use strict';
/* ===== PULL THE CARROT (Unit 4, Farmer and the Carrot) =====
   "Please help me/us pull up my carrot!" → an animal joins the line → "Pull! Pull! Pull!"
   → "But the carrot did not come up." … until the last (smallest) helper: POP!
   "Thank you, my friends!" – "You're welcome!" → "Now we can all eat dinner!"
   Team mode: a rope on each side; each team's chunk adds a helper on its side;
   the first side to reach the number of helpers pulls the carrot out towards them. */
const PC_ANIMALS = {
  horse: { e: '🐴', s: 1.2, noise: 'Neigh!' },
  cow: { e: '🐄', s: 1.15, noise: 'Moo!' },
  dog: { e: '🐕', s: 0.95, noise: 'Woof woof!' },
  cat: { e: '🐈', s: 0.85, noise: 'Meow!' },
  rabbit: { e: '🐇', s: 0.7, noise: 'Squeak!' },
  mouse: { e: '🐭', s: 0.55, noise: 'Squeak squeak!' }   // only with 6 helpers (not in the story)
};
const PC_CARROT_SVG = '<svg viewBox="0 0 100 260" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<path d="M50 72 C34 40 18 30 8 6 C30 16 42 34 50 60 Z" fill="#3fae3a"/><path d="M50 72 C66 40 82 30 92 6 C70 16 58 34 50 60 Z" fill="#3fae3a"/>' +
  '<path d="M50 70 C46 40 46 20 50 0 C54 20 54 40 50 70 Z" fill="#2f9a2c"/>' +
  '<path d="M14 80 Q50 62 86 80 L54 254 Q50 262 46 254 Z" fill="#ff8a1f" stroke="#d86a0c" stroke-width="3"/>' +
  '<path d="M28 110 L44 112 M60 140 L74 138 M34 170 L48 172 M56 205 L66 203" stroke="#d86a0c" stroke-width="4" stroke-linecap="round"/></svg>';
Games.register((() => {
  let c, K, st;
  const say = (who, text) => ChunkVoice.say(who, text);
  const alive = my => st && st.gen === my;
  /** The helpers for one rope: the smallest always comes last in story order. */
  function order() {
    const n = +c.g.helpers || 5;
    let a = n >= 6 ? ['horse', 'cow', 'dog', 'cat', 'rabbit', 'mouse'] : ['horse', 'cow', 'dog', 'cat'].slice(0, n - 1).concat('rabbit');
    if (c.g.order === 'random') a = shuffle(a);
    return a;
  }
  /* Rope sides: whole class = one rope to the right of the carrot; teams = left (team 1) and right (team 2). */
  const CX = () => st.teams ? 50 : 24;
  function slotX(side, i) {
    if (!st.teams) return 34 + i * 9.6;
    return side === 0 ? 41 - i * 7.4 : 59 + i * 7.4;
  }
  function puller(key, emoji, scale, side) {
    const el = h('div', { class: 'pc-p' }, h('b', { class: 'pc-b' }, ckArt(key, emoji)));
    el.style.setProperty('--s', scale);
    el.style.setProperty('--fx', side === 0 ? -1 : 1);       // face the carrot
    el.style.setProperty('--lean', side === 0 ? '-14deg' : '14deg');
    el.style.setProperty('--tum', side === 0 ? '-80deg' : '80deg');
    K.scene.append(el);
    return el;
  }
  function rope(side) {
    const r = st.ropes[side], line = st.lines[side];
    if (!line.length) { r.style.width = '0'; return; }
    const far = slotX(side, line.length - 1), cx = CX();
    const a = Math.min(cx, far), b = Math.max(cx, far);
    r.style.left = a + '%'; r.style.width = (b - a) + '%';
  }
  function bubble(text, x, y, cls) {
    const b = h('div', { class: 'sc-bubble ' + (cls || '') }, text);
    Object.assign(b.style, { left: x + '%', top: y + '%' });
    K.scene.append(b); return b;
  }
  function clearBubbles() { (st.bubs || []).forEach(b => b.remove()); st.bubs = []; }
  function bub(text, x, y, cls) { const b = bubble(text, x, y, cls); st.bubs.push(b); return b; }
  /** Rising "tension" notes while everyone pulls (higher with more helpers). */
  function tension(k) {
    if (!O.sound || !Sfx.ac) return;
    const base = 196 * Math.pow(1.12, k);
    [0, .45, .9, 1.35].forEach((t, i) => { Sfx.tone(base * (1 + i * 0.06), t, .32, 'sawtooth', .07, base * (1.1 + i * 0.06)); Sfx.tone(base / 2, t, .3, 'triangle', .12); });
  }
  function wobble(k, lean) {
    const car = st.carrot;
    car.style.setProperty('--a', (1.5 + k * 1.6) + 'deg');
    car.style.setProperty('--y', (0.4 + k * 0.7) + '%');
    car.style.setProperty('--x', (lean || 0) + '%');
    car.classList.add('wob');
  }
  async function pull(my, k, lean) {
    K.scene.classList.add('pc-pulling');
    wobble(k, lean); tension(k);
    bub('Pull! Pull! Pull!', st.teams ? 41 : 30, 22);
    await Promise.all([say('farmer', 'Pull! Pull! Pull!'), ckSleep(1900)]);
    if (!alive(my)) return;
    K.scene.classList.remove('pc-pulling'); st.carrot.classList.remove('wob');
  }
  async function notYet(my) {
    clearBubbles();
    bub('But the carrot did not come up.', st.teams ? 30 : 36, 6, 'pc-narr');
    await say('narrator', 'But the carrot did not come up.');
    if (!alive(my)) return;
    await ckSleep(300);
    if (alive(my)) clearBubbles();
  }
  function confetti() {
    const cols = ['#ff5a5a', '#ffcf3a', '#4fd07a', '#2b6fe8', '#ff7ad9', '#ff8a1f'];
    for (let i = 0; i < 70; i++) {
      const e = h('i', { class: 'pc-conf' });
      e.style.cssText = 'left:' + rnd(100) + '%;background:' + cols[i % cols.length] + ';animation-duration:' + (1.8 + Math.random() * 1.8).toFixed(2) + 's;animation-delay:' + (Math.random() * 0.6).toFixed(2) + 's';
      K.scene.append(e);
    }
  }
  function popSound() {
    Sfx.play('pop');
    if (!O.sound || !Sfx.ac) return;
    Sfx.tone(120, 0, .35, 'sine', .4, 60); Sfx.tone(700, 0, .18, 'triangle', .25, 1400);
  }

  /* ----- the turn: an animal waits at the edge, the class asks it for help ----- */
  function nextHelper(side) {
    const my = st.gen, line = st.lines[side], q = st.queue[side];
    if (!q.length) return pop(side);
    const key = q[0], A = PC_ANIMALS[key];
    const el = puller('u4-' + key, A.e, A.s, side);
    el.classList.add('wait');
    el.style.left = (side === 0 ? 7 : 90) + '%';
    el.classList.add('pc-edge');
    st.waiting = el;
    const text = 'Please help ' + (line.length > (st.teams ? 0 : 1) ? 'us' : 'me') + ' pull up my carrot!';
    // whole class: the farmer is already pulling, so the first helper is asked with "me"
    const who = st.teams ? K.whoAt(side) + 'Say: “It\'s our turn!” Then ask the ' + key + '! 🗣️' : 'Ask the ' + key + ' for help! 🗣️';
    K.banner(who);
    let sb = null;
    ckCtl(K, {
      ok: () => join(side, el, key),
      again: () => { c.sfx('back'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); },
      // whole class: skipping still brings the animal in (the story must go on); teams: the turn passes over
      skip: () => { if (!alive(my)) return; if (sb) sb.remove(); if (st.teams) { el.remove(); st.waiting = null; turn(); } else join(side, el, key, true); },
      mid: [
        gsBtn('🔊', 'hint', () => say('model', text)),
        gsBtn('💬', 'hint', () => { if (sb) sb.remove(); sb = bub(text, side === 0 ? 6 : 52, 30); })
      ]
    });
  }
  async function join(side, el, key, skipped) {
    const my = st.gen, A = PC_ANIMALS[key];
    st.waiting = null; clearBubbles();
    if (K.ctl) K.ctl.remove();
    if (!skipped) { c.sfx('correct'); if (st.teams) K.pointTo(side, 1); }
    el.classList.remove('wait', 'pc-edge'); el.classList.add('walk');
    const i = st.lines[side].length;
    st.queue[side].shift(); st.lines[side].push(el);
    K.banner((st.teams ? K.whoAt(side) : '') + 'The ' + key + ' comes to help! ' + A.e);
    say(key, A.noise);
    requestAnimationFrame(() => { el.style.left = slotX(side, i) + '%'; });
    await ckSleep(1150);
    if (!alive(my)) return;
    el.classList.remove('walk'); rope(side);
    await ckSleep(250);
    if (!alive(my)) return;
    const done = !st.queue[side].length;
    if (!st.teams) {
      await pull(my, st.lines[side].length);
      if (!alive(my)) return;
      if (done) return pop(side);
      await notYet(my);
      if (alive(my)) nextHelper(side);
    } else {
      const d = st.lines[1].length - st.lines[0].length;
      await pull(my, Math.max(st.lines[0].length, st.lines[1].length), d * 2.5);
      if (!alive(my)) return;
      if (done) return pop(side);
      await notYet(my);
      if (alive(my)) turn();
    }
  }
  function turn() {
    if (!st) return;
    K.T.setTurn(K.T.turn < 0 ? 0 : (K.T.turn + 1) % 2);
    nextHelper(K.T.turn);
  }

  /* ----- POP! and the ending ----- */
  async function pop(side) {
    const my = st.gen;
    clearBubbles(); if (K.ctl) K.ctl.remove();
    K.banner('🥕 Pull! Pull! Pull!');
    K.scene.classList.add('pc-pulling'); wobble(9, st.teams ? (side === 0 ? -3 : 3) : 0); tension(st.lines[side].length + 2);
    await Promise.all([say('farmer', 'Pull! Pull! Pull!'), ckSleep(2000)]);
    if (!alive(my)) return;
    K.scene.classList.remove('pc-pulling');
    const car = st.carrot; car.classList.remove('wob');
    car.style.setProperty('--px', st.teams ? (side === 0 ? '-150%' : '150%') : '-20%');
    car.style.setProperty('--pr', st.teams ? (side === 0 ? '-70deg' : '70deg') : '-55deg');
    car.classList.add('popped'); st.soil.classList.add('hole');
    popSound(); say('narrator', 'POP!');
    bub('POP!', CX() - 6, 8, 'pc-pop');
    st.ropes.forEach(r => r.style.opacity = '0');
    st.lines[side].forEach((el, i) => setTimeout(() => el.classList.add('tumble'), 120 + i * 90));
    if (st.teams) st.lines[1 - side].forEach(el => el.classList.add('shake'));
    setTimeout(() => { if (alive(my)) { Sfx.play('win'); confetti(); } }, 450);
    K.banner(st.teams ? K.whoAt(side) + 'pulled up the carrot! 🎉' : '🎉 The carrot came up!');
    await ckSleep(2400);
    if (!alive(my)) return;
    clearBubbles();
    [...st.lines[0], ...st.lines[1]].forEach(el => el.classList.remove('tumble', 'shake'));
    const fx = st.farmer ? parseFloat(st.farmer.style.left) : CX();
    bub('Thank you, my friends!', Math.max(2, fx - 8), 30);
    await say('farmer', 'Thank you, my friends!');
    if (!alive(my)) return;
    K.banner('Everyone says: “You\'re welcome!” 🗣️');
    ckCtl(K, {
      ok: async () => {
        bub('You\'re welcome!', st.teams ? 62 : 58, 34, 'yes'); c.sfx('correct');
        await ckSleep(900); if (!alive(my)) return;
        clearBubbles();
        bub('Now we can all eat dinner!', Math.max(2, fx - 8), 30);
        K.banner('🥕 Dinner time!');
        await say('farmer', 'Now we can all eat dinner!');
        if (alive(my)) end();
      },
      again: () => c.sfx('back')
    });
  }
  function end() {
    K.banner('Say: “Again, please!” 🔁');
    ckCtl(K, {
      okLabel: '🔁 Again, please!', ok: () => restart(),
      mid: [gsBtn('Finish ▶', 'go', () => c.finish())]
    });
  }

  /* ----- building the scene ----- */
  function build() {
    K.scene.innerHTML = '';
    K.ctl = K.ban = null;
    K.scene.append(h('i', { class: 'pc-sun' }), h('i', { class: 'pc-cloud', style: 'left:8%;top:9%' }), h('i', { class: 'pc-cloud', style: 'left:62%;top:5%;transform:scale(.75)' }),
      h('i', { class: 'pc-fence' }), h('span', { class: 'pc-barn' }, ckArt('u4-barn', '🏡')));
    const cx = CX();
    st.carrot = h('div', { class: 'pc-carrot' }); st.carrot.innerHTML = CK_ART['u4-carrot-giant'] ? '<img src="' + CK_ART['u4-carrot-giant'] + '" alt="">' : PC_CARROT_SVG;
    st.carrot.style.left = (cx - 6.5) + '%';
    st.soil = h('i', { class: 'pc-soil' }); st.soil.style.left = (cx - 9) + '%';
    st.ropes = [h('i', { class: 'pc-rope' }), h('i', { class: 'pc-rope' })];
    K.scene.append(st.carrot, st.soil, ...st.ropes);
    st.lines = [[], []]; st.bubs = [];
    if (st.teams) {
      st.queue = [order(), order()];
      [0, 1].forEach(i => { const m = h('i', { class: 'pc-mat' }); m.style.cssText = 'left:' + (i ? 55 : 4) + '%;background:' + K.T.cols[i]; K.scene.append(m); });
      // the farmer stands behind the carrot and watches
      st.farmer = puller('u4-farmer', '👨‍🌾', 0.85, 1); st.farmer.classList.add('pc-host'); st.farmer.style.left = '50%';
    } else {
      st.farmer = puller('u4-farmer', '👨‍🌾', 1, 1); st.farmer.style.left = slotX(1, 0) + '%';
      st.lines[1].push(st.farmer);   // whole class: the one rope is side 1 (right)
      st.queue = [[], order()];
    }
    ckHandOver(K);
  }
  async function intro() {
    const my = st.gen;
    if (K.ctl) K.ctl.remove();
    const fx = parseFloat(st.farmer.style.left);
    K.banner('🥕 The farmer has a giant carrot!');
    bub('I want to eat my carrot for dinner. I think I will pull it up.', Math.max(2, fx - 10), 24);
    await say('farmer', 'I want to eat my carrot for dinner. I think I will pull it up.');
    if (!alive(my)) return;
    clearBubbles();
    if (!st.teams) {
      rope(1);
      await pull(my, 1);
      if (!alive(my)) return;
      await notYet(my);
      if (alive(my)) nextHelper(1);
    } else {
      await ckSleep(300);
      if (alive(my)) turn();
    }
  }
  function startBtn() {
    K.banner('🥕 Pull the carrot!');
    ckCtl(K, { okLabel: '▶ Start the story', ok: () => { ChunkVoice.preload(['u4-farmer', 'u4-narrator-did', 'u4-pop', 'u4-model-help', 'u4-horse', 'u4-cow', 'u4-dog', 'u4-cat', 'u4-rabbit', 'u4-mouse']); intro(); } });
  }
  function restart() {
    ChunkVoice.stop();
    st.gen++;
    build(); intro();
  }
  return {
    id: 'carrot', name: 'Pull the carrot', icon: '🥕', minItems: 1, noTimer: true, noScore: true, gsFrom: 4,
    blurb: 'The farmer can\'t pull up his giant carrot! The class asks each animal: “Please help us pull up my carrot!” Pull! Pull! Pull! … POP!',
    usable: () => true,
    options: [
      { key: 'teams', label: 'Play as', choices: [['off', 'Whole class (story)'], ['2', '2 teams (two ropes)']], def: 'off' },
      { key: 'helpers', label: 'Helpers', choices: [['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']], def: '5' },
      { key: 'order', label: 'Animal order', choices: [['story', 'Story order'], ['random', 'Random']], def: 'story' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); K.scene.classList.add('pc-scene');
      st = { gen: 1, teams: !!K.T };
      build();
    },
    start() { startBtn(); },
    destroy() { ChunkVoice.stop(); if (st) st.gen = -1; c = K = st = null; }
  };
})());
