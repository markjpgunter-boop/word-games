'use strict';
/* ---------- 12g. OPEN THE BOX ---------- */
/* A grid of numbered boxes. Tap one: it opens full size with a picture, a word or
   a clue. "Show the answer" reveals and says the word. Optional team points. */
Games.register((() => {
  let c = null, st = null, T = null;
  function kindOf(it, show) {
    const can = ['word']; if (hasPic(it)) can.push('picture'); if (clueText(it) && !(gapClue(it) && hasPic(it))) can.push('clue');
    if (show === 'mix') return can[rnd(can.length)];
    if (can.includes(show)) return show;
    return show === 'picture' ? (can.includes('clue') ? 'clue' : 'word') : (can.includes('picture') ? 'picture' : 'word');
  }
  function layout() {
    if (!st) return;
    const pad = c.size().su * 0.2, W = st.area.clientWidth - pad * 2, H = st.area.clientHeight - pad * 2, n = st.boxes.length;
    let best = 1, bs = 0;   // the number of columns that gives the biggest square boxes
    for (let cols = 1; cols <= n; cols++) { const s = Math.min(W / cols, H / Math.ceil(n / cols)); if (s > bs) { bs = s; best = cols; } }
    bs = Math.max(30, Math.floor(bs));
    st.grid.style.gridTemplateColumns = 'repeat(' + best + ',' + bs + 'px)'; st.grid.style.setProperty('--bs', bs + 'px');
  }
  function open(box) {
    if (!st || st.busy || box.done) return;
    st.busy = true; c.sfx('open');
    const it = box.item, w = c.word(it), k = box.kind, p = hasPic(it);
    const body = h('div', { class: 'ob-body' });
    body.append(k === 'picture' ? pic(it, 'pfill ob-pic') : k === 'word' ? h('div', { class: 'ob-word' }, w) : h('div', { class: 'ob-clue' }, clueText(it)));
    const reveal = () => {
      showBtn.remove(); body.innerHTML = '';
      if (p) body.append(pic(it, 'pfill ob-pic'));
      body.append(h('div', { class: 'ob-word' + (p ? ' small' : '') }, w));
      c.say(it); c.sfx('correct');
    };
    const showBtn = h('button', { class: 'g-btn pri', onclick: reveal }, k === 'word' ? (p ? 'Show the picture' : [art('sound', 'bi'), 'Say it']) : 'Show the answer');
    const close = () => {
      over.remove(); box.done = true; box.el.classList.add('open'); box.el.disabled = true; box.label.textContent = w;
      st.busy = false; st.opened++; c.progress(st.opened, st.boxes.length);
      if (T) T.nextTurn();
      if (st.opened >= st.boxes.length) c.later(() => c.finish(), 900);
    };
    const over = h('div', { class: 'ob-over' }, h('div', { class: 'ob-card' },
      h('div', { class: 'ob-head' }, h('span', null, 'Box ' + box.n), h('span', null, k === 'word' ? 'Read it!' : 'What is it?')),
      body,
      h('div', { class: 'ob-foot' }, (k !== 'word' || p || c.canSpeak) && showBtn, T ? T.awardRow(1, close) : h('button', { class: 'g-btn', onclick: close }, 'Done ✓'))));
    st.area.append(over);
  }
  return {
    id: 'boxes', name: 'Open the box', icon: '🎁', minItems: 2, noScore: true,
    blurb: 'Pick a numbered box and open it. What is inside? Play as a class, or give points to teams.',
    options: [
      { key: 'show', label: 'Inside', choices: [['picture', 'Pictures'], ['word', 'Words'], ['clue', 'Clues'], ['mix', 'Mix']], def: 'picture' },
      { key: 'teams', label: 'Team points', choices: [['off', 'Off'], ['on', 'On']], def: 'off' }
    ],
    init(ctx) {
      c = ctx; T = c.g.teams === 'on' ? c.teams() : null;
      st = { busy: false, opened: 0, boxes: [] };
      st.grid = h('div', { class: 'ob-grid' }); st.area = h('div', { class: 'tm-area' }, st.grid);
      c.items.forEach((item, i) => {
        const box = { item, n: i + 1, kind: kindOf(item, c.g.show), done: false };
        box.label = h('span', null, i + 1);
        box.el = h('button', { class: 'ob-box', style: '--bc:' + BRIGHT[i % BRIGHT.length], 'aria-label': 'Box ' + (i + 1), onclick: () => open(box) }, h('i', null, box.label));
        st.boxes.push(box); st.grid.append(box.el);
      });
      c.stage.append(h('div', { class: 'tm-wrap' }, T && T.el, st.area));
      if (T) T.setTurn(0);
      c.onResize(layout); layout(); c.progress(0, st.boxes.length);
    },
    start() {},
    destroy() { c = null; st = null; T = null; },
    printLabel: 'Print question cards',
    print(p) {
      const sheet = h('div'), key = h('ol', { class: 'pr-key' });
      p.items.forEach((it, n) => {
        const k = kindOf(it, p.g.show);
        sheet.append(h('div', { class: 'pr-cut' }, h('span', { class: 'pr-n' }, n + 1),
          k === 'picture' ? pic(it) : k === 'word' ? h('div', { class: 'pr-big' }, p.word(it)) : h('div', { class: 'pr-mid' }, clueText(it))));
        key.append(h('li', null, p.word(it)));
      });
      return { sheet, key, instruction: 'Open the box cards: cut them out, put them face down and take turns to pick one.' };
    }
  };
})());
