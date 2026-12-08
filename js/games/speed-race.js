'use strict';
/* Speed race themes: a background behind the track and a carrier for the picture (Gemini pictures). */
const SR_THEMES = {
  xmas: { bg: "pics/speed-race/xmas-bg.webp",
    carrier: "pics/speed-race/xmas-carrier.webp" },
  winter: { bg: "pics/speed-race/winter-bg.webp",
    carrier: "pics/speed-race/winter-carrier.webp" },
  farm: { bg: "pics/speed-race/farm-bg.webp",
    carrier: "pics/speed-race/farm-carrier.webp", w: 1.9, h: 1.4, ride: 'sr-trailer' },
  space: { bg: "pics/speed-race/space-bg.webp",
    carrier: "pics/speed-race/space-carrier.webp", w: 2.2, h: 1.05, ride: 'sr-port', front: true },
  ocean: { bg: "pics/speed-race/ocean-bg.webp",
    carrier: "pics/speed-race/ocean-carrier.webp", w: 1.5, h: 1.5, ride: 'sr-deck' }
};

/* ---------- 12l2. SPEED RACE ---------- */
/* A picture races across the track, too fast to see. The class asks "Is it a … or a …?"
   Each replay is slower and at a different height. Show reveals it; with teams, the
   teacher gives points (3/2/1 by number of replays, or 1 each time). */
Games.register((() => {
  let c = null, st = null, T = null;
  const dur = n => { const a = +c.g.start || 400; return c.g.slow === 'gentle' ? Math.round(a * Math.pow(1.5, n)) : Math.min(a * Math.pow(2, n), 6400); };
  const pts = n => c.g.points === 'flat' ? 1 : n === 0 ? 3 : n === 1 ? 2 : 1;
  const ptxt = n => n + (n === 1 ? ' point' : ' points');
  const xmas = () => c && c.g.theme === 'xmas';
  const winter = () => c && c.g.theme === 'winter';
  const ride = () => c && SR_THEMES[c.g.theme] && SR_THEMES[c.g.theme].ride ? SR_THEMES[c.g.theme] : null;   // farm, space, ocean
  function layout() {
    if (!st) return; const s = Math.floor(st.track.clientHeight * 0.45);
    if (xmas()) { st.runner.style.width = Math.round(s * 1.6) + 'px'; st.runner.style.height = Math.round(s * 1.35) + 'px'; }   // picture riding in the sleigh
    else if (ride()) { const R = ride(); st.runner.style.width = Math.round(s * R.w) + 'px'; st.runner.style.height = Math.round(s * R.h) + 'px'; }   // picture in the trailer / rocket window / boat
    else if (winter()) { st.runner.style.width = Math.round(s * 1.5) + 'px'; st.runner.style.height = Math.round(s * 1.3) + 'px'; }   // picture riding on the sledge
    else st.runner.style.width = st.runner.style.height = s + 'px';
  }
  /** What races across: the picture, or the picture in Santa's sleigh. */
  function fillRunner(it) {
    st.runner.innerHTML = '';
    if (ride()) { const R = ride(), box = h('div', { class: 'sr-ride ' + R.ride }, pic(it, 'pfill sr-pic')), car = h('img', { class: 'sr-carrier', src: R.carrier, alt: '' }); return R.front ? st.runner.append(car, box) : st.runner.append(box, car); }
    if (winter()) return st.runner.append(h('div', { class: 'sr-ride sr-sled' }, pic(it, 'pfill sr-pic')), h('img', { class: 'sr-carrier', src: SR_THEMES.winter.carrier, alt: '' }));
    if (!xmas()) return st.runner.append(pic(it, 'pfill sr-pic'));
    st.runner.append(h('div', { class: 'sr-ride' }, pic(it, 'pfill sr-pic')), h('img', { class: 'sr-carrier', src: SR_THEMES.xmas.carrier, alt: '' }));
  }
  function stopFly() { if (st && st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } }
  function setBtns(...b) { st.btns.innerHTML = ''; st.btns.append(...b); }
  function playBtns() {
    const r = st.cur.replays;
    setBtns(h('button', { class: 'g-btn', onclick: again }, '🔁 Again, slower' + (T && c.g.points !== 'flat' ? ' (' + ptxt(pts(r + 1)) + ')' : '')),
      h('button', { class: 'g-btn pri', onclick: reveal }, '👀 Show'));
  }
  function fly(ms, randomY) {
    stopFly(); layout();
    const W = st.track.clientWidth, H = st.track.clientHeight, sz = st.runner.offsetWidth;
    const x0 = -sz - 20, x1 = W + 20, span = Math.max(0, H - st.runner.offsetHeight);
    let y = span / 2;
    if (randomY && span > 10) { y = Math.random() * span; for (let k = 0; k < 8 && st.lastY != null && Math.abs(y - st.lastY) < span * 0.28; k++) y = Math.random() * span; }
    if (c.g.theme === 'ocean' || c.g.theme === 'farm') y = span * (0.55 + (randomY ? Math.random() * 0.45 : 0.3));   // on the water / road
    st.lastY = y;
    st.runner.style.transform = 'translate3d(' + Math.round(x0) + 'px,' + Math.round(y) + 'px,0)';
    st.runner.style.visibility = 'visible'; c.sfx('place');
    if (xmas()) { if (c.g.music !== 'off') XmasMusic.start(); XmasMusic.jingle(); }
    const t0 = performance.now();
    const step = now => {
      if (!st) return;
      const p = Math.min(1, (now - t0) / ms);
      st.runner.style.transform = 'translate3d(' + Math.round(x0 + (x1 - x0) * p) + 'px,' + Math.round(y) + 'px,0)';   // whole pixels: sharper on the iPad
      if (p < 1) { st.raf = requestAnimationFrame(step); return; }
      st.raf = 0; st.runner.style.visibility = 'hidden';
      if (!st.revealed) st.msg.textContent = c.g.choices === 'off' ? 'What was it?' : 'Is it a … or a …? Ask!';
    };
    st.raf = requestAnimationFrame(step);
  }
  function next() {
    if (st.i >= c.items.length) return c.finish();
    const it = c.items[st.i];
    st.cur = { it, replays: 0 }; st.revealed = false; st.lastY = null;
    c.progress(st.i + 1, c.items.length);
    fillRunner(it);
    st.reveal.classList.remove('on'); st.reveal.innerHTML = '';
    const other = pickItems(it, c.pool, 1, c.word, false)[0];
    const words = shuffle([c.word(it), other ? c.word(other) : '?']);
    st.choices.replaceChildren(h('span', { class: 'sr-c' }, words[0]), h('span', { class: 'sr-or' }, 'or'), h('span', { class: 'sr-c' }, words[1]));
    st.msg.textContent = 'Ready… watch!' + (T ? ' (' + ptxt(pts(0)) + ')' : '');
    playBtns();
    c.later(() => { if (st && !st.revealed && st.cur.it === it) fly(dur(0), false); }, 700);
  }
  function again() {
    if (!st || st.revealed) return;
    st.cur.replays++; playBtns();
    st.msg.textContent = 'Slower…' + (T ? ' (' + ptxt(pts(st.cur.replays)) + ')' : '');
    fly(dur(st.cur.replays), true);
  }
  function reveal() {
    if (!st || st.revealed) return;
    stopFly(); st.revealed = true; st.runner.style.visibility = 'hidden';
    const it = st.cur.it, w = c.word(it), r = st.cur.replays;
    st.reveal.replaceChildren(pic(it, 'pfill sr-pic'), h('div', { class: 'sr-rword' }, w)); st.reveal.classList.add('on');
    st.choices.querySelectorAll('.sr-c').forEach(el => el.classList.add(el.textContent === w ? 'ok' : 'no'));
    c.sfx('correct'); c.say(it); c.record(it, true, r ? 'replayed ' + r + (r === 1 ? ' time' : ' times') : '');
    st.i++;
    const nextBtn = () => h('button', { class: 'g-btn pri', onclick: next }, st.i >= c.items.length ? 'Finish ✓' : 'Next ▶');
    if (T) {
      st.msg.textContent = w + '! Who got it?';
      setBtns(T.awardRow(pts(r), () => { st.msg.textContent = w + '!'; setBtns(nextBtn()); }));
    } else { st.msg.textContent = w + '!'; setBtns(nextBtn()); }
  }
  return {
    id: 'speed', teamTricks: false, name: 'Speed race', icon: '🏎️', minItems: 2, noScore: true, listAnswered: true,
    usable: hasPic,
    blurb: 'A picture races past, very fast! Ask “Is it a … or a …?” Each replay is slower.',
    options: [
      { key: 'start', label: 'First run', choices: [[400, 'Very fast'], [700, 'Fast'], [1000, 'Normal']], def: 400 },
      { key: 'slow', label: 'Replays', choices: [['double', 'Much slower'], ['gentle', 'A bit slower']], def: 'double' },
      { key: 'choices', label: 'Two words', choices: [['on', 'Show'], ['off', 'Hide']], def: 'on' },
      { key: 'teams', label: 'Teams', choices: [['off', 'Whole class'], ['on', 'Teams']], def: 'off' },
      { key: 'points', label: 'Points', choices: [['scaled', '3 · 2 · 1'], ['flat', '1 each time']], def: 'scaled' },
      { key: 'theme', label: 'Theme', choices: [['plain', 'Plain'], ['xmas', 'Christmas 🎄'], ['winter', 'Winter ⛄'], ['farm', 'Farm'], ['space', 'Space'], ['ocean', 'Ocean']], def: 'plain' },
      { key: 'music', label: 'Christmas music', choices: [['on', 'On'], ['off', 'Off']], def: 'on' }
    ],
    init(ctx) {
      c = ctx; T = c.g.teams === 'on' ? c.teams() : null;
      st = { i: 0, raf: 0, lastY: null, revealed: false };
      st.msg = h('div', { class: 'mm-msg' });
      st.runner = h('div', { class: 'sr-run' });
      st.reveal = h('div', { class: 'sr-reveal' });
      st.track = h('div', { class: 'sr-track' }, st.runner, st.reveal);
      st.choices = h('div', { class: 'sr-choices' });
      if (c.g.choices === 'off') st.choices.hidden = true;
      st.btns = h('div', { class: 'wc-btns' });
      const wrap = h('div', { class: 'wc-wrap' + (T ? ' in-tm' : '') }, st.msg, st.track, st.choices, st.btns);
      c.stage.append(T ? h('div', { class: 'tm-wrap' }, T.el, wrap) : wrap);
      if (ride()) { st.track.classList.add('sr-farm', 'sr-' + c.g.theme); st.track.style.backgroundImage = 'url(' + ride().bg + ')'; }
      if (xmas() || winter()) {
        const th = c.g.theme; st.track.classList.add('sr-' + th); st.track.style.backgroundImage = 'url(' + SR_THEMES[th].bg + ')';
        for (let i = 0; i < 36; i++) { const s = 0.4 + Math.random() * 0.8; st.track.prepend(h('i', { class: 'sr-flake', style: 'left:' + rnd(100) + '%;width:' + s + 'em;height:' + s + 'em;animation-delay:' + (-Math.random() * 7).toFixed(2) + 's;animation-duration:' + (5 + Math.random() * 4).toFixed(2) + 's' })); }
      }
      c.onResize(layout); layout();
    },
    start() { if (xmas() && c.g.music !== 'off') XmasMusic.start(); next(); },
    destroy() { XmasMusic.stop(); if (st && st.raf) cancelAnimationFrame(st.raf); c = null; st = null; T = null; }
  };
})());
