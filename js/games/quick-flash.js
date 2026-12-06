'use strict';
/* ---------- 12l. QUICK FLASH ---------- */
/* A picture (or word) flashes up for a moment and is covered again. The class shouts
   what it was; the teacher can flash it again or show it. */
Games.register((() => {
  let c = null, st = null;
  function layout() { if (st && st.box) { st.box.style.width = st.box.style.height = '0px'; fitBox(st.box, st.area, 1.25); } }
  function kind(it) {
    const s = c.g.show; if (!hasPic(it)) return 'word';
    return s === 'mix' ? (Math.random() < 0.5 ? 'pic' : 'word') : s;
  }
  function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i]; st.cur = { it, k: kind(it), flashes: 0 };
    c.progress(st.i + 1, c.items.length);
    st.face.innerHTML = '';
    st.face.append(st.cur.k === 'pic' ? pic(it, 'pfill qf-pic') : h('div', { class: 'qf-word' }, c.word(it)));
    cover(true); st.msg.textContent = 'Get ready… watch carefully!'; layout();
    setBtns(h('button', { class: 'g-btn pri', onclick: flash }, '⚡ Flash!'));
  }
  function cover(on) { st.cover.classList.toggle('off', !on); }
  function flash() {
    const cur = st.cur; if (!cur || st.busy) return;
    st.busy = true; cur.flashes++; setBtns(); c.sfx('place'); cover(false);
    c.later(() => {
      cover(true); st.busy = false;
      st.msg.textContent = 'What was it?';
      setBtns(h('button', { class: 'g-btn', onclick: flash }, '⚡ Again'), h('button', { class: 'g-btn pri', onclick: reveal }, '👀 Show'));
    }, +c.g.speed || 600);
  }
  function reveal() {
    const cur = st.cur; st.face.innerHTML = '';
    if (hasPic(cur.it)) st.face.append(pic(cur.it, 'pfill qf-pic'));
    st.face.append(h('div', { class: 'qf-word' + (hasPic(cur.it) ? ' small' : '') }, c.word(cur.it)));
    cover(false); c.sfx('correct'); c.say(cur.it);
    c.record(cur.it, true, cur.flashes > 1 ? 'flashed ' + cur.flashes + ' times' : '');
    st.msg.textContent = c.word(cur.it) + '!'; st.i++;
    setBtns(h('button', { class: 'g-btn pri', onclick: next }, st.i >= c.items.length ? 'Finish ✓' : 'Next ▶'));
  }
  function setBtns(...b) { st.btns.innerHTML = ''; st.btns.append(...b); }
  return {
    id: 'flash', name: 'Quick flash', icon: '⚡', minItems: 1, noScore: true, listAnswered: true,
    blurb: 'A picture flashes up for a moment. What was it? Shout it out!',
    options: [
      { key: 'speed', label: 'Flash for', choices: [[300, 'Very fast'], [600, 'Fast'], [1000, 'Normal'], [2000, 'Slow']], def: 600 },
      { key: 'show', label: 'Show', choices: [['pic', 'Pictures'], ['word', 'Words (reading)'], ['mix', 'Mix']], def: 'pic' }
    ],
    init(ctx) {
      c = ctx; st = { i: 0, busy: false };
      st.msg = h('div', { class: 'mm-msg' });
      st.face = h('div', { class: 'qf-face' });
      st.cover = h('div', { class: 'qf-cover' }, h('span', null, '?'));
      st.box = h('div', { class: 'qf-box' }, st.face, st.cover);
      st.area = h('div', { class: 'qf-area' }, st.box);
      st.btns = h('div', { class: 'wc-btns' });
      c.stage.append(h('div', { class: 'wc-wrap' }, st.msg, st.area, st.btns));
      c.onResize(layout); layout();
    },
    start() { next(); },
    destroy() { c = null; st = null; }
  };
})());
