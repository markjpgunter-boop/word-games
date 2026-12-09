'use strict';
/* ---------- TREASURE HUNT CHALLENGES (Dec 2026, Phase 1 of the Eiken plan) ----------
   Treasure hunt is split in two: the map engine (treasure-hunt.js: squares, digging, clues, danger,
   teams, stars) and the challenges here (what happens inside a square). A new mini-game is one
   new entry: every map and every way to play can then use it.

   TH_CHALLENGES[id] = {
     id, label,
     rank        1 easy, 2 medium, 3 hard (star squares pick harder ones)
     word        true for challenges made from the set's words (the map gives them a word)
     can(it, env)  can this word be used? env = { speak, pool }
     game: true  a 60-second game for game squares (th-minis.js) · brk: true  a break (th-breaks.js): own buttons, q.own, q.finish(kind, extra)
     build(q)    fill q.body, set q.task, q.opts (option buttons, b._ok), q.extra (foot buttons) …
   }
   q, made by the map engine for one opened square:
     q.c (game ctx) · q.x (square) · q.it (word item) · q.w (word) · q.pool (words for wrong options)
     q.body · q.answer (line under the body) · q.task · q.opts · q.extra · q.head (after build)
     q.setTask(t) · q.timer(fn, ms) (one at a time, cleared when the card closes; q.timer(null) clears it) · q.live()
     q.stop      set it to a function that runs once when the answer is shown
     q.onReveal  set it to replace the default "show the answer"
     q.reveal()  show the answer · q.done(text) finished (no Show button any more)
     q.gate(kind, go)  the short round label with a picture before a timed question
     q.shown     set it to a function that runs once the card is on screen
     q.team (whose turn, -1 = whole class) · q.level (Eiken grade 5/4/3) · q.stars (0-3) · q.mem (shared per game)
*/
/* Round labels for Treasure hunt's picture questions (startGate): short label + picture. */
const TH_GATE_PIC = { blur: 'pics/treasure/gate-blur.webp', flash: 'pics/treasure/gate-flash.webp', speed: 'pics/treasure/gate-speed.webp', order: 'pics/treasure/gate-order.webp',
  reply: 'pics/eiken-listen/parrot-red-talk.webp', over: 'pics/eiken-listen/tent.webp', pic: 'pics/eiken-listen/w15.webp' };   // Eiken listening (eiken-listen.js)
const TH_GATES = {
  reply: { label: 'Parrot talk!', svg: '' }, over: { label: 'Overheard!', svg: '' }, pic: { label: 'Which picture?', svg: '' },
  blur: { label: 'Blurry time!', svg: '<svg viewBox="0 0 100 100"><defs><filter id="thgb" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter></defs><rect x="10" y="16" width="80" height="68" rx="10" fill="#fff"/><g filter="url(#thgb)"><circle cx="40" cy="52" r="16" fill="#ff8c1a"/><circle cx="60" cy="46" r="13" fill="#2b6fe8"/><rect x="34" y="62" width="34" height="10" rx="5" fill="#159443"/></g></svg>' },
  flash: { label: 'Flash time!', svg: '<svg viewBox="0 0 100 100"><path d="M58 6L22 56h24L38 94l40-54H54z" fill="#ffd23f" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>' },
  speed: { label: 'Zoom time!', svg: '<svg viewBox="0 0 100 100"><g stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M6 34h26M14 50h22M6 66h26"/></g><rect x="42" y="22" width="52" height="56" rx="10" fill="#ffd23f"/><circle cx="68" cy="50" r="12" fill="#ff8c1a"/></svg>' },
  order: { label: 'Order time!', svg: '<svg viewBox="0 0 100 100"><g font-family="Lilita One, sans-serif" font-size="22" text-anchor="middle"><rect x="4" y="30" width="28" height="40" rx="6" fill="#fff"/><text x="18" y="58" fill="#1b2a4e">1</text><rect x="36" y="30" width="28" height="40" rx="6" fill="#ffd23f"/><text x="50" y="58" fill="#1b2a4e">2</text><rect x="68" y="30" width="28" height="40" rx="6" fill="#fff"/><text x="82" y="58" fill="#1b2a4e">3</text></g></svg>' }
};
/** Before a blur / flash / zoom / order question: a picture and a short round label the kids
    recognise straight away (Mark, 6 Dec 2026: no instruction sentences read out), then Go! */
function thStartGate(c, body, kind, go) {
  const g = TH_GATES[kind];
  const icon = h('div', { class: 'th-gate-i' });
  if (TH_GATE_PIC[kind]) { const im = h('img', { src: TH_GATE_PIC[kind], alt: '' }); im.onerror = () => { icon.innerHTML = g.svg; }; icon.append(im); }
  else icon.innerHTML = g.svg;
  const gate = h('div', { class: 'th-gate' }, icon, h('p', null, g.label),
    h('button', { class: 'g-btn pri', onclick: () => { gate.remove(); c.sfx('open'); c.later(go, 250); } }, 'Go!'));
  body.append(gate);
  c.sfx('magic');
  if (c.canSpeak) Speech.say(g.label);
}

const TH_CHALLENGES = {};
function thChallenge(def) { TH_CHALLENGES[def.id] = def; return def; }
/** Same word (ignoring case)? */
const thSame = (q, a, b) => q.c.word(a).toLowerCase() === q.c.word(b).toLowerCase();
/** The word's picture, or its clue with the word blanked out. */
function thVisual(q) {
  const it = q.it, clueT = clueText(it);
  return hasPic(it) ? pic(it, 'pfill jp-pic') : clueT ? h('div', { class: 'q-clue' }, clueT) : null;
}
/** Four A–D word buttons (the word and three others): tap the right one to show the answer. */
function thAbcd(q) {
  const it = q.it;
  return shuffle([it, ...pickItems(it, q.x.cat.pool.length > 3 ? q.x.cat.pool : q.c.pool, 3, q.c.word)]).map((o, i) => {
    const b = h('button', { class: 'jp-opt', onclick: () => { if (q.revealed) return; if (b._ok) { q.c.sfx('correct'); q.reveal(); } else { b.classList.add('bad'); b.disabled = true; q.c.sfx('wrong'); } } }, h('span', { class: 'jp-l' }, 'ABCD'[i]), h('span', { class: 'jp-w' }, q.c.word(o)));
    b._ok = thSame(q, o, it); return b;
  });
}
const thLetters = it => [...norm(it.word)].filter(isLetterCh).length >= 2;

/* ----- the word challenges (made from the set's words) ----- */
thChallenge({
  id: 'say', label: 'Say it', rank: 1, word: true, can: it => hasVisual(it),
  build(q) { q.task = 'Say the word!'; add(q.body, thVisual(q)); }
});
thChallenge({
  id: 'choose', label: 'Choose A–D', rank: 1, word: true, can: it => hasVisual(it),
  build(q) { q.task = 'Letter and word!'; q.opts = thAbcd(q); add(q.body, thVisual(q), h('div', { class: 'jp-opts' }, q.opts)); }
});
thChallenge({
  id: 'blur', label: 'Blur reveal', rank: 1, word: true, can: it => hasPic(it),
  build(q) {
    q.task = 'What is it?'; q.opts = thAbcd(q);
    const ph = pic(q.it, 'pfill jp-pic th-blur');
    add(q.body, ph, h('div', { class: 'jp-opts' }, q.opts));
    q.gate('blur', () => ph.classList.add('go'));
  }
});
thChallenge({
  id: 'flash', label: 'Quick flash', rank: 2, word: true, can: it => hasPic(it),
  build(q) {
    q.task = 'What did you see?';
    const ph = pic(q.it, 'pfill jp-pic th-flashpic th-hide');
    const go = () => { ph.classList.remove('th-hide'); q.c.sfx('place'); q.timer(() => { if (!q.revealed) ph.classList.add('th-hide'); }, 450); };
    add(q.body, ph); q.extra.push(h('button', { class: 'g-btn', onclick: go }, '⚡ Flash again'));
    q.gate('flash', go);
  }
});
thChallenge({
  id: 'speed', label: 'Speed race', rank: 2, word: true, can: it => hasPic(it),
  build(q) {
    q.task = 'What is it?';
    const track = h('div', { class: 'th-track' }), rider = pic(q.it, 'pfill th-rider');
    track.append(rider); add(q.body, track);
    let dur = 0.55;
    const go = () => { rider.style.animation = 'none'; void rider.offsetWidth; rider.style.top = (10 + rnd(45)) + '%'; rider.style.animation = 'th-zoom ' + dur + 's linear forwards'; dur *= 1.6; q.c.sfx('pop'); };
    q.extra.push(h('button', { class: 'g-btn', onclick: go }, '🔁 Again (slower)'));
    q.stop = () => { rider.style.animation = 'none'; rider.style.left = '50%'; rider.style.top = '50%'; rider.classList.add('still'); };
    q.gate('speed', go);
  }
});
thChallenge({
  id: 'order', label: 'Memory order', rank: 2, word: true, can: it => hasPic(it),
  build(q) {
    const c = q.c, it = q.it;
    q.task = 'Remember the order!';
    const n = clamp((+c.g.orderN || 3) + (q.stars >= 3 ? 1 : 0), 3, 5);
    const seq = shuffle([it, ...pickItems(it, q.x.cat.pool.length > n ? q.x.cat.pool : c.pool, n - 1, c.word, true)]).slice(0, n);
    const stage = h('div', { class: 'th-order' }); add(q.body, stage);
    const showSeq = () => {
      stage.innerHTML = ''; let i = 0;
      const step = () => {
        if (!q.live()) return;
        if (i >= seq.length) return pickPhase();
        stage.innerHTML = ''; stage.append(h('div', { class: 'th-ocard big' }, h('b', null, i + 1), pic(seq[i], 'pfill'))); c.sfx('place'); c.say(seq[i]); i++;
        q.timer(step, 1500);
      };
      step();
    };
    const pickPhase = () => {
      q.setTask('Say the order!');
      stage.innerHTML = ''; let nx = 0;
      const slots = h('div', { class: 'th-oslots' }, seq.map((_, i) => h('div', { class: 'th-oslot' }, i + 1)));
      const cards = h('div', { class: 'th-ocards' }, shuffle(seq.slice()).map(o => {
        const b = h('button', { class: 'th-ocard', onclick: () => {
          if (b.disabled) return;
          if (thSame(q, o, seq[nx])) { b.disabled = true; b.classList.add('used'); const sl = slots.children[nx]; sl.innerHTML = ''; sl.append(pic(o, 'pfill')); sl.classList.add('ok'); c.say(o); nx++; c.sfx(nx >= seq.length ? 'correct' : 'place'); if (nx >= seq.length) q.done('✓ ' + seq.map(c.word).join(', ')); }
          else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); c.sfx('wrong'); }
        } }, pic(o, 'pfill'));
        return b;
      }));
      stage.append(slots, cards);
    };
    q.extra.push(h('button', { class: 'g-btn', onclick: () => { q.timer(null); showSeq(); } }, '👀 Watch again'));
    q.stop = () => { stage.innerHTML = ''; stage.append(h('div', { class: 'th-oslots' }, seq.map(o => h('div', { class: 'th-oslot ok' }, pic(o, 'pfill'))))); q.answer.textContent = seq.map(c.word).join(', '); };
    q.gate('order', showSeq);
  }
});
thChallenge({
  id: 'unscramble', label: 'Unscramble', rank: 2, word: true, can: it => thLetters(it),
  build(q) {
    q.task = 'Unscramble it!'; q.body.classList.add('col');
    const letters = h('div', { class: 'jp-letters' });
    scrambleParts(wordParts(q.w)).forEach((wd, i) => { if (i) letters.append(h('span', { class: 'sp' })); wd.forEach(ch => letters.append(h('span', { class: ch.fixed ? 'fx' : '' }, ch.ch))); });
    add(q.body, letters);
  }
});
thChallenge({
  id: 'spell', label: 'Write it', rank: 3, word: true, can: (it, env) => thLetters(it) && (hasVisual(it) || env.speak),
  build(q) {
    q.task = 'Write the word!'; add(q.body, thVisual(q) || h('div', { class: 'q-clue' }, 'Listen and write.'));
    if (q.c.canSpeak) q.extra.push(h('button', { class: 'g-btn', onclick: () => q.c.say(q.it) }, art('sound', 'bi'), 'Listen'));
    if (!hasPic(q.it) && !clueText(q.it)) q.shown = () => q.c.say(q.it);
  }
});
thChallenge({
  id: 'read', label: 'Read it aloud', rank: 1, word: true, can: () => false,   // only when nothing else suits the word
  build(q) { q.task = 'Read it aloud!'; q.body.append(h('div', { class: 'q-word' }, q.w)); }
});
