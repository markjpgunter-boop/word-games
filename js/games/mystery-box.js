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
  return {
    id: 'mystery', name: 'Mystery box', icon: '🎁', minItems: 1, noScore: true, listAnswered: true,
    blurb: 'What’s in the box? Shake it, guess, then open it and the picture jumps out!',
    options: [
      { key: 'hint', label: 'Before opening', choices: [['none', 'Just guess'], ['clue', 'Read the clue']], def: 'none' },
      { key: 'word', label: 'Word', choices: [['on', 'Show the word'], ['off', 'Picture first']], def: 'on' }
    ],
    init(ctx) { c = ctx; st = { i: 0 }; st.ui = shell(c, 'mb-area'); },
    start() { next(); },
    destroy() { c = null; st = null; }
  };
})());
