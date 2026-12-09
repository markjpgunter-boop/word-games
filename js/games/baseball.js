'use strict';
/* ===================== BASEBALL (Dec 2026) =====================
   Idea from Baamboozle's Baseball (own rules and look). Teams take turns to bat.
   A picture comes up and the team says the word: Wrong = "Strike!", no hit.
   Right = the team chooses its hit: Single, Double, Triple or Home run. The bigger
   the hit, the bigger the chance of being caught out (the odds are shown).
   Safe: the batter and the team's runners move round the bases; every runner who
   gets home scores a run (1 point). Out: the team's bases are cleared.
   Each team keeps its own runners. Pictures: Gemini (pics/baseball/). */
const BB_ART = { bg: 'pics/baseball/field.webp', ready: 'pics/baseball/batter-ready.webp', swing: 'pics/baseball/batter-swing.webp', ball: 'pics/baseball/ball.webp', runner: 'pics/baseball/runner.webp' };
Games.register((() => {
  let c = null, st = null, T = null;
  const BASES = [[50, 83], [69.1, 62], [50, 41], [30.9, 62]];   // home, 1st, 2nd, 3rd (% of the field)
  const HITS = [{ n: 1, name: 'Single', safe: 0.85 }, { n: 2, name: 'Double', safe: 0.65 }, { n: 3, name: 'Triple', safe: 0.45 }, { n: 4, name: 'Home run', safe: 0.25 }];

  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.field.style.width = w + 'px'; st.field.style.height = w * 9 / 16 + 'px';
  }
  const chip = i => h('span', { class: 'bb-who', style: '--tc:' + T.cols[i] });
  const at = (el, b) => { el.style.left = BASES[b][0] + '%'; el.style.top = BASES[b][1] + '%'; };
  /** Show the runners of team t (one token per occupied base). */
  function drawRunners(t) {
    st.tokens.forEach((tk, b) => { tk.style.setProperty('--tc', T.cols[t]); tk.classList.toggle('on', !!st.bases[t][b]); at(tk, b); });
  }
  function nextTurn() {
    if (st.turn >= st.total) { T.setTurn(-1); st.msg.textContent = 'Game over!'; c.sfx('whistle'); return c.later(() => c.finish(), 1400); }
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; T.setTurn(st.team);
    st.batter.src = BB_ART.ready; st.batter.style.setProperty('--tc', T.cols[st.team]);
    st.ball.className = 'bb-ball'; st.field.classList.remove('out');
    drawRunners(st.team);
    st.it = st.deck[(st.turn - 1) % st.deck.length];
    st.card.replaceChildren(hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : h('div', { class: 'bc-word solo' }, clueText(st.it) || c.word(st.it)));
    st.q.classList.add('on');
    st.msg.replaceChildren(chip(st.team), T.names[st.team] + ' to bat');
    st.set(gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function wrong() {
    c.record(st.it, false); c.sfx('aww'); st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'Strike!');
    c.later(nextTurn, 1500);
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('correct'); st.q.classList.remove('on');
    st.msg.replaceChildren(chip(st.team), 'Choose your hit!');
    st.set(...HITS.map(hit => h('button', { class: 'g-btn bb-hit', onclick: () => swing(hit) }, h('b', null, hit.name), c.g.odds !== 'off' && h('small', null, Math.round(hit.safe * 100) + '%'))));
  }
  function swing(hit) {
    st.set(); c.sfx('swish');
    st.batter.src = BB_ART.swing;
    const safe = Math.random() < hit.safe;
    st.ball.classList.add('hit', 'h' + hit.n);
    c.later(() => {
      if (!safe) {
        c.sfx('aww'); st.field.classList.add('out');
        st.msg.replaceChildren(chip(st.team), 'Caught! Out!');
        st.bases[st.team] = [0, 0, 0, 0]; c.later(() => drawRunners(st.team), 600);
        return c.later(nextTurn, 2200);
      }
      c.sfx(hit.n === 4 ? 'jackpot' : 'ding');
      st.msg.replaceChildren(chip(st.team), hit.name + '!');
      run(hit.n);
    }, 900);
  }
  /** Move everyone round one base at a time, n times (the batter starts at home). */
  function run(n) {
    const b = st.bases[st.team]; b[0] = 1; let runs = 0, step = 0;
    const tick = () => {
      if (!st) return;
      if (step >= n) {   // the batter (and anyone else) stops here
        b[0] = 0; drawRunners(st.team);
        if (runs) { T.add(st.team, runs); st.msg.replaceChildren(chip(st.team), (runs === 1 ? '1 run!' : runs + ' runs!')); c.sfx('fanfare'); }
        return c.later(nextTurn, runs ? 2300 : 1600);
      }
      step++;
      if (b[3]) runs++;   // from 3rd to home: a run
      b[3] = b[2]; b[2] = b[1]; b[1] = b[0]; b[0] = 0;
      drawRunners(st.team); c.sfx('place');
      c.later(tick, 550);
    };
    drawRunners(st.team); c.later(tick, 250);
  }

  return {
    id: 'baseball', name: 'Baseball', icon: '⚾', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Teams take turns to bat. Say the word, then choose: a safe single or a risky home run? Every runner home is a point.',
    options: [
      { key: 'turns', label: 'Turns', choices: [['4', '4 each'], ['6', '6 each'], ['9', '9 each']], def: '6' },
      { key: 'odds', label: 'Show the chances', choices: [['on', 'On'], ['off', 'Off']], def: 'on' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, deck: shuffle(c.items.slice()), bases: Array.from({ length: T.n }, () => [0, 0, 0, 0]) };
      st.total = T.n * (+c.g.turns || 6);
      st.msg = h('div', { class: 'mm-msg bb-msg' });
      st.tokens = BASES.map(() => h('div', { class: 'bb-run' }, h('img', { src: BB_ART.runner, alt: '', draggable: 'false' })));
      st.batter = h('img', { class: 'bb-batter', src: BB_ART.ready, alt: '', draggable: 'false' });
      st.ball = h('img', { class: 'bb-ball', src: BB_ART.ball, alt: '', draggable: 'false' });
      st.field = h('div', { class: 'bb-field', style: 'background-image:url(' + BB_ART.bg + ')' },
        h('div', { class: 'bb-diamond' }), BASES.map((p, i) => h('div', { class: 'bb-base' + (i ? '' : ' home'), style: 'left:' + p[0] + '%;top:' + p[1] + '%' })),
        st.tokens, st.batter, st.ball, h('div', { class: 'bb-out' }, 'OUT!'));
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.field, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
