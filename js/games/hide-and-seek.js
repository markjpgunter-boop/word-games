'use strict';
/* ===================== 12r–12s. HIDE AND SEEK, LISTEN AND TAP =====================
   Neither game uses the iPad's voice: the teacher says the words. */

/* ---------- 12r. HIDE AND SEEK ---------- */
/* A little animal hides behind one of the pictures; the class asks "Is it behind the ___?"
   and a child taps that picture to look.
   Each round starts with a short show: the animal waves "I'm going to hide!", then either
   "Close your eyes!" (it zooms about behind the dimmed cards while the class counts 3-2-1) or
   "Watch carefully!" (it hops behind a card in full view and the cards shuffle, like the cup game).
   With hints on, its tail or ear peeks out now and then. Finding it gets a little dance. */
Games.register((() => {
  let c = null, st = null, T = null;
  function layout() { if (st && st.cards.length) { fitCards(st.grid, st.area, st.cards.length); } }
  const wait = ms => new Promise(r => c.later(r, ms));
  /** Centre of a card, relative to the play area (for moving the animal). */
  function spot(el) {
    const a = st.area.getBoundingClientRect(), r = el.getBoundingClientRect();
    return [r.left - a.left + r.width / 2, r.top - a.top + r.height / 2];
  }
  function moveRunner(x, y, ms) { st.run.style.transition = 'left ' + ms + 'ms ease-in-out, top ' + ms + 'ms ease-in-out, transform .25s'; st.run.style.left = x + 'px'; st.run.style.top = y + 'px'; }
  function say(text) { st.bub.textContent = text; st.bub.hidden = !text; }
  async function round() {
    if (st.r >= st.rounds) return c.finish();
    const my = ++st.token, alive = () => st && st.token === my;
    clearInterval(st.hintIv); c.progress(st.r + 1, st.rounds);
    const k = clamp(+c.g.count || 6, 3, Math.min(12, c.items.length));
    const shown = shuffle(c.items.slice()).slice(0, k), hideAt = rnd(k);
    st.busy = true; st.grid.innerHTML = '';
    st.cards = shown.map((it, i) => {
      const card = { it, done: false, hide: i === hideAt };
      card.el = h('button', { class: 'hs-card', onclick: () => look(card) }, wordCard(it, c.word(it), c.g.labels !== 'off'));
      st.grid.append(card.el); return card;
    });
    layout(); st.grid.classList.remove('dim');
    st.cs = parseFloat(st.grid.style.getPropertyValue('--cs')) || 100; st.run.style.setProperty('--rs', Math.round(st.cs * 1.1) + 'px');
    // 1. the animal arrives in the middle and waves
    const W = st.area.clientWidth, H = st.area.clientHeight;
    st.run.className = 'hs-run'; st.run.hidden = false;
    st.run.style.transition = 'none'; st.run.style.left = -80 + 'px'; st.run.style.top = H / 2 + 'px'; void st.run.offsetWidth;
    moveRunner(W / 2, H / 2, 700); c.sfx('bounce');
    st.msg.textContent = 'Hello! I’m ' + st.who + '.';
    await wait(750); if (!alive()) return;
    st.run.classList.add('wave'); say('I’m going to hide!'); c.sfx('pop');
    await wait(1500); if (!alive()) return;
    say(''); st.run.classList.remove('wave');
    const target = st.cards.find(x => x.hide);
    if (c.g.how === 'watch') {
      // 2b. hop behind a card in full view, then shuffle the cards
      st.msg.textContent = 'Watch carefully! Where does ' + st.who + ' go?';
      const [tx, ty] = spot(target.el);
      moveRunner(tx, ty - st.cs * 0.55, 600); c.sfx('bounce');
      await wait(700); if (!alive()) return;
      st.run.classList.add('dive'); c.sfx('pop'); target.el.classList.add('wobble');
      await wait(500); if (!alive()) return;
      st.run.hidden = true; target.el.classList.remove('wobble');
      const swaps = { slow: 3, medium: 5, fast: 7 }[c.g.speed] || 5, ms = { slow: 700, medium: 480, fast: 330 }[c.g.speed] || 480;
      st.msg.textContent = 'Keep watching…';
      for (let n = 0; n < swaps; n++) {
        await swap(ms); if (!alive()) return;
      }
    } else {
      // 2a. spin, fly about all over the screen, then POOF in the middle – the hiding place is never shown
      st.msg.textContent = 'Where will ' + st.who + ' hide?';
      st.run.classList.add('spin'); c.sfx('bounce');
      const hops = 5, ms = 420;
      for (let n = 0; n < hops; n++) {
        const x = W * (0.15 + Math.random() * 0.7), y = H * (0.15 + Math.random() * 0.7);
        moveRunner(x, y, ms); c.sfx(n % 2 ? 'tile' : 'place');
        await wait(ms); if (!alive()) return;
      }
      moveRunner(W / 2, H / 2, ms); await wait(ms); if (!alive()) return;
      // poof!
      st.run.classList.remove('spin'); st.run.classList.add('poofed');
      const puff = h('div', { class: 'hs-poof', style: 'left:' + W / 2 + 'px;top:' + H / 2 + 'px;--pz:' + st.cs * 1.6 + 'px' },
        [0, 1, 2, 3, 4, 5, 6, 7].map(i => h('i', { style: '--a:' + i * 45 + 'deg;--d:' + (0.5 + Math.random() * 0.4) })), h('b', null, 'POOF!'));
      st.area.append(puff); c.sfx('pop'); c.later(() => c.sfx('pop'), 90);
      await wait(250); if (!alive()) return;
      st.run.hidden = true; st.run.classList.remove('poofed');
      await wait(900); puff.remove(); if (!alive()) return;
    }
    // 3. the search
    st.msg.textContent = c.g.how === 'watch' ? 'Where’s ' + st.who + '?' : 'Where am I? Find ' + st.who + '!';
    st.busy = false; st.tries = 0;
    if (c.g.hints === 'on') st.hintIv = setInterval(() => peek(target), 7000);
  }
  /** Swap two cards on screen with a smooth slide (the hidden animal moves with its card). */
  function swap(ms) {
    return new Promise(res => {
      const n = st.cards.length; let i = rnd(n), j = rnd(n - 1); if (j >= i) j++;
      const A = st.cards[i].el, B = st.cards[j].el, ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect();
      const ph = h('i'); A.replaceWith(ph); B.replaceWith(A); ph.replaceWith(B);           // swap places in the grid
      [st.cards[i], st.cards[j]] = [st.cards[j], st.cards[i]];
      [[A, ra], [B, rb]].forEach(([el, r0]) => {                                          // slide from the old place
        const r1 = el.getBoundingClientRect();
        el.style.transition = 'none'; el.style.transform = 'translate(' + (r0.left - r1.left) + 'px,' + (r0.top - r1.top) + 'px)'; el.style.zIndex = 3;
      });
      void A.offsetWidth; c.sfx('tile');
      [A, B].forEach(el => { el.style.transition = 'transform ' + ms + 'ms ease-in-out'; el.style.transform = ''; });
      c.later(() => { [A, B].forEach(el => { el.style.transition = el.style.zIndex = ''; }); res(); }, ms + 60);
    });
  }
  /** Hint: a tail or an ear pokes out from behind the right card for a moment. */
  function peek(target) {
    if (!st || target.done) return clearInterval(st && st.hintIv);
    // drawn on its own layer in a box that starts at the card's edge (so it is never under the
    // card next door); the face slides out of the box as if from behind the card
    const a = st.area.getBoundingClientRect(), r = target.el.getBoundingClientRect();
    const right = r.left + r.width / 2 < a.left + a.width / 2, hh = r.height * 0.62, ww = hh * 0.78;
    const img = h('img', { class: 'hs-peek ' + (right ? 'right' : 'left'), src: st.art.peek, alt: '' });
    const box = h('div', { class: 'hs-peekbox', style: 'top:' + (r.top - a.top + r.height * 0.16) + 'px;height:' + hh + 'px;width:' + ww + 'px;left:' + (right ? r.right - a.left : r.left - a.left - ww) + 'px' }, img);
    st.area.append(box); c.sfx('place');
    target.el.classList.remove('jiggle'); void target.el.offsetWidth; target.el.classList.add('jiggle');
    c.later(() => { box.remove(); target.el.classList.remove('jiggle'); }, 1700);
  }
  function look(card) {
    if (st.busy || card.done) return;
    card.done = true; st.tries++;
    if (card.hide) {
      st.busy = true; clearInterval(st.hintIv);
      card.el.classList.add('found'); card.el.append(h('span', { class: 'hs-over' }, h('img', { class: 'hs-pet dance', src: st.art.body, alt: '' }), h('span', { class: 'hs-yay' }, 'You found me!')));
      c.sfx('correct'); c.later(() => c.sfx('win'), 250); c.record(card.it, true);
      st.msg.textContent = 'Yes! ' + st.Who + ' was behind the ' + c.word(card.it) + '!';
      if (T) T.add(T.turn, 1);
      st.r++;
      c.later(() => { if (!st) return; if (T) T.nextTurn(); round(); }, 3200);
    } else {
      card.el.classList.add('empty'); card.el.append(h('span', { class: 'hs-over' }, h('span', { class: 'hs-no' }, 'No!')));
      c.sfx('wrong');
      st.msg.textContent = 'No! ' + st.Who + ' is not there. Try again!';
      if (T) T.nextTurn();
    }
  }
  const PETS = { monkey: ['🐵', 'the monkey'], bear: ['🧸', 'the teddy bear'], cat: ['🐱', 'the cat'], frog: ['🐸', 'the frog'], ghost: ['👻', 'the ghost'] };
  return {
    id: 'hide', name: 'Hide and seek', icon: '🫣', minItems: 3, allItems: true, noScore: true,
    blurb: 'The monkey hides behind a picture! “Is it behind the teddy bear?” Tap to look.',
    options: [
      { key: 'how', label: 'Hiding', choices: [['eyes', '💨 Spin and POOF!'], ['watch', '👀 Watch carefully (shuffle)']], def: 'eyes' },
      { key: 'speed', label: 'Shuffle', choices: [['slow', 'Slow'], ['medium', 'Medium'], ['fast', 'Fast']], def: 'medium' },
      { key: 'hints', label: 'Hints', choices: [['on', 'Tail peeks out'], ['off', 'No hints']], def: 'on' },
      { key: 'count', label: 'Pictures', choices: [[4, '4'], [6, '6'], [8, '8'], [9, '9'], [12, '12']], def: 6 },
      { key: 'pet', label: 'Who hides', choices: [['monkey', '🐵'], ['bear', '🧸'], ['cat', '🐱'], ['frog', '🐸'], ['ghost', '👻']], def: 'monkey' },
      { key: 'labels', label: 'Words', choices: [['on', 'Show words'], ['off', 'Pictures only']], def: 'on' },
      { key: 'rounds', label: 'Rounds', choices: [[3, '3'], [5, '5'], [8, '8']], def: 5 },
      { key: 'teams', label: 'Teams', choices: [['off', 'Whole class'], ['on', 'Teams']], def: 'off' }
    ],
    init(ctx) {
      c = ctx; T = c.g.teams === 'on' ? c.teams() : null;
      const key = PETS[c.g.pet] ? c.g.pet : 'monkey', pet = PETS[key];
      st = { r: 0, rounds: +c.g.rounds || 5, cards: [], pet: pet[0], who: pet[1], Who: pet[1][0].toUpperCase() + pet[1].slice(1), token: 0, busy: true, cs: 100,
        art: { body: PET_ART[key], peek: PET_ART[key + '-peek'] || PET_ART[key] } };
      st.msg = h('div', { class: 'mm-msg' });
      st.grid = h('div', { class: 'wc-grid hs-grid' });
      st.bub = h('div', { class: 'hs-bub', hidden: true });
      st.run = h('div', { class: 'hs-run', hidden: true }, h('img', { class: 'hs-face', src: st.art.body, alt: '' }), st.bub);
      st.count = h('div', { class: 'hs-count', hidden: true });
      st.area = h('div', { class: 'wc-area hs-area' }, st.grid, st.run, st.count);
      c.stage.append(h('div', { class: 'tm-wrap' }, T && T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area)));
      if (T) T.setTurn(0);
      c.onResize(() => { layout(); st.cs = parseFloat(getComputedStyle(st.grid).getPropertyValue('--cs')) || 100; st.run.style.setProperty('--rs', st.cs * 0.9 + 'px'); });
    },
    start() { st.cs = parseFloat(getComputedStyle(st.grid).getPropertyValue('--cs')) || 100; st.run.style.setProperty('--rs', st.cs * 0.9 + 'px'); round(); },
    destroy() { if (st) clearInterval(st.hintIv); c = null; st = null; T = null; }
  };
})());
