'use strict';
/* ===== RACE DAY (Unit 8, Marvin's Friends) — 8 Dec 2026 =====
   1. Three animals line up (bear, kangaroo, tiger as in the story, or three random Marvin's friends).
      With teams, each team picks a runner: "We want the tiger!" (Mark taps it).
   2. Prediction: "The tiger is first!" Mark taps the animal the class said.
   3. "Ready, steady, go!" A random race with wobbles, a trip, an overtake ("Look out! Here I come!")
      and sometimes a slow-motion photo finish.
   4. The class says the order: "The tiger is first. The kangaroo is next. The bear is last."
      Mark taps ✓ and the narrator says it, each runner lighting up in turn.
   5. Between races (option): a comparison line-up from Marvin's Friends, one animal at a time:
      "The swallow is small. The butterfly is smaller. The bee is the smallest!"
   Pictures: the "U8 · Marvin's friends" set (made see-through with sgCutout), Gemini race track.
   8 Dec 2026 (grammar games, Batch 1): during the race everyone runs on the spot and cheers "Faster! Faster!",
   and with teams every team calls a prediction (a star in its colour; a point if it wins). */
const RD_ART = { track: 'pics/race/track.webp' };
/* lanes: y = where a runner's feet are (% of the scene); back lane first */
const RD_LANES = [{ y: 72.5, s: 0.84, x0: 16, x1: 77 }, { y: 80, s: 0.92, x0: 12.5, x1: 79.5 }, { y: 87.5, s: 1, x0: 8.5, x1: 82.5 }];   // x0/x1 = start/finish (the lines are slanted)
const RD_GROUPS = [
  { adj: 'big', cmp: 'bigger', sup: 'biggest', a: ['monkey', 'chimpanzee', 'gorilla'], grow: [0.8, 1, 1.25] },
  { adj: 'small', cmp: 'smaller', sup: 'smallest', a: ['swallow', 'butterfly', 'bee'], grow: [1.1, 0.85, 0.6] },
  { adj: 'long', cmp: 'longer', sup: 'longest', a: ['fish', 'snake', 'alligator'], grow: [0.8, 1, 1.25] },
  { adj: 'tall', cmp: 'taller', sup: 'tallest', a: ['zebra', 'elephant', 'giraffe'], grow: [0.85, 1, 1.25] },
  { adj: 'loud', cmp: 'louder', sup: 'loudest', a: ['cat', 'dog', 'lion'], grow: [0.9, 1, 1.15], loud: true },
  { adj: 'slow', cmp: 'slower', sup: 'slowest', a: ['panda', 'turtle', 'caterpillar'], grow: [1, 1, 1] },
  { adj: 'fast', cmp: 'faster', sup: 'fastest', a: ['bear', 'kangaroo', 'tiger'], grow: [1, 1, 1] }
];
const RD_ALL = RD_GROUPS.flatMap(g => g.a);
const RD_PLACE = ['first', 'next', 'last'];
const rdLines = g => ['The ' + g.a[0] + ' is ' + g.adj + '.', 'The ' + g.a[1] + ' is ' + g.cmp + '.', 'The ' + g.a[2] + ' is the ' + g.sup + '!'];

Games.register((() => {
  let c = null, K = null, st = null;
  const alive = gen => st && gen === st.gen;
  /** The Marvin's friends pictures, made see-through. */
  function loadPics() {
    const s = (APP.sets || []).find(s => /Marvin's friends/i.test(s.title || '')) || (APP.sets || []).find(s => /Marvin/i.test(s.title || ''));
    st.pics = {};
    if (!s) return Promise.resolve();
    const jobs = [];
    validItems(s).forEach(it => {
      const w = norm(it.word).toLowerCase();
      if (it.image && RD_ALL.includes(w) && !st.pics[w]) { st.pics[w] = it.image; jobs.push(sgCutout(it.image).then(u => { if (st) st.pics[w] = u; }).catch(() => {})); }
    });
    return Promise.all(jobs);
  }
  const picEl = name => st.pics[name] ? h('img', { src: st.pics[name], alt: name, draggable: 'false' }) : h('span', { class: 'rd-name' }, name);
  function build() {
    K.scene.innerHTML = ''; K.ctl = null; K.ban = null;
    K.scene.classList.add('rd-scene');
    K.scene.style.backgroundImage = 'url(' + RD_ART.track + ')';
    st.layer = h('div', { class: 'rd-layer' }); K.scene.append(st.layer);
    ckHandOver(K);
  }
  function pickRunners() {
    if (c.g.runners === 'random') {
      const have = RD_ALL.filter(a => st.pics[a]);
      return shuffle(have.length >= 3 ? have : RD_ALL).slice(0, 3);
    }
    return shuffle(['bear', 'kangaroo', 'tiger']);
  }
  /* r.x = 0 at the start line … 100 at the finish line of its lane */
function place(r) { const L = RD_LANES[r.lane]; r.el.style.left = (L.x0 + (L.x1 - L.x0) * r.x / 100) + '%'; }
  /* ---------- one race ---------- */
  async function lineUp() {
    const gen = ++st.gen;
    if (st.r >= st.rounds) return end();
    st.r++; c.progress(st.r, st.rounds);
    st.layer.innerHTML = '';
    st.runners = pickRunners().map((name, i) => {
      const L = RD_LANES[i];
      const el = h('div', { class: 'rd-runner', style: 'top:' + L.y + '%;--s:' + L.s + ';z-index:' + (10 + i) }, h('div', { class: 'rd-body' }, picEl(name)));
      const r = { name, lane: i, x: 0, el, team: -1, done: 0 };
      place(r); st.layer.append(el);
      el.animate([{ opacity: 0, transform: 'translate(-50%,-100%) scale(calc(var(--s) * .4))' }, { opacity: 1, transform: 'translate(-50%,-100%) scale(var(--s))' }], { duration: 420, delay: i * 250, easing: 'ease-out', fill: 'backwards' });
      c.later(() => c.sfx('pop'), i * 250);
      return r;
    });
    st.pred = null; st.preds = [];
    await ckSleep(900); if (!alive(gen)) return;
    if (K.T) { if (K.T.turn < 0) K.T.setTurn(0); pickTeam(gen, 0); } else predict(gen);
  }
  /** Teams choose runners: "We want the tiger!" */
  function pickTeam(gen, n) {
    if (n >= Math.min(K.T.n, 3)) return predictTeam(gen, 0);
    const t = (K.T.turn < 0 ? 0 : K.T.turn);
    K.banner(K.whoAt(t) + 'It\'s our turn! “We want the …!” <small>Tap their runner.</small>');
    const free = st.runners.filter(r => r.team < 0);
    const off = arm(free, r => {
      off();
      r.team = t; r.el.style.setProperty('--tc', K.T.cols[t]); r.el.classList.add('picked');
      r.el.append(h('b', { class: 'rd-flag', style: 'background:' + K.T.cols[t] }, K.T.names[t]));
      c.sfx('select'); K.next();
      pickTeam(gen, n + 1);
    });
    ckCtl(K, { skip: () => { off(); K.next(); pickTeam(gen, n + 1); } });
  }
  /** Make runners tappable; returns a function that stops it. */
  function arm(list, fn) {
    const hs = list.map(r => { const f = e => { e.preventDefault(); fn(r); }; r.el.classList.add('tap'); r.el.addEventListener('pointerdown', f); return [r, f]; });
    return () => hs.forEach(([r, f]) => { r.el.classList.remove('tap'); r.el.removeEventListener('pointerdown', f); });
  }
  /** Teams: every team calls a prediction. "The tiger is first!" (Mark taps it; a star in the team's colour.) */
  function predictTeam(gen, j) {
    if (j >= K.T.n) return ready(gen);
    const t = ((K.T.turn < 0 ? 0 : K.T.turn) + j) % K.T.n;
    K.banner(K.whoAt(t) + 'Who will win? “The … is first!” <small>Tap the one they say.</small>');
    const off = arm(st.runners, r => {
      off(); st.preds.push({ team: t, r }); r.el.classList.add('pred');
      r.el.append(h('b', { class: 'rd-star t', style: 'background:' + K.T.cols[t] + ';left:' + (60 + st.preds.length * 14) + '%' }, '★'));
      c.sfx('select');
      predictTeam(gen, j + 1);
    });
    ckCtl(K, { skip: () => { off(); predictTeam(gen, j + 1); }, mid: [gsBtn('Model', 'rd-model', () => ChunkVoice.say('narrator', 'The ' + st.runners[2].name + ' is first.'))] });
  }
  function predict(gen) {
    K.banner('Who will win? “The … is first!” <small>Tap the one the class says.</small>');
    const off = arm(st.runners, r => {
      off(); st.pred = r; r.el.classList.add('pred'); r.el.append(h('b', { class: 'rd-star' }, '★')); c.sfx('select');
      ready(gen);
    });
    ckCtl(K, { skip: () => { off(); ready(gen); }, mid: [gsBtn('Model', 'rd-model', () => ChunkVoice.say('narrator', 'The ' + st.runners[2].name + ' is first.'))] });
  }
  async function ready(gen) {
    K.banner('“Ready, steady, go!”');
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    st.runners.forEach(r => r.el.classList.add('set'));
    await ChunkVoice.say('narrator', 'Ready, steady, go!'); if (!alive(gen)) return;
    c.sfx('whistle');
    K.banner('Everyone, run on the spot! “Faster! Faster!”');
    race(gen);
  }
  function race(gen) {
    const rs = st.runners, slow = c.g.speed === 'slow';
    rs.forEach(r => { r.v = 0; r.target = 1; r.trip = 0; r.el.classList.remove('set'); r.el.classList.add('run'); });
    // one runner may trip once, somewhere in the middle
    const tripper = Math.random() < 0.7 ? rs[rnd(3)] : null, tripAt = 30 + Math.random() * 30;
    let last = performance.now(), place1 = 0, overtook = false, photo = false, t = 0, leader = null;
    const base = 100 / (slow ? 8.5 : 6.2);   // % per second
    st.finishOrder = [];
    const step = now => {
      if (!alive(gen)) return;
      let dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      if (photo) dt *= 0.3;
      rs.forEach(r => {
        if (r.done) return;
        r.nt = (r.nt || 0) - dt; if (r.nt <= 0) { r.nt = 0.35 + Math.random() * 0.5; r.target = 0.7 + Math.random() * 0.6; }
        if (r.trip > 0) { r.trip -= dt; r.v = 0; if (r.trip <= 0) r.el.classList.remove('trip'); return; }
        if (r === tripper && !r.tripped && r.x > tripAt + 10) { r.tripped = true; r.trip = 0.9; r.el.classList.add('trip'); c.sfx('boing'); return; }
        r.v += (r.target - r.v) * Math.min(1, dt * 3);
        r.x += base * r.v * dt;
        if (r.x >= 100) { r.x = 100; r.done = ++place1; st.finishOrder.push(r); r.el.classList.remove('run'); r.el.classList.add('home'); c.sfx(place1 === 1 ? 'fanfare' : 'tile'); }
        place(r);
      });
      const order = rs.filter(r => !r.done).sort((a, b) => b.x - a.x);
      // an overtake in the second half: "Look out! Here I come!"
      if (!overtook && order.length >= 2 && leader && order[0] !== leader && order[0].x > 50 && order[0].x < 85) {
        overtook = true; const who = order[0];
        who.el.append(h('div', { class: 'sc-bubble rd-bub' }, '“Look out! Here I come!”'));
        ChunkVoice.say('runner', 'Look out! Here I come!');
        c.later(() => { const b = who.el.querySelector('.rd-bub'); if (b) b.remove(); }, 1800);
      }
      if (order.length) leader = order[0];
      // photo finish: the first two very close near the line
      if (!photo && !place1 && order.length >= 2 && order[0].x > 90 && order[0].x - order[1].x < 3) { photo = true; K.scene.classList.add('rd-photo'); c.sfx('shutter'); }
      if (place1 >= 3) { K.scene.classList.remove('rd-photo'); return result(gen, photo); }
      st.raf = requestAnimationFrame(step);
    };
    st.raf = requestAnimationFrame(step);
  }
  async function result(gen, photo) {
    const fo = st.finishOrder;
    if (photo) { const fl = h('div', { class: 'rd-flash' }); K.scene.append(fl); c.later(() => fl.remove(), 700); c.sfx('stamp'); await ckSleep(500); if (!alive(gen)) return; }
    // line them up in finishing order so the class can see first · next · last
    fo.forEach((r, i) => {
      r.el.classList.add('podium');
      Object.assign(r.el.style, { left: (30 + i * 20) + '%', top: (80 + i * 2) + '%', zIndex: 20 - i });
      r.el.style.setProperty('--s', 1.25 - i * 0.12);
      r.el.append(h('b', { class: 'rd-place p' + i }, RD_PLACE[i]));
    });
    await ckSleep(650); if (!alive(gen)) return;
    // points: the winner's team; the class for a right prediction
    if (K.T && fo[0].team >= 0) { K.pointTo(fo[0].team, 2); }
    if (st.pred && st.pred === fo[0]) { c.sfx('win'); if (!K.T) c.addScore(10); }
    st.goodTeams = st.preds.filter(p => p.r === fo[0]).map(p => p.team);
    if (st.goodTeams.length) { c.sfx('win'); st.goodTeams.forEach(t => K.pointTo(t, 1)); }
    const line = fo.map((r, i) => 'The ' + r.name + ' is ' + RD_PLACE[i] + '.');
    K.banner((photo ? '<b>Photo finish!</b> ' : '') + 'Say the order! <small>first · next · last</small>');
    ckCtl(K, { ok: () => say(gen, line), skip: () => say(gen, line), mid: [gsBtn('Model', 'rd-model', () => say(gen, line, true))] });
  }
  async function say(gen, line, modelOnly) {
    if (!modelOnly && K.ctl) { K.ctl.remove(); K.ctl = null; }
    const fo = st.finishOrder;
    K.banner('“' + line.join(' ') + '”');
    for (let i = 0; i < 3; i++) {
      if (!alive(gen)) return;
      fo[i].el.classList.add('lit');
      await ChunkVoice.say('narrator', line[i]);
      if (!alive(gen)) return;
      fo[i].el.classList.remove('lit');
    }
    if (modelOnly) return;
    if (st.pred) K.banner(st.pred === fo[0] ? '★ Good guess! The ' + fo[0].name + ' is first!' : '“' + line.join(' ') + '”');
    else if (st.goodTeams && st.goodTeams.length) K.banner('★ Good guess, ' + st.goodTeams.map(t => K.whoAt(t).trim()).join(' ') + '! The ' + fo[0].name + ' is first!');
    const more = st.r < st.rounds, cmp = c.g.compare !== 'off' && more;
    ckCtl(K, { okLabel: more ? (cmp ? '▶ Next' : '▶ Next race') : '✓ Finish', ok: () => cmp ? lineUpCompare() : lineUp() });
  }
  /* ---------- comparison line-up between races ---------- */
  async function lineUpCompare() {
    const gen = ++st.gen;
    st.layer.innerHTML = '';
    if (!st.groups || !st.groups.length) st.groups = shuffle(RD_GROUPS.slice());
    const g = st.groups.pop(), lines = rdLines(g);
    st.cmp = g.a.map((name, i) => {
      const el = h('div', { class: 'rd-cmp' + (g.loud ? ' loud' : '') + (g.adj === 'slow' ? ' slow' : '') + (g.adj === 'fast' ? ' fast' : ''), style: 'left:' + (24 + i * 26) + '%;--g:' + g.grow[i] + ';--n:' + (i + 1) }, h('div', { class: 'rd-body' }, picEl(name)));
      return el;
    });
    K.banner('Marvin\'s friends: who is ' + g.cmp + '?');
    for (let i = 0; i < 3; i++) {
      if (!alive(gen)) return;
      st.layer.append(st.cmp[i]); c.sfx('pop');
      st.cmp[i].animate([{ opacity: 0, transform: 'translate(-50%,-100%) scale(0)' }, { opacity: 1, transform: 'translate(-50%,-100%) scale(var(--g))' }], { duration: 450, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
      K.banner('“' + lines[i] + '”');
      const ok = await new Promise(res => ckCtl(K, { ok: () => res(true), skip: () => res(false), again: () => ChunkVoice.say('narrator', lines[i]) }));
      if (!alive(gen)) return;
      st.cmp[i].classList.add('lit');
      if (ok) c.sfx('correct');
      await ChunkVoice.say('narrator', lines[i]);
      if (!alive(gen)) return;
      st.cmp[i].classList.remove('lit');
    }
    K.banner('“' + lines.join(' ') + '”');
    ckCtl(K, { okLabel: '▶ Next race', ok: () => lineUp() });
  }
  function end() {
    st.layer.innerHTML = '';
    K.banner('“May we play again?”');
    ckCtl(K, { okLabel: '✓ Finish', ok: () => c.finish(), mid: [gsBtn('↺ Again', 'rd-again', () => { st.r = 0; lineUp(); })] });
  }
  return {
    id: 'race', teamTricks: false, name: 'Race day', icon: '🏁', minItems: 1, noTimer: true, noScore: true, gsFrom: 8,
    blurb: 'Marvin\'s friends race! "The tiger is first. The kangaroo is next. The bear is last." Between races: "The bear is fast. The kangaroo is faster. The tiger is the fastest!"',
    usable: () => true,
    options: [
      { key: 'runners', label: 'Runners', choices: [['story', 'Bear, kangaroo, tiger'], ['random', 'Any of Marvin\'s friends']], def: 'story' },
      { key: 'compare', label: 'Line-up between races', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'speed', label: 'Race speed', choices: [['normal', 'Normal'], ['slow', 'Slow']], def: 'normal' },
      { key: 'rounds', label: 'Races', choices: [['3', '3'], ['5', '5'], ['7', '7']], def: '5' },
      { key: 'teams', label: 'Teams pick runners', choices: [['off', 'Off (whole class)'], ['2', '2 teams'], ['3', '3 teams']], def: '2' }
    ],
    init(ctx) { c = ctx; K = gKit(c); st = { gen: 0, r: 0, rounds: +c.g.rounds || 5 }; st.ready = Promise.race([loadPics(), ckSleep(6000)]); build(); },
    start() { ChunkVoice.preload(['u8-rd-']); K.banner('Getting ready…'); st.ready.then(() => { if (st) lineUp(); }); },
    destroy() { ChunkVoice.stop(); if (st) { st.gen = -1; cancelAnimationFrame(st.raf); } c = K = st = null; }
  };
})());
