'use strict';
/* ===================== BLURRY PICTURE (Dec 2026) =====================
   The picture starts very blurry and slowly gets clearer (or the teacher taps Clearer).
   The class shouts the word; Reveal makes it sharp and shows the word.
   Options: answer buttons (none / 3 / 4) for older classes, and teams (the team that
   shouted first gets the point). Uses bigCard / shell / gbtn from peek-a-boo.js. */
Games.register((() => {
  let c = null, st = null, T = null;
  /* blur as a share of the box width, from very blurry to almost sharp */
  const STEPS = [0.075, 0.05, 0.034, 0.022, 0.013, 0.007];
  const EVERY = { slow: 2600, normal: 1700, off: 0 };

  function layout() {
    if (!st || !st.box) return;
    fitBox(st.box, st.ui.area, 1.15);
    blur(false);
  }
  /** Apply the current blur step (anim = ease into it). */
  function blur(anim) {
    if (!st || !st.pic) return;
    const px = st.lit ? 0 : STEPS[st.step] * st.box.clientWidth;
    st.pic.style.transition = anim ? 'filter .9s ease-out, transform .9s ease-out' : 'none';
    st.pic.style.filter = px ? 'blur(' + px.toFixed(1) + 'px)' : 'none';
    st.pic.style.transform = px ? 'scale(1.06)' : 'none';
  }
  function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i], my = ++st.token; st.it = it; st.lit = false; st.step = 0; st.miss = false;
    c.progress(st.i + 1, c.items.length);
    st.box.innerHTML = '';
    st.pic = pic(it, 'pfill bp2-pic'); st.box.append(st.pic, st.word);
    st.word.textContent = ''; st.word.classList.remove('on');
    blur(false);
    st.ui.msg.textContent = 'What is it?';
    buttons(); layout();
    // gets clearer by itself
    const ms = EVERY[c.g.clear] || 0;
    if (ms) {
      const tick = () => { if (!st || st.token !== my || st.lit) return; if (st.step < STEPS.length - 1) { st.step++; blur(true); c.sfx('wtick'); buttons(); c.later(tick, ms); } };
      c.later(tick, ms + 600);
    }
  }
  function buttons() {
    const n = +c.g.choices || 0, b = [];
    if (n) {
      if (!st.opts || st.opts.it !== st.it) {
        st.opts = { it: st.it, list: shuffle([st.it, ...pickItems(st.it, c.pool, n - 1, c.word, true)]), bad: new Set() };
      }
      st.opts.list.forEach(o => {
        const btn = h('button', { class: 'g-btn bp2-opt' + (st.opts.bad.has(o) ? ' bad' : ''), onclick: () => choose(o) }, c.word(o));
        if (st.opts.bad.has(o)) btn.disabled = true;
        b.push(btn);
      });
      st.ui.set(...b);
      st.extra.replaceChildren(gbtn('Clearer', clearer), gbtn('Reveal', reveal));
      st.extra.firstChild.disabled = st.step >= STEPS.length - 1;
    } else {
      st.ui.set(gbtn('Clearer', clearer), gbtn('Reveal', reveal, true));
      st.ui.btns.firstChild.disabled = st.step >= STEPS.length - 1;
    }
  }
  function clearer() {
    if (st.lit || st.step >= STEPS.length - 1) return;
    st.step++; blur(true); c.sfx('place'); buttons();
  }
  function choose(o) {
    if (st.lit) return;
    if (o !== st.it) { st.opts.bad.add(o); st.miss = true; c.sfx('pass'); return buttons(); }
    reveal();
  }
  function reveal() {
    if (st.lit) return;
    st.lit = true; st.token++; blur(true);
    st.word.textContent = c.word(st.it); st.word.classList.add('on');
    c.sfx('win'); c.say(st.it);
    c.record(st.it, !st.miss, st.step <= 1 ? 'very blurry' : '');
    st.ui.msg.textContent = c.word(st.it) + '!'; st.i++;
    st.extra.replaceChildren();
    const nextBtn = gbtn(st.i >= c.items.length ? 'Finish' : 'Next', next, true);
    if (T) {
      st.ui.msg.textContent = 'Who said it first?';
      st.ui.set(...T.names.map((nm, i) => h('button', { class: 'tm-give', style: '--tc:' + T.cols[i], onclick: () => { T.add(i, 1); c.sfx('place'); st.ui.set(nextBtn); st.ui.msg.textContent = c.word(st.it) + '!'; } }, nm)),
        h('button', { class: 'tm-give none', onclick: () => { st.ui.set(nextBtn); st.ui.msg.textContent = c.word(st.it) + '!'; } }, 'Nobody'));
    } else st.ui.set(nextBtn);
  }

  return {
    id: 'blurry', name: 'Blurry picture', icon: '🔍', minItems: 1, noScore: true, listAnswered: true, usable: hasPic,
    blurb: 'The picture is very blurry. It gets clearer and clearer. Shout the word when you know it!',
    options: [
      { key: 'clear', label: 'Gets clearer', choices: [['slow', 'Slowly'], ['normal', 'Faster'], ['off', 'When I tap']], def: 'slow' },
      { key: 'choices', label: 'Answers', choices: [[0, 'None (shout it)'], [3, '3 buttons'], [4, '4 buttons']], def: 0 },
      { key: 'teams', label: 'Teams', choices: [['off', 'Off'], ['on', 'On']], def: 'off' }
    ],
    init(ctx) {
      c = ctx; st = { i: 0, step: 0, token: 0, lit: false };
      if (c.g.teams === 'on') T = c.teams(0);
      st.ui = shell(c, 'bp2-area');
      st.box = h('div', { class: 'bp2-box' });
      st.word = h('div', { class: 'bp2-word' });
      st.extra = h('div', { class: 'bp2-extra' });
      st.ui.area.append(st.box);
      st.ui.area.parentNode.insertBefore(st.extra, st.ui.btns);
      if (T) {   // put the team bar above the game
        const wrap = st.ui.area.parentNode;
        wrap.classList.add('in-tm'); wrap.remove();
        c.stage.append(h('div', { class: 'tm-wrap' }, T.el, wrap));
      }
      c.onResize(layout); layout();
    },
    start() { next(); },
    destroy() { c = null; st = null; T = null; }
  };
})());
