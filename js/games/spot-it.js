'use strict';
/* ===================== SPOT IT (Dec 2026) =====================
   Idea from Baamboozle's Double Vision (mechanics only; own look and name).
   Two round cards, each with 3–8 of the set's pictures at random sizes and angles.
   Exactly ONE picture is on both cards. First to spot it shouts the word; the teacher
   taps it (on either card): the rest fade, the pair pops, the word shows and is said,
   then the teacher taps the team that got it. Option: the right card shows WORDS,
   so the children match a picture to its written word (reading). */
Games.register((() => {
  let c = null, st = null, T = null;
  const SIZE = { 3: 0.34, 4: 0.3, 5: 0.27, 6: 0.25, 8: 0.21 };

  /** n spots in a unit circle (centre 0,0, radius 1) that don't overlap. */
  function spots(n) {
    let r = SIZE[n] || 0.25;
    for (let tries = 0; tries < 30; tries++, r *= 0.96) {
      const out = [];
      for (let k = 0; k < 600 && out.length < n; k++) {
        const s = r * (0.82 + Math.random() * 0.3), a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * (1 - s - 0.04);
        const p = { x: Math.cos(a) * d, y: Math.sin(a) * d, s };
        if (out.every(q => Math.hypot(q.x - p.x, q.y - p.y) > (q.s + p.s) * 0.98)) out.push(p);
      }
      if (out.length === n) return out;
    }
    return Array.from({ length: n }, (_, i) => ({ x: Math.cos(i / n * 6.28) * 0.55, y: Math.sin(i / n * 6.28) * 0.55, s: 0.2 }));
  }
  function layout() {
    if (!st) return;
    const a = st.area, gap = c.size().su * 0.5;
    const side = Math.max(80, Math.min((a.clientWidth - gap) / 2, a.clientHeight));
    st.discs.forEach(d => { d.style.width = d.style.height = side + 'px'; d.style.fontSize = side / 10 + 'px'; });
  }
  function fill(disc, items, words) {
    disc.innerHTML = '';
    const sp = spots(items.length);
    return items.map((it, i) => {
      const p = sp[i], rot = (Math.random() - 0.5) * (words ? 60 : 70);
      const el = h('button', { class: 'sp-it' + (words ? ' w' : ''), style: 'left:' + (50 + p.x * 50) + '%;top:' + (50 + p.y * 50) + '%;width:' + p.s * 100 + '%;height:' + p.s * 100 + '%;transform:translate(-50%,-50%) rotate(' + rot + 'deg)',
        onclick: () => tap(it, el) }, words ? h('span', { style: 'font-size:' + Math.min(1.6, 10 * p.s * 0.95 / (c.word(it).length * 0.56)).toFixed(2) + 'em' }, c.word(it)) : pic(it, 'pfill'));
      el._it = it; disc.append(el); return el;
    });
  }
  function deal() {
    if (!st) return;
    st.busy = false; st.round++;
    const n = Math.min(+c.g.pics || 5, Math.floor((st.pool.length + 1) / 2));
    let pool = shuffle(st.pool.slice());
    if (st.last) pool = pool.filter(x => x !== st.last).concat([st.last]);   // a new match each time if possible
    const match = pool[0], rest = pool.slice(1, 2 * n - 1);
    const left = shuffle([match, ...rest.slice(0, n - 1)]), right = shuffle([match, ...rest.slice(n - 1)]);
    st.match = st.last = match;
    st.discs.forEach(d => d.classList.remove('done'));
    st.els = [fill(st.discs[0], left, false), fill(st.discs[1], right, c.g.right === 'word')];
    st.msg.textContent = 'Find the same one!';
    st.set(gbtn('Finish', () => c.finish()), gbtn('Skip', () => { c.sfx('pass'); deal(); }));
    c.sfx('swish');
  }
  function tap(it, el) {
    if (st.busy) return;
    if (it !== st.match) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); c.sfx('boing'); return; }
    st.busy = true; c.sfx('jackpot'); c.say(it);
    st.discs.forEach(d => d.classList.add('done'));
    st.els.flat().forEach(e => e.classList.toggle('hit', e._it === it));
    st.msg.textContent = c.word(it) + '!';
    st.set(...T.names.map((nm, i) => h('button', { class: 'tm-give', style: '--tc:' + T.cols[i], onclick: () => award(i) }, nm)),
      h('button', { class: 'tm-give none', onclick: () => award(-1) }, 'Nobody'));
  }
  function award(i) {
    c.record(st.match, i >= 0);
    if (i >= 0) { T.add(i, 1); c.sfx('place'); }
    const goal = +c.g.goal || 0;
    if (i >= 0 && goal && T.scores[i] >= goal) { c.sfx('fanfare'); T.winner = i; return c.later(() => c.finish(), 900); }
    deal();
  }

  return {
    id: 'spotit', teamTricks: false, name: 'Spot it', icon: '👀', minItems: 5, noScore: true, noTimer: true, allItems: true, usable: hasPic,
    blurb: 'Two round cards share ONE picture. First to spot it and say the word wins the point!',
    options: [
      { key: 'pics', label: 'Pictures', choices: [['3', '3 (easy)'], ['5', '5'], ['6', '6'], ['8', '8 (hard)']], def: '5' },
      { key: 'right', label: 'Right card', choices: [['pic', 'Pictures'], ['word', 'Words']], def: 'pic' },
      { key: 'goal', label: 'Play to', choices: [['5', '5 points'], ['10', '10 points'], ['0', 'No limit']], def: '10' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { round: 0, busy: false, last: null, pool: c.pool.filter(hasPic) };
      st.msg = h('div', { class: 'mm-msg sp-msg' });
      st.discs = [h('div', { class: 'sp-disc' }), h('div', { class: 'sp-disc' })];
      st.area = h('div', { class: 'bc-area sp-area' }, st.discs);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); deal(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
