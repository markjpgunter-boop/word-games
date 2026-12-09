'use strict';
/* ===================== TEAM LETTERS (Dec 2026) =====================
   Idea from Baamboozle's Popman (team hangman; mechanics only, own look and name).
   One word per round, shown as empty boxes. Teams take turns to choose a letter on the
   big keyboard: a right letter appears and gives 1 point for every time it is in the word;
   a wrong letter pops one of that team's balloons. A team with no balloons left sits out
   the rest of the word. Guess = the team says the whole word (teacher taps Right/Wrong):
   right = 1 point for every letter still hidden + 2 bonus. Hint shows the picture,
   Hear it says the word. Balloons come back for the next word. */
Games.register((() => {
  let c = null, st = null, T = null;
  const ROWS = ['abcdefghi', 'jklmnopqr', 'stuvwxyz'];
  const isAZ = ch => /^[a-z]$/i.test(ch);
  const upper = () => O.letterCase === 'upper';
  const BALLOON = '<svg viewBox="0 0 60 100"><path class="tl-str" d="M30 70 Q24 82 32 90 T30 100" fill="none" stroke="#7a6a55" stroke-width="2"/><path class="tl-body" d="M30 4C14 4 5 17 5 32c0 18 14 33 25 38 11-5 25-20 25-38C55 17 46 4 30 4z"/><path d="M26 70h8l-4 6z" class="tl-body"/><ellipse cx="20" cy="22" rx="5" ry="9" fill="#fff" opacity=".45"/></svg>';

  function layout() {
    if (!st) return;
    const kw = st.kb.clientWidth, kh = st.kb.clientHeight;
    const k = Math.max(34, Math.min(kw / 9.9, (kh - 16) / 3.15, 112));
    st.kb.style.setProperty('--hk', k + 'px'); st.kb.style.setProperty('--hg', Math.round(k * 0.1) + 'px');
    const n = st.letters ? st.letters.length : 6, ww = st.word.clientWidth || 600;
    st.word.style.setProperty('--sl', Math.min(96, (ww - 8) / n - 8) + 'px');
  }
  const chip = i => h('span', { class: 'sl-who', style: '--tc:' + T.cols[i] });
  const say = (...t) => st.msg.replaceChildren(...t);

  /* ----- balloons ----- */
  function drawLives() {
    st.lives.replaceChildren(...T.names.map((_, i) => h('div', { class: 'tl-team' + (st.out[i] ? ' out' : '') + (i === st.team ? ' me' : ''), style: '--tc:' + T.cols[i] },
      ...Array.from({ length: st.max === Infinity ? 1 : st.max }, (_, k) => {
        const b = h('div', { class: 'tl-bal' + (st.max !== Infinity && k >= st.left[i] ? ' gone' : '') });
        b.innerHTML = BALLOON; return b;
      }), st.max === Infinity ? h('span', { class: 'tl-inf' }, '∞') : null)));
  }
  function popBalloon(i) {
    if (st.max === Infinity) return;
    const bals = st.lives.children[i].querySelectorAll('.tl-bal:not(.gone)');
    const b = bals[bals.length - 1];
    st.left[i]--;
    if (b) { b.classList.add('pop'); c.later(drawLives, 450); } else drawLives();
  }

  /* ----- rounds ----- */
  function nextWord() {
    if (!st) return;
    if (st.ended) return;
    if (st.round >= st.total) { st.ended = true; st.set(); T.setTurn(-1); say('Game over!'); c.sfx('fanfare'); return c.later(() => c.finish(), 1300); }
    st.round++; c.progress(st.round, st.total);
    st.it = st.deck[(st.round - 1) % st.deck.length];
    st.text = c.word(st.it);
    st.letters = [...st.text];
    st.shown = st.letters.map(ch => !isAZ(ch));
    st.used = new Set(); st.out = T.names.map(() => false); st.left = T.names.map(() => st.max);
    st.done = false; st.hinted = c.g.pic === 'show';
    st.word.replaceChildren(...st.letters.map(ch => h('div', { class: 'tl-slot' + (ch === ' ' ? ' space' : '') + (!isAZ(ch) && ch !== ' ' ? ' mark' : '') }, isAZ(ch) ? '' : ch)));
    st.kb.querySelectorAll('button').forEach(b => { b.disabled = false; b.className = 'hc-key'; });
    showHint();
    st.team = (st.round - 1) % T.n; layout();
    turn();
  }
  function showHint() {
    st.hint.replaceChildren(st.hinted || st.done
      ? (hasPic(st.it) ? pic(st.it, 'pfill') : h('div', { class: 'tl-clue' }, clueText(st.it) || '?'))
      : h('div', { class: 'tl-q' }, '?'));
  }
  function turn() {
    T.setTurn(st.team); drawLives();
    say(chip(st.team), T.names[st.team] + ', choose a letter!');
    buttons();
  }
  function buttons() {
    st.set(!st.hinted && c.g.pic !== 'off' && gbtn('Hint', () => { st.hinted = true; c.sfx('magic'); showHint(); buttons(); }),
      gbtn('Hear it', () => c.say(st.it)),
      gbtn('Guess', guess, true));
  }
  function passTurn() {
    if (st.out.every(Boolean)) return nobody();
    let t = st.team;
    do { t = (t + 1) % T.n; } while (st.out[t]);
    st.team = t; c.later(turn, 700);
  }
  function press(ch, b) {
    if (st.done || st.busy || st.used.has(ch)) return;
    st.used.add(ch); b.disabled = true;
    const hits = st.letters.map((x, i) => x.toLowerCase() === ch ? i : -1).filter(i => i >= 0);
    if (hits.length) {
      b.classList.add('good'); c.sfx('correct');
      hits.forEach((i, k) => c.later(() => reveal(i), k * 160));
      T.add(st.team, hits.length);
      say(chip(st.team), hits.length > 1 ? hits.length + ' letters! +' + hits.length : 'Yes! +1');
      if (st.shown.every((s, i) => s || hits.includes(i))) { hits.forEach(i => (st.shown[i] = true)); return c.later(solved, hits.length * 160 + 300); }
      hits.forEach(i => (st.shown[i] = true));
      if (c.g.again === 'on') { st.busy = true; return c.later(() => { st.busy = false; if (st) turn(); }, 800); }
      st.busy = true; c.later(() => { if (st) st.busy = false; }, 700);
      return passTurn();
    }
    b.classList.add('bad'); c.sfx('pop');
    popBalloon(st.team);
    if (st.left[st.team] <= 0) { st.out[st.team] = true; say(chip(st.team), 'No more balloons!'); c.sfx('aww'); }
    else say(chip(st.team), 'Pop! No ' + (upper() ? ch.toUpperCase() : ch) + '.');
    st.busy = true; c.later(() => { if (st) st.busy = false; }, 700);
    passTurn();
  }
  function reveal(i) {
    if (!st) return;
    const s = st.word.children[i];
    s.textContent = st.letters[i]; s.classList.add('on');
  }
  /** The team says the whole word; the teacher taps Right or Wrong. */
  function guess() {
    if (st.done) return;
    say(chip(st.team), T.names[st.team] + ', say the word!');
    st.set(gbtn('Back', turn), gbtn('Wrong', () => {
      c.sfx('pop'); popBalloon(st.team);
      if (st.left[st.team] <= 0) st.out[st.team] = true;
      say(chip(st.team), 'Not quite!'); passTurn();
    }), gbtn('Right', () => {
      const hidden = st.shown.filter(s => !s).length;
      T.add(st.team, hidden + 2); c.sfx('jackpot');
      say(chip(st.team), 'Yes! +' + (hidden + 2));
      st.letters.forEach((_, i) => { if (!st.shown[i]) { st.shown[i] = true; reveal(i); } });
      c.later(solved, 700);
    }, true));
  }
  function solved() {
    if (!st) return;
    st.done = true; c.record(st.it, true); c.say(st.it); c.sfx('fanfare'); showHint();
    st.word.classList.add('win'); c.later(() => st && st.word.classList.remove('win'), 1200);
    say(chip(st.team), T.names[st.team] + ' got it!');
    st.set(gbtn('Next', nextWord, true));
  }
  function nobody() {
    st.done = true; c.record(st.it, false); c.sfx('aww'); T.setTurn(-1);
    st.letters.forEach((_, i) => { if (!st.shown[i]) { st.shown[i] = true; reveal(i); st.word.children[i].classList.add('miss'); } });
    showHint(); c.say(st.it);
    say('No balloons left! The word is…');
    st.set(gbtn('Next', nextWord, true));
  }

  return {
    id: 'teamletters', name: 'Team letters', icon: '🎈', minItems: 1,
    usable: it => hasVisual(it) && [...norm(it.word)].filter(isAZ).length >= 2,
    blurb: 'Teams take turns to choose letters. Right letters score; wrong letters pop your balloons. Guess the word!',
    options: [
      { key: 'words', label: 'Words', choices: [['3', '3'], ['5', '5'], ['8', '8']], def: '5' },
      { key: 'lives', label: 'Balloons', choices: [['3', '3'], ['5', '5'], ['8', '8'], ['inf', 'No limit']], def: '5' },
      { key: 'pic', label: 'Picture', choices: [['hint', 'Hint button'], ['show', 'Show it'], ['off', 'Off']], def: 'hint' },
      { key: 'again', label: 'Right letter', choices: [['off', 'Next team'], ['on', 'Go again']], def: 'off' }
    ],
    init(ctx) {
      c = ctx; T = c.teams(0);
      st = { round: 0, team: 0, deck: shuffle(c.items.slice()), out: [], left: [] };
      st.total = +c.g.words || 5; st.max = c.g.lives === 'inf' ? Infinity : (+c.g.lives || 5);
      st.msg = h('div', { class: 'mm-msg tl-msg' });
      st.lives = h('div', { class: 'tl-lives', style: 'grid-template-columns:repeat(' + T.n + ',1fr)' });
      st.hint = h('div', { class: 'tl-hint' });
      st.word = h('div', { class: 'tl-word' });
      st.kb = h('div', { class: 'tl-kb hc-keys' }, ROWS.map(row => h('div', { class: 'hc-row' }, [...row].map(ch => {
        const b = h('button', { class: 'hc-key', onclick: () => press(ch, b) }, upper() ? ch.toUpperCase() : ch);
        return b;
      }))));
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'tm-wrap' }, T.el, h('div', { class: 'wc-wrap in-tm tl-wrap' },
        st.lives, st.msg, h('div', { class: 'tl-mid' }, st.hint, st.word), st.kb, st.btns)));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.kb); }
    },
    start() { nextWord(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; T = null; }
  };
})());
