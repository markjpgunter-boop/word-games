'use strict';
/* ---------- 12q. LUCKY DIP ---------- */
/* Pictures flick past in a window, slow down and stop on one. Use it to choose the
   next word to practise, or switch to numbers to choose a child (1 to class size). */
Games.register((() => {
  let c = null, st = null;
  function layout() {
    if (!st || !st.win) return;
    st.win.style.width = st.win.style.height = '0px'; fitBox(st.win, st.ui.area, 1.1);
    const ring = c.size().su * 1.1;   // leave room for the coloured frame round the window (and its pulse)
    st.win.style.width = Math.max(40, parseFloat(st.win.style.width) - ring) + 'px'; st.win.style.height = Math.max(40, parseFloat(st.win.style.height) - ring / 1.1) + 'px';
  }
  function show(x) {
    st.win.innerHTML = '';
    st.win.append(st.nums ? h('div', { class: 'bc-card' }, h('div', { class: 'ld-num' }, x)) : bigCard(x, c.word(x), c.g.show !== 'pictures'));
  }
  function ready() {
    if (!st.left.length) { st.ui.msg.textContent = st.nums ? 'Everyone has had a turn!' : 'All done!'; st.ui.set(gbtn('↺ Start again', () => { reset(); ready(); }), gbtn('Finish ✓', () => c.finish(), true)); return; }
    st.ui.msg.textContent = st.nums ? 'Red, yellow, blue… now it’s YOU!' : 'Lucky dip! What will it be?';
    st.ui.set(gbtn('🎲 Dip!', spin, true));
    c.progress(st.all.length - st.left.length, st.all.length);
  }
  function spin() {
    if (st.busy) return; st.busy = true; st.ui.set(); st.win.classList.add('spinning');
    const pick = st.left[rnd(st.left.length)], seq = st.left.length > 1 ? st.left : st.all;
    let t = 0, gap = 60, k = rnd(seq.length);
    const step = () => {
      t += gap; k = (k + 1) % seq.length; show(seq[k]); c.sfx('tile');
      if (t < 2600) { gap = Math.min(380, gap * 1.09); c.later(step, gap); }
      else c.later(land, gap);
    };
    const land = () => {
      st.win.classList.remove('spinning'); show(pick); st.win.classList.add('landed');
      c.later(() => st && st.win.classList.remove('landed'), 600);
      c.sfx('correct');
      if (!st.nums) { c.say(pick); c.record(pick, true); }
      st.ui.msg.textContent = st.nums ? 'Number ' + pick + '!' : c.word(pick) + '!';
      if (c.g.remove !== 'off') st.left = st.left.filter(x => x !== pick);
      st.busy = false;
      st.ui.set(gbtn('🎲 Dip again', spin, true), st.nums ? null : gbtn('Finish ✓', () => c.finish()));
      if (!st.left.length) c.later(ready, 1200);
      c.progress(st.all.length - st.left.length, st.all.length);
    };
    step();
  }
  function reset() { st.left = st.all.slice(); }
  return {
    id: 'dip', name: 'Lucky dip', icon: '🎲', minItems: 2, allItems: true, noTimer: true, noScore: true, listAnswered: true,
    blurb: 'The pictures flick past and stop on one. Choose a word – or switch to numbers to choose a child.',
    options: [
      { key: 'pick', label: 'Pick from', choices: [['words', 'This set'], [10, 'Numbers 1–10'], [15, '1–15'], [20, '1–20'], [30, '1–30']], def: 'words' },
      { key: 'show', label: 'Show', choices: [['both', 'Picture + word'], ['pictures', 'Pictures']], def: 'both' },
      { key: 'remove', label: 'After a dip', choices: [['on', 'Take it out'], ['off', 'Put it back']], def: 'on' }
    ],
    init(ctx) {
      c = ctx; st = { busy: false, nums: c.g.pick !== 'words' && +c.g.pick > 0 };
      st.all = st.nums ? Array.from({ length: +c.g.pick }, (_, i) => i + 1) : c.items.slice();
      reset();
      st.ui = shell(c, 'ld-area'); st.win = h('div', { class: 'ld-win' }); st.ui.area.append(st.win);
      show(st.all[0]); c.onResize(layout); layout();
    },
    start() { ready(); },
    destroy() { c = null; st = null; }
  };
})());
