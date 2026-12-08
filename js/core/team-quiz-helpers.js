'use strict';
/* ===================== 12d. SHARED HELPERS FOR TEAM AND QUIZ GAMES =====================
   Used by: Game show quiz, Open the box, Tug of war, Jeopardy board, Watch and memorise.
   - makeTeams()      one team system for every team game (names, colours, scoreboard,
                      +/- buttons, award buttons). Games get it through ctx.teams().
   - makeQuestion()   auto-builds a multiple-choice question from a word-set item.
   - fitBox()         sizes a picture box in JavaScript (safe on older iPad Safari).   */
const TEAM_COLS = ['#e23d4f', '#2b6fe8', '#159443', '#8b3fe0'];
const TEAM_DEFAULT = ['Team A', 'Team B', 'Team C', 'Team D'];
const BRIGHT = ['#ffd23f', '#ff8fab', '#7ae582', '#70d6ff', '#ffb347', '#c8b6ff', '#5eead4', '#f4f4f4'];   // dark text reads well on all of these
const rnd = n => Math.floor(Math.random() * n);

/** Team state + scoreboard element.
    T.el            scoreboard DOM (each team: [−] name score [+]) – the game places it
    T.add(i, pts)   give points (the +/- buttons call this with manual = true; other points are doubled near the end)
    T.round(i, n)   scoreboard tricks, called by ctx.progress (double points, secret scores)
    T.setTurn(i) / T.nextTurn()   highlight whose turn it is
    T.awardRow(pts, cb)           row of "Team A +pts ... No points" buttons
    T.onChange(i, pts, manual)    optional hook (Tug of war moves the rope with it)
    T.winner        set by a game to force the winner; otherwise highest score wins */
function makeTeams(n, opt) {
  opt = opt || {};
  n = clamp(+n || +O.teamCount || 2, 2, 4);
  const T = { n, names: [], cols: TEAM_COLS.slice(0, n), scores: Array(n).fill(0), turn: -1, step: opt.step || 1, min: opt.min == null ? 0 : opt.min, winner: null, onChange: null };
  for (let i = 0; i < n; i++) T.names.push(norm((O.teamNames || [])[i]) || TEAM_DEFAULT[i]);
  const chips = [];
  T.el = h('div', { class: 'tm-bar' + (n > 2 ? ' many' : '') });   // 3–4 teams: name above the score so it is not cut off
  T.names.forEach((nm, i) => {
    const score = h('b', { class: 'tm-score' }, '0');
    const btn = (label, d) => h('button', { class: 'tm-pm', 'aria-label': (d > 0 ? 'Add points to ' : 'Take points from ') + nm,
      onpointerdown: e => { e.preventDefault(); T.add(i, d * T.step, true); } }, label);
    const el = h('div', { class: 'tm-chip', style: '--tc:' + T.cols[i] }, btn('−', -1), h('span', { class: 'tm-name' }, nm), score, btn('+', 1));
    chips.push({ el, score }); T.el.append(el);
  });
  T.mult = 1; T.hidden = false;
  T.render = () => chips.forEach((c, i) => { c.score.textContent = T.hidden ? '?' : T.scores[i]; c.el.classList.toggle('turn', i === T.turn); c.el.classList.toggle('hid', T.hidden); });
  T.add = (i, pts, manual) => {
    if (!manual && pts > 0) pts *= T.mult;   // double points near the end (the +/- buttons stay exact)
    T.scores[i] = Math.max(T.min, T.scores[i] + pts); T.render();
    const s = chips[i].score; s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump');
    if (manual) Sfx.play(pts > 0 ? 'place' : 'back');
    if (T.onChange) T.onChange(i, pts, !!manual);
  };
  /** Scoreboard tricks (Settings → Teams, 9 Dec 2026, from Kahoot's Team Tiles): points count double in the last
      third of the rounds, and the scores turn into "?" for the last round or two, so no team gives up; the
      results screen shows them. ctx.progress(i, n) calls this; it returns what has just switched on. */
  T.round = (i, n) => {
    const dbl = O.teamDouble !== 'off' && n >= 3 && i > n * 2 / 3;
    const hide = O.teamHide !== 'off' && n >= 4 && i >= (n >= 6 ? n - 1 : n);
    const ev = { double: dbl && T.mult === 1, hide: hide && !T.hidden };
    T.mult = dbl ? 2 : 1; T.hidden = hide;
    T.el.classList.toggle('x2', dbl); T.render();
    return ev;
  };
  T.setTurn = i => { T.turn = i; T.el.classList.add('turns'); T.render(); };
  T.nextTurn = () => T.setTurn((T.turn + 1) % n);
  T.awardRow = (pts, cb) => h('div', { class: 'tm-award' },
    T.names.map((nm, i) => h('button', { class: 'tm-give', style: '--tc:' + T.cols[i], onclick: () => { T.add(i, pts); cb(i); } }, nm + '  +' + pts)),
    h('button', { class: 'tm-give none', onclick: () => cb(-1) }, 'No points'));
  return T;
}

/* ----- auto-generated questions ----- */
const QTYPES = [['mix', 'Mix'], ['p2w', 'Picture → word'], ['w2p', 'Word → picture'], ['c2w', 'Clue → word']];
/** Up to n other items with different words (optionally only ones that have a picture). */
function pickItems(item, pool, n, word, needPic) {
  const seen = new Set([word(item).toLowerCase()]), out = [];
  for (const p of shuffle(pool.slice())) {
    if (out.length >= n) break;
    if (needPic && !hasPic(p)) continue;
    const k = word(p).toLowerCase();
    if (!seen.has(k)) { seen.add(k); out.push(p); }
  }
  return out;
}
/** One multiple-choice question for an item.
    type: 'p2w' picture → choose the word, 'w2p' word → choose the picture,
          'c2w' clue → choose the word, 'mix' = any type this item supports.
    If the item cannot do the asked type, another possible type is used.
    Returns { type, item, options:[items, shuffled, includes the item] }. */
function makeQuestion(item, pool, word, type, n) {
  const can = { p2w: hasPic(item), c2w: !!clueText(item), w2p: hasPic(item) && pickItems(item, pool, 1, word, true).length > 0 };
  if (!can[type]) { const ok = ['p2w', 'w2p', 'c2w'].filter(k => can[k]); type = ok.length ? ok[rnd(ok.length)] : 'c2w'; }
  if (type === 'c2w' && gapClue(item) && hasPic(item)) type = 'g2w';   // gap sentence + picture
  return { type, item, options: shuffle([item, ...pickItems(item, pool, n - 1, word, type === 'w2p')]) };
}
/** The thing the children look at: a picture, a big word or a clue. */
function questionPrompt(q, word) {
  if (q.type === 'g2w') {   // picture on top, gap sentence underneath; the games size the picture inside _box
    const p = pic(q.item, 'q-pic'), box = h('div', { class: 'q-gapbox' }, p), el = h('div', { class: 'q-gap' }, box, h('div', { class: 'q-clue' }, clueText(q.item)));
    el._pic = p; p._box = box; return el;
  }
  return q.type === 'p2w' ? pic(q.item, 'q-pic') : q.type === 'w2p' ? h('div', { class: 'q-word' }, word(q.item)) : h('div', { class: 'q-clue' }, clueText(q.item) || '?');
}
/** Size el to the biggest box of the given ratio that fits inside parent. */
function fitBox(el, parent, ratio) {
  el.style.width = el.style.height = '0px';
  const w = Math.min(parent.clientWidth, parent.clientHeight * ratio);
  el.style.width = Math.floor(w) + 'px'; el.style.height = Math.floor(w / ratio) + 'px';
}
/* ----- letters (same rules as Anagram: spaces split words, punctuation stays put) ----- */
const isLetterCh = ch => /[\p{L}\p{N}]/u.test(ch);
const wordParts = text => text.split(' ').map(w => [...w].map(ch => ({ ch, fixed: !isLetterCh(ch) })));
/** Scrambled copy of wordParts (each word mixed separately); never the correct order when avoidable. */
function scrambleParts(words) {
  const flat = ws => ws.map(w => w.map(x => x.ch).join('')).join(' '), orig = flat(words);
  let out = words;
  for (let t = 0; t < 40; t++) {
    out = words.map(w => { const mov = shuffle(w.filter(x => !x.fixed).map(x => x.ch)); let k = 0; return w.map(x => x.fixed ? x : { ch: mov[k++], fixed: false }); });
    if (flat(out) !== orig) break;
  }
  return out;
}
/** Append children, skipping null / false / '' (plain .append() would print "null"). */
function add(el, ...kids) { el.append(...kids.flat(Infinity).filter(k => k != null && k !== false && k !== '')); return el; }
/** Picture icon (Gemini art) for a game id or button key; falls back to the emoji if missing. */
function art(key, cls, fallback) {
  const u = GAME_ART[key];
  return u ? h('img', { class: 'gi ' + (cls || ''), src: u, alt: '', draggable: 'false' }) : h('span', { class: cls || '' }, fallback || '');
}
/** Put a picture icon + text inside a button/heading. */
function artLabel(el, key, text) { if (el) el.replaceChildren(art(key, 'bi'), text); return el; }
