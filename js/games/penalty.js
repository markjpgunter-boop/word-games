'use strict';
/* ===================== PENALTY SHOOTOUT (Dec 2026) =====================
   Idea from Baamboozle's World Pup Soccer (mechanics only; own look and name).
   Teams take turns to kick. A picture comes up and the team says the word:
   Wrong = no kick. Right = the class shouts a number (1–6, the squares of the goal),
   the teacher taps it, the ball flies and the goalkeeper dives at random.
   Keeper option: Easy = saves one square, Normal = saves a whole column (top + bottom).
   Pictures: Gemini (pics/penalty/: pitch background, keeper poses, ball). */
const PK_ART = { bg: 'pics/penalty/pitch.webp', ready: 'pics/penalty/keeper-ready.webp', left: 'pics/penalty/keeper-left.webp', right: 'pics/penalty/keeper-right.webp', up: 'pics/penalty/keeper-up.webp', ball: 'pics/penalty/ball.webp' };
Games.register((() => {
  let c = null, st = null, T = null;

  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.field.style.width = w + 'px'; st.field.style.height = w * 9 / 16 + 'px';
  }
  const chip = i => h('span', { class: 'pk-who', style: '--tc:' + T.cols[i] });
  function reset() {
    st.keeper.src = PK_ART.ready; st.keeper.className = 'pk-keeper';
    st.ball.className = 'pk-ball'; st.ball.style.left = ''; st.ball.style.top = ''; st.ball.style.width = '';
    st.zones.forEach(z => z.classList.remove('on', 'goal', 'save'));
    st.goal.classList.remove('pick');
  }
  function nextTurn() {
    if (st.turn >= st.total) { T.setTurn(-1); st.msg.textContent = 'Full time!'; c.sfx('whistle'); return c.later(() => c.finish(), 1400); }
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; T.setTurn(st.team); reset();
    st.ball.style.setProperty('--tc', T.cols[st.team]);
    st.it = st.deck[(st.turn - 1) % st.deck.length];
    st.card.replaceChildren(hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : h('div', { class: 'bc-word solo' }, clueText(st.it) || c.word(st.it)));
    st.q.classList.add('on');
    st.msg.replaceChildren(chip(st.team), T.names[st.team]);
    st.set(gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function wrong() {
    c.record(st.it, false); c.sfx('aww'); st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'No kick this time!');
    c.later(nextTurn, 1500);
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('correct'); st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'Pick a number!');
    st.goal.classList.add('pick');
  }
  function kick(z) {
    if (!st.goal.classList.contains('pick')) return;
    st.goal.classList.remove('pick'); c.sfx('swish');
    const col = z % 3, row = Math.floor(z / 3);
    const kc = Math.floor(Math.random() * 3), kr = c.g.keeper === 'easy' ? Math.floor(Math.random() * 2) : -1;
    const saved = kc === col && (kr < 0 || kr === row);
    // ball flies to the middle of the square (a little short of it when saved)
    const zr = st.zones[z].getBoundingClientRect(), fr = st.field.getBoundingClientRect();
    st.ball.classList.add('fly');
    st.ball.style.left = ((zr.left + zr.width / 2 - fr.left) / fr.width * 100) + '%';
    st.ball.style.top = ((zr.top + zr.height / 2 - fr.top) / fr.height * 100) + '%';
    c.later(() => {   // the keeper dives
      st.keeper.src = kc === 0 ? PK_ART.left : kc === 2 ? PK_ART.right : (kr === 0 || (kr < 0 && Math.random() < 0.5)) ? PK_ART.up : PK_ART.ready;
      st.keeper.classList.add(['dl', 'dc', 'dr'][kc]);
    }, 150);
    c.later(() => {
      st.zones[z].classList.add(saved ? 'save' : 'goal');
      if (saved) { st.ball.classList.add('saved'); c.sfx('aww'); st.msg.replaceChildren(chip(st.team), 'Saved!'); }
      else { st.ball.classList.add('in'); c.sfx('jackpot'); T.add(st.team, 1); st.msg.replaceChildren(chip(st.team), 'Goal!'); }
      c.later(nextTurn, 2200);
    }, 650);
  }

  return {
    id: 'penalty', name: 'Penalty shootout', icon: '⚽', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Teams take turns. Say the word, pick a number in the goal and shoot. Can you beat the goalkeeper?',
    options: [
      { key: 'turns', label: 'Kicks', choices: [['3', '3 each'], ['5', '5 each'], ['8', '8 each']], def: '5' },
      { key: 'keeper', label: 'Goalkeeper', choices: [['easy', 'Easy (one square)'], ['normal', 'Normal (one side)']], def: 'normal' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, deck: shuffle(c.items.slice()) };
      st.total = T.n * (+c.g.turns || 5);
      st.msg = h('div', { class: 'mm-msg pk-msg' });
      st.zones = Array.from({ length: 6 }, (_, z) => h('button', { class: 'pk-z', onclick: () => kick(z) }, String(z + 1)));
      st.goal = h('div', { class: 'pk-goal' }, h('div', { class: 'pk-net' }), h('div', { class: 'pk-zones' }, st.zones));
      st.keeper = h('img', { class: 'pk-keeper', src: PK_ART.ready, alt: '', draggable: 'false' });
      st.ball = h('img', { class: 'pk-ball', src: PK_ART.ball, alt: '', draggable: 'false' });
      st.field = h('div', { class: 'pk-field', style: 'background-image:url(' + PK_ART.bg + ')' }, st.goal, st.keeper, st.ball);
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.field, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); c.sfx('whistle'); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
