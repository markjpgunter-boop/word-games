'use strict';
/* ===== COLOUR THE CLASSROOM (Unit 3): "What color is the door?" "The door is red." =====
   Three games (option Game; grammar games Batch 2, 9 Dec 2026):
   - Guess the colour (default): picture B, the key, hides behind a curtain. The voice asks "What color is the door?";
     a team asks "Is the door red?" and Mark taps that pot. Wrong: ✗, "No, it isn't. No, it's not!" (the U3 chant
     "Yes, It Is!") and the next team tries. Right: ✓, "Yes, it is! Yes, it is!", the door paints on picture A, its
     part of the curtain opens, and everyone says "The door is red." 3/2/1 points for a right guess on the 1st/2nd/later try.
   - Copy the colours (the first version): picture A starts black and white, picture B shows the colours.
     The class asks and answers; Mark taps the colour they say and it fills in on A.
   - Our colours: no key. The voice asks "What color is the door?"; the class votes (between two colours, or any)
     and whatever they choose stays, silly or not (a pink floor).
   Bigger pictures than the first version (which used only the top half of the screen). */
const PAINT = [['red', '#e8384f'], ['blue', '#2f6fe4'], ['yellow', '#ffd23a'], ['green', '#2fb34f'], ['pink', '#ff8fc8'], ['purple', '#9457d6'], ['brown', '#9a6234'], ['orange', '#ff8c1a']];
const CL_NO = 'No, it isn\'t. No, it\'s not!', CL_YES = 'Yes, it is! Yes, it is!';   // recorded (narrator), U3 "Yes, It Is!" chant
Games.register((() => {
  let c, K, st;
  const SC = () => COLOUR_SCENES[st.scene];
  const mode = () => c.g.mode || 'guess';
  const alive = gen => st && st.gen === gen;
  function loadImg(src) { return new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; }); }
  /** Draw a picture: every object in its colour (or white), then the black lines on top. */
  function draw(cv, cols) {
    const ctx = cv.getContext('2d'), W = st.w, H = st.h, img = ctx.createImageData(W, H), d = img.data, ids = st.ids, fx = st.fixed;
    const rgb = {}; Object.entries(cols).forEach(([k, v]) => { if (v) rgb[k] = hexRgb(v); });
    for (let i = 0, p = 0; i < ids.length; i++, p += 4) {
      const id = ids[i], col = rgb[id] || fx[id];
      if (col) { d[p] = col[0]; d[p + 1] = col[1]; d[p + 2] = col[2]; } else { d[p] = d[p + 1] = d[p + 2] = 255; }
      d[p + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(st.line, 0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  }
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  /** A canvas the size of the picture with one thing filled in one colour. */
  function mask(id, rgb) {
    const m = h('canvas'); m.width = st.w; m.height = st.h;
    const mx = m.getContext('2d'), img = mx.createImageData(st.w, st.h), d = img.data, ids = st.ids;
    for (let i = 0, p = 0; i < ids.length; i++, p += 4) if (ids[i] === id) { d[p] = rgb[0]; d[p + 1] = rgb[1]; d[p + 2] = rgb[2]; d[p + 3] = 255; }
    mx.putImageData(img, 0, 0); return m;
  }
  /** The thing to colour: a yellow glow over it on picture A, and only a yellow outline round it
      on picture B, so the children can still see its colour there. */
  function glow(id) {
    [st.glowA, st.glowB].forEach(cv => cv && cv.getContext('2d').clearRect(0, 0, st.w, st.h));
    if (!id) return;
    const ga = st.glowA.getContext('2d'); ga.globalAlpha = 0.6; ga.drawImage(mask(id, [255, 214, 0]), 0, 0); ga.globalAlpha = 1;
    if (!st.glowB) return;
    // picture B: a dark ring with a white ring inside it, round the outside of the thing (shows on any colour)
    const gb = st.glowB.getContext('2d'), ring = (m, r) => { for (let k = 0; k < 24; k++) { const t = k / 24 * Math.PI * 2; gb.drawImage(m, Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r)); } };
    const dark = mask(id, [20, 30, 60]), white = mask(id, [255, 255, 255]);
    ring(dark, 14); ring(white, 8);
    gb.globalCompositeOperation = 'destination-out'; gb.drawImage(white, 0, 0); gb.globalCompositeOperation = 'source-over';
  }
  /** The curtain over picture B (guess mode): red velvet folds with a big question mark. */
  function drawCurtain() {
    const cv = st.cvC, x = cv.getContext('2d'), W = st.w, H = st.h, fold = W / 14;
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      const g = x.createLinearGradient(i * fold, 0, (i + 1) * fold, 0);
      g.addColorStop(0, '#8e1424'); g.addColorStop(0.45, '#e0404f'); g.addColorStop(1, '#8e1424');
      x.fillStyle = g; x.fillRect(i * fold, 0, fold + 1, H);
    }
    const sh = x.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(0,0,0,.25)'); sh.addColorStop(0.18, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.2)');
    x.fillStyle = sh; x.fillRect(0, 0, W, H);
    x.fillStyle = '#f6c94a'; x.fillRect(0, 0, W, H * 0.07);   // gold rail
    x.font = '700 ' + Math.round(H * 0.42) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText('?', W / 2, H * 0.55);
  }
  /** Open the curtain over one thing, in three soft steps. */
  function uncover(id) {
    const x = st.cvC.getContext('2d'), m = mask(id, [0, 0, 0]);
    x.globalCompositeOperation = 'destination-out';
    [0, 140, 280].forEach((t, k) => setTimeout(() => { if (!st) return; x.globalAlpha = k < 2 ? 0.45 : 1; x.drawImage(m, 0, 0); x.globalAlpha = 1; }, t));
  }
  function name(id) { return SC().objects[id - 1][1]; }
  const ucf = t => t.charAt(0).toUpperCase() + t.slice(1);
  function question(id) { return 'What color is ' + name(id) + '?'; }
  function colourOf(id) { return mode() === 'our' ? st.chosen[id] : st.key[id]; }
  function answer(id) { return ucf(name(id)) + ' is ' + colourOf(id) + '.'; }
  /** New colours for picture B: as few repeats as possible, and nothing the same colour as what it sits on or hangs on. */
  const ON = { door: 'wall', window: 'wall', clock: 'wall', table: 'floor', chair: 'floor', bag: 'floor', ball: 'floor', box: 'floor', book: 'table', crayon: 'table' };
  function newKey() {
    const objs = SC().objects.map(o => o[0]), byName = {}, used = {};
    const order = ['wall', 'floor'].filter(n => objs.includes(n)).concat(shuffle(objs.filter(n => n !== 'wall' && n !== 'floor')));
    order.forEach(n => {
      const no = new Set([byName[ON[n]], n === 'floor' ? byName.wall : null]);
      const ok = shuffle(PAINT.map(p => p[0]).filter(x => !no.has(x)));
      ok.sort((x, y) => (used[x] || 0) - (used[y] || 0));
      byName[n] = ok[0]; used[ok[0]] = (used[ok[0]] || 0) + 1;
    });
    st.key = {}; objs.forEach((n, i) => { st.key[i + 1] = byName[n]; });
  }
  const hexOf = n => (PAINT.find(p => p[0] === n) || [, '#fff'])[1];
  function paintedCols() { const cols = {}; Object.keys(st.done).forEach(k => { cols[k] = hexOf(colourOf(+k)); }); return cols; }
  function begin() {
    st.gen++; st.busy = false;
    newKey(); st.done = {}; st.chosen = {};
    if (st.cvB) { const colsB = {}; Object.entries(st.key).forEach(([k, n]) => { colsB[k] = hexOf(n); }); draw(st.cvB, colsB); }
    draw(st.cvA, {});
    if (st.cvC) { drawCurtain(); st.cvC.classList.remove('open'); }
    if (st.conf) { st.conf.forEach(e => e.remove()); st.conf = null; }
    const all = SC().objects.map((o, i) => i + 1);
    st.order = all.slice(); if (c.g.order === 'random') shuffle(st.order);
    if (mode() === 'guess') {
      const want = c.g.things === 'all' ? all.length : +c.g.things || 6;
      // the wall and the floor are big and easy, so keep a few small things too
      if (want < all.length) { const pick = new Set(shuffle(all.slice()).slice(0, want)); st.order = st.order.filter(i => pick.has(i)); }
    }
    c.progress(0, st.order.length);
    select(st.order[0]);
  }
  function resetPots() {
    st.pots.forEach(b => { b.classList.remove('no', 'yes', 'pick', 'dim'); const s = b.querySelector('.sg-sign'); if (s) s.remove(); });
  }
  function select(id) {
    const gen = st.gen;
    st.cur = id; st.tries = 0; glow(id); resetPots();
    if (!id) return;
    const q = question(id), m = mode();
    if (m === 'copy') {
      K.banner('Ask: “' + q + '”');
      ckCtl(K, { skip: () => nextObj(id), mid: [gsBtn('Listen', 'hint', () => ChunkVoice.say('narrator', q)), gsBtn('New colours', 'hint', () => { begin(); c.sfx('open'); })] });
      return;
    }
    K.banner('“' + q + '”');
    if (m === 'our' && c.g.vote !== 'any') {   // two colours picked at random to vote between (often a silly one)
      const two = shuffle(PAINT.map(p => p[0])).slice(0, 2);
      st.pots.forEach(b => b.classList.toggle(two.includes(b.dataset.col) ? 'pick' : 'dim', true));
      st.two = two;
    } else st.two = null;
    ckCtl(K, { skip: () => nextObj(id), again: () => ChunkVoice.say('narrator', q) });
    ChunkVoice.say('narrator', q).then(() => {
      if (!alive(gen) || st.cur !== id) return;
      if (m === 'guess') guessBanner();
    });
  }
  function guessBanner() {
    K.banner(K.who() + '“Is ' + name(st.cur) + ' …?”');
  }
  function nextObj(from) {
    const left = st.order.filter(i => !st.done[i]);
    if (!left.length) return finished();
    const at = st.order.indexOf(from), after = st.order.slice(at + 1).concat(st.order.slice(0, at + 1)).filter(i => !st.done[i]);
    select(after[0]);
  }
  function fill(id) {
    st.done[id] = true;
    draw(st.cvA, paintedCols());
    st.cvA.classList.remove('splash'); void st.cvA.offsetWidth; st.cvA.classList.add('splash');
    c.progress(Object.keys(st.done).filter(k => st.order.includes(+k)).length, st.order.length);
  }
  function paint(col, pot) {
    const id = st.cur, gen = st.gen, m = mode(); if (!id || st.done[id] || st.busy) return;
    if (m === 'our') {
      if (st.two && !st.two.includes(col)) { K.shake(pot); return; }
      st.chosen[id] = col; c.sfx('correct'); pot.classList.add('yes');
      fill(id); glow(0); st.cur = 0;
      K.banner('Everyone: “' + answer(id) + '”');
      ckCtl(K, { okLabel: 'Next ▶', ok: () => nextObj(id) });
      return;
    }
    if (m === 'copy') {
      if (st.key[id] !== col) { K.shake(pot); c.sfx('back'); K.banner('Look again! ' + question(id)); return; }
      c.sfx('correct'); fill(id); glow(0); st.cur = 0;
      K.banner('“' + answer(id) + '”');
      if (K.ctl) { K.ctl.remove(); K.ctl = null; }
      c.later(() => { if (!st || st.cur || st.gen !== gen) return; nextObj(id); }, 1800);   // unless Mark has tapped something else
      return;
    }
    // guess the colour
    if (pot.classList.contains('no')) { K.shake(pot); return; }
    st.busy = true;
    if (st.key[id] !== col) {
      st.tries++;
      pot.classList.add('no'); sgSign(pot, false); K.shake(pot); c.sfx('back');
      K.banner('“' + CL_NO + '”');
      ChunkVoice.say('narrator', CL_NO).then(() => {
        if (!alive(gen)) return; st.busy = false;
        if (st.cur !== id) return;
        K.next(); guessBanner();
      });
      return;
    }
    pot.classList.add('yes'); sgSign(pot, true); c.sfx('correct');
    K.pointTo(K.team(), Math.max(1, 3 - st.tries));
    fill(id); uncover(id); glow(0); st.cur = 0;
    K.banner('“' + CL_YES + '”');
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    ChunkVoice.say('narrator', CL_YES).then(() => {
      if (!alive(gen)) return; st.busy = false;
      K.banner('Everyone: “' + answer(id) + '”');
      ckCtl(K, { ok: () => { K.next(); nextObj(id); } });
    });
  }
  async function finished() {
    const gen = st.gen, m = mode();
    st.cur = 0; glow(0); resetPots(); c.sfx('win');
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    if (m === 'guess') {   // paint the rest, then open the curtain: the two pictures match
      const rest = SC().objects.map((o, i) => i + 1).filter(i => !st.done[i]);
      K.banner('Look!');
      for (const i of rest) { await ckSleep(180); if (!alive(gen)) return; st.done[i] = true; draw(st.cvA, paintedCols()); }
      await ckSleep(300); if (!alive(gen)) return;
      st.cvC.classList.add('open'); c.sfx('magic');
      await ckSleep(1200); if (!alive(gen)) return;
    }
    if (m === 'our') { confetti(); K.banner('Our classroom!'); await ckSleep(1500); if (!alive(gen)) return; }
    if (m === 'copy') { K.banner('We coloured the classroom!'); await ckSleep(1500); if (!alive(gen)) return; }
    K.banner('Say: “Again, please!”');
    ckCtl(K, { okLabel: '🔁 Again, please!', ok: () => begin(), mid: [gsBtn('Finish ▶', 'go', () => c.finish())] });
  }
  function confetti() {
    const cols = PAINT.map(p => p[1]); st.conf = [];
    for (let i = 0; i < 60; i++) {
      const e = h('i', { class: 'pc-conf' });
      e.style.cssText = 'left:' + rnd(100) + '%;background:' + cols[i % cols.length] + ';animation-duration:' + (1.8 + Math.random() * 1.8).toFixed(2) + 's;animation-delay:' + (Math.random() * 0.6).toFixed(2) + 's';
      K.scene.append(e); st.conf.push(e); setTimeout(() => e.remove(), 4200);
    }
  }
  function tapA(e) {
    if (st.busy || !st.ids) return;
    const r = st.cvA.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * st.w), y = Math.floor((e.clientY - r.top) / r.height * st.h);
    const id = st.ids[y * st.w + x];
    if (id >= 1 && id <= SC().objects.length && !st.done[id] && st.order.includes(id)) { c.sfx('tile'); select(id); }
  }
  return {
    id: 'colour', name: 'Colour the classroom', icon: '🖍️', minItems: 1, noTimer: true, noScore: true, gsFrom: 3,
    blurb: 'Guess the colour: the key picture hides behind a curtain. “What color is the door?” “Is the door red?” – “No, it isn\'t. No, it\'s not!” / “Yes, it is! Yes, it is!” Or copy the colours from the key, or choose your own (a pink floor!).',
    usable: () => true,
    options: [
      { key: 'mode', label: 'Game', choices: [['guess', 'Guess the colour'], ['copy', 'Copy the colours'], ['our', 'Our colours']], def: 'guess' },
      Object.assign({}, TEAM_OPT, { show: go => (go.mode || 'guess') === 'guess' }),
      { key: 'things', label: 'Things to colour', choices: [['6', '6'], ['9', '9'], ['all', 'All 12']], def: '6', show: go => (go.mode || 'guess') === 'guess' },
      { key: 'vote', label: 'Choose between', choices: [['two', '2 colours'], ['any', 'Any colour']], def: 'two', show: go => go.mode === 'our' },
      { key: 'order', label: 'Order', choices: [['set', 'Door first, then round the room'], ['random', 'Random']], def: 'set' }
    ],
    init(ctx) {
      c = ctx;
      if (mode() !== 'guess') c.g.teams = 'off';
      K = gKit(c); K.scene.classList.add('cl-scene', 'm-' + mode());
      st = { scene: 'classroom', w: 1376, h: 768, gen: 0, done: {}, chosen: {}, order: [] };
      const mk = () => { const cv = h('canvas'); cv.width = st.w; cv.height = st.h; return cv; };
      st.cvA = mk(); st.glowA = mk();
      st.cvA.addEventListener('click', tapA);
      const pa = h('div', { class: 'cl-pic a' }, st.cvA, st.glowA);
      const r = st.h / st.w * 16 / 9;   // picture height as % of the scene, per 1% of width
      if (mode() === 'our') { K.at(pa, 1.5, 11, 69, 69 * r); K.scene.append(pa); }
      else {
        st.cvB = mk(); st.glowB = mk();
        if (mode() === 'guess') { st.cvC = mk(); st.cvC.classList.add('cl-curtain'); }
        const pb = h('div', { class: 'cl-pic b' }, st.cvB, st.cvC, st.glowB);
        K.at(pa, 1.5, 11, 63.5, 63.5 * r); K.at(pb, 66.5, 11, 32, 32 * r); K.scene.append(pa, pb);
      }
      st.pots = PAINT.map(([n, hex]) => { const b = h('button', { class: 'cl-pot', style: '--pc:' + hex, 'aria-label': n, 'data-col': n, onclick: e => { e.preventDefault(); paint(n, b); } }); return b; });
      K.scene.append(h('div', { class: 'cl-pots' }, ...st.pots));
    },
    start() {
      K.banner('Getting the pictures ready…');
      ChunkVoice.preload(['u3-cl']);
      Promise.all([loadImg(SC().line), loadImg(SC().map)]).then(([line, map]) => {
        if (!st || !line || !map) return;
        st.line = line;
        const cv = h('canvas'); cv.width = st.w; cv.height = st.h; const x = cv.getContext('2d'); x.drawImage(map, 0, 0, st.w, st.h);
        const d = x.getImageData(0, 0, st.w, st.h).data, ids = new Uint8Array(st.w * st.h);
        for (let i = 0; i < ids.length; i++) ids[i] = Math.round(d[i * 4] / 16);
        st.ids = ids;
        st.fixed = {}; Object.entries(SC().fixed || {}).forEach(([k, v]) => { st.fixed[k] = hexRgb(v); });
        begin();
      });
    },
    destroy() { ChunkVoice.stop(); if (st) st.gen++; c = K = st = null; }
  };
})());
