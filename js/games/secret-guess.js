'use strict';
/* ===== SECRET GUESS: THE SILHOUETTE (Unit 8, "Yes, We Are!" chant) — 8 Dec 2026 =====
   Two children are behind a lit curtain; the class only sees their shadow. The iPad secretly
   picks one of the pictures (not even Mark knows). The class asks "What are you doing?
   Are you riding in a boat?" — Mark taps that picture — and the shadow answers:
   "No, we aren't. We are not!" (the picture greys out) or "Yes, we are! We are riding in a boat!"
   (the curtains open). Teams take turns asking. Shadows are made in code from the set's pictures.
   Engine idea from the Unit 4/8 brief ("Secret guess"); the Unit 4 owl skin can reuse it later. */
Object.assign(CK_VOICE_FILES, {
  'gorillas|No, we aren\'t. We are not!': 'u8-sg-no-we-arent', 'gorillas|What are you doing?': 'u8-sg-what-doing'
});
/* How each picture is said in the chant (the word in the set is shorter for some) */
const SG_PHRASE = { 'father on his tractor': 'watching Father on his tractor' };
const sgPhrase = it => { const w = norm(it.word); return SG_PHRASE[w.toLowerCase()] || w; };
const sgIsAction = it => /^[a-z]+ing\b/i.test(sgPhrase(it));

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

Games.register((() => {
  let c = null, K = null, st = null;
  function pool() {
    let items = c.items.filter(it => it.image && sgIsAction(it));
    if (items.length < 3) {   // not an action set: use the "Yes, We Are!" set
      const s = (APP.sets || []).find(s => /Yes, We Are/i.test(s.title || ''));
      if (s) items = validItems(s).filter(it => it.image);
    }
    return items;
  }
  function build() {
    K.scene.innerHTML = ''; K.ctl = null; K.ban = null;
    K.scene.classList.add('sg-scene');
    st.shadow = h('img', { class: 'sg-shadow', alt: '' });
    st.real = h('div', { class: 'sg-real' });
    st.curL = h('div', { class: 'sg-cur l' }); st.curR = h('div', { class: 'sg-cur r' });
    st.screen = K.at(h('div', { class: 'sg-screen' }, h('div', { class: 'sg-light' }, st.real, st.shadow), st.curL, st.curR, h('div', { class: 'sg-pelmet' })), 30, 3, 40, 60);
    K.scene.append(st.screen);
    st.row = h('div', { class: 'sg-row' }); K.scene.append(st.row);
    ckHandOver(K);
  }
  async function round() {
    const gen = ++st.gen;
    if (st.r >= st.rounds) return end();
    st.r++; c.progress(st.r, st.rounds);
    const all = pool(), n = Math.min(+c.g.pics || 5, all.length);
    st.cards = shuffle(all.slice()).slice(0, n);
    st.secret = st.cards[Math.floor(Math.random() * n)];
    st.tries = 0; st.done = false;
    st.screen.classList.remove('open', 'wiggle');
    st.real.innerHTML = ''; st.real.append(pic(st.secret));
    st.shadow.src = ''; st.shadow.src = await sgShadow(st.secret, c.g.shadow);
    if (gen !== st.gen) return;
    st.row.innerHTML = '';
    st.cards.forEach(it => {
      const b = h('button', { class: 'sg-card', onclick: () => ask(it, b) }, pic(it));
      st.row.append(b);
    });
    st.row.style.setProperty('--n', n);
    turnBanner();
    ckCtl(K, { skip: () => reveal(false), mid: [gsBtn('Model question', 'sg-model', () => ChunkVoice.say('gorillas', 'What are you doing?'))] });
  }
  function turnBanner() {
    if (K.T && K.T.turn < 0) K.T.setTurn(0);
    K.banner((K.T ? K.whoAt(K.team()) : '') + 'What are you doing? Are you …?');
  }
  async function ask(it, b) {
    if (st.done || b.classList.contains('out')) return;
    st.tries++;
    if (it === st.secret) return reveal(true);
    b.classList.add('out'); c.record(it, false); c.sfx('pass');
    st.screen.classList.remove('wiggle'); void st.screen.offsetWidth; st.screen.classList.add('wiggle');
    K.banner('“No, we aren’t. We are not!”');
    await ChunkVoice.say('gorillas', 'No, we aren\'t. We are not!');
    if (!st || st.done) return;
    K.next(); turnBanner();
  }
  async function reveal(won) {
    if (st.done) return; st.done = true;
    const gen = st.gen;
    st.screen.classList.add('open');
    st.row.querySelectorAll('.sg-card').forEach((b, i) => { if (st.cards[i] === st.secret) b.classList.add('win'); else b.classList.add('out'); });
    const line = 'We are ' + sgPhrase(st.secret) + '!';
    c.sfx(won ? 'win' : 'open'); c.record(st.secret, won && st.tries <= 1);
    if (won) K.point(Math.max(1, 4 - st.tries));
    K.banner('“Yes, we are! ' + line + '”');
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    await ChunkVoice.say('gorillas', 'Yes, we are! ' + line);
    if (!st || gen !== st.gen) return;
    if (won) K.next();
    ckCtl(K, { okLabel: st.r >= st.rounds ? '✓ Finish' : '▶ Next', ok: () => round() });
  }
  function end() {
    K.banner('May we play again?');
    ckCtl(K, { okLabel: '✓ Finish', ok: () => c.finish(), mid: [gsBtn('↺ Again', 'sg-again', () => { st.r = 0; round(); })] });
  }
  return {
    id: 'secret', name: 'Secret guess', icon: '🎭', minItems: 1, noTimer: true, noScore: true, gsFrom: 8,
    blurb: 'Two children are behind the curtain. Look at the shadow! "What are you doing? Are you riding in a boat?" – "No, we aren\'t!" / "Yes, we are!"',
    usable: () => true,
    options: [
      { key: 'pics', label: 'Pictures', choices: [['4', '4'], ['5', '5'], ['6', '6']], def: '5' },
      { key: 'shadow', label: 'Shadow', choices: [['easy', 'Easy (outlines)'], ['normal', 'Normal'], ['hard', 'Hard (blurry)']], def: 'normal' },
      { key: 'rounds', label: 'Rounds', choices: [['4', '4'], ['6', '6'], ['8', '8']], def: '6' },
      { key: 'teams', label: 'Teams take turns', choices: [['off', 'Off (whole class)'], ['2', '2 teams'], ['3', '3 teams']], def: '2' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c);
      st = { gen: 0, r: 0, rounds: +c.g.rounds || 6 };
      build();
    },
    start() {
      K.banner('Who is behind the curtain? Look at the shadow!');
      ckCtl(K, { okLabel: '▶ Start', ok: () => round() });
    },
    destroy() { ChunkVoice.stop(); if (st) st.gen = -1; c = K = st = null; }
  };
})());
