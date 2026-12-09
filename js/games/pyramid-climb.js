'use strict';
/* ===================== PYRAMID CLIMB (Dec 2026) =====================
   Idea from Kahoot's The Lost Pyramid (confidence betting; mechanics only, own look).
   For the older classes. A picture comes up; the team agrees its answer and says it.
   Before the teacher says right or wrong, the team chooses how sure it is:
     Maybe = right +1 step, wrong 0;  Sure = +2 / −1;  Totally! = +3 / −2.
   Then Right/Wrong: the team's animal climbs or slips down the pyramid.
   First to the top wins at once; otherwise the highest after everyone's turns.
   Pictures: Gemini desert (pics/pyramid/desert.webp) + the Snakes and ladders animals. */
const PY_ART = { bg: 'pics/pyramid/desert.webp' };
Games.register((() => {
  let c = null, st = null, T = null;
  const LEVELS = 8;
  const BETS = [{ k: 'maybe', name: 'Maybe', up: 1, down: 0 }, { k: 'sure', name: 'Sure', up: 2, down: 1 }, { k: 'totally', name: 'Totally!', up: 3, down: 2 }];

  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.scene.style.width = w + 'px'; st.scene.style.height = w * 9 / 16 + 'px';
  }
  /* the pyramid: LEVELS rows of blocks, bottom 84% wide, top 22% wide; row height 8.5% of the scene */
  const ROW_H = 8.5, BASE = 88;
  const rowW = l => 84 - (84 - 22) * (l / (LEVELS - 1));
  const rowTop = l => BASE - (l + 1) * ROW_H;   // % from the top of the scene
  function build() {
    st.pyr = h('div', { class: 'py-pyr' });
    for (let l = 0; l < LEVELS; l++) {
      const w = rowW(l);
      st.pyr.append(h('div', { class: 'py-row' + (l === LEVELS - 1 ? ' top' : ''), style: 'left:' + (50 - w / 2) + '%;width:' + w + '%;top:' + rowTop(l) + '%;height:' + ROW_H + '%' },
        h('span', null, String(l + 1))));
    }
    st.flag = h('div', { class: 'py-flag', style: 'top:' + (rowTop(LEVELS - 1) - 9) + '%' });
    st.toks = T.names.map((_, i) => h('div', { class: 'py-tok', style: '--tc:' + T.cols[i] }, h('img', { src: SL_TOKENS[i % SL_TOKENS.length], alt: '', draggable: 'false' })));
    st.scene.append(st.pyr, st.flag, ...st.toks);
  }
  function place() {
    st.pos.forEach((p, i) => {
      // each team keeps its own lane, so animals on nearby steps never hide each other
      const y = p === 0 ? 97 : BASE - (p - 1) * ROW_H;   // feet on the sand, or at the bottom of row p
      const x = 50 + (i - (T.n - 1) / 2) * 6;
      const t = st.toks[i];
      t.style.left = x + '%'; t.style.top = y + '%';
      t.classList.toggle('me', i === st.team);
    });
  }

  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  function nextTurn() {
    if (!st) return;
    if (st.turn >= st.total) return gameOver();
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; T.setTurn(st.team); place();
    st.it = st.deck[(st.turn - 1) % st.deck.length];
    const show = c.g.show || 'pic';
    st.card.replaceChildren(...[
      show !== 'word' && hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : null,
      show !== 'pic' || !hasPic(st.it) ? h('div', { class: 'bc-word' + (show === 'word' || !hasPic(st.it) ? ' solo' : '') }, clueText(st.it) || c.word(st.it)) : null].filter(Boolean));
    st.q.classList.add('on');
    st.msg.replaceChildren(chip(st.team), T.names[st.team] + ': say your answer. How sure are you?');
    st.set(...BETS.map(b => h('button', { class: 'g-btn py-bet', onclick: () => bet(b) },
      h('b', null, b.name), h('small', null, '+' + b.up + (b.down ? ' / −' + b.down : '')))));
  }
  function bet(b) {
    st.bet = b; c.sfx('select');
    st.msg.replaceChildren(chip(st.team), T.names[st.team] + ' says: ' + b.name);
    st.set(gbtn('Word', () => { c.say(st.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); }),
      gbtn('Wrong', () => judge(false)), gbtn('Right', () => judge(true), true));
  }
  function judge(ok) {
    const b = st.bet, i = st.team, from = st.pos[i];
    c.record(st.it, ok); st.q.classList.remove('on'); st.set();
    const d = ok ? b.up : -b.down, to = Math.max(0, Math.min(LEVELS, from + d));
    st.pos[i] = to; T.add(i, to - from, true);
    if (ok) { c.say(st.it); c.sfx(d >= 3 ? 'jackpot' : 'correct'); }
    else c.sfx(d < 0 ? 'aww' : 'pass');
    st.msg.replaceChildren(chip(i), ok ? 'Up ' + (to - from) + '!' : d < 0 ? 'Slip! Down ' + (from - to) + '.' : 'Safe! No steps lost.');
    place();
    if (to >= LEVELS) return c.later(() => gameOver(i), 900);
    c.later(nextTurn, 1500);
  }
  function gameOver(top) {
    if (!st || st.over) return;
    st.over = true; T.setTurn(-1); st.set();
    st.msg.textContent = top != null ? T.names[top] + ' reached the top!' : 'Game over!';
    if (top != null) st.toks[top].classList.add('win');
    c.sfx('fanfare'); c.later(() => c.finish(), 1800);
  }

  return {
    id: 'pyramid', name: 'Pyramid climb', icon: '🔺', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual, teamTricks: false,
    blurb: 'Say your answer, then bet: Maybe, Sure or Totally! Right = climb the pyramid; wrong = slip down.',
    options: [
      { key: 'turns', label: 'Turns', choices: [['4', '4 each'], ['6', '6 each'], ['8', '8 each']], def: '6' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, deck: shuffle(c.items.slice()), pos: T.names.map(() => 0), over: false };
      st.total = T.n * (+c.g.turns || 6);
      st.msg = h('div', { class: 'mm-msg' });
      st.scene = h('div', { class: 'py-scene', style: 'background-image:url(' + PY_ART.bg + ')' });
      build();
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.scene, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); place(); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
