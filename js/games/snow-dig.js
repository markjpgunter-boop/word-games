'use strict';
/* ===================== SNOW DIG (Dec 2026) =====================
   Idea from Baamboozle's Egg Hunt / Winter Hunt (mechanics only; own look and name).
   A snowy field of mounds; each team is a winter animal in a corner.
   Turn: picture card → the team says the word (Wrong = no move) → tap the die →
   eight arrows round the animal → the class picks one → the animal walks that many
   squares, clearing the snow. Under the snow: presents (+1), gold presents (+3),
   holes (fall in, the turn ends), the golden hat (an extra roll later).
   On top of the snow: trees (stop, roll again), ice blocks (bounce off in another
   direction), chimneys (pop out of another chimney and keep walking).
   Pictures: Gemini (pics/snow-dig/). */
const SD_ART = {
  penguin: 'pics/snow-dig/penguin.webp', bear: 'pics/snow-dig/bear.webp', fox: 'pics/snow-dig/fox.webp', rabbit: 'pics/snow-dig/rabbit.webp',
  present: 'pics/snow-dig/present.webp', gold: 'pics/snow-dig/gold.webp', chimney: 'pics/snow-dig/chimney.webp', ice: 'pics/snow-dig/ice.webp',
  tree: 'pics/snow-dig/tree.webp', mound: 'pics/snow-dig/mound.webp', hole: 'pics/snow-dig/hole.webp', hat: 'pics/snow-dig/hat.webp'
};
Games.register((() => {
  let c = null, st = null, T = null;
  const ANIMALS = ['penguin', 'bear', 'fox', 'rabbit'];
  const DIRS = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
  const ROT = [-135, -90, -45, 0, 45, 90, 135, 180];
  const WORDS = ['up and left', 'up', 'up and right', 'right', 'down and right', 'down', 'down and left', 'left'];
  const SIZES = { s: [8, 5], m: [10, 6], l: [12, 7] };
  const on = k => c.g[k] !== 'off';
  const cell = (x, y) => st.cells[y * st.cols + x];
  const inside = (x, y) => x >= 0 && y >= 0 && x < st.cols && y < st.rows;

  /* ----- the field ----- */
  function build() {
    const [cols, rows] = SIZES[c.g.map] || SIZES.m, n = cols * rows;
    st.cols = cols; st.rows = rows;
    st.cells = Array.from({ length: n }, (_, i) => ({ x: i % cols, y: Math.floor(i / cols), t: '', snow: true }));
    const starts = [[0, 0], [cols - 1, rows - 1], [cols - 1, 0], [0, rows - 1]];
    const nearStart = (x, y) => starts.some(([sx, sy]) => Math.abs(sx - x) <= 1 && Math.abs(sy - y) <= 1);
    starts.forEach(([x, y]) => { cell(x, y).snow = false; });
    const free = shuffle(st.cells.filter(k => !nearStart(k.x, k.y)));
    const put = (t, k, snow) => { for (let i = 0; i < k && free.length; i++) { const q = free.pop(); q.t = t; q.snow = snow; } };
    if (on('trees')) put('tree', Math.round(n * 0.06), false);
    if (on('ice')) put('ice', Math.round(n * 0.05), false);
    if (on('chimneys')) put('chimney', n > 70 ? 3 : 2, false);
    if (on('holes')) put('hole', Math.round(n * 0.07), true);
    if (on('hat')) put('hat', 1, true);
    put('gold', n > 70 ? 3 : 2, true);
    put('present', Math.round(n * 0.2), true);
    st.board.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)';
    st.board.replaceChildren(...st.cells.map(k => (k.el = h('div', { class: 'sd-cell' }))));
    st.cells.forEach(draw);
    st.pos = Array.from({ length: T.n }, (_, i) => ({ x: starts[i][0], y: starts[i][1] }));
    st.tokens = st.pos.map((_, i) => h('div', { class: 'sd-tok', style: '--tc:' + T.cols[i] },
      h('img', { src: SD_ART[ANIMALS[i]], alt: '', draggable: 'false' }), h('img', { class: 'sd-hat', src: SD_ART.hat, alt: '', draggable: 'false' })));
    st.arrows = DIRS.map((d, k) => {
      const b = h('button', { class: 'sd-arrow', style: '--r:' + ROT[k] + 'deg', 'aria-label': 'Go ' + WORDS[k], onclick: () => go(k) });
      b.innerHTML = '<svg viewBox="0 0 100 100"><path d="M18 42h40V22l30 28-30 28V58H18z"/></svg>';
      if (c.g.dirs === 'words') {   // the label sits outside the arrow, on the far side from the animal
        const [dx, dy] = d;
        b.append(h('span', { class: 'sd-dw', style: 'left:calc(50% + ' + dx * 55 + '%);top:calc(50% + ' + dy * 55 + '%);transform:translate(calc(-50% + ' + dx * 50 + '%),calc(-50% + ' + dy * 50 + '%))' }, WORDS[k].replace(' and ', '\nand ')));
      }
      return b;
    });
    st.board.append(...st.tokens, ...st.arrows);
    st.hats = st.pos.map(() => false);
    placeTokens();
  }
  function draw(k) {
    const show = !k.snow && k.t;
    k.el.className = 'sd-cell' + (k.snow ? ' snow' : '') + (k.t === 'hole' && !k.snow ? ' hole' : '');
    k.el.replaceChildren(...[
      show ? h('img', { class: 'sd-it ' + k.t, src: SD_ART[k.t], alt: '', draggable: 'false' }) : null,
      k.snow ? h('img', { class: 'sd-mound', src: SD_ART.mound, alt: '', draggable: 'false' }) : null].filter(Boolean));
  }
  function placeTokens() {
    st.pos.forEach((p, i) => {
      const same = st.pos.filter((q, j) => q.x === p.x && q.y === p.y && j < i).length;
      const t = st.tokens[i];
      t.style.left = ((p.x + 0.5) / st.cols * 100) + '%';
      t.style.top = ((p.y + 0.5) / st.rows * 100) + '%';
      t.style.setProperty('--off', same);
      t.classList.toggle('me', i === st.team);
      t.classList.toggle('hatted', !!st.hats[i]);
    });
  }
  function layout() {
    if (!st) return;
    const a = st.area, sq = Math.min((a.clientWidth * 0.86) / st.cols, (a.clientHeight - 12) / st.rows);
    st.board.style.width = sq * st.cols + 'px'; st.board.style.height = sq * st.rows + 'px';
    st.board.style.setProperty('--sq', sq + 'px');
    st.die.style.width = st.die.style.height = Math.min(sq * 1.3, a.clientWidth * 0.11) + 'px';
  }

  /* ----- die ----- */
  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function face(n) { st.pips.replaceChildren(...Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[n].includes(i) ? 'on' : '' }))); }
  const maxRoll = () => c.g.map === 's' ? 4 : 6;
  function tapDie() {
    if (!st.die.classList.contains('ready')) return;
    st.die.classList.remove('ready'); st.set();
    let k = 0; const n = 1 + Math.floor(Math.random() * maxRoll());
    st.die.classList.add('rolling');
    const spin = () => {
      if (!st) return;
      if (k++ < 9) { face(1 + Math.floor(Math.random() * maxRoll())); c.sfx('wtick'); return c.later(spin, 70 + k * 12); }
      face(n); st.die.classList.remove('rolling'); c.sfx('reelstop');
      st.steps = n; c.later(showArrows, 350);
    };
    spin();
  }
  function readyDie(text) {
    st.die.style.setProperty('--tc', T.cols[st.team]);
    st.die.classList.add('ready');
    st.msg.replaceChildren(chip(st.team), text || 'Tap the die!');
  }

  /* ----- walking ----- */
  const blocked = (x, y) => !inside(x, y) || cell(x, y).t === 'tree';
  function showArrows() {
    const p = st.pos[st.team];
    let any = false;
    st.arrows.forEach((a, k) => {
      const [dx, dy] = DIRS[k], x = p.x + dx, y = p.y + dy, ok = !blocked(x, y);
      a.classList.toggle('on', ok); any = any || ok;
      a.style.left = ((x + 0.5) / st.cols * 100) + '%'; a.style.top = ((y + 0.5) / st.rows * 100) + '%';
    });
    if (!any) return endTurn('Stuck! Next team.');
    st.msg.replaceChildren(chip(st.team), st.steps + (st.steps === 1 ? ' step' : ' steps') + '. Which way?');
  }
  function hideArrows() { st.arrows.forEach(a => a.classList.remove('on')); }
  function go(k) {
    if (!st.arrows[k].classList.contains('on')) return;
    hideArrows(); c.sfx('select');
    if (c.g.dirs === 'words') { st.msg.replaceChildren(chip(st.team), 'Go ' + WORDS[k] + '!'); }
    st.dir = DIRS[k]; step();
  }
  function step() {
    if (!st) return;
    const p = st.pos[st.team];
    if (st.steps <= 0) return walkDone();
    let [dx, dy] = st.dir, x = p.x + dx, y = p.y + dy;
    if (!inside(x, y)) { st.msg.replaceChildren(chip(st.team), 'The edge!'); return c.later(walkDone, 700); }
    const k = cell(x, y);
    if (k.t === 'tree') {
      c.sfx('boing'); st.msg.replaceChildren(chip(st.team), 'A tree! Roll again.');
      st.tokens[st.team].classList.add('bump'); c.later(() => st && st.tokens[st.team].classList.remove('bump'), 400);
      return c.later(() => readyDie('A tree! Roll again.'), 900);
    }
    if (k.t === 'ice') {
      const opts = DIRS.filter(([ax, ay]) => !(ax === dx && ay === dy) && inside(p.x + ax, p.y + ay) && !['tree', 'ice'].includes(cell(p.x + ax, p.y + ay).t));
      c.sfx('boing'); k.el.classList.add('wobble'); c.later(() => k.el.classList.remove('wobble'), 500);
      if (!opts.length) { st.msg.replaceChildren(chip(st.team), 'Ice! Stuck.'); return c.later(walkDone, 800); }
      st.dir = opts[Math.floor(Math.random() * opts.length)];
      st.msg.replaceChildren(chip(st.team), 'Ice! Bounce!');
      return c.later(step, 450);
    }
    p.x = x; p.y = y; st.steps--; placeTokens();
    if (k.snow) { k.snow = false; k.el.classList.add('dig'); c.sfx('swish'); }
    else c.sfx('tick');
    c.later(() => { if (st) arrive(k); }, 330);
  }
  function arrive(k) {
    const p = st.pos[st.team];
    draw(k);
    if (k.t === 'present' || k.t === 'gold') {
      const pts = k.t === 'gold' ? 3 : 1;
      c.sfx(pts > 1 ? 'jackpot' : 'pop'); T.add(st.team, pts); fly(k, k.t); k.t = ''; draw(k);
      st.msg.replaceChildren(chip(st.team), pts > 1 ? 'A gold present! +3' : 'A present! +1');
      st.left--; return c.later(step, 650);
    }
    if (k.t === 'hat') {
      c.sfx('magic'); fly(k, 'hat'); k.t = ''; draw(k); st.hats[st.team] = true; placeTokens();
      st.msg.replaceChildren(chip(st.team), 'The golden hat! An extra roll next time.');
      return c.later(step, 1100);
    }
    if (k.t === 'hole') {
      c.sfx('drop'); st.tokens[st.team].classList.add('fall');
      st.msg.replaceChildren(chip(st.team), 'Oh no, a hole!');
      return c.later(() => { if (st) { st.tokens[st.team].classList.remove('fall'); endTurn('Oh no, a hole!'); } }, 1200);
    }
    if (k.t === 'chimney') {
      const others = st.cells.filter(q => q.t === 'chimney' && q !== k);
      if (others.length) {
        const o = others[Math.floor(Math.random() * others.length)];
        c.sfx('magic'); st.tokens[st.team].classList.add('poof');
        st.msg.replaceChildren(chip(st.team), 'Down the chimney…');
        return c.later(() => {
          if (!st) return;
          p.x = o.x; p.y = o.y; placeTokens(); st.tokens[st.team].classList.remove('poof');
          st.msg.replaceChildren(chip(st.team), '…and out!'); c.sfx('boing'); c.later(step, 500);
        }, 600);
      }
    }
    step();
  }
  /** A small picture flies from the square up to the team's score. */
  function fly(k, what) {
    const f = h('img', { class: 'sd-fly', src: SD_ART[what], alt: '' });
    f.style.left = ((k.x + 0.5) / st.cols * 100) + '%'; f.style.top = ((k.y + 0.5) / st.rows * 100) + '%';
    st.board.append(f); c.later(() => f.remove(), 900);
  }
  function walkDone() {
    if (!st.left) return endTurn('All the presents are found!');
    if (st.hats[st.team] && !st.hatUsed) {
      st.hatUsed = true; st.hats[st.team] = false; placeTokens(); c.sfx('magic');
      return c.later(() => readyDie('Golden hat! Roll again.'), 600);
    }
    endTurn();
  }
  function endTurn(text) {
    hideArrows();
    if (text) st.msg.replaceChildren(chip(st.team), text);
    c.later(nextTurn, text ? 1300 : 700);
  }

  /* ----- turns ----- */
  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  function nextTurn() {
    if (!st) return;
    if (st.turn >= st.total || !st.left) {
      T.setTurn(-1); st.msg.textContent = st.left ? 'Game over!' : 'All the presents are found!';
      c.sfx('fanfare'); return c.later(() => c.finish(), 1500);
    }
    st.turn++; c.progress(st.turn, st.total);
    st.team = (st.turn - 1) % T.n; st.hatUsed = !st.hats[st.team] ? true : false;
    T.setTurn(st.team); placeTokens(); st.die.classList.remove('ready');
    st.it = st.deck[(st.turn - 1) % st.deck.length];
    const show = c.g.show || 'pic';
    st.card.replaceChildren(...[
      show !== 'word' && hasPic(st.it) ? pic(st.it, 'pfill bc-pic') : null,
      show !== 'pic' || !hasPic(st.it) ? h('div', { class: 'bc-word' + (show === 'word' || !hasPic(st.it) ? ' solo' : '') }, clueText(st.it) || c.word(st.it)) : null].filter(Boolean));
    st.q.classList.add('on');
    st.msg.replaceChildren(chip(st.team), T.names[st.team]);
    st.set(gbtn('Word', () => { c.say(st.it); if (!st.card.querySelector('.bc-word')) st.card.append(h('div', { class: 'bc-word' }, c.word(st.it))); }),
      gbtn('Wrong', wrong), gbtn('Right', right, true));
  }
  function wrong() {
    c.record(st.it, false); c.sfx('aww'); st.q.classList.remove('on'); st.set();
    st.msg.replaceChildren(chip(st.team), 'No digging this time!');
    c.later(nextTurn, 1500);
  }
  function right() {
    c.record(st.it, true); c.say(st.it); c.sfx('correct'); st.q.classList.remove('on'); st.set();
    c.later(() => st && readyDie(), 400);
  }

  return {
    id: 'snowdig', name: 'Snow dig', icon: '❄️', minItems: 2, noScore: true, noTimer: true, allItems: true, usable: hasVisual,
    blurb: 'Teams take turns. Say the word, roll the die, pick a way and dig through the snow for presents. Watch out for holes!',
    options: [
      { key: 'turns', label: 'Turns', choices: [['4', '4 each'], ['6', '6 each'], ['8', '8 each']], def: '6' },
      { key: 'map', label: 'Field', choices: [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']], def: 'm' },
      { key: 'show', label: 'Question', choices: [['pic', 'Picture'], ['both', 'Picture + word'], ['word', 'Word']], def: 'pic' },
      { key: 'holes', label: 'Holes', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'trees', label: 'Trees', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'ice', label: 'Ice blocks', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'chimneys', label: 'Chimneys', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'hat', label: 'Golden hat', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'dirs', label: 'Arrows', choices: [['plain', 'Arrows only'], ['words', 'Arrows + direction words']], def: 'plain' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { turn: 0, team: 0, deck: shuffle(c.items.slice()) };
      st.total = T.n * (+c.g.turns || 6);
      st.msg = h('div', { class: 'mm-msg sd-msg' });
      st.board = h('div', { class: 'sd-board' });
      st.pips = h('div', { class: 'sl-pips' });
      st.die = h('button', { class: 'sl-die sd-die', 'aria-label': 'Roll', onclick: tapDie }, st.pips);
      st.card = h('div', { class: 'bc-card pd-card' });
      st.q = h('div', { class: 'pd-q' }, st.card);
      st.area = h('div', { class: 'bc-area pd-area sd-area' }, st.board, st.die, st.q);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm' }, st.msg, st.area, st.btns)));
      build(); face(1);
      st.left = st.cells.filter(k => k.t === 'present' || k.t === 'gold').length;
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); nextTurn(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
