'use strict';
/* ===== BIRTHDAY TABLE (Unit 7): "May I have …, please?" / "Yes, you may have …" =====
   Two games (option Game):
   - Pass the parcel (default, grammar games Batch 2, 9 Dec 2026): it's Marvin Monkey's birthday (U7 story
     "Marvin's Birthday Party"). Party music plays while the class passes a real soft toy round the circle;
     Mark taps Stop (or the music stops by itself). The child holding the toy asks, with the class:
     "May I have a present, please?" Marvin: "Yes, you may!" A layer of the parcel tears off and a present
     pops out: "You may have a yo-yo!" (or something silly: a sock, a frog, a fish). Everyone: "Thank you!"
     The last layer holds the big teddy bear; then everyone: "Happy birthday, Marvin!"
   - Birthday table (the first version, 25 Nov 2026): a child at the party table; one team asks
     "May I have a yo-yo, please?", the next team says "Yes, you may have a yo-yo." */
const GS_GIFTS = new Set(['balloon', 'balloons', 'teddy bear', 'yo-yo', 'jump rope', 'puzzle', 'puppet', 'ball', 'truck', 'blocks', 'cake', 'candles', 'presents', 'present',
  'ribbon', 'ice cream', 'cookies', 'cookie', 'milk', 'crayon', 'pencil', 'marker', 'eraser', 'paper', 'tape', 'book', 'bag', 'play dough', 'card', 'scissors', 'box',
  'hat', 'hats', 'gloves', 'coat', 'jacket', 'socks', 'shoes', 'boots', 'sled', 'donut', 'pizza', 'popcorn', 'sandwich', 'hot dog', 'hamburger', 'juice', 'candy', 'sweets',
  'pancake', 'jam', 'chips', 'egg', 'cheese', 'banana', 'apple', 'orange', 'watermelon', 'grapes', 'cherries', 'strawberries', 'pumpkin', 'airplane', 'boat', 'bus', 'train', 'fire truck', 'tricycle', 'whistle', 'letter', 'towel']);
/* Party guests for Birthday table: nine children (Gemini, 3×3 grid, cut out). */
SCENES.kids = [
  "pics/birthday-table/kids-0.webp",
  "pics/birthday-table/kids-1.webp",
  "pics/birthday-table/kids-2.webp",
  "pics/birthday-table/kids-3.webp",
  "pics/birthday-table/kids-4.webp",
  "pics/birthday-table/kids-5.webp",
  "pics/birthday-table/kids-6.webp",
  "pics/birthday-table/kids-7.webp",
  "pics/birthday-table/kids-8.webp"
];
const GS_PARTY = new Set(['balloons', 'balloon', 'teddy bear', 'yo-yo', 'jump rope', 'puzzle', 'puppet', 'ball', 'truck', 'blocks', 'cake', 'candles', 'presents', 'ribbon', 'ice cream', 'cookies', 'milk', 'box']);
/* Pass the parcel pictures (Gemini, 8 Dec 2026, cut out): Marvin Monkey in a party hat, three parcel papers, two silly presents. */
const PP_ART = {
  marvin: { offer: 'pics/parcel/marvin-offer.webp', cheer: 'pics/parcel/marvin-cheer.webp', laugh: 'pics/parcel/marvin-laugh.webp' },
  papers: ['pics/parcel/parcel-red.webp', 'pics/parcel/parcel-blue.webp', 'pics/parcel/parcel-green.webp'],
  sock: 'pics/parcel/sock.webp', frog: 'pics/parcel/frog.webp'
};
/* The presents. Marvin's "You may have …!" is recorded for each (voices/lines.json, voice "Teddy Twinkle").
   Toys come from the GrapeSEED word sets (U7 Toys, My Next Birthday); the fish from U3. */
const PP_TOYS = { 'yo-yo': 'a yo-yo', 'balloons': 'some balloons', 'jump rope': 'a jump rope', 'puzzle': 'a puzzle', 'puppet': 'a puppet', 'ball': 'a ball', 'truck': 'a truck', 'blocks': 'some blocks' };
const PP_SILLY = { sock: 'a sock', frog: 'a frog', fish: 'a fish' };
const PP_PAPER_COL = ['#e8463c', '#2f7fe0', '#36a64a'];
/* Layers 4–10 reuse the three papers in new colours (checked by eye at 1180×820). */
const PP_TINT = ['', '', '', 'hue-rotate(-70deg) saturate(1.1)', 'hue-rotate(-170deg) saturate(1.6) brightness(1.1)', 'hue-rotate(80deg) saturate(1.2)', 'hue-rotate(150deg) saturate(1.2)', 'hue-rotate(120deg)', 'hue-rotate(190deg)', 'hue-rotate(-100deg) saturate(1.5) brightness(1.1)'];
/** Party music for Pass the parcel: an original bouncy tune in C with bass, claps and a hi-hat (Web Audio). */
const PartyMusic = (() => {
  let timer = 0, g = null, next = 0, step = 0;
  const E = 60 / 132 / 2;   // one eighth note at 132 bpm
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  const MEL = [72, 76, 79, 76, 81, 79, 76, 72, 74, 77, 81, 77, 79, 77, 76, 74, 76, 79, 84, 79, 81, 79, 76, 79, 77, 76, 74, 71, 72, 0, 67, 0];
  const BASS = [48, 55, 48, 55, 50, 57, 43, 47, 48, 55, 45, 52, 41, 43, 48, 43];   // quarter notes
  function tone(f, t, d, type, v) {
    const a = Sfx.ac, o = a.createOscillator(), gg = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(v, t + 0.012); gg.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(gg); gg.connect(g); o.start(t); o.stop(t + d + 0.05);
  }
  function hit(t, v, hz) {
    const a = Sfx.ac, n = Math.floor(a.sampleRate * 0.06), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), gg = a.createGain();
    f.type = 'bandpass'; f.frequency.value = hz; gg.gain.value = v; s.buffer = b; s.connect(f); f.connect(gg); gg.connect(g); s.start(t);
  }
  function sched() {
    const a = Sfx.ac; if (!a || !g) return;
    while (next < a.currentTime + 0.35) {
      const i = step % 32, m = MEL[i];
      if (m) tone(N(m), next, E * 0.9, 'triangle', 0.11);
      if (i % 2 === 0) tone(N(BASS[i / 2]), next, E * 1.7, 'sine', 0.22);
      if (i % 4 === 2) hit(next, 0.12, 1600);   // claps on beats 2 and 4
      if (i % 2 === 1) hit(next, 0.035, 7500);  // hi-hat on the off-beats
      next += E; step++;
    }
  }
  function stop() {
    clearInterval(timer); timer = 0;
    if (g) {
      const a = Sfx.ac, old = g; g = null;
      try { old.gain.cancelScheduledValues(a.currentTime); old.gain.setTargetAtTime(0, a.currentTime, 0.008); } catch (e) { /* ignore */ }
      setTimeout(() => { try { old.disconnect(); } catch (e) { /* ignore */ } }, 500);
    }
  }
  function start() {
    stop();
    if (!O.sound) return;
    Sfx.unlock(); const a = Sfx.ac; if (!a) return;
    g = a.createGain(); g.gain.value = 0.9; g.connect(Sfx.out || a.destination);
    next = a.currentTime + 0.06; step = 0; sched(); timer = setInterval(sched, 90);
  }
  return { start, stop };
})();
const PP_NOTE_SVG = '<svg viewBox="0 0 40 50" aria-hidden="true"><path d="M14 38 V8 L34 3 V32" fill="none" stroke="#3b2a6e" stroke-width="4" stroke-linejoin="round"/><ellipse cx="9" cy="39" rx="8" ry="6" fill="#3b2a6e"/><ellipse cx="29" cy="33" rx="8" ry="6" fill="#3b2a6e"/></svg>';

Games.register((() => {
  let c, K, st;
  const TABLE_Y = 70;
  /** "a yo-yo", "some balloons" (the picture shows several), "some ice cream" */
  const thing = it => { const w = gWords(it), k = gKind(it); return k === 'u' || k === 'p' || gEndS(w) ? 'some ' + w : gAn(w) + ' ' + w; };
  const ask = it => 'May I have ' + thing(it) + ', please?';
  const yes = it => 'Yes, you may have ' + thing(it) + '.';
  function layout() {
    const n = st.stock.length, w = Math.min(10, 54 / n), gap = w * 0.28, total = n * w + (n - 1) * gap, x0 = 60 - total / 2;
    st.stock.forEach((s, i) => {
      const x = x0 + w / 2 + i * (w + gap);
      if (!s.el) {
        s.el = K.card(s.item, x, TABLE_Y + 2, w);
        s.el.append(h('button', { 'aria-label': gWords(s.item), onclick: e => { e.preventDefault(); pickFree(s); } }));
        K.scene.append(s.el);
      } else K.at(s.el, x - w / 2, TABLE_Y + 2 - w * 16 / 9, w);   // slide along to close the gap
    });
  }
  function setup() {
    const seen = new Set(), pool = shuffle(st.pool.slice()).filter(it => { const k = gWords(it); if (seen.has(k)) return false; seen.add(k); return true; });
    st.stock = pool.slice(0, Math.min(+c.g.gifts || 6, pool.length)).map(item => ({ item, el: null }));
    layout();
  }
  function round() {
    if (st.round >= st.total) return c.finish();
    st.round++; c.progress(st.round, st.total);
    ['kid', 'say', 'think', 'reply'].forEach(k => { if (st[k]) { st[k].remove(); st[k] = null; } });
    if (!st.stock.length) { setup(); K.banner('🎁 More presents!'); c.sfx('open'); }
    if (K.T) K.T.setTurn(st.askTeam == null ? 0 : (st.askTeam + 1) % K.T.n);
    st.askTeam = K.T ? K.T.turn : -1; st.yesTeam = K.T ? (K.T.turn + 1) % K.T.n : -1;
    st.kid = K.person(2, 21, 'kids');
    st.q = { s: null, phase: 'ask' };
    if (c.g.choose === 'bubble') {
      let s = gPick(st.stock); if (st.last === s && st.stock.length > 1) s = gPick(st.stock.filter(x => x !== s));
      st.last = s; st.q.s = s;
      st.think = h('div', { class: 'sc-bubble think' }, pic(s.item)); Object.assign(st.think.style, { left: '15%', top: '13%' }); K.scene.append(st.think);
      askPhase();
    } else {
      K.banner(K.whoAt(st.askTeam) + 'Ask for something! “May I have …, please?” 🎈');
      st.stock.forEach(s => s.el && s.el.classList.add('target'));
      K.ctrl(gsBtn('👆 Tap what they asked for', 'hint', () => { st.stock.forEach(s => s.el && K.shake(s.el)); }));
    }
  }
  function pickFree(s) {
    if (!st || c.g.choose === 'bubble' || st.q.phase !== 'ask' || st.q.s) return;
    st.q.s = s; st.stock.forEach(x => x.el && x.el.classList.remove('target'));
    s.el.classList.add('ok'); c.sfx('place');
    showSay(ask(s.item), true);
    K.pointTo(st.askTeam, 1); c.sfx('correct');
    replyPhase();
  }
  function showSay(text, quiet) {
    if (st.say) st.say.remove();
    st.say = h('div', { class: 'sc-bubble' }, text); Object.assign(st.say.style, { left: '3%', top: '14%', maxWidth: '50%' });
    if (st.think) st.think.style.visibility = 'hidden';
    K.scene.append(st.say); if (!quiet) gSay(c, text);
  }
  function askPhase() {
    const s = st.q.s;
    K.banner(K.whoAt(st.askTeam) + 'Ask for it! 🗣️');
    K.ctrl(c.canSpeak && gsBtn('🔊', 'hint', () => gSay(c, ask(s.item))), gsBtn('💬 Sentence', 'hint', () => showSay(ask(s.item), true)),
      gsBtn('👍 Good asking!', 'go big', () => { if (st.q.phase !== 'ask') return; K.pointTo(st.askTeam, 1); c.sfx('correct'); showSay(ask(s.item)); replyPhase(); }),
      gsBtn('🔁 Try again', 'hint', () => c.sfx('back')));
  }
  function replyPhase() {
    const s = st.q.s; st.q.phase = 'reply';
    if (K.T) K.T.setTurn(st.yesTeam);
    K.banner(K.whoAt(st.yesTeam) + 'Say yes! “Yes, you may have …” 🎁');
    const help = gsBtn('💬 Sentence', 'hint', () => { if (st.reply) st.reply.remove(); st.reply = h('div', { class: 'sc-bubble r yes' }, yes(s.item)); Object.assign(st.reply.style, { right: '5%', top: '14%', maxWidth: '50%' }); K.scene.append(st.reply); });
    K.ctrl(c.canSpeak && gsBtn('🔊', 'hint', () => gSay(c, yes(s.item))), help,
      gsBtn('👍 Good answer!', 'go big', () => give()), gsBtn('🔁 Try again', 'hint', () => c.sfx('back')));
  }
  function give() {
    const s = st.q.s; if (st.q.phase !== 'reply') return; st.q.phase = 'done';
    K.pointTo(st.yesTeam, 1); c.sfx('correct'); c.record(s.item, true, '');
    if (st.say) st.say.remove();
    if (st.reply) st.reply.remove();
    st.reply = h('div', { class: 'sc-bubble r yes' }, yes(s.item)); Object.assign(st.reply.style, { right: '5%', top: '14%', maxWidth: '50%' }); K.scene.append(st.reply);
    gSay(c, yes(s.item));
    K.banner('🎉 Here you are!' + (K.T ? ' +1 each' : ''));
    const el = s.el; el.style.zIndex = 9; el.classList.remove('ok');
    c.later(() => { el.style.left = '9%'; el.style.top = '52%'; el.style.transform = 'scale(.7)'; if (st && st.kid) st.kid.classList.add('happy'); }, 350);
    c.later(() => el.classList.add('gone'), 1400);
    c.later(() => { if (!st) return; el.remove(); st.stock = st.stock.filter(x => x !== s); if (st.stock.length) layout(); }, 1900);
    c.later(() => { if (st) K.ctrl(gsBtn(st.round >= st.total ? 'Finish ▶' : 'Next child ▶', 'go big', () => round())); }, 900);
  }

  /* ===================== Pass the parcel ===================== */
  const alive = my => st && st.gen === my;
  const say = (who, text) => ChunkVoice.say(who, text);
  const listen = (who, text) => gsBtn('Listen', 'hint', () => ChunkVoice.say(who, text));
  /** A present's picture with the white background removed (word-set pictures are JPEGs on white). */
  function ppPrizeFrom(word, say, silly) {
    const own = PP_ART[word];
    if (own) return { word, say, silly, src: Promise.resolve(own), item: null };
    const ok = it => gWords(it) === word && it.image;
    const it = c.pool.find(ok) || gsItemsUpTo(8).find(ok);
    return it ? { word, say, silly, src: sgCutout(it.image, 520), item: it } : null;
  }
  function ppPrizes(L) {
    const toys = shuffle(Object.keys(PP_TOYS)).map(w => ppPrizeFrom(w, PP_TOYS[w], false)).filter(Boolean);
    const silly = c.g.silly === 'off' ? [] : shuffle(Object.keys(PP_SILLY)).map(w => ppPrizeFrom(w, PP_SILLY[w], true)).filter(Boolean);
    const small = L - 1, nSilly = Math.min(silly.length, small < 3 ? 0 : Math.max(1, Math.round(small / 3)));
    let list = silly.slice(0, nSilly);
    for (let i = 0; list.length < small && toys.length; i++) list.push(toys[i % toys.length]);
    list = shuffle(list);
    const first = list.findIndex(p => !p.silly);   // always start with a real toy, so everyone sees how it works
    if (first > 0) list.unshift(list.splice(first, 1)[0]);
    const big = ppPrizeFrom('teddy bear', 'a big teddy bear', false) || (toys[0] && Object.assign({}, toys[0], { say: toys[0].say }));
    return { list: list.slice(0, small), big };
  }
  function ppMarvin(pose) {
    if (!st.marvin) { st.marvin = h('div', { class: 'pp-marvin' }, h('img', { alt: 'Marvin', draggable: 'false' })); K.scene.append(st.marvin); }
    st.marvin.firstChild.src = PP_ART.marvin[pose] || PP_ART.marvin.offer;
  }
  function ppNod() { const m = st.marvin; if (!m) return; m.classList.remove('nod'); void m.offsetWidth; m.classList.add('nod'); }
  function ppBubble(text, cls) {
    if (st.bub) st.bub.remove();
    st.bub = h('div', { class: 'sc-bubble pp-bub ' + (cls || '') }, text);
    K.scene.append(st.bub);
  }
  function ppBuild() {
    K.scene.innerHTML = ''; K.ctl = K.ban = null;
    K.scene.append(h('div', { class: 'bd-bunting' }));
    st.marvin = null; st.bub = null; ppMarvin('offer');
    st.parcel = h('div', { class: 'pp-parcel' });
    st.layers = [];
    for (let i = st.L - 1; i >= 0; i--) {
      const tint = PP_TINT[i % PP_TINT.length];
      const el = h('div', { class: 'pp-layer' + (i ? ' hid' : '') }, h('img', { src: PP_ART.papers[i % 3], alt: '', draggable: 'false' }));
      el.style.setProperty('--s', (1 - i * 0.045).toFixed(3)); if (tint) el.style.filter = tint;
      el.style.zIndex = String(st.L - i);
      st.parcel.append(el); st.layers[i] = el;
    }
    K.scene.append(st.parcel);
    st.shelf = h('div', { class: 'pp-shelf' }); K.scene.append(st.shelf);
  }
  async function ppIntro() {
    const my = st.gen;
    K.banner('Pass the parcel!');
    ppMarvin('offer'); ppNod();
    ppBubble('It’s my birthday!');
    await say('marvin', 'It\'s my birthday!');
    if (!alive(my)) return;
    ppReady();
  }
  function ppReady() {
    K.banner('Pass the parcel!');
    ckCtl(K, { okLabel: '▶ Music', ok: () => ppMusic() });
  }
  function ppMusic() {
    const my = st.gen;
    if (st.bub) { st.bub.remove(); st.bub = null; }
    ppMarvin('offer');
    K.banner('Pass it on!');
    K.scene.classList.add('pp-playing');
    PartyMusic.start();
    st.noteT = setInterval(() => { if (alive(my)) ppNote(); }, 700);
    ckCtl(K, { okLabel: '■ Stop', ok: () => ppStop(my) });
    if (c.g.stop === 'auto') { clearTimeout(st.autoT); st.autoT = setTimeout(() => { if (alive(my) && K.scene.classList.contains('pp-playing')) { if (K.ctl) { K.ctl.remove(); K.ctl = null; } ppStop(my); } }, 6000 + rnd(8000)); }
  }
  function ppNote() {
    const n = h('i', { class: 'pp-note' }); n.innerHTML = PP_NOTE_SVG;
    n.style.left = (40 + Math.random() * 16).toFixed(1) + '%'; n.style.setProperty('--dx', ((Math.random() - 0.5) * 14).toFixed(1) + 'vw');
    K.scene.append(n); setTimeout(() => n.remove(), 2300);
  }
  function ppStop(my) {
    if (!alive(my)) return;
    clearTimeout(st.autoT); clearInterval(st.noteT);
    PartyMusic.stop(); c.sfx('ding');
    K.scene.classList.remove('pp-playing');
    K.banner('Everyone: “May I have a present, please?”');
    ckCtl(K, { ok: () => ppUnwrap(), mid: [listen('model', 'May I have a present, please?')] });
  }
  /** Tear the outer layer off: two jagged halves fly apart, paper bits, and a present pops out. */
  function ppTear(i) {
    const el = st.layers[i], src = el.firstChild.src, hue = el.style.filter;
    ['l', 'r'].forEach(side => {
      const half = h('div', { class: 'pp-half ' + side }, h('img', { src, alt: '', draggable: 'false' }));
      half.style.setProperty('--s', el.style.getPropertyValue('--s')); if (hue) half.style.filter = hue;
      st.parcel.append(half);
      requestAnimationFrame(() => requestAnimationFrame(() => half.classList.add('fly')));
      setTimeout(() => half.remove(), 1100);
    });
    for (let k = 0; k < 14; k++) {
      const b = h('i', { class: 'pp-bit' });
      b.style.background = PP_PAPER_COL[i % 3]; if (hue) b.style.filter = hue;
      b.style.setProperty('--dx', ((Math.random() - 0.5) * 34).toFixed(1) + 'vw'); b.style.setProperty('--dy', (-6 - Math.random() * 22).toFixed(1) + 'vh');
      b.style.setProperty('--r', (rnd(720) - 360) + 'deg'); st.parcel.append(b); setTimeout(() => b.remove(), 1300);
    }
    el.remove(); st.layers[i] = null;
    const nx = st.layers[i + 1]; if (nx) { nx.classList.remove('hid'); nx.classList.add('show'); }
    c.sfx('rip');
  }
  async function ppUnwrap() {
    const my = st.gen, i = st.done, last = i >= st.L - 1;
    K.banner('Pass the parcel!');
    ppMarvin('offer'); ppNod(); ppBubble('Yes, you may!');
    await say('marvin', 'Yes, you may!');
    if (!alive(my)) return;
    const prize = last ? st.big : st.prizes[i];
    const src = prize ? await prize.src : null;
    if (!alive(my)) return;
    ppTear(i);
    st.done++; c.progress(st.done, st.L);
    if (last) return ppFinale(prize, src, my);
    const el = h('div', { class: 'pp-prize' + (prize && prize.silly ? ' silly' : '') }, src ? h('img', { src, alt: prize.word, draggable: 'false' }) : null);
    K.scene.append(el); st.prizeEl = el;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('out')));
    const lab = h('div', { class: 'pp-label' }, prize ? prize.say : '');
    setTimeout(() => { if (alive(my)) K.scene.append(lab); }, 500);
    st.labEl = lab;
    if (prize && prize.item) c.record(prize.item, true, '');
    await ckSleep(650); if (!alive(my)) return;
    if (prize && prize.silly) { ppMarvin('laugh'); c.sfx('boing'); } else c.sfx('magic');
    const line = 'You may have ' + (prize ? prize.say : 'a present') + '!';
    ppBubble(line);
    await say('marvin', line);
    if (!alive(my)) return;
    K.banner('Everyone: “Thank you!”');
    ckCtl(K, { okLabel: '▶ Music', ok: () => { ppShelve(); ppMusic(); } });
  }
  /** The present goes up to the shelf under the bunting, next to the others. */
  function ppShelve() {
    const el = st.prizeEl; if (!el) return;
    if (st.labEl) { st.labEl.remove(); st.labEl = null; }
    const k = st.shelf.children.length;
    el.classList.remove('out'); el.classList.add('shelf');
    el.style.left = (26 + k * 7.4) + '%';
    setTimeout(() => { if (st && el.isConnected) { el.remove(); st.shelf.append(el); el.style.left = ''; el.classList.add('on'); } }, 650);
    st.prizeEl = null;
  }
  async function ppFinale(prize, src, my) {
    if (st.prizeEl) ppShelve();
    const el = h('div', { class: 'pp-big' }, src ? h('img', { src, alt: prize ? prize.word : '', draggable: 'false' }) : null);
    K.scene.append(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('out')));
    ppMarvin('cheer'); c.sfx('fanfare'); ppConfetti();
    if (prize && prize.item) c.record(prize.item, true, '');
    const line = 'You may have ' + (prize ? prize.say : 'a big present') + '!';
    await ckSleep(900); if (!alive(my)) return;
    ppBubble(line);
    await say('marvin', line);
    if (!alive(my)) return;
    K.banner('Everyone: “Thank you!”');
    ckCtl(K, {
      ok: async () => {
        K.banner('Everyone: “Happy birthday, Marvin!”');
        if (st.bub) { st.bub.remove(); st.bub = null; }
        ckCtl(K, {
          ok: async () => {
            ppMarvin('cheer'); ppNod(); ppBubble('Thank you!');
            c.sfx('win'); ppConfetti();
            await say('marvin', 'Thank you!');
            if (alive(my)) ppEnd();
          },
          mid: [listen('model', 'Happy birthday, Marvin!')]
        });
      }
    });
  }
  function ppEnd() {
    K.banner('Say: “Again, please!”');
    ckCtl(K, { okLabel: '🔁 Again, please!', ok: () => ppRestart(), mid: [gsBtn('Finish ▶', 'go', () => c.finish())] });
  }
  function ppConfetti() {
    const cols = ['#ff5a5a', '#ffcf3a', '#4fd07a', '#2b6fe8', '#ff7ad9', '#ff8a1f'];
    for (let i = 0; i < 70; i++) {
      const e = h('i', { class: 'pc-conf' });
      e.style.cssText = 'left:' + rnd(100) + '%;background:' + cols[i % cols.length] + ';animation-duration:' + (1.8 + Math.random() * 1.8).toFixed(2) + 's;animation-delay:' + (Math.random() * 0.6).toFixed(2) + 's';
      K.scene.append(e); setTimeout(() => e.remove(), 4200);
    }
  }
  function ppSetup() {
    st.L = +c.g.layers || 6; st.done = 0;
    const p = ppPrizes(st.L); st.prizes = p.list; st.big = p.big;
    c.progress(0, st.L);
    ppBuild();
  }
  function ppRestart() {
    ChunkVoice.stop(); PartyMusic.stop(); clearTimeout(st.autoT); clearInterval(st.noteT);
    st.gen++; ppSetup(); ppIntro();
  }

  const isParcel = () => (c.g.mode || 'parcel') === 'parcel';
  const tableOnly = go => go.mode === 'table', parcelOnly = go => go.mode !== 'table';
  return {
    id: 'bday', name: 'Birthday table', icon: '🎂', minItems: 1, noTimer: true, noScore: true, gsFrom: 7,
    blurb: 'Pass the parcel at Marvin\'s birthday party! The music stops: “May I have a present, please?” – “Yes, you may!” Or the first version: one team asks “May I have a yo-yo, please?” and the next team says “Yes, you may have a yo-yo.”',
    usable: () => true,
    options: [
      { key: 'mode', label: 'Game', choices: [['parcel', 'Pass the parcel'], ['table', 'Birthday table']], def: 'parcel' },
      { key: 'layers', label: 'Layers', choices: [['4', '4'], ['6', '6'], ['8', '8'], ['10', '10']], def: '6', show: parcelOnly },
      { key: 'stop', label: 'The music stops', choices: [['tap', 'When I tap Stop'], ['auto', 'By itself']], def: 'tap', show: parcelOnly },
      { key: 'silly', label: 'Silly presents', choices: [['on', 'On'], ['off', 'Off']], def: 'on', show: parcelOnly },
      Object.assign({}, TEAM_OPT, { show: tableOnly }),
      { key: 'choose', label: 'What to ask for', choices: [['bubble', 'Picture in a bubble'], ['free', 'The children choose']], def: 'bubble', show: tableOnly },
      { key: 'gifts', label: 'Things on the table', choices: [['4', '4'], ['6', '6'], ['8', '8']], def: '6', show: tableOnly },
      { key: 'rounds', label: 'Children', choices: [['6', '6'], ['10', '10'], ['16', '16']], def: '10', show: tableOnly }
    ],
    init(ctx) {
      c = ctx;
      if (isParcel()) {
        c.g.teams = 'off';   // everyone plays together
        K = gKit(c); K.scene.classList.add('bd-scene', 'pp-scene');
        st = { gen: 0, parcel: true };
        ChunkVoice.preload(['u7-pp']);
        ppSetup();
        return;
      }
      K = gKit(c); K.scene.classList.add('bd-scene'); K.bg('party'); K.ctrlLeft = '24%';
      const gift = it => hasPic(it) && GS_GIFTS.has(gWords(it));
      let pool = c.pool.filter(gift);
      if (pool.length < 6) {   // top up: party things and toys first, then other things from the units so far
        const more = shuffle(gsItemsUpTo(Math.max(7, gsUnit(c.set))).filter(gift)), party = it => GS_PARTY.has(gWords(it));
        pool = pool.concat(more.filter(party)); if (pool.length < 6) pool = pool.concat(more.filter(it => !party(it)));
      }
      st = { round: 0, total: +c.g.rounds || 10, stock: [], pool };
      K.scene.append(h('div', { class: 'bd-bunting' }));
    },
    start() { if (st.parcel) ppIntro(); else { setup(); round(); } },
    destroy() {
      if (st && st.parcel) { PartyMusic.stop(); clearTimeout(st.autoT); clearInterval(st.noteT); ChunkVoice.stop(); st.gen++; }
      c = K = st = null;
    }
  };
})());
