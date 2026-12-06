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
/* A picture hides behind a door. Each tap opens the door a little more. */
Games.register((() => {
  let c = null, st = null;
  const STEPS = [0, 14, 30, 50, 75];
  function layout() {
    if (!st || !st.box) return;
    st.box.style.width = st.box.style.height = '0px'; fitBox(st.box, st.ui.area, 1.15);
    const ring = c.size().su * 0.6;   // room for the door frame
    st.box.style.width = Math.max(40, parseFloat(st.box.style.width) - ring) + 'px'; st.box.style.height = Math.max(40, parseFloat(st.box.style.height) - ring / 1.15) + 'px';
  }
  function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i]; st.step = 0; st.it = it;
    c.progress(st.i + 1, c.items.length);
    // shut the door instantly (no swing) BEFORE the new picture goes behind it,
    // so the answer is never seen while the door closes
    st.door.classList.add('snap'); st.door.style.transform = 'rotateY(0deg)'; st.door.classList.remove('gone');
    void st.door.offsetWidth; st.door.classList.remove('snap');
    st.inside.innerHTML = ''; st.inside.append(bigCard(it, c.word(it), false));
    st.ui.msg.textContent = 'Knock, knock! Who is behind the door?';
    st.ui.set(gbtn('🚪 Peek', peek, true)); layout();
  }
  function peek() {
    st.step = Math.min(st.step + 1, STEPS.length - 1);
    st.door.style.transform = 'rotateY(' + STEPS[st.step] + 'deg)'; c.sfx('place');
    st.ui.msg.textContent = st.step === 1 ? 'What can you see?' : 'A little more…';
    st.ui.set(st.step < STEPS.length - 1 && gbtn('🚪 Peek more', peek), gbtn('👀 Open the door', reveal, true));
  }
  function reveal() {
    st.door.style.transform = 'rotateY(105deg)'; st.door.classList.add('gone');
    st.inside.innerHTML = ''; st.inside.append(bigCard(st.it, c.word(st.it), true));
    c.sfx('correct'); c.say(st.it); c.record(st.it, true, st.step <= 1 ? 'first peek' : '');
    st.ui.msg.textContent = 'It’s ' + c.word(st.it) + '!'; st.i++;
    st.ui.set(gbtn(st.i >= c.items.length ? 'Finish ✓' : 'Next door ▶', next, true));
  }
  return {
    id: 'peek', name: 'Peek-a-boo door', icon: '🚪', minItems: 1, noScore: true, listAnswered: true, usable: hasPic,
    blurb: 'A picture hides behind a door. Peek a little… what is it? Open the door to see!',
    options: [],
    init(ctx) {
      c = ctx; st = { i: 0, step: 0 };
      st.ui = shell(c, 'pk-area');
      st.inside = h('div', { class: 'pk-inside' });
      st.door = h('div', { class: 'pk-door' }, h('i', { class: 'pk-knob' }), h('i', { class: 'pk-panel a' }), h('i', { class: 'pk-panel b' }));
      st.box = h('div', { class: 'pk-box' }, st.inside, st.door);
      st.ui.area.append(st.box); c.onResize(layout); layout();
    },
    start() { next(); },
    destroy() { c = null; st = null; }
  };
})());
