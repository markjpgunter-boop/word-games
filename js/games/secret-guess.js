'use strict';
/* ===== SECRET GUESS (8 Dec 2026): one engine, two looks =====
   U8 "The silhouette" (id 'secret', "Yes, We Are!" chant) and U4 "The owl" (id 'owl', "Yes, I Can!" chant).
   Engine (from the Unit 4/8 brief): pictures in a row, the iPad secretly picks one (not even Mark knows),
   the class asks the unit's question about one picture, Mark taps it, the character answers;
   a wrong picture greys out, the right one gets a big reveal and a full-sentence answer. */
/* ----- U8 skin: THE SILHOUETTE -----
   Two children are behind a lit curtain; the class only sees their shadow. The iPad secretly
   picks one of the pictures (not even Mark knows). The class asks "What are you doing?
   Are you riding in a boat?" — Mark taps that picture — and the shadow answers:
   "No, we aren't. We are not!" (the picture greys out) or "Yes, we are! We are riding in a boat!"
   (the curtains open). Teams take turns asking. Shadows are made in code from the set's pictures.
   Engine idea from the Unit 4/8 brief ("Secret guess"); the Unit 4 owl skin can reuse it later. */
Object.assign(CK_VOICE_FILES, {
  'gorillas|No, we aren\'t. We are not!': 'u8-sg-no-we-arent', 'gorillas|What are you doing?': 'u8-sg-what-doing',
  'owl|No, I can\'t.': 'u4-owl-no-i-cant', 'owl|No, I cannot!': 'u4-owl-no-i-cannot', 'owl|Look again!': 'u4-owl-look-again',
  'owl|Yes, I can! Yes, I can!': 'u4-owl-yes-i-can', 'model|Can you see a crow?': 'u4-model-can-you-see'
});
['black crow', 'green frog', 'brown pigeon', 'brown fly', 'black beetle', 'white goat'].forEach(k => { CK_VOICE_FILES['owl|Yes, I can! I can see a ' + k + '!'] = 'u4-owl-see-' + k.replace(' ', '-'); });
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
const OWL_LOOK = '<svg viewBox="0 0 100 50" aria-hidden="true"><g stroke="#1b2a4e" stroke-width="4"><rect x="6" y="10" width="36" height="34" rx="14" fill="#3a3f55"/><rect x="58" y="10" width="36" height="34" rx="14" fill="#3a3f55"/><rect x="40" y="18" width="20" height="12" rx="4" fill="#3a3f55"/></g><circle cx="24" cy="27" r="10" fill="#9fd8ff"/><circle cx="76" cy="27" r="10" fill="#9fd8ff"/><circle cx="20" cy="23" r="3" fill="#fff"/><circle cx="72" cy="23" r="3" fill="#fff"/></svg>';
/* Words the owl can't "see a …" (actions, numbers, mass nouns, plurals): left out of its pool. */
const OWL_NOT = new Set(['water', 'milk', 'corn', 'hop', 'dance', 'buzz', 'pull', 'push', 'run', 'walk', 'take a step', 'turn around', 'make a line', 'sit down', 'touch the floor', 'stand up tall', 'one', 'two', 'three', 'four', 'five', 'rain', 'sky', 'stop', 'green', 'blocks', 'mice', 'cats', 'owl']);
const owlArticle = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
/** "black crow" from the Yes, I Can! clue, otherwise just the word */
const owlName = it => { const cl = norm(it.clue || '').toLowerCase(), w = norm(it.word).toLowerCase(); return cl && cl.split(' ').length <= 3 && cl.endsWith(w) ? cl : norm(it.word); };
/** The picture with the white around it made see-through (so the owl sits on the fence, not in a white box). */
function sgCutout(src) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const S = 400, cv = document.createElement('canvas'), k = Math.min(S / im.width, S / im.height);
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
function owlPic() {
  for (const s of (APP.sets || [])) { if (!/^U4 /.test(s.title || '')) continue; const it = validItems(s).find(i => norm(i.word).toLowerCase() === 'owl' && i.image); if (it) return it; }
  return null;
}

const SG_SKINS = {
  silhouette: {
    id: 'secret', name: 'Secret guess', icon: '🎭', gsFrom: 8, who: 'gorillas',
    blurb: 'Two children are behind the curtain. Look at the shadow! "What are you doing? Are you riding in a boat?" – "No, we aren\'t!" / "Yes, we are!"',
    options: [{ key: 'shadow', label: 'Shadow', choices: [['easy', 'Easy (outlines)'], ['normal', 'Normal'], ['hard', 'Hard (blurry)']], def: 'normal' }],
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
    yes: it => 'Yes, we are! We are ' + sgPhrase(it) + '!'
  },
  owl: {
    id: 'owl', name: 'The owl', icon: '🦉', gsFrom: 4, who: 'owl',
    blurb: 'The owl is looking through its binoculars. What can it see? "Can you see a crow?" – "No, I can\'t." / "Yes, I can!"',
    options: [],
    intro: 'The owl can see something. What is it?',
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
      K.scene.append(st.stage);
      st.owlPose = k => { st.owlImg.src = OWL_ART[k]; };
      return;
      const op = owlPic();
      st.view = h('div', { class: 'ow-view' }, h('div', { class: 'ow-lens l' }), h('div', { class: 'ow-lens r' }), st.real = h('div', { class: 'ow-real' }));
      const bino = h('div', { class: 'ow-bino' }); bino.innerHTML = OWL_LOOK;
      const oi = h('img', { class: 'ow-img', alt: '' });
      if (op) sgCutout(op.image).then(u => { oi.src = u; });
      st.owl = h('div', { class: 'ow-owl' }, op ? oi : h('div', { class: 'ow-noowl' }, '?'), bino);
      st.stage = K.at(h('div', { class: 'ow-stage' }, h('div', { class: 'ow-fence' }), st.owl, st.view), 0, 0, 100, 62);
      K.scene.append(st.stage);
    },
    async prepare(st) { st.real.innerHTML = ''; st.real.append(pic(st.secret)); st.owlPose && st.owlPose('look'); },
    onNo(st) { if (st.owlPose) { st.owlPose('no'); clearTimeout(st.poseT); st.poseT = setTimeout(() => st && !st.done && st.owlPose && st.owlPose('look'), 2200); } },
    onYes(st) { if (st.owlPose) { clearTimeout(st.poseT); st.owlPose('happy'); } },
    no: () => [Math.random() < 0.5 ? 'No, I can\'t.' : 'No, I cannot!', 'Look again!'],
    yes: it => 'Yes, I can! I can see ' + owlArticle(owlName(it)) + '!'
  }
};

function makeSecretGuess(SK) {
  let c = null, K = null, st = null;
  function build() {
    K.scene.innerHTML = ''; K.ctl = null; K.ban = null;
    SK.build(K, st);
    st.row = h('div', { class: 'sg-row' }); K.scene.append(st.row);
    ckHandOver(K);
  }
  async function round() {
    const gen = ++st.gen;
    if (st.r >= st.rounds) return end();
    st.r++; c.progress(st.r, st.rounds);
    const all = SK.pool(c), n = Math.min(+c.g.pics || 5, all.length);
    st.cards = shuffle(all.slice()).slice(0, n);
    st.secret = st.cards[Math.floor(Math.random() * n)];
    st.tries = 0; st.done = false;
    st.stage.classList.remove('open', 'wiggle');
    await SK.prepare(st, c);
    if (!st || gen !== st.gen) return;
    st.row.innerHTML = '';
    st.cards.forEach(it => { const b = h('button', { class: 'sg-card', onclick: () => ask(it, b) }, pic(it)); st.row.append(b); });
    turnBanner();
    ckCtl(K, { skip: () => reveal(false), mid: [gsBtn('Model question', 'sg-model', () => ChunkVoice.say(SK.model[0], SK.model[1]))] });
  }
  function turnBanner() {
    if (K.T && K.T.turn < 0) K.T.setTurn(0);
    K.banner((K.T ? K.whoAt(K.team()) : '') + SK.ask);
  }
  async function ask(it, b) {
    if (st.done || b.classList.contains('out')) return;
    st.tries++;
    if (it === st.secret) return reveal(true);
    b.classList.add('out'); c.record(it, false); c.sfx('pass');
    st.stage.classList.remove('wiggle'); void st.stage.offsetWidth; st.stage.classList.add('wiggle'); if (SK.onNo) SK.onNo(st);
    const lines = SK.no(), gen = st.gen;
    K.banner(lines.map(l => '“' + l + '”').join(' '));
    for (const l of lines) { await ChunkVoice.say(SK.who, l); if (!st || st.done || gen !== st.gen) return; }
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
    await ChunkVoice.say(SK.who, line);
    if (!st || gen !== st.gen) return;
    if (won) K.next();
    ckCtl(K, { okLabel: st.r >= st.rounds ? '✓ Finish' : '▶ Next', ok: () => round() });
  }
  function end() {
    K.banner(SK.gsFrom >= 8 ? 'May we play again?' : 'Again, please!');
    ckCtl(K, { okLabel: '✓ Finish', ok: () => c.finish(), mid: [gsBtn('↺ Again', 'sg-again', () => { st.r = 0; round(); })] });
  }
  return {
    id: SK.id, name: SK.name, icon: SK.icon, minItems: 1, noTimer: true, noScore: true, gsFrom: SK.gsFrom,
    blurb: SK.blurb, usable: () => true,
    options: [
      { key: 'pics', label: 'Pictures', choices: [['4', '4'], ['5', '5'], ['6', '6']], def: SK.gsFrom >= 8 ? '5' : '4' },
      ...SK.options,
      { key: 'rounds', label: 'Rounds', choices: [['4', '4'], ['6', '6'], ['8', '8']], def: '6' },
      { key: 'teams', label: 'Teams take turns', choices: [['off', 'Off (whole class)'], ['2', '2 teams'], ['3', '3 teams']], def: '2' }
    ],
    init(ctx) { c = ctx; K = gKit(c); st = { gen: 0, r: 0, rounds: +c.g.rounds || 6 }; build(); },
    start() { K.banner(SK.intro); ckCtl(K, { okLabel: '▶ Start', ok: () => { ChunkVoice.preload(SK.who === 'owl' ? 'u4-owl' : 'u8-gorillas'); round(); } }); },
    destroy() { ChunkVoice.stop(); if (st) st.gen = -1; c = K = st = null; }
  };
}
Games.register(makeSecretGuess(SG_SKINS.silhouette));
Games.register(makeSecretGuess(SG_SKINS.owl));
