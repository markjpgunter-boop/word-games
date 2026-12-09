'use strict';
/* ===================== TALLEST TOWER (Dec 2026) =====================
   Idea from Kahoot's Tallest Tower (mechanics only; own look and name).
   Every team builds its own tower. Say the word: Right = a new block (with that picture)
   swings above your tower. The class shouts "Now!" and the teacher taps Drop.
   Whatever hangs over the edge falls off, so the tower gets thinner; a perfect drop keeps
   the full width. Miss completely and the block falls. Tallest tower wins (1 point a block).
   Pictures: Gemini building site (pics/tower/site.webp). */
const TW_ART = { bg: 'pics/tower/site.webp' };
Games.register((() => {
  let c = null, st = null, T = null;
  const BH = 7.2, GROUND = 91, BASE_W = 0.62;   // block height and ground: % of the scene height; base width: share of a column

  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.scene.style.width = w + 'px'; st.scene.style.height = w * 9 / 16 + 'px';
  }
  const colW = () => 100 / T.n;
  const colX = i => colW() * (i + 0.5);   // centre of team i's column, % of the scene width
  function blockEl(team, x, w, it) {
    return h('div', { class: 'tw-block', style: '--tc:' + T.cols[team] + ';left:' + (x - w / 2) + '%;width:' + w + '%' },
      it && hasPic(it) ? pic(it, 'pfill') : null);
  }
  function setLevel(el, n) { el.style.top = (GROUND - (n + 1) * BH) + '%'; }
  function build() {
    st.towers = T.names.map((_, i) => {
      const w = colW() * BASE_W, base = blockEl(i, colX(i), w, null);
      base.classList.add('base'); setLevel(base, 0); st.scene.append(base);
      return { blocks: [{ x: colX(i), w }], h: 0 };
    });
  }

  /* ----- the swinging block ----- */
  function step(dt) {
    if (!st || !st.swing) return;
    const s = st.swing, lim = colW() / 2;
    s.x += s.dir * s.speed * dt;
    const lo = colX(st.team) - lim + s.w / 2 * 0.2, hi = colX(st.team) + lim - s.w / 2 * 0.2;
    if (s.x > hi) { s.x = hi; s.dir = -1; } if (s.x < lo) { s.x = lo; s.dir = 1; }
    s.el.style.left = (s.x - s.w / 2) + '%';
  }
  function startSwing() {
    const tw = st.towers[st.team], top = tw.blocks[tw.blocks.length - 1];
    const el = blockEl(st.team, colX(st.team), top.w, st.it); el.classList.add('swing');
    setLevel(el, tw.h + 2.2); st.scene.append(el);
    st.swing = { el, x: colX(st.team) - colW() / 2 + top.w / 2, w: top.w, dir: 1, speed: st.speed * colW() / 25 };
    st.msg.replaceChildren(chip(st.team), 'Shout "Now!"');
    st.set(gbtn('Drop!', drop, true));
  }
  function drop() {
    const s = st.swing; if (!s) return;
    st.swing = null; st.set(); c.sfx('swish');
    const tw = st.towers[st.team], top = tw.blocks[tw.blocks.length - 1];
    let l = Math.max(s.x - s.w / 2, top.x - top.w / 2), r = Math.min(s.x + s.w / 2, top.x + top.w / 2);
    const perfect = Math.abs(s.x - top.x) < top.w * 0.06;
    s.el.classList.remove('swing'); s.el.classList.add('fall');
    if (perfect) { l = top.x - top.w / 2; r = top.x + top.w / 2; }
    if (r - l <= 0.4) {   // missed the tower completely
      setLevel(s.el, -3); s.el.classList.add('gone');
      c.later(() => s.el.remove(), 900);
      c.later(() => { c.sfx('aww'); st.msg.replaceChildren(chip(st.team), 'Oh no, it fell!'); }, 400);
      return c.later(nextTurn, 1500);
    }
    // the part hanging over the edge breaks off and falls
    const cutL = l - (s.x - s.w / 2), cutR = (s.x + s.w / 2) - r;
    [[s.x - s.w / 2, cutL], [r, cutR]].forEach(([x0, cw]) => {
      if (cw < 0.3 || perfect) return;
      const bit = h('div', { class: 'tw-block bit', style: '--tc:' + T.cols[st.team] + ';left:' + x0 + '%;width:' + cw + '%' });
      setLevel(bit, tw.h + 1); st.scene.append(bit);
      requestAnimationFrame(() => { bit.classList.add('drop'); setLevel(bit, -3); });
      c.later(() => bit.remove(), 1000);
    });
    s.el.style.left = l + '%'; s.el.style.width = (r - l) + '%';
    tw.h++; setLevel(s.el, tw.h);
    tw.blocks.push({ x: (l + r) / 2, w: r - l });
    T.add(st.team, 1);
    c.later(() => {
      c.sfx(perfect ? 'jackpot' : 'stamp');
      st.msg.replaceChildren(chip(st.team), perfect ? 'Perfect!' : 'Good drop!');
    }, 300);
    c.later(nextTurn, 1400);
  }

  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  function nextTurn() {
    if (!st) return;
    if (st.turn >= st.total) { T.setTurn(-1); st.msg.textContent = 'Which tower is the tallest?'; c.sfx('fanfare'); return c.later(() => c.finish(), 1600); }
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
      gbtn('Wrong', () => { c.record(st.it, false); c.sfx('aww'); st.q.classList.remove('on'); st.set(); st.msg.replaceChildren(chip(st.team), 'No block this time!'); c.later(nextTurn, 1300); }),
      gbtn('Right', () => { c.record(st.it, true); c.say(st.it); c.sfx('correct'); st.q.classList.remove('on'); startSwing(); }, true));
  }

  return {
    id: 'tower', name: 'Tallest tower', icon: '🏗️', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual, teamTricks: false,
    blurb: 'Say the word to get a block. Shout "Now!" to drop it on your tower. Build the tallest tower!',
    options: [
      { key: 'turns', label: 'Turns', choices: [['4', '4 each'], ['6', '6 each'], ['8', '8 each']], def: '6' },
      { key: 'speed', label: 'Swing', choices: [['slow', 'Slow'], ['normal', 'Normal'], ['fast', 'Fast']], def: 'normal' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, deck: shuffle(c.items.slice()), swing: null };
      st.total = T.n * (+c.g.turns || 6);
      st.speed = { slow: 14, normal: 22, fast: 34 }[c.g.speed] || 22;
      st.msg = h('div', { class: 'mm-msg' });
      st.scene = h('div', { class: 'tw-scene', style: 'background-image:url(' + TW_ART.bg + ')' });
      build();
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.scene, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
      c.loop(step);
    },
    start() { layout(); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
