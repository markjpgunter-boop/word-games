'use strict';
/* ---------- 12o. MYSTERY BOX ---------- */
/* "What's in the box? Something new today!" The box shakes, the lid pops off and
   the picture jumps out. Optional clue first. */
Games.register((() => {
  let c = null, st = null;
  function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i]; st.it = it;
    c.progress(st.i + 1, c.items.length);
    st.ui.area.innerHTML = '';
    st.box = h('div', { class: 'mb-box', style: '--bc:' + BRIGHT[st.i % BRIGHT.length] }, h('div', { class: 'mb-lid' }), h('div', { class: 'mb-body' }, h('span', null, '?')));
    st.ui.area.append(st.box);
    const clue = c.g.hint === 'clue' && clueText(it);
    st.ui.msg.textContent = clue ? 'Clue: ' + clue : "What's in the box? Something new today!";
    st.ui.set(gbtn('🫨 Shake', shake), gbtn('🎁 Open!', open, true));
  }
  function shake() {
    st.box.classList.remove('shake'); void st.box.offsetWidth; st.box.classList.add('shake'); c.sfx('tile');
    c.later(() => c.sfx('tile'), 150); c.later(() => c.sfx('tile'), 300);
  }
  function open() {
    st.ui.set(); shake();
    c.later(() => {
      st.box.classList.add('open'); c.sfx('pop');
      const card = bigCard(st.it, c.word(st.it), c.g.word !== 'off'); card.classList.add('mb-out');
      st.ui.area.append(card);
      c.sfx('correct'); c.say(st.it); c.record(st.it, true);
      st.ui.msg.textContent = c.g.word !== 'off' ? 'It’s ' + c.word(st.it) + '!' : 'What is it?'; st.i++;
      st.ui.set(c.g.word === 'off' && gbtn('🔤 Show the word', e => { card.append(h('div', { class: 'bc-word' }, c.word(st.ci))); st.ui.msg.textContent = 'It’s ' + c.word(st.ci) + '!'; e.currentTarget.remove(); }),
        gbtn(st.i >= c.items.length ? 'Finish ✓' : 'Next box ▶', next, true));
      st.ci = st.it;
    }, 700);
  }
  /* ----- Keep or give (teams; 9 Dec 2026, idea from Games4esl's Mystery Box) -----
     A team says the word; right = a mystery box. The team keeps it or gives it to another
     team without looking. Then it opens: +1 to +5, empty, or −1/−2 for whoever has it. */
  const KG_VALUES = [5, 3, 3, 2, 2, 2, 1, 1, 0, -1, -2];
  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + st.T.cols[i] });
  function kgTurn() {
    const T = st.T;
    if (st.turn >= st.total) { T.setTurn(-1); st.ui.msg.textContent = 'Game over!'; c.sfx('fanfare'); return c.later(() => c.finish(), 1300); }
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; T.setTurn(st.team);
    st.it = st.deck[(st.turn - 1) % st.deck.length];
    st.ui.area.innerHTML = '';
    st.card = bigCard(st.it, c.word(st.it), false); st.ui.area.append(st.card);
    st.ui.msg.replaceChildren(chip(st.team), T.names[st.team] + ', what is it?');
    st.ui.set(gbtn('Word', () => { c.say(st.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); }),
      gbtn('Wrong', () => { c.record(st.it, false); c.sfx('aww'); st.ui.set(); st.ui.msg.replaceChildren(chip(st.team), 'No box this time!'); c.later(kgTurn, 1300); }),
      gbtn('Right', kgBox, true));
  }
  function kgBox() {
    const T = st.T;
    c.record(st.it, true); c.say(st.it); c.sfx('correct');
    st.val = KG_VALUES[Math.floor(Math.random() * KG_VALUES.length)];
    st.ui.area.innerHTML = '';
    st.box = h('div', { class: 'mb-box', style: '--bc:' + BRIGHT[st.turn % BRIGHT.length] }, h('div', { class: 'mb-lid' }), h('div', { class: 'mb-body' }, h('span', null, '?')));
    st.ui.area.append(st.box); c.sfx('pop');
    st.ui.msg.replaceChildren(chip(st.team), 'Keep it or give it away?');
    st.ui.set(gbtn('Keep', () => kgOpen(st.team), true),
      ...T.names.map((nm, i) => i !== st.team && h('button', { class: 'g-btn kg-give', style: '--tc:' + T.cols[i], onclick: () => kgOpen(i) }, 'Give to ' + nm)));
  }
  function kgOpen(to) {
    const T = st.T, v = st.val;
    st.ui.set(); shake();
    st.ui.msg.replaceChildren(chip(to), to === st.team ? T.names[to] + ' keeps it…' : 'A box for ' + T.names[to] + '…');
    c.later(() => {
      if (!st) return;
      st.box.classList.add('open');
      const txt = v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : '0';
      const sp = st.box.querySelector('.mb-body span'); sp.textContent = txt;
      sp.className = 'kg-val' + (v < 0 ? ' bad' : v === 0 ? ' zero' : ''); sp.style.setProperty('--tc', T.cols[to]);
      if (v > 0) { T.add(to, v); c.sfx(v >= 3 ? 'jackpot' : 'correct'); }
      else if (v < 0) { T.add(to, v, true); c.sfx('aww'); }
      else c.sfx('boing');
      st.ui.msg.replaceChildren(chip(to), v > 0 ? 'Yay! ' + txt + ' for ' + T.names[to] + '!' : v < 0 ? 'Oh no! ' + txt + ' for ' + T.names[to] + '!' : 'Empty!');
      st.ui.set(gbtn('Next', kgTurn, true));
    }, 800);
  }

  return {
    id: 'mystery', name: 'Mystery box', icon: '🎁', minItems: 1, noScore: true, listAnswered: true,
    blurb: 'What’s in the box? Shake it, guess, then open it and the picture jumps out!',
    options: [
      { key: 'mode', label: 'Play', choices: [['look', 'Look and say'], ['keep', 'Keep or give (teams)']], def: 'look' },
      { key: 'hint', label: 'Before opening', choices: [['none', 'Just guess'], ['clue', 'Read the clue']], def: 'none', show: go => go.mode !== 'keep' },
      { key: 'word', label: 'Word', choices: [['on', 'Show the word'], ['off', 'Picture first']], def: 'on', show: go => go.mode !== 'keep' },
      { key: 'turns', label: 'Turns', choices: [['3', '3 each'], ['5', '5 each'], ['8', '8 each']], def: '5', show: go => go.mode === 'keep' }
    ],
    init(ctx) {
      c = ctx; st = { i: 0 };
      if (c.g.mode !== 'keep') { st.ui = shell(c, 'mb-area'); return; }
      st.T = c.teams(0); st.turn = 0; st.total = st.T.n * (+c.g.turns || 5); st.deck = shuffle(c.pool.filter(hasVisual).slice());
      if (!st.deck.length) st.deck = c.items.slice();
      st.ui = { msg: h('div', { class: 'mm-msg' }), area: h('div', { class: 'bc-area mb-area' }), btns: h('div', { class: 'wc-btns' }) };
      st.ui.set = (...b) => { st.ui.btns.innerHTML = ''; st.ui.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, st.T.el, h('div', { class: 'wc-wrap in-tm' }, st.ui.msg, st.ui.area, st.ui.btns)));
    },
    start() { if (c.g.mode === 'keep') kgTurn(); else next(); },
    destroy() { c = null; st = null; }
  };
})());
