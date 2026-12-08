'use strict';
/* ===== SECRET GUESS (8 Dec 2026): one engine, two looks =====
   U8 "The silhouette" (id 'secret', "Yes, We Are!" chant) and U4 "The owl" (id 'owl', "Yes, I Can!" chant).
   Engine (from the Unit 4/8 brief): pictures in a row, the iPad secretly picks one (not even Mark knows),
   the class asks the unit's question about one picture, Mark taps it, the character answers;
   a wrong picture greys out, the right one gets a big reveal and a full-sentence answer.
   8 Dec 2026 (grammar games, Batch 1):
   - "The other team answers" (option Answers): after Mark's tap a ✓ or ✗ shows on the picture and the
     other team (or everyone) says the answer, e.g. "No, we aren't. We are not!"; Mark taps ✓ (a point for
     them) and only then does the voice answer. Secret guess: Hard shadow by default.
   - The owl: a Chant mode that follows the GrapeSEED script (GS TM U4): the owl asks "What can you see?
     Can you see a crow?" while the binocular view is blurred; everyone: "No, I can't. No, I cannot.";
     owl: "Look again. Now can you see a black crow?" and the view sharpens; everyone: "Yes, I can.
     Yes, I can." Sometimes the owl asks about the wrong colour ("a pink crow?"), so the class must look
     (the lesson plan's "change the colour of the animal"). The guessing game now starts with a clue: the
     blurred view and "I can see something… black!"; every wrong guess sharpens the view. Owl lines:
     Matilda, recorded through the ElevenLabs connector on 8 Dec 2026. */
/* Recorded lines (names fixed 8 Dec 2026: eleven of these pointed at files that don't exist) */
Object.assign(CK_VOICE_FILES, {
  'gorillas|No, we aren\'t. We are not!': 'u8-gorillas-no-we-aren-t-we-are-not', 'gorillas|What are you doing?': 'u8-gorillas-what-are-you-doing',
  'owl|No, I can\'t.': 'u4-owl-no-i-can-t', 'owl|No, I cannot!': 'u4-owl-no-i-cannot', 'owl|Look again!': 'u4-owl-look-again',
  'owl|Yes, I can! Yes, I can!': 'u4-owl-yes-i-can', 'model|Can you see a crow?': 'u4-model-can-you-see-a-crow'
});
['black crow', 'green frog', 'brown pigeon', 'brown fly', 'black beetle', 'white goat'].forEach(k => { CK_VOICE_FILES['owl|Yes, I can! I can see a ' + k + '!'] = 'u4-owl-yes-i-can-i-can-see-a-' + k.replace(' ', '-'); });
/* How each picture is said in the chant (the word in the set is shorter for some) */
const SG_PHRASE = { 'father on his tractor': 'watching Father on his tractor' };
const sgPhrase = it => { const w = norm(it.word); return SG_PHRASE[w.toLowerCase()] || w; };
const SG_NOT_ACTION = ['swimming pool', 'building', 'ceiling', 'king', 'ring', 'string', 'spring', 'wing', 'swing', 'morning', 'evening'];
const sgIsAction = it => { const p = sgPhrase(it); return /^[a-z]+ing\b/i.test(p) && !SG_NOT_ACTION.includes(p.toLowerCase()); };

/** A shadow-theatre version of a picture: dark shapes on the lamp-lit curtain.
    level: easy = sharp outlines, normal = soft shadow, hard = blurry shadow. Pure JS (no canvas filters: older iPads). */
const SG_LEVEL = { easy: [150, 0, 0], normal: [165, 2, 3], hard: [175, 3, 5] };   // [darkness threshold, grow (px), blur (px)]
function sgShadow(it, level) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const S = 300, [th, grow, blur] = SG_LEVEL[level] || SG_LEVEL.normal;
      const cv = document.createElement('canvas'); cv.width = cv.height = S;
      const x = cv.getContext('2d'), k = Math.min(S / im.width, S / im.height), w = im.width * k, hgt = im.height * k;
      x.fillStyle = '#fff'; x.fillRect(0, 0, S, S); x.drawImage(im, (S - w) / 2, (S - hgt) / 2, w, hgt);
      const d = x.getImageData(0, 0, S, S), p = d.data;
      let m = new Float32Array(S * S);
      for (let j = 0; j < S * S; j++) m[j] = (0.3 * p[j * 4] + 0.59 * p[j * 4 + 1] + 0.11 * p[j * 4 + 2]) < th ? 1 : 0;
      // grow (max filter) then blur (box filter, twice), both separable
      const pass = (src, r, fn) => {
        const a = new Float32Array(S * S), b = new Float32Array(S * S);
        for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { let v = fn === 'max' ? 0 : 0, n = 0; for (let t = -r; t <= r; t++) { const q = xx + t; if (q < 0 || q >= S) continue; const u = src[y * S + q]; if (fn === 'max') v = Math.max(v, u); else { v += u; n++; } } a[y * S + xx] = fn === 'max' ? v : v / n; }
        for (let xx = 0; xx < S; xx++) for (let y = 0; y < S; y++) { let v = 0, n = 0; for (let t = -r; t <= r; t++) { const q = y + t; if (q < 0 || q >= S) continue; const u = a[q * S + xx]; if (fn === 'max') v = Math.max(v, u); else { v += u; n++; } } b[y * S + xx] = fn === 'max' ? v : v / n; }
        return b;
      };
      if (grow) m = pass(m, grow, 'max');
      if (blur) { m = pass(m, blur, 'avg'); m = pass(m, blur, 'avg'); }
      for (let j = 0; j < S * S; j++) { const o = j * 4, v = m[j]; p[o] = 255 - (255 - 46) * v; p[o + 1] = 241 - (241 - 30) * v; p[o + 2] = 194 - (194 - 62) * v; p[o + 3] = 255; }
      x.putImageData(d, 0, 0);
      res(cv.toDataURL('image/jpeg', 0.9));
    };
    im.onerror = () => res('');
    im.src = it.image || '';
  });
}

/* ----- U4 skin: THE OWL ----- an owl with binoculars on a fence. "Can you see a crow?" */
/* Gemini owl (8 Dec 2026): look = binoculars up, side, no = shaking head, happy */
const OWL_ART = { look: 'pics/owl/look.webp', side: 'pics/owl/side.webp', no: 'pics/owl/no.webp', happy: 'pics/owl/happy.webp', farm: 'pics/owl/farm.webp' };
/* Words the owl can't "see a …" (actions, numbers, mass nouns, plurals): left out of its pool. */
const OWL_NOT = new Set(['water', 'milk', 'corn', 'hop', 'dance', 'buzz', 'pull', 'push', 'run', 'walk', 'take a step', 'turn around', 'make a line', 'sit down', 'touch the floor', 'stand up tall', 'one', 'two', 'three', 'four', 'five', 'rain', 'sky', 'stop', 'green', 'blocks', 'mice', 'cats', 'owl']);
const owlArticle = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
/** "black crow" from the Yes, I Can! clue, otherwise just the word */
const owlName = it => { const cl = norm(it.clue || '').toLowerCase(), w = norm(it.word).toLowerCase(); return cl && cl.split(' ').length <= 3 && cl.endsWith(w) ? cl : norm(it.word); };
/* The colour the owl gives as a clue ("I can see something… black!"), by word, as the U4 Gemini pictures show it
   (checked by eye, 8 Dec 2026). Only used for pictures from the U4 sets. The pigeon was grey while the chant says
   "brown pigeon"; a brown pigeon from Gemini replaced it in all four U4 sets on 9 Dec 2026 (grammar games Batch 2). */
const OWL_COLOUR = { horse: 'brown', cow: 'black and white', pig: 'pink', sheep: 'white', goat: 'white', duck: 'yellow', chicken: 'brown', chick: 'yellow',
  donkey: 'grey', dog: 'brown', cat: 'orange', rabbit: 'white', mouse: 'grey', pony: 'brown', crow: 'black', pigeon: 'brown', swallow: 'blue', ostrich: 'brown',
  frog: 'green', bird: 'blue', bee: 'yellow', spider: 'black', ant: 'brown', ladybug: 'red', dragonfly: 'blue', caterpillar: 'green', grasshopper: 'green',
  beetle: 'black', fly: 'brown', barn: 'red', beehive: 'yellow', carrot: 'orange', egg: 'white', hill: 'green', book: 'green', sun: 'yellow', fish: 'orange', ball: 'red' };
/* Chant mode: the wrong colour the owl sometimes asks about */
const OWL_TRICK = { crow: 'pink', frog: 'blue', pigeon: 'yellow', fly: 'green', beetle: 'red', goat: 'purple' };
const OWL_BLUR = [0.1, 0.07, 0.045, 0.026, 0.012];   // blur as a share of the view's width
/** The picture with the white around it made see-through (so the owl sits on the fence, not in a white box).
    size = the longer side in pixels (default 400). */
function sgCutout(src, size) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const S = size || 400, cv = document.createElement('canvas'), k = Math.min(S / im.width, S / im.height);
      cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      const W = cv.width, H = cv.height, x = cv.getContext('2d'); x.drawImage(im, 0, 0, W, H);
      const d = x.getImageData(0, 0, W, H), p = d.data, bg = new Uint8Array(W * H), q = [];
      const white = j => Math.min(p[j * 4], p[j * 4 + 1], p[j * 4 + 2]) > 232;
      const seed = j => { if (!bg[j] && white(j)) { bg[j] = 1; q.push(j); } };
      for (let i = 0; i < W; i++) { seed(i); seed((H - 1) * W + i); }
      for (let i = 0; i < H; i++) { seed(i * W); seed(i * W + W - 1); }
      while (q.length) { const j = q.pop(), r = (j / W) | 0, cc = j % W; if (r > 0) seed(j - W); if (r < H - 1) seed(j + W); if (cc > 0) seed(j - 1); if (cc < W - 1) seed(j + 1); }
      for (let j = 0; j < W * H; j++) if (bg[j]) p[j * 4 + 3] = 0;
      x.putImageData(d, 0, 0); res(cv.toDataURL('image/png'));
    };
    im.onerror = () => res(src); im.src = src;
  });
}
/** The ✓ / ✗ sign that shows on a picture after Mark's tap (drawn, not an emoji). */
const SG_SIGN = {
  yes: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#1f9a4b" stroke="#fff" stroke-width="7"/><path d="M28 52 L44 68 L74 34" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  no: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#d8343f" stroke="#fff" stroke-width="7"/><path d="M33 33 L67 67 M67 33 L33 67" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/></svg>'
};
function sgSign(el, yes) {
  const old = el.querySelector('.sg-sign'); if (old) old.remove();
  const s = h('i', { class: 'sg-sign ' + (yes ? 'yes' : 'no') }); s.innerHTML = yes ? SG_SIGN.yes : SG_SIGN.no;
  el.append(s); return s;
}

const SG_SKINS = {
  silhouette: {
    id: 'secret', name: 'Secret guess', icon: '🎭', gsFrom: 8, who: 'gorillas', teams: '2',
    blurb: 'Two children are behind the curtain. Look at the shadow! "What are you doing? Are you riding in a boat?" – "No, we aren\'t!" / "Yes, we are!"',
    options: [{ key: 'shadow', label: 'Shadow', choices: [['easy', 'Easy (outlines)'], ['normal', 'Normal'], ['hard', 'Hard (blurry)']], def: 'hard' }],
    intro: 'Who is behind the curtain? Look at the shadow!',
    ask: 'What are you doing? Are you …?',
    model: ['gorillas', 'What are you doing?'],
    pool(c) {
      let items = c.items.filter(it => it.image && sgIsAction(it));
      if (items.length < 3) { const s = (APP.sets || []).find(s => /Yes, We Are/i.test(s.title || '')); if (s) items = validItems(s).filter(it => it.image); }
      return items;
    },
    build(K, st) {
      K.scene.classList.add('sg-scene');
      st.shadow = h('img', { class: 'sg-shadow', alt: '' });
      st.real = h('div', { class: 'sg-real' });
      st.stage = K.at(h('div', { class: 'sg-screen' }, h('div', { class: 'sg-light' }, st.real, st.shadow), h('div', { class: 'sg-cur l' }), h('div', { class: 'sg-cur r' }), h('div', { class: 'sg-pelmet' })), 30, 3, 40, 60);
      K.scene.append(st.stage);
    },
    async prepare(st, c) { st.real.innerHTML = ''; st.real.append(pic(st.secret)); st.shadow.src = ''; st.shadow.src = await sgShadow(st.secret, c.g.shadow); },
    no: () => ['No, we aren\'t. We are not!'],
    noClass: () => ['No, we aren\'t. We are not!'],   // what the other team says
    noAfter: () => ['No, we aren\'t. We are not!'],   // what the voice says after them
    noModel: () => ['No, we aren\'t. We are not!'],   // the Listen button while they answer
    yes: it => 'Yes, we are! We are ' + sgPhrase(it) + '!'
  },
  owl: {
    id: 'owl', name: 'The owl', icon: '🦉', gsFrom: 4, who: 'owl', teams: 'off', pics: '4',
    blurb: 'The owl\'s binoculars are blurry. "What can you see? Can you see a crow?" – "No, I can\'t. No, I cannot." – "Look again…" – "Yes, I can!" Or a guessing game: "Can you see a frog?"',
    options: [
      { key: 'mode', label: 'Game', choices: [['chant', 'Chant (the class answers)'], ['guess', 'Guessing game (the class asks)']], def: 'chant' },
      { key: 'tricks', label: 'Silly colours (chant)', choices: [['on', 'On'], ['off', 'Off']], def: 'on' }
    ],
    intro: 'What can the owl see?',
    ask: 'Can you see a …?',
    model: ['model', 'Can you see a crow?'],
    pool(c) {
      let items = c.items.filter(it => it.image && !OWL_NOT.has(norm(it.word).toLowerCase()) && norm(it.word).split(' ').length <= 3);
      if (items.length < 3) { const s = (APP.sets || []).find(s => /Yes, I Can/i.test(s.title || '')); if (s) items = validItems(s).filter(it => it.image); }
      return items;
    },
    build(K, st) {
      K.scene.classList.add('sg-scene', 'ow-scene');
      K.scene.style.backgroundImage = 'url(' + OWL_ART.farm + ')';
      st.owlImg = h('img', { class: 'ow-img', alt: '', src: OWL_ART.look });
      st.view = h('div', { class: 'ow-view' }, st.real = h('div', { class: 'ow-real' }));
      st.owl = h('div', { class: 'ow-owl g' }, st.owlImg);
      st.stage = K.at(h('div', { class: 'ow-stage' }, st.owl, st.view), 0, 0, 100, 62);
      st.label = h('b', { class: 'ow-label' });
      K.scene.append(st.stage, st.label);
      st.owlPose = k => { st.owlImg.src = OWL_ART[k]; };
      Object.values(OWL_ART).forEach(u => { new Image().src = u; });
    },
    async prepare(st) {
      st.real.innerHTML = ''; st.real.append(pic(st.secret)); st.owlPose('look');
      st.blur = 0; owlBlur(st, false);
      st.stage.classList.add('peek');
    },
    async clue(st, say) {
      const col = owlColour(st.secret);
      await say('owl', 'I can see something…');
      if (col) { await ckSleep(250); await say('owl', col[0].toUpperCase() + col.slice(1) + '!'); }
    },
    onNo(st) {
      st.owlPose('no'); clearTimeout(st.poseT); st.poseT = setTimeout(() => st && !st.done && st.owlPose && st.owlPose('look'), 2200);
      if (st.blur < OWL_BLUR.length - 1) { st.blur++; owlBlur(st, true); }
    },
    onYes(st) { clearTimeout(st.poseT); st.owlPose('happy'); st.blur = -1; owlBlur(st, true); },
    no: () => [Math.random() < 0.5 ? 'No, I can\'t.' : 'No, I cannot!', 'Look again!'],
    noClass: () => ['No, I can\'t.', 'No, I cannot.'],
    noAfter: () => ['Look again!'],
    noModel: () => ['No, I can\'t.', 'No, I cannot!'],
    yes: it => 'Yes, I can! I can see ' + owlArticle(owlName(it)) + '!'
  }
};
/** The owl's binocular view: blur step st.blur (−1 = sharp). */
function owlBlur(st, anim) {
  const el = st.real; if (!el) return;   // blur the whole box, so the blur is not cut off at the picture's edge
  const w = st.view.clientWidth || 300, px = st.blur < 0 ? 0 : OWL_BLUR[Math.min(st.blur, OWL_BLUR.length - 1)] * w;
  el.style.transition = anim ? 'filter 1.4s ease-out, transform 1.4s ease-out' : 'none';
  el.style.filter = px ? 'blur(' + px.toFixed(1) + 'px)' : 'none';
  el.style.transform = px ? 'scale(1.1)' : 'none';
}
/** The spoken colour clue for a picture from a U4 set (null = none). */
let OWL_U4_IDS = null;
function owlColour(it) {
  if (!OWL_U4_IDS) { OWL_U4_IDS = new Set(); (APP.sets || []).forEach(s => { if (gsUnitOf(s) === 4) validItems(s).forEach(i => OWL_U4_IDS.add(i.id)); }); }
  if (!OWL_U4_IDS.has(it.id)) return null;
  const w = norm(it.word).toLowerCase();
  return Object.prototype.hasOwnProperty.call(OWL_COLOUR, w) ? OWL_COLOUR[w] : null;
}

function makeSecretGuess(SK) {
  let c = null, K = null, st = null;
  const say = (who, text) => ChunkVoice.say(who, text);
  const alive = gen => st && gen === st.gen;
  const isChant = () => SK.id === 'owl' && c.g.mode === 'chant' && st.chantItems && st.chantItems.length > 0;
  function build() {
    K.scene.innerHTML = ''; K.ctl = null; K.ban = null;
    SK.build(K, st);
    st.row = h('div', { class: 'sg-row' }); K.scene.append(st.row);
    K.scene.classList.toggle('ow-chant', isChant());
    if (isChant()) st.stage.style.height = '84%';
    ckHandOver(K);
  }
  /** Who answers: the next team after the one asking, or everyone. */
  function answerer() {
    if (!K.T) return { i: -1, html: 'Everyone: ' };
    const i = ((K.T.turn < 0 ? 0 : K.T.turn) + 1) % K.T.n;
    return { i, html: K.whoAt(i) };
  }
  async function sayAll(lines, gen) { for (const l of lines) { await say(SK.who, l); if (!alive(gen)) return false; } return true; }

  /* ---------- the guessing game ---------- */
  async function round() {
    const gen = ++st.gen;
    if (isChant()) return chantRound(gen);
    if (st.r >= st.rounds) return end();
    st.r++; c.progress(st.r, st.rounds);
    const all = SK.pool(c), n = Math.min(+c.g.pics || 5, all.length);
    st.cards = shuffle(all.slice()).slice(0, n);
    st.secret = st.cards[Math.floor(Math.random() * n)];
    st.tries = 0; st.done = false; st.busy = false;
    st.stage.classList.remove('open', 'wiggle');
    await SK.prepare(st, c);
    if (!alive(gen)) return;
    st.row.innerHTML = '';
    st.cards.forEach(it => { const b = h('button', { class: 'sg-card', onclick: () => ask(it, b) }, pic(it)); st.row.append(b); });
    turnBanner();
    ckCtl(K, { skip: () => reveal(false), mid: [gsBtn('Model question', 'sg-model', () => say(SK.model[0], SK.model[1]))] });
    if (SK.clue) { st.busy = true; await SK.clue(st, say); if (alive(gen)) st.busy = false; }
  }
  function turnBanner() {
    if (K.T && K.T.turn < 0) K.T.setTurn(0);
    K.banner((K.T ? K.whoAt(K.team()) : '') + SK.ask);
  }
  async function ask(it, b) {
    if (st.done || st.busy || b.classList.contains('out')) return;
    st.tries++;
    const right = it === st.secret, gen = st.gen;
    if (c.g.answers !== 'voice') {
      // the other team says the answer first (✓ / ✗ on the picture), then the voice
      st.busy = true;
      sgSign(b, right); c.sfx(right ? 'select' : 'pass');
      const lines = right ? [SK.yes(it)] : SK.noClass(), who = answerer();
      K.banner(who.html + lines.map(l => '“' + l + '”').join(' '));
      const ok = await new Promise(res => ckCtl(K, { ok: () => res(true), skip: () => res(false), mid: [gsBtn('Listen', 'hint', () => sayAll(right ? lines : SK.noModel(), gen))] }));
      if (!alive(gen)) return;
      st.busy = false;
      if (ok) { c.sfx('correct'); if (who.i >= 0) K.pointTo(who.i, 1); }
      if (right) return reveal(true);
      b.classList.add('out'); c.record(it, false);
      st.stage.classList.remove('wiggle'); void st.stage.offsetWidth; st.stage.classList.add('wiggle'); if (SK.onNo) SK.onNo(st);
      st.busy = true;
      const done = await sayAll(SK.noAfter(), gen);
      if (!done) return;
      st.busy = false;
      K.next(); turnBanner();
      ckCtl(K, { skip: () => reveal(false), mid: [gsBtn('Model question', 'sg-model', () => say(SK.model[0], SK.model[1]))] });
      return;
    }
    if (right) return reveal(true);
    b.classList.add('out'); c.record(it, false); c.sfx('pass');
    st.stage.classList.remove('wiggle'); void st.stage.offsetWidth; st.stage.classList.add('wiggle'); if (SK.onNo) SK.onNo(st);
    const lines = SK.no();
    K.banner(lines.map(l => '“' + l + '”').join(' '));
    if (!await sayAll(lines, gen)) return;
    K.next(); turnBanner();
  }
  async function reveal(won) {
    if (st.done) return; st.done = true;
    const gen = st.gen, line = SK.yes(st.secret);
    st.stage.classList.add('open'); if (SK.onYes) SK.onYes(st);
    st.row.querySelectorAll('.sg-card').forEach((b, i) => b.classList.add(st.cards[i] === st.secret ? 'win' : 'out'));
    c.sfx(won ? 'win' : 'open'); c.record(st.secret, won && st.tries <= 1);
    if (won) K.point(Math.max(1, 4 - st.tries));
    K.banner('“' + line + '”');
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    await say(SK.who, line);
    if (!alive(gen)) return;
    if (won) K.next();
    ckCtl(K, { okLabel: st.r >= st.rounds ? '✓ Finish' : '▶ Next', ok: () => round() });
  }
  function end() {
    st.row.innerHTML = '';
    K.banner(SK.gsFrom >= 8 ? 'May we play again?' : 'Again, please!');
    ckCtl(K, { okLabel: '✓ Finish', ok: () => c.finish(), mid: [gsBtn('↺ Again', 'sg-again', () => { st.r = 0; round(); })] });
  }

  /* ---------- the owl's chant (GrapeSEED "Yes, I Can!") ---------- */
  /** The class says a line; Mark taps ✓ (a point for the team whose turn it is). Resolves true / false (skipped). */
  function classLine(gen, text, model) {
    const who = K.T ? K.whoAt(K.team()) : 'Everyone: ';
    K.banner(who + '“' + text + '”');
    return new Promise(res => ckCtl(K, {
      ok: () => { if (!alive(gen)) return; c.sfx('correct'); if (K.T) K.point(1); res(true); },
      skip: () => res(false),
      again: () => c.sfx('back'),
      mid: [gsBtn('Listen', 'hint', () => sayAll(model, gen))]
    }));
  }
  async function chantRound(gen) {
    if (st.r >= st.rounds) return end();
    st.r++; c.progress(st.r, st.rounds);
    if (K.T) K.T.setTurn(K.T.turn < 0 ? 0 : (K.T.turn + 1) % K.T.n);
    const it = st.chantItems[(st.r - 1) % st.chantItems.length];
    const word = norm(it.word).toLowerCase(), name = owlName(it).toLowerCase();
    const trick = c.g.tricks !== 'off' && st.r > 1 && !st.lastTrick && OWL_TRICK[word] && Math.random() < 0.4;
    st.lastTrick = trick;
    st.secret = it; st.done = false;
    st.label.textContent = ''; st.label.classList.remove('on');
    st.stage.classList.remove('open', 'wiggle');
    st.real.innerHTML = ''; st.real.append(pic(it));
    st.blur = 0; owlBlur(st, false);
    st.stage.classList.add('peek');
    st.owlPose('side');
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    const q1 = 'What can you see? Can you see ' + owlArticle(word) + '?';
    K.banner('“' + q1 + '”');
    c.sfx('magic');
    await say('owl', q1); if (!alive(gen)) return;
    await classLine(gen, 'No, I can\'t. No, I cannot.', ['No, I can\'t.', 'No, I cannot!']); if (!alive(gen)) return;
    // Look again: the view comes into focus while the owl asks about the colour
    st.owlPose('look');
    const ask2 = trick ? OWL_TRICK[word] + ' ' + word : name;
    const q2 = 'Look again. Now can you see ' + owlArticle(ask2) + '?';
    K.banner('“' + q2 + '”'); if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    setTimeout(() => { if (alive(gen)) { st.blur = -1; owlBlur(st, true); c.sfx('swish'); } }, 500);
    await say('owl', q2); if (!alive(gen)) return;
    if (trick) {
      await classLine(gen, 'No, I can\'t. No, I cannot.', ['No, I can\'t.', 'No, I cannot!']); if (!alive(gen)) return;
      st.owlPose('no'); st.stage.classList.remove('wiggle'); void st.stage.offsetWidth; st.stage.classList.add('wiggle');
      await ckSleep(700); if (!alive(gen)) return;
      st.owlPose('look');
      const q3 = 'Look again. Now can you see ' + owlArticle(name) + '?';
      K.banner('“' + q3 + '”'); if (K.ctl) { K.ctl.remove(); K.ctl = null; }
      await say('owl', q3); if (!alive(gen)) return;
    }
    const ok = await classLine(gen, 'Yes, I can. Yes, I can.', ['Yes, I can! Yes, I can!']); if (!alive(gen)) return;
    st.done = true;
    st.owlPose('happy'); st.stage.classList.add('open');
    st.label.textContent = owlArticle(name); st.label.classList.add('on');
    c.sfx(ok ? 'win' : 'open'); c.record(it, ok);
    K.banner('“Yes, I can. Yes, I can.”');
    ckCtl(K, { okLabel: st.r >= st.rounds ? '✓ Finish' : '▶ Next', ok: () => round() });
  }

  return {
    id: SK.id, name: SK.name, icon: SK.icon, minItems: 1, noTimer: true, noScore: true, gsFrom: SK.gsFrom,
    blurb: SK.blurb, usable: () => true,
    options: [
      ...(SK.id === 'owl' ? SK.options : []),
      { key: 'pics', label: 'Pictures (guessing)', choices: [['4', '4'], ['5', '5'], ['6', '6']], def: SK.pics || (SK.gsFrom >= 8 ? '5' : '4') },
      ...(SK.id === 'owl' ? [] : SK.options),
      { key: 'rounds', label: 'Rounds', choices: [['4', '4'], ['6', '6'], ['8', '8']], def: '6' },
      { key: 'teams', label: 'Teams take turns', choices: [['off', 'Off (whole class)'], ['2', '2 teams'], ['3', '3 teams']], def: SK.teams || '2' },
      { key: 'answers', label: 'Answers (guessing)', choices: [['class', 'The other team says it first'], ['voice', 'Only the voice']], def: 'class' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); st = { gen: 0, r: 0, rounds: +c.g.rounds || 6 };
      if (SK.id === 'owl' && c.g.mode === 'chant') {
        // the chant's animals ("black crow" …): from this set if it has them, else the Yes, I Can! chant set
        const hasCol = it => it.image && norm(it.clue || '').split(' ').length === 2 && OWL_TRICK[norm(it.word).toLowerCase()];
        let items = c.pool.filter(hasCol);
        if (items.length < 3) { const s = (APP.sets || []).find(s => /Yes, I Can/i.test(s.title || '')); if (s) items = validItems(s).filter(hasCol); }
        st.chantItems = items;
        st.rounds = Math.min(st.rounds, items.length || st.rounds);
      }
      build();
    },
    start() {
      K.banner(isChant() ? 'Look through the binoculars!' : SK.intro);
      ckCtl(K, { okLabel: '▶ Start', ok: () => { ChunkVoice.preload(SK.who === 'owl' ? ['u4-owl', 'u4-model'] : ['u8-gorillas']); round(); } });
    },
    destroy() { ChunkVoice.stop(); if (st) { st.gen = -1; clearTimeout(st.poseT); } c = K = st = null; }
  };
}
Games.register(makeSecretGuess(SG_SKINS.silhouette));
Games.register(makeSecretGuess(SG_SKINS.owl));
