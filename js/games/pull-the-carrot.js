'use strict';
/* ===== PULL THE CARROT (Unit 4, Farmer and the Carrot) =====
   "Please help me/us pull up my carrot!" → an animal joins the line → "Pull! Pull! Pull!"
   → "But the carrot did not come up." … until the last (smallest) helper: POP!
   "Thank you, my friends!" – "You're welcome!" → "Now we can all eat dinner!"
   Team mode: a rope on each side; each team's chunk adds a helper on its side;
   the first side to reach the number of helpers pulls the carrot out towards them.
   8 Dec 2026 (grammar games, Batch 1):
   - Pictures: the "U4 · Farmer and the Carrot (story)" set's own Gemini pictures (farmer, carrot, horse,
     cow, dog, cat, rabbit; the mouse from another U4 set), made see-through with sgCutout, about twice
     as big as the old stand-ins, on the owl's Gemini farm (pics/owl/farm.webp). The story's carrot lies
     at a slant, so pcUpright() stands it up. A grass strip in front hides the farmer's cut-off legs.
   - Pulling: the class stands in a line, pulls an imaginary rope and chants "Pull! Pull! Pull!", and Mark
     taps Pull! on each "Pull!": the carrot wobbles harder each time (option "Farmer says it" = the old
     automatic pull with the farmer's voice).
   - "But the carrot did not come up." is shown for everyone to say with the narrator. */
const PC_ANIMALS = {
  horse: { s: 1.2, noise: 'Neigh!', face: 'l' },
  cow: { s: 1.15, noise: 'Moo!', face: 'l' },
  dog: { s: 0.95, noise: 'Woof woof!', face: 'r' },
  cat: { s: 0.85, noise: 'Meow!', face: 'f' },
  rabbit: { s: 0.7, noise: 'Squeak!', face: 'f' },
  mouse: { s: 0.55, noise: 'Squeak squeak!', face: 'l' }   // only with 6 helpers (not in the story)
};
/* face = which way the set's picture looks: l(eft), r(ight) or f(ront). Pictures are turned to face the carrot. */
const PC_FARMER = { s: 1, face: 'f' };
const PC_BG = 'pics/owl/farm.webp';
const PC_REFRAIN = 'But the carrot did not come up.';
const PC_GRASS = '<svg viewBox="0 0 200 20" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<path d="M0 20 V12 L3 4 L5 11 L8 2 L10 11 L13 5 L15 12 L18 3 L21 11 L23 6 L26 12 L29 2 L31 11 L34 5 L36 12 L39 3 L42 11 L44 6 L47 12 L50 2 L52 11 L55 4 L57 12 L60 3 L63 11 L65 5 L68 12 L71 2 L73 11 L76 5 L78 12 L81 3 L84 11 L86 6 L89 12 L92 2 L94 11 L97 4 L99 12 L102 3 L105 11 L107 5 L110 12 L113 2 L115 11 L118 5 L120 12 L123 3 L126 11 L128 6 L131 12 L134 2 L136 11 L139 4 L141 12 L144 3 L147 11 L149 5 L152 12 L155 2 L157 11 L160 5 L162 12 L165 3 L168 11 L170 6 L173 12 L176 2 L178 11 L181 4 L183 12 L186 3 L189 11 L191 5 L194 12 L197 3 L200 10 V20 Z" fill="#8fbf4c"/>' +
  '<path d="M0 20 V15 L4 8 L6 15 L10 7 L12 15 L16 9 L18 15 L22 7 L25 15 L28 9 L30 15 L34 7 L37 15 L40 9 L42 15 L46 7 L49 15 L52 8 L54 15 L58 7 L61 15 L64 9 L66 15 L70 7 L73 15 L76 9 L78 15 L82 7 L85 15 L88 8 L90 15 L94 7 L97 15 L100 9 L102 15 L106 7 L109 15 L112 9 L114 15 L118 7 L121 15 L124 8 L126 15 L130 7 L133 15 L136 9 L138 15 L142 7 L145 15 L148 9 L150 15 L154 7 L157 15 L160 8 L162 15 L166 7 L169 15 L172 9 L174 15 L178 7 L181 15 L184 9 L186 15 L190 7 L193 15 L196 8 L200 14 V20 Z" fill="#a9d05e"/></svg>';

/* The pictures, made once per page load: name → see-through PNG (data URL). */
const PC_PICS = {};
function pcFindPic(word) {
  const sets = APP.sets || [];
  const pick = s => s && validItems(s).find(it => norm(it.word).toLowerCase() === word && it.image);
  return pick(sets.find(s => /Farmer and the Carrot/i.test(s.title || ''))) || sets.filter(s => /^U4 /.test(s.title || '')).map(pick).find(Boolean) || null;
}
function pcLoadPics() {
  return Promise.all(['farmer', 'carrot', ...Object.keys(PC_ANIMALS)].map(w => {
    if (PC_PICS[w]) return null;
    const it = pcFindPic(w);
    if (!it) return null;
    return sgCutout(it.image, 600).then(u => w === 'carrot' ? pcUpright(u) : u).then(u => { PC_PICS[w] = u; }).catch(() => {});
  }));
}
/** The story's carrot lies at a slant: turn it so the leaves are at the top, and crop it to the carrot. */
function pcUpright(src) {
  return new Promise(res => {
    const im = new Image();
    im.onload = () => {
      const W = im.width, H = im.height, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
      const p = x.getImageData(0, 0, W, H).data;
      let ox = 0, oy = 0, on = 0, gx = 0, gy = 0, gn = 0;
      for (let j = 0, k = 0; j < W * H; j++, k += 4) {
        if (p[k + 3] < 128) continue;
        const r = p[k], g = p[k + 1], b = p[k + 2];
        if (r > 190 && g > 70 && g < 180 && b < 90) { ox += j % W; oy += (j / W) | 0; on++; }          // orange
        else if (g > 120 && r < 160 && b < 120 && g > r + 20) { gx += j % W; gy += (j / W) | 0; gn++; }  // green leaves
      }
      if (on < 50 || gn < 50) return res(src);
      const rot = Math.PI / 2 - Math.atan2(oy / on - gy / gn, ox / on - gx / gn);   // leaves → tip, pointing down
      const D = Math.ceil(Math.hypot(W, H)), c2 = document.createElement('canvas'); c2.width = c2.height = D;
      const y = c2.getContext('2d'); y.translate(D / 2, D / 2); y.rotate(rot); y.drawImage(im, -W / 2, -H / 2);
      const q = y.getImageData(0, 0, D, D).data;
      let x0 = D, x1 = -1, y0 = D, y1 = -1;
      for (let j = 0, k = 3; j < D * D; j++, k += 4) if (q[k] > 24) { const cx = j % D, cy = (j / D) | 0; if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy; }
      if (x1 <= x0 || y1 <= y0) return res(src);
      const c3 = document.createElement('canvas'); c3.width = x1 - x0 + 1; c3.height = y1 - y0 + 1;
      c3.getContext('2d').drawImage(c2, -x0, -y0);
      res(c3.toDataURL('image/png'));
    };
    im.onerror = () => res(src); im.src = src;
  });
}

Games.register((() => {
  let c, K, st;
  const say = (who, text) => ChunkVoice.say(who, text);
  const alive = my => st && st.gen === my;
  /** The helpers for one rope: the smallest always comes last in story order. */
  function order() {
    const n = +c.g.helpers || 5;
    let a = n >= 6 ? ['horse', 'cow', 'dog', 'cat', 'rabbit', 'mouse'] : ['horse', 'cow', 'dog', 'cat'].slice(0, n - 1).concat('rabbit');
    if (c.g.order === 'random') a = shuffle(a);
    return a;
  }
  /* Rope sides: whole class = one rope to the right of the carrot; teams = left (team 1) and right (team 2). */
  const CX = () => st.teams ? 50 : 16;
  function slotX(side, i) {
    const n = +c.g.helpers || 5;
    if (!st.teams) return 27 + i * Math.min(11, 51 / n);
    const step = Math.min(7.8, 38 / n);
    return side === 0 ? 41 - i * step : 59 + i * step;
  }
  function puller(name, side) {
    const A = name === 'farmer' ? PC_FARMER : PC_ANIMALS[name], src = PC_PICS[name];
    const el = h('div', { class: 'pc-p' + (name === 'farmer' ? ' pc-farmer' : '') },
      h('b', { class: 'pc-b' }, src ? h('img', { src, alt: name, draggable: 'false' }) : h('span', { class: 'pc-name' }, name)));
    const want = side === 0 ? 'r' : 'l';   // face the carrot
    el.style.setProperty('--s', A.s);
    el.style.setProperty('--fx', A.face === 'f' || A.face === want ? 1 : -1);
    el.style.setProperty('--lean', side === 0 ? '-12deg' : '12deg');
    el.style.setProperty('--tum', side === 0 ? '-80deg' : '80deg');
    K.scene.append(el);
    return el;
  }
  function rope(side) {
    const r = st.ropes[side], line = st.lines[side];
    if (!line.length) { r.style.width = '0'; return; }
    const far = slotX(side, line.length - 1), cx = CX();
    const a = Math.min(cx, far), b = Math.max(cx, far);
    r.style.left = a + '%'; r.style.width = (b - a) + '%';
  }
  function bubble(text, x, y, cls) {
    const b = h('div', { class: 'sc-bubble ' + (cls || '') }, text);
    Object.assign(b.style, { left: x + '%', top: y + '%' });
    K.scene.append(b); return b;
  }
  function clearBubbles() { (st.bubs || []).forEach(b => b.remove()); st.bubs = []; }
  function bub(text, x, y, cls) { const b = bubble(text, x, y, cls); st.bubs.push(b); return b; }
  /** Rising "tension" notes while everyone pulls (higher with more helpers). Soft triangle waves. */
  function tension(k) {
    if (!O.sound || !Sfx.ac) return;
    const base = 196 * Math.pow(1.12, k);
    [0, .45, .9, 1.35].forEach((t, i) => { Sfx.tone(base * (1 + i * 0.06), t, .32, 'triangle', .1, base * (1.1 + i * 0.06)); Sfx.tone(base / 2, t, .3, 'sine', .12); });
  }
  /** One "Pull!": a soft stretch that rises with each pull. */
  function stretch(k, n) {
    if (!O.sound || !Sfx.ac) return;
    const base = 220 * Math.pow(1.1, k) * (1 + n * 0.12);
    Sfx.tone(base, 0, .34, 'triangle', .16, base * 1.25); Sfx.tone(base / 2, 0, .3, 'sine', .14, base / 1.8);
  }
  function wobble(k, lean) {
    const car = st.carrot;
    car.style.setProperty('--a', (1.5 + k * 1.6) + 'deg');
    car.style.setProperty('--y', (0.4 + k * 0.7) + '%');
    car.style.setProperty('--x', (lean || 0) + '%');
    car.classList.add('wob');
  }
  /** Everyone pulls three times. Tap mode: Mark taps Pull! on each "Pull!" the class chants.
      Resolves after the third pull (sooner = POP on the third pull when this is the last helper). */
  function pull(my, k, lean, last) {
    if (c.g.pull === 'auto') return pullAuto(my, k, lean);
    return new Promise(res => {
      let n = 0;
      K.banner('Everyone: “Pull! Pull! Pull!”');
      const go = gsBtn('Pull!', 'ck-ok pc-pullbtn', () => {
        if (!alive(my) || n >= 3) return;
        n++;
        const car = st.carrot;
        car.style.setProperty('--a', (2 + k * 1.1 + n * 1.4) + 'deg');
        car.style.setProperty('--y', (0.5 + k * 0.4 + n * 0.6) + '%');
        car.style.setProperty('--x', (lean || 0) + '%');
        car.classList.remove('tug'); void car.offsetWidth; car.classList.add('tug');
        K.scene.classList.remove('pc-tug'); void K.scene.offsetWidth; K.scene.classList.add('pc-tug');
        stretch(k, n);
        const b = bub('Pull!', (st.teams ? 30 : 36) + n * 9, 34 + (n % 2) * 5, 'pc-pull'); setTimeout(() => b.remove(), 900);
        go.textContent = n < 3 ? 'Pull!' : '…';
        if (n >= 3) { if (K.ctl) { K.ctl.remove(); K.ctl = null; } setTimeout(() => { if (alive(my)) { K.scene.classList.remove('pc-tug'); res(); } }, last ? 250 : 900); }
      });
      if (K.ctl) K.ctl.remove();
      K.ctl = h('div', { class: 'ck-ctl' }, h('div', { class: 'ck-l' }),
        h('div', { class: 'ck-m' }, gsBtn('Listen', 'hint', () => say('farmer', 'Pull! Pull! Pull!'))), h('div', { class: 'ck-r' }, go));
      K.scene.append(K.ctl);
    });
  }
  /** The old automatic pull: the farmer says "Pull! Pull! Pull!" while the carrot wobbles. */
  async function pullAuto(my, k, lean) {
    K.scene.classList.add('pc-pulling');
    wobble(k, lean); tension(k);
    bub('Pull! Pull! Pull!', st.teams ? 41 : 30, 22);
    await Promise.all([say('farmer', 'Pull! Pull! Pull!'), ckSleep(1900)]);
    if (!alive(my)) return;
    K.scene.classList.remove('pc-pulling'); st.carrot.classList.remove('wob');
  }
  async function notYet(my) {
    clearBubbles();
    st.carrot.classList.remove('wob', 'tug');
    bub(PC_REFRAIN, st.teams ? 30 : 34, 6, 'pc-narr');
    K.banner('Everyone: “' + PC_REFRAIN + '”');
    await ckSleep(450);
    if (!alive(my)) return;
    await say('narrator', PC_REFRAIN);
    if (!alive(my)) return;
    await ckSleep(400);
    if (alive(my)) clearBubbles();
  }
  function confetti() {
    const cols = ['#ff5a5a', '#ffcf3a', '#4fd07a', '#2b6fe8', '#ff7ad9', '#ff8a1f'];
    for (let i = 0; i < 70; i++) {
      const e = h('i', { class: 'pc-conf' });
      e.style.cssText = 'left:' + rnd(100) + '%;background:' + cols[i % cols.length] + ';animation-duration:' + (1.8 + Math.random() * 1.8).toFixed(2) + 's;animation-delay:' + (Math.random() * 0.6).toFixed(2) + 's';
      K.scene.append(e);
    }
  }
  function popSound() {
    Sfx.play('pop');
    if (!O.sound || !Sfx.ac) return;
    Sfx.tone(120, 0, .35, 'sine', .4, 60); Sfx.tone(700, 0, .18, 'triangle', .25, 1400);
  }

  /* ----- the turn: an animal waits at the edge, the class asks it for help ----- */
  function nextHelper(side) {
    const my = st.gen, line = st.lines[side], q = st.queue[side];
    if (!q.length) return pop(side);
    const key = q[0];
    const el = puller(key, side);
    el.classList.add('wait', 'pc-edge');
    el.style.left = (side === 0 ? 6 : 93) + '%';
    st.waiting = el;
    const text = 'Please help ' + (line.length > (st.teams ? 0 : 1) ? 'us' : 'me') + ' pull up my carrot!';
    // whole class: the farmer is already pulling, so the first helper is asked with "me"
    K.banner(st.teams ? K.whoAt(side) + 'It\'s our turn! Ask the ' + key + '!' : 'Ask the ' + key + ' for help!');
    let sb = null;
    ckCtl(K, {
      ok: () => join(side, el, key),
      again: () => { c.sfx('back'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); },
      // whole class: skipping still brings the animal in (the story must go on); teams: the turn passes over
      skip: () => { if (!alive(my)) return; if (sb) sb.remove(); if (st.teams) { el.remove(); st.waiting = null; turn(); } else join(side, el, key, true); },
      mid: [
        gsBtn('Listen', 'hint', () => say('model', text)),
        gsBtn('Show', 'hint', () => { if (sb) sb.remove(); sb = bub(text, side === 0 ? 6 : 50, 26); })
      ]
    });
  }
  async function join(side, el, key, skipped) {
    const my = st.gen, A = PC_ANIMALS[key];
    st.waiting = null; clearBubbles();
    if (K.ctl) K.ctl.remove();
    if (!skipped) { c.sfx('correct'); if (st.teams) K.pointTo(side, 1); }
    el.classList.remove('wait', 'pc-edge'); el.classList.add('walk');
    const i = st.lines[side].length;
    st.queue[side].shift(); st.lines[side].push(el);
    K.banner((st.teams ? K.whoAt(side) : '') + 'The ' + key + ' comes to help!');
    say(key, A.noise);
    requestAnimationFrame(() => { el.style.left = slotX(side, i) + '%'; });
    await ckSleep(1150);
    if (!alive(my)) return;
    el.classList.remove('walk'); rope(side);
    await ckSleep(250);
    if (!alive(my)) return;
    const done = !st.queue[side].length;
    if (!st.teams) {
      await pull(my, st.lines[side].length, 0, done);
      if (!alive(my)) return;
      if (done) return pop(side, true);
      await notYet(my);
      if (alive(my)) nextHelper(side);
    } else {
      const d = st.lines[1].length - st.lines[0].length;
      await pull(my, Math.max(st.lines[0].length, st.lines[1].length), d * 2.5, done);
      if (!alive(my)) return;
      if (done) return pop(side, true);
      await notYet(my);
      if (alive(my)) turn();
    }
  }
  function turn() {
    if (!st) return;
    K.T.setTurn(K.T.turn < 0 ? 0 : (K.T.turn + 1) % 2);
    nextHelper(K.T.turn);
  }

  /* ----- POP! and the ending ----- */
  async function pop(side, pulled) {
    const my = st.gen;
    clearBubbles(); if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    if (!pulled) {   // only when a skip ends the queue: one last automatic pull
      K.banner('Pull! Pull! Pull!');
      K.scene.classList.add('pc-pulling'); wobble(9, st.teams ? (side === 0 ? -3 : 3) : 0); tension(st.lines[side].length + 2);
      await Promise.all([say('farmer', 'Pull! Pull! Pull!'), ckSleep(2000)]);
      if (!alive(my)) return;
    }
    K.scene.classList.remove('pc-pulling', 'pc-tug');
    const car = st.carrot; car.classList.remove('wob', 'tug');
    car.style.setProperty('--px', st.teams ? (side === 0 ? '-150%' : '150%') : '30%');
    car.style.setProperty('--pr', st.teams ? (side === 0 ? '-70deg' : '70deg') : '55deg');
    car.classList.add('popped'); st.soil.classList.add('hole');
    popSound(); say('narrator', 'POP!');
    bub('POP!', CX() - 5, 8, 'pc-pop');
    st.ropes.forEach(r => r.style.opacity = '0');
    st.lines[side].forEach((el, i) => setTimeout(() => el.classList.add('tumble'), 120 + i * 90));
    if (st.teams) st.lines[1 - side].forEach(el => el.classList.add('shake'));
    setTimeout(() => { if (alive(my)) { Sfx.play('win'); confetti(); } }, 450);
    K.banner(st.teams ? K.whoAt(side) + 'pulled up the carrot!' : 'The carrot came up!');
    await ckSleep(2400);
    if (!alive(my)) return;
    clearBubbles();
    [...st.lines[0], ...st.lines[1]].forEach(el => el.classList.remove('tumble', 'shake'));
    const fx = st.farmer ? parseFloat(st.farmer.style.left) : CX();
    bub('Thank you, my friends!', Math.max(2, fx - 8), 26);
    await say('farmer', 'Thank you, my friends!');
    if (!alive(my)) return;
    K.banner('Everyone: “You\'re welcome!”');
    ckCtl(K, {
      ok: async () => {
        bub('You\'re welcome!', st.teams ? 62 : 58, 30, 'yes'); c.sfx('correct');
        await ckSleep(900); if (!alive(my)) return;
        clearBubbles();
        bub('Now we can all eat dinner!', Math.max(2, fx - 8), 26);
        K.banner('Dinner time!');
        await say('farmer', 'Now we can all eat dinner!');
        if (alive(my)) end();
      },
      again: () => c.sfx('back')
    });
  }
  function end() {
    K.banner('Say: “Again, please!”');
    ckCtl(K, {
      okLabel: '🔁 Again, please!', ok: () => restart(),
      mid: [gsBtn('Finish ▶', 'go', () => c.finish())]
    });
  }

  /* ----- building the scene ----- */
  function build() {
    K.scene.innerHTML = '';
    K.ctl = K.ban = null;
    K.scene.style.backgroundImage = 'url(' + PC_BG + ')';
    K.scene.classList.toggle('pc-teams', !!st.teams);
    const cx = CX();
    st.carrot = h('div', { class: 'pc-carrot' }, PC_PICS.carrot ? h('img', { src: PC_PICS.carrot, alt: 'carrot', draggable: 'false' }) : h('i', { class: 'pc-svg' }));
    if (!PC_PICS.carrot) st.carrot.firstChild.innerHTML = PC_CARROT_SVG;
    st.carrot.style.left = cx + '%';
    st.soil = h('i', { class: 'pc-soil' }); st.soil.style.left = (cx - 11) + '%';
    st.ropes = [h('i', { class: 'pc-rope' }), h('i', { class: 'pc-rope' })];
    const grass = h('i', { class: 'pc-grass' }); grass.innerHTML = PC_GRASS;
    K.scene.append(st.carrot, st.soil, ...st.ropes, grass);
    st.lines = [[], []]; st.bubs = [];
    if (st.teams) {
      st.queue = [order(), order()];
      [0, 1].forEach(i => { const m = h('i', { class: 'pc-mat' }); m.style.cssText = 'left:' + (i ? 54 : 2) + '%;background:' + K.T.cols[i]; K.scene.append(m); });
      // the farmer stands behind the carrot and watches
      st.farmer = puller('farmer', 1); st.farmer.classList.add('pc-host'); st.farmer.style.left = '50%';
    } else {
      st.farmer = puller('farmer', 1); st.farmer.style.left = slotX(1, 0) + '%';
      st.lines[1].push(st.farmer);   // whole class: the one rope is side 1 (right)
      st.queue = [[], order()];
    }
    ckHandOver(K);
  }
  async function intro() {
    const my = st.gen;
    if (K.ctl) K.ctl.remove();
    const fx = parseFloat(st.farmer.style.left);
    K.banner('The farmer has a giant carrot!');
    bub('I want to eat my carrot for dinner. I think I will pull it up.', Math.max(2, fx - 10), 20);
    await say('farmer', 'I want to eat my carrot for dinner. I think I will pull it up.');
    if (!alive(my)) return;
    clearBubbles();
    if (!st.teams) {
      rope(1);
      await pull(my, 1, 0, false);
      if (!alive(my)) return;
      await notYet(my);
      if (alive(my)) nextHelper(1);
    } else {
      await ckSleep(300);
      if (alive(my)) turn();
    }
  }
  function startBtn() {
    K.banner('Pull the carrot!');
    ckCtl(K, { okLabel: '▶ Start the story', ok: () => { ChunkVoice.preload(['u4-farmer', 'u4-narrator-did', 'u4-pop', 'u4-model-help', 'u4-horse', 'u4-cow', 'u4-dog', 'u4-cat', 'u4-rabbit', 'u4-mouse']); intro(); } });
  }
  function restart() {
    ChunkVoice.stop();
    st.gen++;
    build(); intro();
  }
  return {
    id: 'carrot', name: 'Pull the carrot', icon: '🥕', minItems: 1, noTimer: true, noScore: true, gsFrom: 4,
    blurb: 'The farmer can\'t pull up his giant carrot! The class asks each animal: “Please help us pull up my carrot!” Everyone pulls: Pull! Pull! Pull! … POP!',
    usable: () => true,
    options: [
      { key: 'teams', label: 'Play as', choices: [['off', 'Whole class (story)'], ['2', '2 teams (two ropes)']], def: 'off' },
      { key: 'pull', label: 'Pulling', choices: [['tap', 'Class pulls (tap Pull!)'], ['auto', 'Farmer says it']], def: 'tap' },
      { key: 'helpers', label: 'Helpers', choices: [['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']], def: '5' },
      { key: 'order', label: 'Animal order', choices: [['story', 'Story order'], ['random', 'Random']], def: 'story' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); K.scene.classList.add('pc-scene');
      K.scene.style.backgroundImage = 'url(' + PC_BG + ')';
      st = { gen: 1, teams: !!K.T };
      st.ready = Promise.race([pcLoadPics(), ckSleep(6000)]);
    },
    start() {
      K.banner('Getting ready…');
      st.ready.then(() => { if (!st) return; build(); startBtn(); });
    },
    destroy() { ChunkVoice.stop(); if (st) st.gen = -1; c = K = st = null; }
  };
})());
/* Drawn carrot: only used if the story set's carrot picture is missing. */
const PC_CARROT_SVG = '<svg viewBox="0 0 100 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<path d="M50 72 C34 40 18 30 8 6 C30 16 42 34 50 60 Z" fill="#3fae3a"/><path d="M50 72 C66 40 82 30 92 6 C70 16 58 34 50 60 Z" fill="#3fae3a"/>' +
  '<path d="M50 70 C46 40 46 20 50 0 C54 20 54 40 50 70 Z" fill="#2f9a2c"/>' +
  '<path d="M14 80 Q50 62 86 80 L54 254 Q50 262 46 254 Z" fill="#ff8a1f" stroke="#d86a0c" stroke-width="3"/>' +
  '<path d="M28 110 L44 112 M60 140 L74 138 M34 170 L48 172 M56 205 L66 203" stroke="#d86a0c" stroke-width="4" stroke-linecap="round"/></svg>';
