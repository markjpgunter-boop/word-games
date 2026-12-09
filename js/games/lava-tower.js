'use strict';
/* ===================== LAVA TOWER (Dec 2026) =====================
   Idea from Gimkit's "The Floor is Lava" (via the Gemini platforms report; mechanics only).
   The whole class plays together: nobody loses to another team. Every right answer adds a
   block (with that picture on it) to the tower; after every question the lava rises a little.
   Keep Bouncy above the lava until the last question! If the lava catches up, try again.
   Pictures: Gemini volcano valley (pics/lava/valley.webp) + Bouncy from Magic eyes. */
const LV_ART = { bg: 'pics/lava/valley.webp', stand: 'pics/bouncy/stand.webp', surprised: 'pics/bouncy/surprised.webp', cool: 'pics/bouncy/cool.webp', puzzled: 'pics/bouncy/puzzled.webp', happy: 'pics/bouncy/happy.webp' };
Games.register((() => {
  let c = null, st = null;
  const VIEW = 7;          // blocks that fit in the scene's height
  const RATES = { easy: 0.55, normal: 0.75, hard: 0.9 };

  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.scene.style.width = w + 'px'; st.scene.style.height = w * 9 / 16 + 'px';
    st.scene.style.setProperty('--b', (w * 9 / 16) / VIEW + 'px');
    draw();
  }
  /** Bottom of the view, in blocks: follow the tower top once it gets high. */
  const viewBottom = () => Math.max(0, Math.max(st.blocks.length, st.lava) - (VIEW - 2.6));
  function draw() {
    if (!st) return;
    const vb = viewBottom();
    st.world.style.transform = 'translateY(calc(var(--b) * ' + vb + '))';
    st.lavaEl.style.height = 'calc(var(--b) * ' + (st.lava + 0.15) + ')';
    st.bob.style.bottom = 'calc(var(--b) * ' + (st.over && st.sunk ? st.lava + 0.05 : st.blocks.length) + ')';
    const gap = st.blocks.length - st.lava;
    if (!st.over) st.bimg.src = gap < 1.3 ? LV_ART.surprised : LV_ART.stand;
    st.meter.textContent = st.q + ' / ' + st.total;
  }
  function addBlock(it) {
    const i = st.blocks.length;
    const b = h('div', { class: 'lv-block', style: 'bottom:calc(var(--b) * ' + i + ')' },
      it ? h('div', { class: 'lv-tile' }, hasPic(it) ? pic(it, 'pfill') : h('span', null, c.word(it))) : null);
    st.world.append(b); st.blocks.push(b);
  }
  function rise() {
    st.lava = Math.round((st.lava + st.rate) * 100) / 100;
    c.sfx('bees');
    draw();
    if (st.lava >= st.blocks.length) return c.later(lost, 600);
    c.later(next, 900);
  }

  function next() {
    if (!st || st.over) return;
    if (st.q >= st.total) return won();
    st.q++; c.progress(st.q, st.total);
    st.it = st.deck[(st.q - 1) % st.deck.length];
    const show = c.g.show || 'pic';
    st.card.replaceChildren(...[
      show !== 'word' && hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : null,
      show !== 'pic' || !hasPic(st.it) ? h('div', { class: 'bc-word' + (show === 'word' || !hasPic(st.it) ? ' solo' : '') }, clueText(st.it) || c.word(st.it)) : null].filter(Boolean));
    st.qEl.classList.add('on');
    st.msg.textContent = 'What is it?';
    st.set(gbtn('Word', () => { c.say(st.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); }),
      gbtn('Wrong', wrong), gbtn('Right', right, true));
    draw();
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('stamp'); st.qEl.classList.remove('on'); st.set();
    addBlock(st.it); draw();
    st.msg.textContent = 'A new block!';
    c.later(rise, 700);
  }
  function wrong() {
    c.record(st.it, false); c.sfx('aww'); st.qEl.classList.remove('on'); st.set();
    st.msg.textContent = 'No block this time…';
    c.later(rise, 700);
  }
  function won() {
    st.over = true; st.bimg.src = LV_ART.cool; st.bob.classList.add('win');
    st.msg.textContent = 'We beat the lava!'; c.sfx('fanfare');
    st.set(gbtn('Finish', () => c.finish(), true));
  }
  function lost() {
    if (!st) return;
    st.over = true; st.sunk = true; st.bimg.src = LV_ART.puzzled; st.bob.classList.add('float'); draw();
    st.msg.textContent = 'Oh no, the lava caught up! Try again?'; c.sfx('aww');
    st.set(gbtn('Finish', () => c.finish()), gbtn('Try again', restart, true));
  }
  function restart() {
    st.blocks.forEach(b => b.remove()); st.blocks = [];
    st.lava = 0; st.q = 0; st.over = false; st.sunk = false; st.bob.classList.remove('win', 'float');
    st.deck = shuffle(st.deck);
    for (let i = 0; i < 2; i++) addBlock(null);
    draw(); next();
  }

  return {
    id: 'lava', name: 'Lava tower', icon: '🌋', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'The whole class together: every right answer adds a block. Keep Bouncy above the rising lava!',
    options: [
      { key: 'qs', label: 'Questions', choices: [['10', '10'], ['15', '15'], ['20', '20']], def: '10' },
      { key: 'lava', label: 'Lava', choices: [['easy', 'Slow'], ['normal', 'Normal'], ['hard', 'Fast']], def: 'normal' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' }
    ],
    init(ctx) {
      c = ctx;
      st = { q: 0, lava: 0, blocks: [], deck: shuffle(c.items.slice()), over: false };
      st.total = +c.g.qs || 10; st.rate = RATES[c.g.lava] || RATES.normal;
      st.msg = h('div', { class: 'mm-msg' });
      st.world = h('div', { class: 'lv-world' });
      st.bimg = h('img', { src: LV_ART.stand, alt: '', draggable: 'false' });
      st.bob = h('div', { class: 'lv-bob' }, st.bimg);
      st.world.append(st.bob);
      st.lavaEl = h('div', { class: 'lv-lava' });
      st.world.append(st.lavaEl);
      st.meter = h('div', { class: 'lv-meter' });
      st.scene = h('div', { class: 'lv-scene', style: 'background-image:url(' + LV_ART.bg + ')' }, st.world, st.meter);
      st.card = h('div', { class: 'bc-card pd-card' });
      st.qEl = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.scene, st.qEl);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'wc-wrap' }, st.msg, st.area, st.btns));
      for (let i = 0; i < 2; i++) addBlock(null);
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); next(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; }
  };
})());
