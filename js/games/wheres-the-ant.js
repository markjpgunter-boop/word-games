'use strict';
SCENES.room = {
"table": "pics/wheres-the-ant/table.webp",
"chair": "pics/wheres-the-ant/chair.webp",
"toybox": "pics/wheres-the-ant/toybox.webp",
"bag": "pics/wheres-the-ant/bag.webp",
"trash": "pics/wheres-the-ant/trash.webp",
"door": "pics/wheres-the-ant/door.webp",
"book": "pics/wheres-the-ant/book.webp",
"ant": "pics/wheres-the-ant/ant.webp",
"antpeek": "pics/wheres-the-ant/antpeek.webp"
};

/* ===== WHERE'S THE ANT? (Unit 3): on / under / in / behind ===== */
/* Classroom things are separate cut-out pictures (SCENES.room, Gemini) placed on a CSS room.
   Positions are % of the 16:9 scene: x = left edge, w = width, b = bottom edge. */
const ANT_ROOM = {
  door:   { x: 3,    w: 11, b: 64, z: 2 },
  trash:  { x: 15,   w: 7,  b: 80, z: 2 },
  table:  { x: 23,   w: 26, b: 83, z: 2 },
  book:   { x: 26,   w: 9,  b: 53, z: 3 },
  chair:  { x: 51,   w: 11, b: 83, z: 4 },
  toybox: { x: 66,   w: 15, b: 83, z: 4 },
  bag:    { x: 85,   w: 10, b: 83, z: 4 }
};
/* Each hiding place: words, which ant picture, its box, layer (1 = behind things), optional clip (in) and flip. */
const ANT_SPOTS = [
  { id: 'on-table',   p: 'on',     t: 'the table',     ant: 'ant',     x: 39,   w: 5,   b: 52,   z: 5 },
  { id: 'under-table', p: 'under', t: 'the table',     ant: 'ant',     x: 31,   w: 5,   b: 83,   z: 5 },
  { id: 'on-book',    p: 'on',     t: 'the book',      ant: 'ant',     x: 28.5, w: 3.6, b: 46,   z: 5 },
  { id: 'on-chair',   p: 'on',     t: 'the chair',     ant: 'ant',     x: 53.8, w: 4.4, b: 71.5, z: 5 },
  { id: 'under-chair', p: 'under', t: 'the chair',     ant: 'ant',     x: 54.2, w: 3.6, b: 83,   z: 3 },
  { id: 'in-box',     p: 'in',     t: 'the box',       ant: 'ant',     x: 70.5, w: 6.5, b: 74.5, z: 5, clip: 45 },
  { id: 'behind-box', p: 'behind', t: 'the box',       ant: 'antpeek', x: 61.8, w: 6,   b: 79,   z: 3 },
  { id: 'in-bag',     p: 'in',     t: 'the bag',       ant: 'ant',     x: 87.2, w: 5.6, b: 75.5, z: 5, clip: 50 },
  { id: 'behind-door', p: 'behind', t: 'the door',     ant: 'antpeek', x: 12.6, w: 6,   b: 58,   z: 1, flip: true },
  { id: 'in-trash',   p: 'in',     t: 'the trash can', ant: 'ant',     x: 15.9, w: 5,   b: 73.6, z: 5, clip: 50 }
];
Games.register((() => {
  let c, K, st;
  const R = () => SCENES.room || {};
  const hOf = (key, w) => { const i = st.ratio[key] || 1; return w * i * 16 / 9; };
  function place(el, key, x, w, b) { const hh = hOf(key, w); Object.assign(el.style, { left: x + '%', width: w + '%', top: (b - hh) + '%', height: hh + '%' }); }
  function spots() { return ANT_SPOTS.filter(s => c.g.places === 'all' || s.p === 'on' || s.p === 'under'); }
  function sentence(s) { return "It's " + s.p + ' ' + s.t + '!'; }
  function showAnt(s, pop) {
    const a = st.ant; a.className = 'an-ant' + (s.flip ? ' flip' : '') + (pop ? ' pop' : '');
    a.firstChild.src = R()[s.ant] || '';
    place(a, s.ant, s.x, s.w, s.b); a.style.zIndex = s.z;
    a.style.clipPath = s.clip ? 'inset(0 0 ' + s.clip + '% 0)' : '';
    a.hidden = false;
  }
  function hideAnt() { st.ant.hidden = true; }
  function pickSpot() {
    const list = spots(); let s = gPick(list);
    for (let k = 0; k < 6 && st.last && (s.id === st.last.id || (st.recent || []).includes(s.id)); k++) s = gPick(list);
    st.last = s; st.recent = [s.id, ...(st.recent || [])].slice(0, 3);
    return s;
  }
  function clearMarks() { st.zones.forEach(z => z.remove()); st.zones = []; ['bub'].forEach(k => { if (st[k]) { st[k].remove(); st[k] = null; } }); }
  function bubble(text, cls) { if (st.bub) st.bub.remove(); st.bub = h('div', { class: 'sc-bubble an-bub ' + (cls || '') }, text); K.scene.append(st.bub); }
  function round() {
    if (st.round >= st.total) return c.finish();
    st.round++; c.progress(st.round, st.total); clearMarks();
    if (K.T) K.T.setTurn(st.round === 1 ? 0 : (K.T.turn + 1) % K.T.n);
    const mode = c.g.mode === 'mix' ? (st.round % 2 ? 'where' : 'hide') : c.g.mode;
    const s = pickSpot(); st.s = s; st.done = false; st.busy = false;
    if (mode === 'where') where(s); else hide(s);
  }
  /* The ant is there to see: "Where's the ant?" "It's under the table!" */
  function where(s) {
    showAnt(s, true); c.sfx('bounce');
    gSay(c, "Where's the ant?");
    K.banner(K.who() + 'Where\'s the ant?');
    K.ctrl(c.canSpeak && gsBtn('🔊', 'hint', () => gSay(c, "Where's the ant?")),
      gsBtn('💬 Sentence', 'hint', () => bubble(sentence(s))),
      gsBtn('👍 Good!', 'go big', () => { if (st.done) return; st.done = true; K.point(1); c.sfx('correct'); bubble(sentence(s), 'yes'); gSay(c, sentence(s)); K.banner('⭐ ' + sentence(s)); next(); }),
      gsBtn('🔁 Try again', 'hint', () => c.sfx('back')));
  }
  /* The ant hides: "Is it in the box?" The teacher taps that place.
     8 Dec 2026: everyone chants "Where's the ant? Where's the ant?" before each guess. After the tap a ✓ or ✗
     shows on that place and the other team (or everyone) answers "No, it isn't!" / "Yes, it is! It's in the
     box!"; Mark taps ✓ Said it (a point for them) and then the voice answers (option Answers). */
  function askBanner() { K.banner('“Where\'s the ant? Where\'s the ant?” ' + (K.T ? K.who() : '') + '“Is it …?”'); }
  function hide(s) {
    if (!st.ant.hidden) { st.ant.classList.add('poof'); c.sfx('pop'); }
    c.later(() => { if (st && st.s === s) hideAnt(); }, 450);
    askBanner();
    spots().forEach(sp => {
      const hh = hOf(sp.ant, sp.w) * (sp.clip ? (100 - sp.clip) / 100 : 1), pad = 1.2;
      const z = h('button', { class: 'an-zone', 'aria-label': sp.p + ' ' + sp.t, onclick: e => { e.preventDefault(); guess(sp, z); } });
      Object.assign(z.style, { left: (sp.x - pad) + '%', width: (sp.w + pad * 2) + '%', top: (sp.b - (sp.clip ? hOf(sp.ant, sp.w) : hh) - pad) + '%', height: (hh + pad * 2) + '%' });
      K.scene.append(z); st.zones.push(z);
    });
    showCtrl();
  }
  const showCtrl = () => K.ctrl(gsBtn('Show', 'hint', () => found(false)));
  /** Who answers: the next team after the one asking, or everyone. */
  function answerer() {
    if (!K.T) return { i: -1, html: 'Everyone: ' };
    const i = ((K.T.turn < 0 ? 0 : K.T.turn) + 1) % K.T.n;
    return { i, html: '<i style="color:' + K.T.cols[i] + ';background:#fff;border-radius:.3em;padding:0 .3em">' + K.esc(K.T.names[i]) + '</i> ' };
  }
  function guess(sp, z) {
    if (st.done || st.busy || z.classList.contains('no')) return;
    const right = sp === st.s;
    if (c.g.answers === 'voice') {
      if (right) { K.point(1); found(true); return; }
      return wrong(sp, z);
    }
    st.busy = true;
    sgSign(z, right); c.sfx(right ? 'select' : 'pass');
    const who = answerer(), line = right ? 'Yes, it is! ' + sentence(sp) : 'No, it isn\'t!';
    K.banner(who.html + '“' + line + '”');
    const after = said => {
      if (!st || st.done) return;
      st.busy = false;
      if (said) { c.sfx('correct'); if (who.i >= 0) K.pointTo(who.i, 1); }
      if (right) { K.point(1); found(true); } else wrong(sp, z);
    };
    K.ctrl(gsBtn('⏭', 'hint', () => after(false)), gsBtn('✓ Said it!', 'go big', () => after(true)));
  }
  function wrong(sp, z) {
    const s = z.querySelector('.sg-sign'); if (s) s.remove();
    z.classList.add('no'); c.sfx('wrong');
    gSay(c, "No, it isn't!"); bubble('Is it ' + sp.p + ' ' + sp.t + '? No, it isn\'t!', 'no');
    K.next(); askBanner(); showCtrl();
  }
  function found(won) {
    if (st.done) return; st.done = true; st.busy = false;
    st.zones.forEach(z => z.remove()); st.zones = [];
    const s = st.s; showAnt(s, true); c.sfx(won ? 'correct' : 'open');
    const line = (won ? 'Yes, it is! ' : '') + sentence(s);
    bubble(line, 'yes'); gSay(c, line);
    K.banner(won ? 'Found it!' + (K.T ? ' +1' : '') : 'Here it is!');
    next();
  }
  function next() { c.later(() => { if (st) K.ctrl(gsBtn(st.round >= st.total ? 'Finish ▶' : 'Next ▶', 'go big', () => round())); }, 700); }
  return {
    id: 'ant', name: "Where's the ant?", icon: '🐜', minItems: 1, noTimer: true, noScore: true, gsFrom: 3,
    blurb: 'Where\'s the ant? “It\'s under the table!” Or the ant hides and you ask: “Is it in the box?” (on, under, in, behind)',
    usable: () => true,
    options: [
      { key: 'mode', label: 'Game', choices: [['where', 'Where is it? “It\'s on…”'], ['hide', 'Hide and ask “Is it…?”'], ['mix', 'Mix']], def: 'mix' },
      { key: 'places', label: 'Words', choices: [['onunder', 'on, under'], ['all', 'on, under, in, behind']], def: 'all' },
      { key: 'teams', label: 'Play as', choices: [['off', 'Whole class'], ['2', '2 teams'], ['3', '3 teams'], ['4', '4 teams']], def: 'off' },
      { key: 'answers', label: 'Answers (hide and ask)', choices: [['class', 'The other team says it first'], ['voice', 'Only the voice']], def: 'class' },
      { key: 'rounds', label: 'Rounds', choices: [['6', '6'], ['10', '10'], ['15', '15']], def: '10' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); K.scene.classList.add('an-scene');
      // height ÷ width of each cut-out picture
      st = { round: 0, total: +c.g.rounds || 10, zones: [], ratio: { table: .708, chair: 1.408, toybox: .992, bag: 1.127, trash: 1.208, door: 1.539, book: .635, ant: 1.658, antpeek: 1.527 } };
      st.things = {};
      Object.entries(ANT_ROOM).forEach(([k, o]) => { const el = h('img', { class: 'an-thing', src: R()[k] || '', alt: '' }); el.style.zIndex = o.z; st.things[k] = el; K.scene.append(el); });
      st.ant = h('div', { class: 'an-ant', hidden: true }, h('img', { alt: '' })); K.scene.append(st.ant);
      st.clock = h('div', { class: 'an-clock' }); K.scene.append(st.clock);
      function layoutAll() { Object.entries(ANT_ROOM).forEach(([k, o]) => place(st.things[k], k, o.x, o.w, o.b)); if (st.s && !st.ant.hidden) showAnt(st.s, false); }
      st.layoutAll = layoutAll; layoutAll();
    },
    start() { round(); },
    destroy() { c = K = st = null; }
  };
})());

const COLOUR_SCENES = {
  classroom: {
    line: "pics/colour-classroom/classroom-line.png",
    map: "pics/colour-classroom/classroom-map.png",
    /* map: grey value = object number × 16 (13 = window glass, 14 = door knob, 15 = clock face: fixed colours) */
    objects: [['door', 'the door'], ['window', 'the window'], ['clock', 'the clock'], ['table', 'the table'], ['chair', 'the chair'], ['bag', 'the bag'],
      ['book', 'the book'], ['crayon', 'the crayon'], ['ball', 'the ball'], ['box', 'the box'], ['wall', 'the wall'], ['floor', 'the floor']],
    fixed: { 13: '#d6eeff', 14: '#f2c94c', 15: '#ffffff' }
  }
};
