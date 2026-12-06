'use strict';
/* ===== COLOUR THE CLASSROOM (Unit 3): "What color is the door?" "The door is red." =====
   Picture A (left) starts black and white; picture B (right) is the key, with new random colours
   every game. The teacher taps the colour the class says and that thing fills in on A. */
const PAINT = [['red', '#e8384f'], ['blue', '#2f6fe4'], ['yellow', '#ffd23a'], ['green', '#2fb34f'], ['pink', '#ff8fc8'], ['purple', '#9457d6'], ['brown', '#9a6234'], ['orange', '#ff8c1a']];
Games.register((() => {
  let c, K, st;
  const SC = () => COLOUR_SCENES[st.scene];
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
  /** The thing to colour: a yellow glow over it on picture A, and only a yellow outline round it
      on picture B, so the children can still see its colour there. */
  function glow(id) {
    [st.glowA, st.glowB].forEach(cv => cv.getContext('2d').clearRect(0, 0, st.w, st.h));
    if (!id) return;
    const mask = rgb => {
      const m = h('canvas'); m.width = st.w; m.height = st.h;
      const mx = m.getContext('2d'), img = mx.createImageData(st.w, st.h), d = img.data, ids = st.ids;
      for (let i = 0, p = 0; i < ids.length; i++, p += 4) if (ids[i] === id) { d[p] = rgb[0]; d[p + 1] = rgb[1]; d[p + 2] = rgb[2]; d[p + 3] = 255; }
      mx.putImageData(img, 0, 0); return m;
    };
    const ga = st.glowA.getContext('2d'); ga.globalAlpha = 0.6; ga.drawImage(mask([255, 214, 0]), 0, 0); ga.globalAlpha = 1;
    // picture B: a dark ring with a white ring inside it, round the outside of the thing (shows on any colour)
    const gb = st.glowB.getContext('2d'), ring = (m, r) => { for (let k = 0; k < 24; k++) { const t = k / 24 * Math.PI * 2; gb.drawImage(m, Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r)); } };
    const dark = mask([20, 30, 60]), white = mask([255, 255, 255]);
    ring(dark, 14); ring(white, 8);
    gb.globalCompositeOperation = 'destination-out'; gb.drawImage(white, 0, 0); gb.globalCompositeOperation = 'source-over';
  }
  function name(id) { return SC().objects[id - 1][1]; }
  function question(id) { return 'What color is ' + name(id) + '?'; }
  function answer(id) { const t = name(id); return t.charAt(0).toUpperCase() + t.slice(1) + ' is ' + st.key[id] + '.'; }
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
  function start() {
    newKey(); st.done = {};
    const colsB = {}; Object.entries(st.key).forEach(([k, n]) => { colsB[k] = hexOf(n); });
    draw(st.cvB, colsB); draw(st.cvA, {});
    st.order = SC().objects.map((o, i) => i + 1); if (c.g.order === 'random') shuffle(st.order);
    c.progress(0, st.order.length);
    select(st.order[0]);
  }
  function select(id) {
    st.cur = id; glow(id);
    if (!id) return;
    K.banner('Ask: “' + question(id) + '” 🖍️');
    K.ctrl(c.canSpeak && gsBtn('🔊', 'hint', () => gSay(c, question(id))),
      gsBtn('💬 Sentence', 'hint', () => { if (st.bub) st.bub.remove(); st.bub = h('div', { class: 'sc-bubble cl-bub' }, answer(id)); K.scene.append(st.bub); }),
      gsBtn('⏭ Skip', 'hint', () => nextObj(id)),
      gsBtn('🎲 New colours', 'hint', () => { if (st.bub) st.bub.remove(); start(); c.sfx('open'); }));
  }
  function nextObj(from) {
    const left = st.order.filter(i => !st.done[i]);
    if (!left.length) return finished();
    const at = st.order.indexOf(from), after = st.order.slice(at + 1).concat(st.order.slice(0, at + 1)).filter(i => !st.done[i]);
    select(after[0]);
  }
  function paint(name2, pot) {
    const id = st.cur; if (!id || st.done[id]) return;
    if (st.key[id] !== name2) { K.shake(pot); c.sfx('wrong'); K.banner('Look again! 👀 ' + question(id)); return; }
    st.done[id] = true; c.sfx('correct');
    const cols = {}; Object.keys(st.done).forEach(k => { cols[k] = hexOf(st.key[k]); }); draw(st.cvA, cols);
    st.cvA.classList.remove('splash'); void st.cvA.offsetWidth; st.cvA.classList.add('splash');
    if (st.bub) st.bub.remove();
    st.bub = h('div', { class: 'sc-bubble cl-bub yes' }, answer(id)); K.scene.append(st.bub);
    gSay(c, answer(id)); K.banner('⭐ ' + answer(id));
    c.progress(Object.keys(st.done).length, st.order.length);
    glow(0); st.cur = 0;
    c.later(() => { if (!st || st.cur) return; if (st.bub) { st.bub.remove(); st.bub = null; } nextObj(id); }, 1600);   // unless the teacher has tapped something else
  }
  function finished() {
    st.cur = 0; glow(0); c.sfx('win');
    K.banner('🎉 We coloured the classroom! Look!');
    K.ctrl(gsBtn('🎲 Play again', 'hint', () => start()), gsBtn('Finish ▶', 'go big', () => c.finish()));
  }
  function tapA(e) {
    const r = st.cvA.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * st.w), y = Math.floor((e.clientY - r.top) / r.height * st.h);
    const id = st.ids[y * st.w + x];
    if (id >= 1 && id <= SC().objects.length && !st.done[id]) { c.sfx('tile'); if (st.bub) { st.bub.remove(); st.bub = null; } select(id); }
  }
  return {
    id: 'colour', name: 'Colour the classroom', icon: '🖍️', minItems: 1, noTimer: true, noScore: true, gsFrom: 3,
    blurb: 'Two pictures: colour the left one to match the right one. “What color is the door?” “The door is red.” Tap the colour they say.',
    usable: () => true,
    options: [
      { key: 'order', label: 'Order', choices: [['set', 'Door first, then round the room'], ['random', 'Random']], def: 'set' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); K.scene.classList.add('cl-scene');
      st = { scene: 'classroom', w: 1376, h: 768 };
      const mk = () => { const cv = h('canvas'); cv.width = st.w; cv.height = st.h; return cv; };
      st.cvA = mk(); st.cvB = mk(); st.glowA = mk(); st.glowB = mk();
      st.cvA.addEventListener('click', tapA);
      const pa = h('div', { class: 'cl-pic a' }, st.cvA, st.glowA, h('span', { class: 'cl-tag' }, '🖍️'));
      const pb = h('div', { class: 'cl-pic b' }, st.cvB, st.glowB, h('span', { class: 'cl-tag' }, '👀'));
      const ph = 48 * 768 / 1376 * 16 / 9;
      K.at(pa, 1.5, 12, 48, ph); K.at(pb, 50.5, 12, 48, ph); K.scene.append(pa, pb);
      const pots = h('div', { class: 'cl-pots' }, PAINT.map(([n, hex]) => { const b = h('button', { class: 'cl-pot', style: '--pc:' + hex, 'aria-label': n, onclick: e => { e.preventDefault(); paint(n, b); } }); return b; }));
      K.scene.append(pots);
    },
    start() {
      K.banner('Getting the pictures ready…');
      Promise.all([loadImg(SC().line), loadImg(SC().map)]).then(([line, map]) => {
        if (!st || !line || !map) return;
        st.line = line;
        const cv = h('canvas'); cv.width = st.w; cv.height = st.h; const x = cv.getContext('2d'); x.drawImage(map, 0, 0, st.w, st.h);
        const d = x.getImageData(0, 0, st.w, st.h).data, ids = new Uint8Array(st.w * st.h);
        for (let i = 0; i < ids.length; i++) ids[i] = Math.round(d[i * 4] / 16);
        st.ids = ids;
        st.fixed = {}; Object.entries(SC().fixed || {}).forEach(([k, v]) => { st.fixed[k] = hexRgb(v); });
        start();
      });
    },
    destroy() { c = K = st = null; }
  };
})());
