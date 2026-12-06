'use strict';
/* ===== WEATHER WINDOW (Unit 7): "What's it like outside today?" + "Will you …?" ===== */
/* Pictures for the "Will you …?" questions come from the GrapeSEED word sets (Units 3 and 7).
   ok: true = sensible for that weather, false = silly (the class should shout "No, I won't!"). */
const WW_WEATHER = {
  sunny: { say: "It's sunny!", icon: '☀️', qs: [['pool', 'go to the pool', 1], ['ice cream', 'eat ice cream', 1], ['shorts', 'wear shorts', 1], ['hat', 'wear a hat', 1], ['swing', 'go on the swing', 1], ['sandbox', 'play in the sandbox', 1],
    ['snowman', 'make a snowman', 0], ['coat', 'wear a coat', 0], ['sled', 'ride a sled', 0], ['gloves', 'wear gloves', 0]] },
  cloudy: { say: "It's cloudy!", icon: '☁️', qs: [['jacket', 'wear a jacket', 1], ['slide', 'go on the slide', 1], ['swing', 'go on the swing', 1], ['jungle gym', 'play on the jungle gym', 1],
    ['snowman', 'make a snowman', 0], ['sled', 'ride a sled', 0], ['pool', 'go to the pool', 0]] },
  rainy: { say: "It's rainy!", icon: '🌧️', qs: [['boots', 'wear boots', 1], ['jacket', 'wear a jacket', 1], ['coat', 'wear a coat', 1], ['rainbow', 'look for a rainbow', 1],
    ['sandbox', 'play in the sandbox', 0], ['shorts', 'wear shorts', 0], ['swing', 'go on the swing', 0], ['snowball', 'throw a snowball', 0]] },
  snowy: { say: "It's snowy!", icon: '❄️', qs: [['snowman', 'make a snowman', 1], ['snowball', 'throw a snowball', 1], ['sled', 'ride a sled', 1], ['gloves', 'wear gloves', 1], ['coat', 'wear a coat', 1], ['boots', 'wear boots', 1],
    ['pool', 'go to the pool', 0], ['shorts', 'wear shorts', 0], ['ice cream', 'eat ice cream', 0], ['sandbox', 'play in the sandbox', 0]] },
  windy: { say: "It's windy!", icon: '🌬️', qs: [['coat', 'wear a coat', 1], ['jacket', 'wear a jacket', 1], ['balloons', 'hold the balloons', 0], ['hat', 'wear a hat', 0],
    ['pool', 'go to the pool', 0], ['sled', 'ride a sled', 0]] }
};
/** Find a picture for a word in any word set (GrapeSEED first). */
function wwPic(word) {
  const sets = (APP.sets || []).slice().sort((a, b) => (gsUnitOf(b) ? 1 : 0) - (gsUnitOf(a) ? 1 : 0));
  for (const s of sets) for (const it of s.items || []) if (hasPic(it) && gWords(it) === word) return it;
  return null;
}
/** Short weather sounds made with Web Audio. */
function wwSound(kind) {
  if (!O.sound) return;
  Sfx.play('open');
  const a = Sfx.ac; if (!a) return;
  try {
    const out = Sfx.out || a.destination, t = a.currentTime;
    const noise = (dur, f, q, vol, f2) => {
      const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
      s.buffer = buf; fl.type = 'bandpass'; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.3); g.gain.setValueAtTime(vol, t + dur - 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(fl); fl.connect(g); g.connect(out); s.start(t); s.stop(t + dur);
    };
    if (kind === 'rainy') noise(2.6, 2500, 0.7, 0.35);
    else if (kind === 'windy') { noise(2.6, 300, 3, 0.5, 1200); noise(2.6, 500, 4, 0.3, 200); }
    else if (kind === 'sunny') [0, .35, .7].forEach((d, i) => { Sfx.tone(2200 + i * 300, d + .3, .08, 'sine', .12, 3000); Sfx.tone(2600, d + .4, .06, 'sine', .1, 1900); });
    else if (kind === 'snowy') [1568, 1319, 1175, 1047].forEach((f, i) => Sfx.tone(f, .3 + i * .18, .5, 'sine', .1));
    else noise(1.8, 400, 1, 0.15);
  } catch (e) { /* ignore */ }
}
Games.register((() => {
  let c, K, st;
  const KINDS = Object.keys(WW_WEATHER);
  function view(kind) {
    const v = st.view; v.className = 'ww-view ww-' + kind; v.innerHTML = '';
    const add = (cls, n, fn) => { for (let i = 0; i < n; i++) { const e = h('i', { class: cls }); fn && fn(e, i); v.append(e); } };
    v.append(h('i', { class: 'ww-sun' }), h('i', { class: 'ww-ground' }), h('i', { class: 'ww-tree' }, h('b'), h('u')));
    add('ww-cloud', kind === 'sunny' ? 1 : 3, (e, i) => e.style.cssText = 'top:' + (8 + i * 13) + '%;animation-delay:' + (-i * 7) + 's');
    if (kind === 'rainy') add('ww-drop', 90, e => e.style.cssText = 'left:' + rnd(100) + '%;animation-delay:' + (-Math.random()).toFixed(2) + 's;animation-duration:' + (0.55 + Math.random() * 0.35).toFixed(2) + 's');
    if (kind === 'snowy') add('ww-flake', 40, e => { const s = 0.6 + Math.random() * 0.9; e.style.cssText = 'left:' + rnd(100) + '%;width:' + s + 'em;height:' + s + 'em;animation-delay:' + (-Math.random() * 5).toFixed(2) + 's;animation-duration:' + (3.5 + Math.random() * 3).toFixed(2) + 's'; });
    if (kind === 'windy') add('ww-leaf', 26, e => e.style.cssText = 'top:' + (10 + rnd(70)) + '%;animation-delay:' + (-Math.random() * 2).toFixed(2) + 's;animation-duration:' + (1.2 + Math.random()).toFixed(2) + 's');
    if (kind === 'windy') add('ww-gust', 9, (e, i) => e.style.cssText = 'top:' + (8 + i * 9) + '%;animation-delay:' + (-i * 0.3) + 's');
  }
  function clearQ() { ['card', 'qb', 'ab'].forEach(k => { if (st[k]) { st[k].remove(); st[k] = null; } }); }
  function closeCurtains() { st.win.classList.remove('open'); }
  function round() {
    if (st.round >= st.total) return c.finish();
    st.round++; c.progress(st.round, st.total); clearQ(); closeCurtains();
    let kind = gPick(st.kinds); if (kind === st.kind && st.kinds.length > 1) kind = gPick(st.kinds.filter(k => k !== kind));
    st.kind = kind; st.asked = 0;
    if (K.T) K.T.setTurn(st.round === 1 ? 0 : (K.T.turn + 1) % K.T.n);
    c.later(() => { if (st && st.kind === kind) view(kind); }, 700);   // change the view while the curtains are closed
    K.banner(K.who() + 'Ask: “What\'s it like outside today?” 🪟');
    K.ctrl(c.canSpeak && gsBtn('🔊', 'hint', () => gSay(c, "What's it like outside today?")),
      gsBtn('🪟 Open the curtains', 'go big', () => open()));
  }
  function open() {
    if (st.win.classList.contains('open')) return;
    if (st.view.className.indexOf('ww-' + st.kind) < 0) view(st.kind);
    st.win.classList.add('open'); wwSound(st.kind);
    const w = WW_WEATHER[st.kind];
    K.banner(K.who() + 'What\'s it like? ' + w.icon);
    K.ctrl(gsBtn('💬 Sentence', 'hint', () => { if (st.ab) st.ab.remove(); st.ab = bubble(w.say, 'ww-say'); }),
      gsBtn('👍 Good!', 'go big', () => { K.point(1); c.sfx('correct'); if (st.ab) st.ab.remove(); st.ab = bubble(w.say, 'ww-say yes'); gSay(c, w.say); c.later(() => willYou(), 700); }),
      gsBtn('🔁 Try again', 'hint', () => c.sfx('back')));
  }
  function bubble(text, cls) { const b = h('div', { class: 'sc-bubble ' + (cls || '') }, text); K.scene.append(b); return b; }
  function willYou() {
    if (!st) return;
    clearQ();
    const n = +c.g.will || 0;
    if (!n || st.asked >= n) return nextBtn();
    st.asked++;
    if (K.T && st.asked > 1) K.T.nextTurn();
    const w = WW_WEATHER[st.kind], silly = c.g.silly !== 'off';
    let qs = w.qs.filter(q => (silly || q[2]) && st.pics[q[0]]);
    const recent = st.recent || [];
    const fresh = qs.filter(q => !recent.includes(q[0])); if (fresh.length) qs = fresh;
    if (!qs.length) return nextBtn();
    // about one silly question in three
    const sens = qs.filter(q => q[2]), sil = qs.filter(q => !q[2]);
    const q = sil.length && (!sens.length || Math.random() < 0.38) ? gPick(sil) : gPick(sens);
    st.recent = [q[0], ...recent].slice(0, 4);
    const text = 'Will you ' + q[1] + '?';
    st.card = K.card(st.pics[q[0]], 74, 74, 22); st.card.classList.add('ww-card'); K.scene.append(st.card);
    K.banner(K.who() + 'Ask: “Will you …?” 🙋');
    const reply = (yes, b) => {
      if (st.done) return; st.done = true;
      if (st.ab) st.ab.remove();
      const line = yes ? 'Yes, I will!' : "No, I won't!";
      st.ab = bubble(line, 'ww-ans ' + (yes ? 'yes' : 'no')); gSay(c, line);
      K.point(1); c.sfx('place');
      K.banner(K.who() + text);
      c.later(() => { if (st) K.ctrl(gsBtn(st.asked < (+c.g.will || 0) ? 'Next question ▶' : (st.round >= st.total ? 'Finish ▶' : 'Next weather ▶'), 'go big', () => st.asked < (+c.g.will || 0) ? willYou() : round())); }, 700);
    };
    st.done = false;
    K.ctrl(c.canSpeak && gsBtn('🔊', 'hint', () => gSay(c, text)),
      gsBtn('💬', 'hint', () => { if (st.qb) st.qb.remove(); st.qb = bubble(text, 'ww-q'); }),
      gsBtn('✅ Yes, I will!', 'yes', b => reply(true, b)), gsBtn("❌ No, I won't!", 'no', b => reply(false, b)));
  }
  function nextBtn() { K.ctrl(gsBtn(st.round >= st.total ? 'Finish ▶' : 'Next weather ▶', 'go big', () => round())); }
  return {
    id: 'weather', name: 'Weather window', icon: '🪟', minItems: 1, noTimer: true, noScore: true, gsFrom: 7,
    blurb: 'Ask “What\'s it like outside today?” and open the curtains! Then a picture pops up: “Will you make a snowman?” “Yes, I will!” / “No, I won\'t!”',
    usable: () => true,
    options: [
      { key: 'teams', label: 'Play as', choices: [['off', 'Whole class'], ['2', '2 teams'], ['3', '3 teams'], ['4', '4 teams']], def: 'off' },
      { key: 'will', label: '“Will you…?” questions', choices: [['0', 'None'], ['1', '1'], ['2', '2'], ['3', '3']], def: '2' },
      { key: 'silly', label: 'Silly questions', choices: [['on', 'Some'], ['off', 'None']], def: 'on' },
      { key: 'kinds', label: 'Weather', choices: [['all', 'All 5'], ['basic', 'Sunny, rainy, snowy']], def: 'all' },
      { key: 'rounds', label: 'Rounds', choices: [['5', '5'], ['8', '8'], ['12', '12']], def: '8' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); K.scene.classList.add('ww-scene'); K.ctrlLeft = '52%';
      st = { round: 0, total: +c.g.rounds || 8, kinds: c.g.kinds === 'basic' ? ['sunny', 'rainy', 'snowy'] : KINDS.slice(), pics: {} };
      Object.values(WW_WEATHER).forEach(w => w.qs.forEach(q => { if (!(q[0] in st.pics)) st.pics[q[0]] = wwPic(q[0]); }));
      Object.keys(st.pics).forEach(k => { if (!st.pics[k]) delete st.pics[k]; });
      st.view = h('div', { class: 'ww-view' });
      st.win = h('div', { class: 'ww-win' }, st.view, h('i', { class: 'ww-bars' }), h('i', { class: 'ww-cur l' }), h('i', { class: 'ww-cur r' }), h('i', { class: 'ww-sill' }));
      K.at(st.win, 4, 16, 46, 66); K.scene.append(st.win);
    },
    start() { round(); },
    destroy() { c = K = st = null; }
  };
})());
