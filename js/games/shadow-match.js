'use strict';
/* ---------- 12p. SHADOW MATCH ---------- */
/* The picture is shown as a black shadow. Guess, then the colour fills in.
   The shadow is made in a canvas: the white background (only the part joined to
   the edges, so white inside a drawing stays) becomes see-through and the rest black. */
const shadowCache = new Map();
const shadowFill = new Map();   // picture -> share of the square that is shadow (near 1 = a photo: a solid black box)
function shadowOf(it) {
  if (!it.image) return Promise.resolve(null);
  if (shadowCache.has(it.image)) return Promise.resolve(shadowCache.get(it.image));
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      try {
        const S = 320, k = S / Math.max(im.naturalWidth, im.naturalHeight), w = Math.max(1, Math.round(im.naturalWidth * k)), hh = Math.max(1, Math.round(im.naturalHeight * k));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
        const x = cv.getContext('2d'); x.drawImage(im, 0, 0, w, hh);
        const d = x.getImageData(0, 0, w, hh), p = d.data, bg = new Uint8Array(w * hh), q = [];
        const light = i => p[i * 4] > 225 && p[i * 4 + 1] > 225 && p[i * 4 + 2] > 225;
        const push = i => { if (!bg[i] && light(i)) { bg[i] = 1; q.push(i); } };
        for (let i = 0; i < w; i++) { push(i); push((hh - 1) * w + i); }
        for (let j = 0; j < hh; j++) { push(j * w); push(j * w + w - 1); }
        while (q.length) {
          const i = q.pop(), a = i % w, b = (i - a) / w;
          if (a > 0) push(i - 1); if (a < w - 1) push(i + 1); if (b > 0) push(i - w); if (b < hh - 1) push(i + w);
        }
        let ink = 0;
        for (let i = 0; i < w * hh; i++) { p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = 25; p[i * 4 + 3] = bg[i] ? 0 : 255; if (!bg[i]) ink++; }
        shadowFill.set(it.image, ink / (w * hh));
        x.putImageData(d, 0, 0);
        const url = cv.toDataURL('image/png'); shadowCache.set(it.image, url); res(url);
      } catch (e) { res(null); }
    };
    im.onerror = () => res(null);
    im.src = it.image;
  });
}
Games.register((() => {
  let c = null, st = null;
  function layout() { if (st && st.box) { st.box.style.width = st.box.style.height = '0px'; fitBox(st.box, st.ui.area, 1); } }
  async function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i], my = ++st.token; st.it = it; st.done = false;
    c.progress(st.i + 1, c.items.length);
    st.box.innerHTML = ''; st.ui.set(); st.ui.msg.textContent = 'Whose shadow is this?';
    const url = await shadowOf(it); if (!st || my !== st.token) return;
    const sh = url ? h('div', { class: 'pic pfill sm-shadow' }, h('img', { src: url, alt: '' })) : pic(it, 'pfill sm-shadow emoji');
    st.colour = pic(it, 'pfill sm-colour');
    st.box.append(st.colour, sh); layout();
    const n = +c.g.choices || 0;
    if (n) {
      const opts = shuffle([it, ...pickItems(it, c.pool, n - 1, c.word)]);
      st.ui.set(...opts.map(o => h('button', { class: 'g-btn sm-opt', onclick: e => choose(o, e.currentTarget) }, c.word(o))));
    } else st.ui.set(gbtn('🌈 Show the colours', reveal, true));
  }
  function choose(o, el) {
    if (st.done) return;
    if (o !== st.it) { el.classList.add('bad'); el.disabled = true; c.sfx('wrong'); st.miss = true; return; }
    el.classList.add('good'); reveal();
  }
  function reveal() {
    if (st.done) return; st.done = true;
    st.box.classList.add('lit'); c.sfx('correct'); c.say(st.it); c.record(st.it, !st.miss, st.miss ? 'not first try' : '');
    st.miss = false;
    st.ui.msg.textContent = 'It’s ' + c.word(st.it) + '!'; st.i++;
    c.later(() => { if (st) st.ui.set(gbtn(st.i >= c.items.length ? 'Finish ✓' : 'Next shadow ▶', () => { st.box.classList.remove('lit'); next(); }, true)); }, 500);
  }
  return {
    id: 'shadow', name: 'Shadow match', icon: '🌑', minItems: 1, noScore: true, listAnswered: true, usable: hasPic,
    blurb: 'A black shadow appears. Whose shadow is it? Then the colours fill in!',
    options: [
      { key: 'choices', label: 'Answers', choices: [[0, 'Shout it out'], [3, '3 to choose'], [4, '4 to choose']], def: 0 }
    ],
    init(ctx) {
      c = ctx; st = { i: 0, token: 0, miss: false };
      st.ui = shell(c, 'sm-area'); st.box = h('div', { class: 'sm-box' }); st.ui.area.append(st.box);
      c.onResize(layout); layout();
      c.items.forEach(it => shadowOf(it));   // make the shadows early so each one appears at once
    },
    start() { next(); },
    destroy() { c = null; st = null; }
  };
})());
