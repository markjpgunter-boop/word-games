'use strict';
/* ===================== LAVA TOWER (Dec 2026; redone 9 Dec after Mark's feedback) =====================
   Idea from Gimkit's "The Floor is Lava" (mechanics only). The whole class plays together.
   An explorer is stuck on a stone block, the lava is rising and he waves for help.
   Every right answer adds a block to his tower (he cheers); a wrong answer adds nothing
   (he looks worried). After every question the lava rises a little. When the tower is as high
   as the cliff, he leaps onto it and waves goodbye: the class wins. If the lava reaches him
   first: a friendly ending (hot feet, then a sooty, smoking explorer) and Try again.
   Pictures: Gemini (pics/lava/: cliff background, lava, stone block, the explorer's poses). */
const LV_ART = {
  bg: 'pics/lava/cliff.webp', lava: 'pics/lava/lava.webp', block: 'pics/lava/block.webp',
  help: 'pics/lava/kid-help.webp', stand: 'pics/lava/kid-stand.webp', cheer: 'pics/lava/kid-cheer.webp', worried: 'pics/lava/kid-worried.webp',
  jump: 'pics/lava/kid-jump.webp', toasted: 'pics/lava/kid-toasted.webp', hot: 'pics/lava/kid-hot.webp', bye: 'pics/lava/kid-bye.webp'
};
Games.register((() => {
  let c = null, st = null;
  const GROUND = 84, CLIFF = 51, CLIFF_X = 86;   // % of the scene (matches cliff.webp): ground, cliff top, landing spot
  const TOWER_X = 58;                             // centre of the tower, % of the width
  const RATES = { easy: 0.45, normal: 0.6, hard: 0.75 };

  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.scene.style.width = w + 'px'; st.scene.style.height = w * 9 / 16 + 'px';
  }
  const bh = () => (GROUND - CLIFF) / st.need;   // block height, % of the scene height
  const topY = n => GROUND - n * bh();           // top of a tower n blocks high
  function pose(k) { st.kidImg.src = LV_ART[k]; st.kid.dataset.pose = k; }
  function draw() {
    if (!st.away) { st.kid.style.left = TOWER_X + '%'; st.kid.style.top = topY(st.blocks.length) + '%'; }
    st.lavaEl.style.height = (100 - GROUND + st.lava * bh()) + '%';
    st.meter.replaceChildren(h('b', null, String(st.blocks.length)), ' / ' + st.need);
  }
  function addBlock(it) {
    const i = st.blocks.length, b = bh();
    const el = h('div', { class: 'lv-block', style: 'left:' + TOWER_X + '%;top:' + topY(i + 1) + '%;height:' + b + '%;width:' + (b * 2.4 * 9 / 16) + '%' },
      ...[it && hasPic(it) ? h('div', { class: 'lv-tile' }, pic(it, 'pfill')) : null].filter(Boolean));
    st.scene.insertBefore(el, st.kid); st.blocks.push(el);
  }
  function bubble(text) {
    st.bub.textContent = text || ''; st.bub.classList.remove('on'); void st.bub.offsetWidth;
    if (text) st.bub.classList.add('on');
  }

  /* ----- a round: from "Help!" to escape (or a sooty explorer) ----- */
  function newRound() {
    if (!st) return;
    st.blocks.forEach(b => b.remove()); st.blocks = [];
    st.lava = 0; st.over = false; st.away = false;
    st.kid.className = 'lv-kid'; st.scene.classList.remove('won', 'lost');
    addBlock(null); pose('help'); draw(); bubble('Help!');
    c.sfx('pop'); c.progress(1, st.need);
    st.msg.textContent = 'Help! Build a tower up to the cliff!';
    st.set(gbtn('Start', next, true));
  }
  function next() {
    if (!st || st.over) return;
    bubble('');
    st.it = st.deck[st.di++ % st.deck.length];
    const show = c.g.show || 'pic';
    st.card.replaceChildren(...[
      show !== 'word' && hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : null,
      show !== 'pic' || !hasPic(st.it) ? h('div', { class: 'bc-word' + (show === 'word' || !hasPic(st.it) ? ' solo' : '') }, clueText(st.it) || c.word(st.it)) : null].filter(Boolean));
    st.qEl.classList.add('on');
    st.msg.textContent = 'What is it?';
    st.set(gbtn('Word', () => { c.say(st.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); }),
      gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('stamp'); st.qEl.classList.remove('on'); st.set();
    addBlock(st.it); draw(); pose('cheer'); bubble('Yes!');
    c.progress(st.blocks.length, st.need);
    st.msg.textContent = 'A new block!';
    if (st.blocks.length >= st.need) return c.later(escape, 900);
    c.later(rise, 1200);
  }
  function wrong() {
    c.record(st.it, false); c.sfx('aww'); st.qEl.classList.remove('on'); st.set();
    pose('worried'); bubble('Oh no!');
    st.msg.textContent = 'No block this time…';
    c.later(rise, 1200);
  }
  function rise() {
    if (!st || st.over) return;
    st.lava = Math.round((st.lava + st.rate) * 100) / 100;
    c.sfx('bees'); draw();
    const gap = st.blocks.length - st.lava;
    st.msg.textContent = 'The lava is rising!';
    if (gap <= 0) return c.later(caught, 800);
    c.later(() => {
      if (!st) return;
      if (gap < 1.2) { pose('hot'); bubble('Hot, hot!'); } else pose('stand');
      next();
    }, 1000);
  }
  /** The tower is as high as the cliff: he leaps across and waves goodbye. */
  function escape() {
    if (!st) return;
    st.over = true; st.away = true; bubble('');
    pose('jump'); st.kid.classList.add('leap'); c.sfx('boing');
    st.kid.style.left = CLIFF_X + '%'; st.kid.style.top = CLIFF + '%';
    c.later(() => {
      if (!st) return;
      st.kid.classList.remove('leap'); pose('cheer'); c.sfx('fanfare'); c.addScore(1);
      st.scene.classList.add('won'); bubble('Thank you!');
      st.msg.textContent = 'He escaped! Well done, everyone!';
      c.later(() => st && pose('bye'), 1600);
      st.set(gbtn('Finish', () => c.finish()), gbtn('Again', newRound, true));
    }, 900);
  }
  /** The lava got there first: hot feet, then a sooty (but smiling) explorer. */
  function caught() {
    if (!st) return;
    st.over = true; pose('hot'); st.kid.classList.add('hop'); bubble('Hot! Hot! Hot!'); c.sfx('boing');
    c.later(() => {
      if (!st) return;
      st.kid.classList.remove('hop'); pose('toasted'); st.kid.classList.add('smoke'); c.sfx('aww');
      st.scene.classList.add('lost'); bubble('Oops!');
      st.msg.textContent = 'The lava got him! Try again?';
      st.set(gbtn('Finish', () => c.finish()), gbtn('Try again', newRound, true));
    }, 1600);
  }

  return {
    id: 'lava', name: 'Lava tower', icon: '🌋', minItems: 2, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'The whole class together: every right answer adds a block. Build the tower up to the cliff before the lava gets him!',
    options: [
      { key: 'need', label: 'Tower to the cliff', choices: [['5', '5 blocks'], ['6', '6 blocks'], ['8', '8 blocks']], def: '6' },
      { key: 'lava', label: 'Lava', choices: [['easy', 'Slow'], ['normal', 'Normal'], ['hard', 'Fast']], def: 'normal' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' }
    ],
    init(ctx) {
      c = ctx;
      st = { blocks: [], deck: shuffle(c.items.slice()), di: 0, lava: 0 };
      st.need = +c.g.need || 6; st.rate = RATES[c.g.lava] || RATES.normal;
      st.msg = h('div', { class: 'mm-msg' });
      st.kidImg = h('img', { alt: '', draggable: 'false' });
      st.bub = h('div', { class: 'lv-bub' });
      st.kid = h('div', { class: 'lv-kid' }, st.bub, st.kidImg, h('i', { class: 'lv-puff a' }), h('i', { class: 'lv-puff b' }));
      st.lavaEl = h('div', { class: 'lv-lava' }, h('i', { class: 'lv-bb a' }), h('i', { class: 'lv-bb b' }), h('i', { class: 'lv-bb c' }));
      st.meter = h('div', { class: 'lv-meter' });
      st.scene = h('div', { class: 'lv-scene', style: 'background-image:url(' + LV_ART.bg + ')' }, st.kid, st.lavaEl, st.meter);
      st.card = h('div', { class: 'bc-card pd-card' });
      st.qEl = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area' }, st.scene, st.qEl);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'wc-wrap' }, st.msg, st.area, st.btns));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); newRound(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; }
  };
})());
