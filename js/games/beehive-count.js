'use strict';
/* ===== BEEHIVE COUNT (Unit 4, The Beehive song + I See Numbers) — 8 Dec 2026, rhyme version 9 Dec 2026 =====
   Rhyme (option Rhyme = "The whole rhyme", grammar games Batch 2): everyone says GrapeSEED's "The Beehive" with the
   fist actions, one line at a time (Mark taps ✓ after each; Listen plays the line):
     “Here is the beehive. Where are the bees?” → “Hiding away where nobody sees.”
     → How many bees? Each team guesses (Mark taps their number) while the hive shakes
     → “Watch them come flying out of their hive!” → the bees creep out one at a time; the voice counts
       "One… Two…" and the banner builds "One and two and three, four, five!" while everyone counts on their fingers.
       Sometimes a sleepy bee comes out late: "Buzz?"
     → “Buzz, buzz, buzz, buzz, buzz!” (the bees buzz about) → “How many bees do you see?” with an "I see … bees!"
       frame (eye) → everyone: “I see four bees!” → "Yes! Four bees!" and +1 for every team that guessed right.
   First line only (the 8 Dec version): “Here is the beehive. Where are the bees?” → the bees zoom out together →
   “How many bees do you see?” → they count themselves. Variation: donkeys, chicks, swallows, mice or butterflies
   from the U4 "I See Numbers" set pop up instead of bees. Gemini garden + bee pictures (8 Dec; sleepy bee 8 Dec). */
const BH_ART = { garden: 'pics/beehive/garden.webp', hive: 'pics/beehive/hive.webp', beeL: 'pics/beehive/bee-l.webp', beeR: 'pics/beehive/bee-r.webp',
  sleepy: 'pics/beehive/sleepy.webp', yawn: 'pics/beehive/sleepy-yawn.webp', doze: 'pics/beehive/sleepy-doze.webp', wave: 'pics/beehive/bee-wave.webp' };
const BH_NUM = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/* "One and two and three, four, five!" built up one bee at a time (six to ten carry on the same way) */
const BH_RHYME_COUNT = ['One', ' and two', ' and three', ', four', ', five', ', six', ', seven', ', eight', ', nine', ', ten'];
const BH_HIVE = { x: 26.5, y: 50 };   // the hive's door, % of the scene
const BH_LINES = ['Here is the beehive. Where are the bees?', 'Hiding away where nobody sees.', 'Watch them come flying out of their hive!', 'Buzz, buzz, buzz, buzz, buzz!'];
/* the I See Numbers animals: word in the set → [one, many] */
const BH_ANIMALS = { donkey: ['donkey', 'donkeys'], chick: ['chick', 'chicks'], swallow: ['swallow', 'swallows'], mice: ['mouse', 'mice'], butterfly: ['butterfly', 'butterflies'] };
Object.assign(CK_VOICE_FILES, {
  'narrator|Here is the beehive. Where are the bees?': 'u4-bh-here-is-the-beehive', 'narrator|Buzz, buzz, buzz, buzz, buzz!': 'u4-bh-buzz',
  'narrator|How many bees do you see?': 'u4-narrator-how-many-bees-do-you-see'   // 8 Dec 2026: was a name with no file
});
BH_NUM.forEach((n, i) => { CK_VOICE_FILES['narrator|' + n[0].toUpperCase() + n.slice(1)] = 'u4-num-' + (i + 1); });

Games.register((() => {
  let c = null, K = null, st = null;
  const ucf = s => s[0].toUpperCase() + s.slice(1);
  const alive = gen => st && gen === st.gen;
  const listen = text => gsBtn('Listen', 'bh-model', () => ChunkVoice.say('narrator', text));
  const beeWord = n => n === 1 ? 'bee' : 'bees';
  /** What to count this round: bees, or one of the I See Numbers animals (if the set is loaded). */
  function animals() {
    if (st.animals) return st.animals;
    const s = (APP.sets || []).find(s => /I See Numbers/i.test(s.title || '')), out = [];
    if (s) validItems(s).forEach(it => { const w = norm(it.word).toLowerCase(); if (BH_ANIMALS[w] && it.image) out.push({ it, one: BH_ANIMALS[w][0], many: BH_ANIMALS[w][1] }); });
    st.cutting = Promise.all(out.map(a => sgCutout(a.it.image).then(u => { a.src = u; }).catch(() => {})));
    return (st.animals = out);
  }
  function pickKind() {
    const mode = c.g.what || 'bees';
    if (mode === 'bees') return { bee: true, one: 'bee', many: 'bees' };
    const an = animals().filter(a => a.src);
    if (!an.length || (mode === 'mix' && Math.random() < 0.5)) return { bee: true, one: 'bee', many: 'bees' };
    const a = an[Math.floor(Math.random() * an.length)];
    return { bee: false, one: a.one, many: a.many, src: a.src };
  }
  function build() {
    K.scene.innerHTML = ''; K.ctl = null; K.ban = null;
    K.scene.classList.add('bh-scene');
    K.scene.style.backgroundImage = 'url(' + BH_ART.garden + ')';
    st.hive = h('img', { class: 'bh-hive', src: BH_ART.hive, alt: '' });
    K.scene.append(st.hive);
    st.layer = h('div', { class: 'bh-layer' }); K.scene.append(st.layer);
    ckHandOver(K);
  }
  /** Places in the open sky / meadow, no two too close. */
  function spots(n) {
    const slots = [];
    for (let r = 0; r < 3; r++) for (let col = 0; col < 5; col++) slots.push({ x: 44 + col * 11 + (r % 2) * 4, y: 24 + r * 19 });
    return shuffle(slots).slice(0, n).map(p => ({ x: p.x + (Math.random() * 4 - 2), y: p.y + (Math.random() * 4 - 2) }));
  }
  function shakeHive() { st.hive.classList.remove('shake'); void st.hive.offsetWidth; st.hive.classList.add('shake'); }
  function clearRound() {
    st.layer.innerHTML = ''; st.layer.classList.remove('buzzy');
    ['gpanel', 'gchips', 'frame', 'peep', 'waveBee'].forEach(k => { if (st[k]) { st[k].remove(); st[k] = null; } });
    st.hive.classList.remove('buzzing');
  }
  async function chant() {
    const gen = ++st.gen;
    if (st.r >= st.rounds) return end();
    clearRound();
    st.kind = pickKind();
    if (st.kind.bee && c.g.rhyme !== 'short') return line1(gen);
    K.banner('“' + BH_LINES[0] + '”');
    ckCtl(K, { ok: () => out(gen), mid: [listen(BH_LINES[0])] });
  }

  /* ---------- the whole rhyme ---------- */
  function line1(gen) {
    K.banner('“' + BH_LINES[0] + '”');
    ckCtl(K, { ok: () => line2(gen), mid: [listen(BH_LINES[0])] });
  }
  function line2(gen) {
    if (!alive(gen)) return;
    K.banner('“' + BH_LINES[1] + '”');
    shakeHive();
    ckCtl(K, { ok: () => guess(gen), mid: [listen(BH_LINES[1])] });
  }
  /** Before the bees come out, each team guesses how many are hiding (Mark taps their number). */
  function guess(gen) {
    if (!alive(gen)) return;
    st.r++; c.progress(st.r, st.rounds);
    const max = +c.g.max || 5, sleepy = c.g.sleepy !== 'off' && st.r > 1 && max > 1 && Math.random() < 0.35;
    st.n = 1 + Math.floor(Math.random() * (sleepy ? max - 1 : max)) + (sleepy ? 1 : 0);
    st.sleepy = sleepy;
    st.guesses = {};
    K.banner('How many bees?');
    st.hive.classList.add('buzzing'); c.sfx('bees');
    const rows = K.T ? K.T.names.map((nm, i) => ({ i, nm, col: K.T.cols[i] })) : [{ i: -1, nm: 'Everyone', col: '#1b2a4e' }];
    st.gpanel = h('div', { class: 'bh-guess' + (max > 5 ? ' ten' : '') }, ...rows.map(r => {
      const btns = [];
      for (let k = 1; k <= max; k++) {
        const b = h('button', { class: 'bh-gn', 'aria-label': r.nm + ' ' + k, onpointerdown: e => {
          e.preventDefault(); if (!alive(gen)) return;
          st.guesses[r.i] = k; btns.forEach(x => x.classList.toggle('on', x === b)); c.sfx('tile');
        } }, String(k));
        btns.push(b);
      }
      const name = h('span', { class: 'bh-gname' }, r.nm); name.style.background = r.col;
      return h('div', { class: 'bh-grow' }, name, h('div', { class: 'bh-gnums' }, ...btns));
    }));
    K.scene.append(st.gpanel);
    ckCtl(K, { okLabel: '▶ Go', ok: () => line3(gen) });
  }
  /** The guesses move up to the corner, so everyone can see them while the bees come out. */
  function guessChips() {
    const ids = Object.keys(st.guesses);
    if (st.gpanel) { st.gpanel.remove(); st.gpanel = null; }
    if (!ids.length) return;
    st.gchips = h('div', { class: 'bh-gchips' }, ...ids.map(i => {
      const name = K.T && +i >= 0 ? K.T.names[+i] : 'Everyone', col = K.T && +i >= 0 ? K.T.cols[+i] : '#1b2a4e';
      const chip = h('div', { class: 'bh-gchip', 'data-team': i }, h('span', null, name), h('b', null, String(st.guesses[i])));
      chip.style.background = col; return chip;
    }));
    K.scene.append(st.gchips);
  }
  function line3(gen) {
    if (!alive(gen)) return;
    st.hive.classList.remove('buzzing');
    guessChips();
    K.banner('“' + BH_LINES[2] + '”');
    ckCtl(K, { ok: () => creep(gen), mid: [listen(BH_LINES[2])] });
  }
  /** One bee comes out of the hive to its place; resolves when it has arrived. */
  function oneOut(p, src, slow) {
    const el = h('div', { class: 'bh-bug bee' + (slow ? ' sleepy' : '') }, h('img', { src, alt: '', draggable: 'false' }));
    st.layer.append(el);
    Object.assign(el.style, { left: BH_HIVE.x + '%', top: BH_HIVE.y + '%' });
    const mid = { x: (BH_HIVE.x + p.x) / 2 + (Math.random() * 8 - 4), y: Math.min(BH_HIVE.y, p.y) - 6 - Math.random() * 8 };
    const a = el.animate([
      { left: BH_HIVE.x + '%', top: BH_HIVE.y + '%', transform: 'translate(-50%,-50%) scale(.3)' },
      { left: mid.x + '%', top: mid.y + '%', transform: 'translate(-50%,-50%) scale(.9) rotate(-6deg)', offset: 0.55 },
      { left: p.x + '%', top: p.y + '%', transform: 'translate(-50%,-50%) scale(1)' }
    ], { duration: slow ? 2200 : 1000, easing: 'ease-in-out', fill: 'forwards' });
    return new Promise(res => { a.onfinish = () => { Object.assign(el.style, { left: p.x + '%', top: p.y + '%' }); el.classList.add('hover'); res(el); }; setTimeout(() => res(el), (slow ? 2200 : 1000) + 400); });
  }
  /** "One and two and three…": the bees creep out one at a time and the voice counts them. */
  async function creep(gen) {
    if (!alive(gen)) return;
    const n = st.n, awake = st.sleepy ? n - 1 : n, ps = spots(n);
    const say = k => '“' + BH_RHYME_COUNT.slice(0, k).join('') + '…”';
    st.bugs = [];
    for (let i = 0; i < awake; i++) {
      shakeHive();
      const el = await oneOut(ps[i], BH_ART.beeR); if (!alive(gen)) return;
      st.bugs.push(el);
      el.append(h('b', { class: 'bh-num' }, String(i + 1))); c.sfx('tile');
      K.banner(say(i + 1));
      await ChunkVoice.say('narrator', ucf(BH_NUM[i])); if (!alive(gen)) return;
      await ckSleep(250); if (!alive(gen)) return;
    }
    if (st.sleepy) {   // everyone thinks that's all… then a sleepy bee peeps out
      K.banner('“' + BH_RHYME_COUNT.slice(0, awake).join('') + '!”');
      await ckSleep(1800); if (!alive(gen)) return;
      const peep = h('img', { class: 'bh-peep', src: BH_ART.doze, alt: '' });
      K.scene.append(peep); st.peep = peep;
      shakeHive();
      await ckSleep(900); if (!alive(gen)) return;
      peep.src = BH_ART.yawn;
      await ChunkVoice.say('narrator', 'Buzz?'); if (!alive(gen)) return;
      await ckSleep(300); if (!alive(gen)) return;
      peep.remove(); st.peep = null;
      const el = await oneOut(ps[awake], BH_ART.sleepy, true); if (!alive(gen)) return;
      st.bugs.push(el);
      el.append(h('b', { class: 'bh-num' }, String(n))); c.sfx('tile');
      K.banner(say(n));
      await ChunkVoice.say('narrator', ucf(BH_NUM[n - 1])); if (!alive(gen)) return;
    }
    K.banner('“' + BH_RHYME_COUNT.slice(0, n).join('') + '!”');
    await ckSleep(500); if (!alive(gen)) return;
    line4(gen);
  }
  function line4(gen) {
    st.bugs.forEach(b => { const num = b.querySelector('.bh-num'); if (num) num.remove(); });
    st.layer.classList.add('buzzy');
    const sl = st.bugs.find(b => b.classList.contains('sleepy')); if (sl) sl.querySelector('img').src = BH_ART.doze;
    K.banner('“' + BH_LINES[3] + '”');
    c.sfx('bees');
    ckCtl(K, { ok: () => ask(gen), mid: [listen(BH_LINES[3])] });
  }
  /** "How many bees do you see?" with the "I see … bees!" frame. */
  function ask(gen) {
    if (!alive(gen)) return;
    st.layer.classList.remove('buzzy');
    st.bugs.forEach(b => b.classList.add('frozen'));
    const q = 'How many bees do you see?';
    K.banner('“' + q + '”');
    st.frame = h('div', { class: 'me-frame bh-frame' }, h('i', { class: 'me-eye' }), h('b', null, 'I see ', h('span', { class: 'bh-blank' }, '\u00a0'), ' bees!'));
    st.frame.firstChild.innerHTML = ME_EYE;
    K.scene.append(st.frame);
    ChunkVoice.say('narrator', q);
    const model = 'I see ' + BH_NUM[st.n - 1] + ' ' + beeWord(st.n) + '!';
    ckCtl(K, { ok: () => reveal(gen), again: () => ChunkVoice.say('narrator', q), mid: [gsBtn('Listen', 'bh-model', () => ChunkVoice.say('model', model))] });
  }
  async function reveal(gen) {
    if (!alive(gen)) return;
    const n = st.n;
    const blank = st.frame && st.frame.querySelector('.bh-blank');
    if (blank) { blank.textContent = BH_NUM[n - 1]; blank.classList.add('on'); const b = st.frame.querySelector('b'); if (n === 1) b.lastChild.textContent = ' bee!'; }
    st.bugs.forEach((b, i) => setTimeout(() => { if (!b.isConnected) return; b.append(h('b', { class: 'bh-num' }, String(i + 1))); }, i * 120));
    let right = 0;
    if (st.gchips) [...st.gchips.children].forEach(ch => {
      const i = +ch.dataset.team, ok = st.guesses[i] === n;
      ch.classList.add(ok ? 'right' : 'wrong');
      if (ok) { right++; K.pointTo(i, 1); }
    });
    c.sfx(right ? 'win' : 'correct');
    const line = 'Yes! ' + ucf(BH_NUM[n - 1]) + ' ' + beeWord(n) + '!';
    K.banner('“' + line + '”');
    await ChunkVoice.say('narrator', line); if (!alive(gen)) return;
    ckCtl(K, { okLabel: st.r >= st.rounds ? 'Finish ▶' : '▶ Next', ok: () => home(gen) });
  }

  /* ---------- first line only (and the I See Numbers animals) ---------- */
  async function out(gen) {
    st.r++; c.progress(st.r, st.rounds);
    const max = +c.g.max || 5, n = 1 + Math.floor(Math.random() * max), k = st.kind;
    st.n = n;
    if (K.ban) { K.ban.remove(); K.ban = null; }
    shakeHive();
    c.sfx('bees');
    await ckSleep(700); if (!alive(gen)) return;
    const ps = spots(n);
    st.bugs = ps.map((p, i) => {
      const el = h('div', { class: 'bh-bug' + (k.bee ? ' bee' : ' animal') }, h('img', { src: k.bee ? BH_ART.beeR : k.src, alt: '', draggable: 'false' }));
      st.layer.append(el);
      if (k.bee) {
        Object.assign(el.style, { left: BH_HIVE.x + '%', top: BH_HIVE.y + '%' });
        const mid = { x: 35 + Math.random() * 55, y: 15 + Math.random() * 55 };
        const a = el.animate([
          { left: BH_HIVE.x + '%', top: BH_HIVE.y + '%', transform: 'translate(-50%,-50%) scale(.3)' },
          { left: mid.x + '%', top: mid.y + '%', transform: 'translate(-50%,-50%) scale(1) rotate(8deg)', offset: 0.55 },
          { left: p.x + '%', top: p.y + '%', transform: 'translate(-50%,-50%) scale(1)' }
        ], { duration: 1500 + Math.random() * 700, delay: i * 160, easing: 'ease-in-out', fill: 'forwards' });
        a.onfinish = () => { Object.assign(el.style, { left: p.x + '%', top: p.y + '%' }); el.classList.add('hover'); };
        if (i % 3 === 0) c.later(() => c.sfx('bees'), i * 160);
      } else {
        Object.assign(el.style, { left: p.x + '%', top: p.y + '%' });
        el.animate([{ transform: 'translate(-50%,-50%) scale(0)' }, { transform: 'translate(-50%,-50%) scale(1.15)', offset: 0.7 }, { transform: 'translate(-50%,-50%) scale(1)' }],
          { duration: 450, delay: 300 + i * 220, easing: 'ease-out', fill: 'backwards' });
        c.later(() => c.sfx('pop'), 300 + i * 220);
      }
      return el;
    });
    await ckSleep(k.bee ? 2400 + n * 160 : 800 + n * 220); if (!alive(gen)) return;
    st.bugs.forEach(b => b.classList.add('frozen'));
    const q = 'How many ' + k.many + ' do you see?';
    K.banner('“' + q + '”');
    ChunkVoice.say('narrator', q);
    ckCtl(K, { ok: () => count(gen), again: () => ChunkVoice.say('narrator', q), skip: () => count(gen, true) });
  }
  async function count(gen, skipped) {
    const k = st.kind, n = st.n;
    if (K.ban) { K.ban.remove(); K.ban = null; }
    for (let i = 0; i < n; i++) {
      if (!alive(gen)) return;
      const b = st.bugs[i]; b.classList.add('counted');
      b.append(h('b', { class: 'bh-num' }, String(i + 1)));
      c.sfx('tile');
      await ChunkVoice.say('narrator', ucf(BH_NUM[i]));
    }
    if (!alive(gen)) return;
    const line = 'Yes! ' + ucf(BH_NUM[n - 1]) + ' ' + (n === 1 ? k.one : k.many) + '!';
    K.banner('“' + line + '”'); c.sfx(skipped ? 'open' : 'win');
    if (!skipped) { K.point(1); }
    await ChunkVoice.say('narrator', line);
    if (!alive(gen)) return;
    if (!skipped) K.next();
    ckCtl(K, { okLabel: st.r >= st.rounds ? 'Finish ▶' : '▶ Next', ok: () => home(gen) });
  }
  async function home(gen) {
    const k = st.kind;
    ['gchips', 'frame'].forEach(x => { if (st[x]) { st[x].remove(); st[x] = null; } });
    if (K.ban) { K.ban.remove(); K.ban = null; }
    st.bugs.forEach((el, i) => {
      el.classList.remove('hover', 'frozen'); const num = el.querySelector('.bh-num'); if (num) num.remove();
      if (k.bee) {
        if (!el.classList.contains('sleepy')) el.querySelector('img').src = BH_ART.beeL;
        el.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { left: BH_HIVE.x + '%', top: BH_HIVE.y + '%', transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 }],
          { duration: el.classList.contains('sleepy') ? 1900 : 900 + Math.random() * 400, delay: i * 90, easing: 'ease-in', fill: 'forwards' });
      } else el.animate([{ opacity: 1 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.4)' }], { duration: 400, delay: i * 60, fill: 'forwards' });
    });
    if (k.bee) c.sfx('bees');
    await ckSleep(k.bee ? 1300 + st.n * 90 + (st.sleepy ? 800 : 0) : 700); if (!alive(gen)) return;
    chant();
  }
  function end() {
    clearRound();
    st.waveBee = h('img', { class: 'bh-wave', src: BH_ART.wave, alt: '' }); K.scene.append(st.waveBee);
    K.banner('Say: “Again, please!”');
    ckCtl(K, { okLabel: '🔁 Again, please!', ok: () => { st.r = 0; chant(); }, mid: [gsBtn('Finish ▶', 'go', () => c.finish())] });
  }
  return {
    id: 'beehive', name: 'Beehive count', icon: '🐝', minItems: 1, noTimer: true, noScore: true, gsFrom: 4,
    blurb: 'Everyone says "The Beehive" with the actions. The teams guess how many bees are hiding, then the bees creep out one at a time: "One and two and three…" (sometimes a sleepy bee comes out late). "How many bees do you see?" – "I see four bees!"',
    usable: () => true,
    options: [
      { key: 'rhyme', label: 'Rhyme', choices: [['whole', 'The whole rhyme'], ['short', 'First line only']], def: 'whole' },
      { key: 'max', label: 'How many', choices: [['5', '1 to 5'], ['10', '1 to 10']], def: '5' },
      { key: 'sleepy', label: 'Sleepy bee', choices: [['on', 'Sometimes'], ['off', 'Off']], def: 'on', show: go => go.rhyme !== 'short' },
      { key: 'what', label: 'Count', choices: [['bees', 'Bees'], ['mix', 'Bees and animals'], ['animals', 'I See Numbers animals']], def: 'bees' },
      { key: 'rounds', label: 'Rounds', choices: [['5', '5'], ['8', '8'], ['10', '10']], def: '5' },
      { key: 'teams', label: 'Teams', choices: [['2', '2 teams'], ['3', '3 teams'], ['off', 'Whole class']], def: '2' }
    ],
    init(ctx) { c = ctx; K = gKit(c); st = { gen: 0, r: 0, rounds: +c.g.rounds || 5 }; build(); if (c.g.what !== 'bees') animals(); },
    start() {
      ChunkVoice.preload(['u4-bh', 'u4-num', 'u4-narrator-how-many-bees'].concat(BH_NUM.map(n => 'u4-narrator-yes-' + n + '-bee')));
      if (st.cutting) { const my = st; Promise.race([st.cutting, ckSleep(2500)]).then(() => { if (st === my) chant(); }); } else chant();   // the animal pictures first
    },
    destroy() { ChunkVoice.stop(); if (st) st.gen = -1; c = K = st = null; }
  };
})());
