'use strict';
/* ---------- 12e. SPIN THE WHEEL ---------- */
/* The wheel is drawn once on a canvas and turned with a CSS rotation, so it stays
   smooth on an iPad. The pointer is on the right, where the text reads level. */
Games.register((() => {
  let c = null, st = null;
  const FONT = () => (getComputedStyle(document.body).getPropertyValue('--font-word') || 'sans-serif').trim();
  /** What to draw in one segment. With a very full wheel "both" becomes pictures only. */
  function modeFor(it) {
    let m = c.g.show; if (m === 'both' && st.left.length > 24) m = 'pictures';
    const p = hasPic(it);
    return { pic: p && m !== 'words', text: m === 'words' || m === 'both' || !p };
  }
  function colour(i, n) { return (n > 1 && i === n - 1 && i % BRIGHT.length === 0) ? BRIGHT[4] : BRIGHT[i % BRIGHT.length]; }
  function drawPic(x, it, rp, s) {
    if (it.image) {
      const im = st.imgs.get(it.id); if (!im || !im.complete || !im.naturalWidth) return;
      const k = Math.min(s / im.naturalWidth, s / im.naturalHeight), w = im.naturalWidth * k, hh = im.naturalHeight * k;
      x.fillStyle = '#fff'; x.fillRect(rp - w / 2 - 2, -hh / 2 - 2, w + 4, hh + 4); x.drawImage(im, rp - w / 2, -hh / 2, w, hh);
    } else if (it.emoji) {
      x.font = (s * 0.8) + 'px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillText(it.emoji, rp, s * 0.05);
    }
  }
  function draw() {
    const cv = st.cv, n = st.left.length, D = st.D, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.round(D * dpr); cv.style.width = cv.style.height = D + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, D, D); x.translate(D / 2, D / 2);
    const R = D / 2 - 2, th = Math.PI * 2 / Math.max(1, n), font = FONT();
    const room = r => th >= Math.PI ? r * 2 : 2 * Math.sin(th / 2) * r;   // width of a segment at radius r
    if (!n) { x.beginPath(); x.arc(0, 0, R, 0, Math.PI * 2); x.fillStyle = '#d7dbe6'; x.fill(); return; }
    st.left.forEach((it, i) => {
      x.save(); x.rotate(i * th);   // segment i is centred on angle i*th; angle 0 points at the pointer
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, -th / 2, th / 2); x.closePath();
      x.fillStyle = colour(i, n); x.fill(); x.lineWidth = Math.max(1.5, D * 0.004); x.strokeStyle = '#1b2a4e'; if (n > 1) x.stroke();
      const m = modeFor(it); let outer = R * 0.94;
      if (m.pic) {
        const rp = m.text ? R * 0.74 : R * 0.62, s = Math.min(m.text ? R * 0.34 : R * 0.52, room(rp) * 0.8);
        drawPic(x, it, rp, s); outer = rp - s / 2 - R * 0.04;
      }
      if (m.text) {
        const w = c.word(it), inner = R * 0.28, len = Math.max(10, outer - inner);   // keep clear of the centre hub
        let fs = Math.min(R * 0.14, room(R * 0.45) * 0.55);
        x.font = '700 ' + fs + 'px ' + font;
        const tw = x.measureText(w).width; if (tw > len) fs *= len / tw;
        x.font = '700 ' + Math.max(7, fs) + 'px ' + font; x.fillStyle = '#1b2a4e'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(w, outer, 0, len);
      }
      x.restore();
    });
  }
  function layout() {
    const r = st.leftEl.getBoundingClientRect(), su = c.size().su;
    st.D = Math.max(120, Math.floor(Math.min(r.height - su * 0.5, r.width - su * 1.5)));
    const hd = st.holder.style; hd.width = hd.height = st.D + 'px'; hd.marginLeft = hd.marginTop = (-st.D / 2) + 'px';
    draw();
  }
  const pointerIdx = () => { const n = st.left.length; return n ? mod(Math.round(-st.ang / (Math.PI * 2 / n)), n) : 0; };
  function info() {
    const n = st.left.length; c.progress(n, st.all.length);
    st.info.textContent = c.g.remove === 'on' ? plural(n, 'word') + ' left' : 'Tap the wheel to spin!';
    st.spinBtn.disabled = !n; st.resetBtn.hidden = n === st.all.length;
  }
  function spin() {
    if (!st || st.spinning || st.busy || !st.left.length) return;
    Sfx.unlock();
    const n = st.left.length, th = Math.PI * 2 / n, secs = +c.g.time || 5;
    st.win = rnd(n);
    // finish with the winning segment under the pointer, a little off-centre so it looks natural
    const target = (Math.random() - 0.5) * 0.76 * th - st.win * th, base = st.ang + secs * 1.3 * Math.PI * 2;
    st.a0 = st.ang; st.a1 = target + Math.ceil((base - target) / (Math.PI * 2)) * Math.PI * 2;
    st.t = 0; st.dur = secs; st.spinning = true; st.lastIdx = pointerIdx(); st.spinBtn.disabled = true;
  }
  function frame(dt) {
    if (st.spinning) {
      st.t += dt; const u = Math.min(1, st.t / st.dur), e = 1 - Math.pow(1 - u, 4);   // quartic ease-out = realistic slow-down
      st.ang = st.a0 + (st.a1 - st.a0) * e; st.cv.style.transform = 'rotate(' + st.ang + 'rad)';
      const idx = pointerIdx();
      if (idx !== st.lastIdx) {   // a segment edge passed the pointer: tick + flick
        st.lastIdx = idx; st.flick = 1;
        const now = performance.now(); if (now - st.lastTick > 45) { st.lastTick = now; c.sfx('wtick'); }
      }
      if (u >= 1) { st.spinning = false; st.busy = true; const it = st.left[st.win]; c.later(() => result(it), 500); }
    }
    if (st.flick > 0) { st.flick = Math.max(0, st.flick - dt * 7); st.ptr.style.transform = 'rotate(' + (-st.flick * 20) + 'deg)'; }
  }
  /** The winner pops up large. In "pictures" or "words" mode the other half waits behind a button. */
  function result(it) {
    c.sfx('done');
    const mode = c.g.show, p = hasPic(it), w = c.word(it);
    const showPic = p && mode !== 'words', showWord = mode !== 'pictures' || !p;
    const card = h('div', { class: 'wh-card' }), btns = h('div', { class: 'wh-btns' });
    const fill = (pp, ww) => {
      card.innerHTML = '';
      if (pp) card.append(pic(it, 'pfill wh-pic'));
      if (ww) card.append(h('div', { class: 'wh-word' + (pp ? '' : ' solo') }, w));
      if (pp && ww && norm(it.clue)) card.append(h('div', { class: 'wh-clue' }, norm(it.clue)));
      card.append(btns);
    };
    const close = () => {
      pop.remove(); st.busy = false;
      if (c.g.remove === 'on') { st.left = st.left.filter(x => x !== it); draw(); }
      info();
      if (!st.left.length) allDone();
    };
    if (c.canSpeak) btns.append(h('button', { class: 'g-btn', onclick: () => c.say(it) }, art('sound', 'bi'), 'Listen'));
    if (!(showPic && showWord) && (p || !showWord)) {
      const more = h('button', { class: 'g-btn', onclick: () => { more.remove(); fill(p, true); c.say(it); } }, showPic ? 'Show the word' : 'Show the picture');
      if (p) btns.append(more);
    }
    btns.append(h('button', { class: 'g-btn pri', onclick: close }, c.g.remove === 'on' && st.left.length > 1 ? 'Next spin ▶' : 'OK ▶'));
    fill(showPic, showWord);
    const pop = h('div', { class: 'wh-pop' }, card); c.stage.append(pop);
    if (mode === 'both') c.say(it);   // in pictures/words mode the children answer first; Listen or the reveal button says it
  }
  function allDone() {
    st.busy = true;
    const pop = h('div', { class: 'wh-pop' }, h('div', { class: 'wh-card' }, h('div', { class: 'wh-word solo' }, '🎉 All done!'),
      h('div', { class: 'wh-btns' }, h('button', { class: 'g-btn pri', onclick: () => { pop.remove(); reset(); } }, '↺ Start again'))));
    c.stage.append(pop); c.sfx('win');
  }
  function reset() { st.left = st.all.slice(); st.busy = false; draw(); info(); }
  return {
    id: 'wheel', name: 'Spin the wheel', icon: '🎡', minItems: 2, allItems: true, noTimer: true, noScore: true,
    blurb: 'Tap to spin the wheel. The winner pops up big. Great for choosing a word, a picture or a pupil’s name.',
    options: [
      { key: 'show', label: 'Show', choices: [['both', 'Both'], ['pictures', 'Pictures'], ['words', 'Words']], def: 'both' },
      { key: 'remove', label: 'After a spin', choices: [['on', 'Remove it'], ['off', 'Keep it']], def: 'on' },
      { key: 'time', label: 'Spin time', choices: [[3, '3 s'], [5, '5 s'], [8, '8 s']], def: 5 }
    ],
    init(ctx) {
      c = ctx;
      st = { all: c.items.slice(), left: c.items.slice(), imgs: new Map(), ang: 0, spinning: false, busy: false, flick: 0, lastTick: 0, lastIdx: 0, D: 300 };
      st.cv = h('canvas'); st.ptr = h('div', { class: 'wh-ptr' });
      st.holder = h('div', { class: 'wh-holder', onpointerdown: e => { e.preventDefault(); spin(); } }, st.cv, h('div', { class: 'wh-hub' }, 'SPIN'), st.ptr);
      st.leftEl = h('div', { class: 'wh-left' }, st.holder);
      st.info = h('div', { class: 'wh-info' });
      st.spinBtn = h('button', { class: 'wh-spin', onpointerdown: e => { e.preventDefault(); spin(); } }, 'Spin!');
      st.resetBtn = h('button', { class: 'g-btn sm', hidden: true, onclick: reset }, '↺ Put them all back');
      c.stage.append(h('div', { class: 'wh-wrap' }, st.leftEl, h('div', { class: 'wh-side' }, st.spinBtn, st.info, st.resetBtn)));
      // photos have to be loaded as Image objects before a canvas can draw them
      st.all.forEach(it => { if (it.image) { const im = new Image(); im.onload = () => { if (st && !st.spinning) draw(); }; im.src = it.image; st.imgs.set(it.id, im); } });
      c.onResize(layout); layout(); info();
    },
    start() { c.loop(frame); },
    destroy() { c = null; st = null; }
  };
})());
