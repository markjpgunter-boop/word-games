'use strict';
/* ===================== 12n–12q. MORE GAMES FOR THE YOUNGEST (4–6) =====================
   Peek-a-boo door, Mystery box, Shadow match and Lucky dip. Teacher-paced like
   batch 1 (the class shouts, the teacher taps to reveal), so no star score. */

/** One big picture card that fills its area (used by all four games). */
function bigCard(it, word, showWord) {
  const p = hasPic(it);
  return h('div', { class: 'bc-card' }, p ? pic(it, 'pfill bc-pic') : h('div', { class: 'bc-word solo' }, word), p && showWord && h('div', { class: 'bc-word' }, word));
}
/** Shared shell: message, square-ish stage area, button row. */
function shell(c, cls) {
  const s = { msg: h('div', { class: 'mm-msg' }), area: h('div', { class: 'bc-area ' + (cls || '') }), btns: h('div', { class: 'wc-btns' }) };
  s.set = (...b) => { s.btns.innerHTML = ''; s.btns.append(...b.filter(Boolean)); };
  c.stage.append(h('div', { class: 'wc-wrap' }, s.msg, s.area, s.btns));
  return s;
}
const gbtn = (label, fn, pri) => h('button', { class: 'g-btn' + (pri ? ' pri' : ''), onclick: fn }, label);

/* ---------- 12n. PEEK-A-BOO DOOR ---------- */
/* A picture hides behind a door. 9 Dec 2026 (Mark: the door opened too stiffly): the door now swings
   smoothly on its hinges with a little settle, knocks when a new picture arrives, and the teacher can
   also drag the door open with a finger, as far as he likes. Peek opens it a bit more; Open swings it wide. */
Games.register((() => {
  let c = null, st = null;
  const PEEK = 16, MAX = 78;
  function layout() {
    if (!st || !st.box) return;
    st.box.style.width = st.box.style.height = '0px'; fitBox(st.box, st.ui.area, 1.15);
    const ring = c.size().su * 0.6;   // room for the door frame
    st.box.style.width = Math.max(40, parseFloat(st.box.style.width) - ring) + 'px'; st.box.style.height = Math.max(40, parseFloat(st.box.style.height) - ring / 1.15) + 'px';
  }
  function swing(a, smooth) {
    st.ang = a;
    st.door.classList.toggle('drag', !smooth);
    st.door.style.transform = 'rotateY(' + a + 'deg)';
    st.door.style.filter = 'brightness(' + (1 - Math.min(a, 90) / 260) + ')';
  }
  function buttons() {
    st.ui.set(st.ang < MAX - 1 && gbtn('Peek', peek), gbtn('Open', reveal, true));
  }
  function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i]; st.it = it; st.open = false;
    c.progress(st.i + 1, c.items.length);
    // shut the door instantly BEFORE the new picture goes behind it, so the answer is never seen
    st.door.classList.add('snap'); swing(0, false); st.door.classList.remove('gone');
    void st.door.offsetWidth; st.door.classList.remove('snap');
    st.inside.innerHTML = ''; st.inside.append(bigCard(it, c.word(it), false));
    st.ui.msg.textContent = 'Knock, knock! Who is behind the door?';
    layout(); buttons();
    st.door.classList.remove('knock'); void st.door.offsetWidth; st.door.classList.add('knock');
    c.later(() => c.sfx('tick'), 120); c.later(() => c.sfx('tick'), 420);
  }
  function peek() {
    if (st.open) return;
    st.door.classList.remove('knock');
    swing(Math.min(MAX, st.ang + PEEK), true); c.sfx('place');
    st.ui.msg.textContent = st.ang <= PEEK ? 'What can you see?' : 'A little more…';
    buttons();
  }
  function reveal() {
    if (st.open) return;
    st.open = true; st.door.classList.remove('knock');
    swing(112, true); st.door.classList.add('gone');
    c.later(() => { if (st) { st.inside.innerHTML = ''; st.inside.append(bigCard(st.it, c.word(st.it), true)); } }, 350);
    c.sfx('correct'); c.say(st.it); c.record(st.it, true, st.ang <= PEEK ? 'first peek' : '');
    st.ui.msg.textContent = 'It’s ' + c.word(st.it) + '!'; st.i++;
    st.ui.set(gbtn(st.i >= c.items.length ? 'Finish' : 'Next door', next, true));
  }
  /* drag the door open with a finger (right to left), as far as you like */
  function drag(e) {
    if (!st || st.open) return;
    st.door.classList.remove('knock');
    const w = st.box.getBoundingClientRect().width, x0 = e.clientX, a0 = st.ang;
    if (st.box.setPointerCapture) st.box.setPointerCapture(e.pointerId);
    const move = ev => swing(clamp(a0 + (x0 - ev.clientX) / w * 150, 0, MAX + 4), false);
    const up = () => {
      st.box.removeEventListener('pointermove', move); st.box.removeEventListener('pointerup', up); st.box.removeEventListener('pointercancel', up);
      if (st.ang >= MAX) return reveal();
      swing(st.ang, true); buttons();
      if (st.ang > 2) st.ui.msg.textContent = 'What can you see?';
    };
    st.box.addEventListener('pointermove', move); st.box.addEventListener('pointerup', up); st.box.addEventListener('pointercancel', up);
  }
  return {
    id: 'peek', name: 'Peek-a-boo door', icon: '🚪', minItems: 1, noScore: true, listAnswered: true, usable: hasPic,
    blurb: 'A picture hides behind a door. Peek a little… what is it? Drag the door or tap Peek, then Open!',
    options: [],
    init(ctx) {
      c = ctx; st = { i: 0, ang: 0 };
      st.ui = shell(c, 'pk-area');
      st.inside = h('div', { class: 'pk-inside' });
      st.door = h('div', { class: 'pk-door' }, h('i', { class: 'pk-knob' }), h('i', { class: 'pk-panel a' }), h('i', { class: 'pk-panel b' }));
      st.box = h('div', { class: 'pk-box', onpointerdown: drag }, st.inside, st.door);
      st.ui.area.append(st.box); c.onResize(layout); layout();
    },
    start() { next(); },
    destroy() { c = null; st = null; }
  };
})());
