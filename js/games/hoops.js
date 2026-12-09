'use strict';
/* ===================== HOOPS (Dec 2026) =====================
   A whole game made from Shot choice (js/games/shot-choice.js; idea from Baamboozle's B-Ball).
   Teams take turns. A picture comes up and the team says the word: Wrong = no shot.
   Right = the team chooses 1, 2 or 3 points (8, 5 or 3 in 10 go in) and shoots. */
Games.register((() => {
  let c = null, st = null, T = null;
  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.court.el.style.width = w + 'px'; st.court.el.style.height = w * 9 / 16 + 'px';
  }
  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  function nextTurn() {
    if (!st) return;
    if (st.turn >= st.total) { T.setTurn(-1); st.msg.textContent = 'Game over!'; c.sfx('whistle'); return c.later(() => c.finish(), 1400); }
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
    st.msg.replaceChildren(chip(st.team), 'No shot this time!');
    c.later(nextTurn, 1500);
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('correct'); st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'Choose your shot!');
    st.court.choose(T.cols[st.team]).then(r => {
      if (!st) return;
      if (r.made) { T.add(st.team, r.pts); st.msg.replaceChildren(chip(st.team), 'Basket! +' + r.pts); }
      else st.msg.replaceChildren(chip(st.team), 'So close!');
      c.later(nextTurn, 800);
    });
  }
  return {
    id: 'hoops', name: 'Hoops', icon: '🏀', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Teams take turns. Say the word, then choose your shot: 1, 2 or 3 points. The far shots are harder!',
    options: [
      { key: 'turns', label: 'Shots', choices: [['3', '3 each'], ['5', '5 each'], ['8', '8 each']], def: '5' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' },
      { key: 'odds', label: 'Show the chances', choices: [['on', 'On'], ['off', 'Off']], def: 'on' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, deck: shuffle(c.items.slice()) };
      st.total = T.n * (+c.g.turns || 5);
      st.msg = h('div', { class: 'mm-msg' });
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.q);
      st.court = ShotChoice.court(st.area, { sfx: n => c.sfx(n), odds: c.g.odds !== 'off' });
      st.area.prepend(st.court.el);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); c.sfx('whistle'); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); if (st) st.court.destroy(); c = null; st = null; T = null; }
  };
})());
