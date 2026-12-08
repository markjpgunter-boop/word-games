'use strict';
/* ===== WEATHER WINDOW (Unit 7): "What's it like outside today?" + "Will you …?" =====
   Grammar games Batch 2 (9 Dec 2026): everyone asks "What's it like outside today?"; with option "Listen and guess"
   the weather sound plays behind the closed curtains and each team says what it thinks ("It's rainy!", Mark taps their
   weather picture); everyone makes the weather (blowing for wind, drumming fingers for rain); the curtains open and the
   teams that guessed right score. Everyone says "It's rainy!" (then the voice). "Will you wear boots?" (voice) –
   "Yes, I will!" means doing it: everyone mimes it. Recorded lines: voices/lines.json (narrator, u7-ww-*). */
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
const WW_ASK = 'What\'s it like outside today?';
Games.register((() => {
  let c, K, st;
  const KINDS = Object.keys(WW_WEATHER);
  const alive = gen => st && st.gen === gen;
  const listen = text => gsBtn('Listen', 'hint', () => ChunkVoice.say('narrator', text));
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
  function clearQ() { ['card', 'qb', 'ab', 'say'].forEach(k => { if (st[k]) { st[k].remove(); st[k] = null; } }); }
  function clearRound() { clearQ(); ['gpanel', 'gchips'].forEach(k => { if (st[k]) { st[k].remove(); st[k] = null; } }); st.win.classList.remove('hint'); }
  function closeCurtains() { st.win.classList.remove('open'); }
  function bubble(text, cls) { const b = h('div', { class: 'sc-bubble ' + (cls || '') }, text); K.scene.append(b); return b; }
  function round() {
    if (st.round >= st.total) return end();
    const gen = ++st.gen;
    st.round++; c.progress(st.round, st.total); clearRound(); closeCurtains();
    let kind = gPick(st.kinds); if (kind === st.kind && st.kinds.length > 1) kind = gPick(st.kinds.filter(k => k !== kind));
    st.kind = kind; st.asked = 0; st.preds = {};
    c.later(() => { if (alive(gen)) view(kind); }, 700);   // change the view while the curtains are closed
    K.banner('“' + WW_ASK + '”');
    ckCtl(K, { ok: () => (c.g.clue === 'none' ? open(gen) : clue(gen)), mid: [listen(WW_ASK)] });
  }
  /** Sound first: the weather plays behind the closed curtains, and each team says what it thinks ("It's rainy!"). */
  function clue(gen) {
    if (!alive(gen)) return;
    if (st.view.className.indexOf('ww-' + st.kind) < 0) view(st.kind);
    st.win.classList.add('hint');
    K.banner('Listen!');
    wwSound(st.kind);
    const rows = K.T ? K.T.names.map((nm, i) => ({ i, nm, col: K.T.cols[i] })) : [{ i: -1, nm: 'Everyone', col: '#1b2a4e' }];
    st.gpanel = h('div', { class: 'ww-guess' }, ...rows.map(r => {
      const btns = st.kinds.map(k => {
        const it = st.wpics[k];
        const b = h('button', { class: 'ww-gp', 'aria-label': r.nm + ' ' + k, onpointerdown: e => {
          e.preventDefault(); if (!alive(gen)) return;
          st.preds[r.i] = k; btns.forEach(x => x.classList.toggle('on', x === b)); c.sfx('tile');
        } }, it ? h('img', { src: it.image, alt: k, draggable: 'false' }) : h('span', null, k));
        return b;
      });
      const name = h('span', { class: 'ww-gname' }, r.nm); name.style.background = r.col;
      return h('div', { class: 'ww-grow' }, name, h('div', { class: 'ww-gpics' }, ...btns));
    }));
    K.scene.append(st.gpanel);
    c.later(() => { if (alive(gen) && st.gpanel) K.banner('“It\'s …!”'); }, 2800);
    ckCtl(K, { okLabel: '▶ Go', ok: () => makeIt(gen), again: () => wwSound(st.kind) });
  }
  /** The guesses move to a row of chips (team colour + weather picture). */
  function chips() {
    if (st.gpanel) { st.gpanel.remove(); st.gpanel = null; }
    const ids = Object.keys(st.preds); if (!ids.length || st.gchips) return;
    st.gchips = h('div', { class: 'ww-gchips' }, ...ids.map(i => {
      const t = K.T && +i >= 0, k = st.preds[i], it = st.wpics[k];
      const chip = h('div', { class: 'ww-gchip', 'data-team': i }, h('span', null, t ? K.T.names[+i] : 'Everyone'), it ? h('img', { src: it.image, alt: k }) : h('b', null, k));
      chip.style.background = t ? K.T.cols[+i] : '#1b2a4e'; return chip;
    }));
    K.scene.append(st.gchips);
  }
  /** Before the reveal everyone makes the weather they think it is: blowing for wind, drumming fingers for rain… */
  function makeIt(gen) {
    if (!alive(gen)) return;
    chips();
    K.banner('Everyone: make the weather!');
    ckCtl(K, { okLabel: 'Open the curtains', ok: () => open(gen), again: () => wwSound(st.kind) });
  }
  function open(gen) {
    if (!alive(gen) || st.win.classList.contains('open')) return;
    chips();
    st.win.classList.remove('hint');
    if (st.view.className.indexOf('ww-' + st.kind) < 0) view(st.kind);
    st.win.classList.add('open'); wwSound(st.kind);
    let right = 0;
    if (st.gchips) [...st.gchips.children].forEach(ch => {
      const i = +ch.dataset.team, ok = st.preds[i] === st.kind;
      ch.classList.add(ok ? 'right' : 'wrong'); if (ok) { right++; K.pointTo(i, 1); }
    });
    if (right) c.later(() => { if (alive(gen)) c.sfx('win'); }, 900);
    const w = WW_WEATHER[st.kind];
    K.banner('Everyone: “It\'s …!”');
    ckCtl(K, {
      ok: async () => {
        if (st.say) st.say.remove();
        st.say = bubble(w.say, 'ww-say yes'); K.banner('“' + w.say + '”');
        await ChunkVoice.say('narrator', w.say); if (!alive(gen)) return;
        c.later(() => { if (alive(gen)) willYou(gen); }, 500);
      },
      mid: [gsBtn('Listen', 'hint', () => ChunkVoice.say('narrator', w.say))]
    });
  }
  /** "Will you make a snowman?" – everyone answers, and "Yes, I will!" means doing it (everyone mimes it). */
  function willYou(gen) {
    if (!alive(gen)) return;
    clearQ();
    const n = +c.g.will || 0;
    if (!n || st.asked >= n) return nextBtn();
    st.asked++;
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
    st.card = K.card(st.pics[q[0]], 74, 76, 21); st.card.classList.add('ww-card'); K.scene.append(st.card);
    K.banner('“' + text + '”');
    ChunkVoice.say('narrator', text);
    let replied = false;
    const reply = async yes => {
      if (!alive(gen) || replied) return; replied = true;
      if (K.ctl) { K.ctl.remove(); K.ctl = null; }
      const line = yes ? 'Yes, I will!' : 'No, I won\'t!';
      if (st.ab) st.ab.remove();
      st.ab = bubble(line, 'ww-ans ' + (yes ? 'yes' : 'no')); c.sfx(yes ? 'correct' : 'boing');
      if (!yes) K.shake(st.card);
      await ChunkVoice.say('narrator', line); if (!alive(gen)) return;
      if (yes) { K.banner('Let’s ' + q[1] + '!'); st.card.classList.add('mime'); }
      const more = st.asked < n;
      ckCtl(K, { okLabel: more ? 'Next question ▶' : (st.round >= st.total ? 'Finish ▶' : 'Next weather ▶'), ok: () => more ? willYou(gen) : round() });
    };
    ckCtl(K, { again: () => ChunkVoice.say('narrator', text), mid: [gsBtn('Yes, I will!', 'yes', () => reply(true)), gsBtn('No, I won\'t!', 'no', () => reply(false))] });
  }
  function nextBtn() { ckCtl(K, { okLabel: st.round >= st.total ? 'Finish ▶' : 'Next weather ▶', ok: () => round() }); }
  function end() {
    clearRound();
    K.banner('Say: “Again, please!”');
    ckCtl(K, { okLabel: '🔁 Again, please!', ok: () => { st.round = 0; round(); }, mid: [gsBtn('Finish ▶', 'go', () => c.finish())] });
  }
  return {
    id: 'weather', name: 'Weather window', icon: '🪟', minItems: 1, noTimer: true, noScore: true, gsFrom: 7,
    blurb: 'Ask “What\'s it like outside today?”, listen to the weather behind the curtains and guess: “It\'s rainy!” Make the weather, then open the curtains! “Will you wear boots?” – “Yes, I will!” (and do it).',
    usable: () => true,
    options: [
      { key: 'clue', label: 'Before the curtains open', choices: [['sound', 'Listen and guess'], ['none', 'Just open them']], def: 'sound' },
      TEAM_OPT,
      { key: 'will', label: '“Will you…?” questions', choices: [['0', 'None'], ['1', '1'], ['2', '2'], ['3', '3']], def: '2' },
      { key: 'silly', label: 'Silly questions', choices: [['on', 'Some'], ['off', 'None']], def: 'on' },
      { key: 'kinds', label: 'Weather', choices: [['all', 'All 5'], ['basic', 'Sunny, rainy, snowy']], def: 'all' },
      { key: 'rounds', label: 'Rounds', choices: [['4', '4'], ['6', '6'], ['8', '8'], ['12', '12']], def: '6' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); K.scene.classList.add('ww-scene');
      st = { gen: 0, round: 0, total: +c.g.rounds || 6, kinds: c.g.kinds === 'basic' ? ['sunny', 'rainy', 'snowy'] : KINDS.slice(), pics: {}, wpics: {}, preds: {} };
      st.kinds.forEach(k => { st.wpics[k] = wwPic(k); });   // the U7 weather pictures, for the guesses
      Object.values(WW_WEATHER).forEach(w => w.qs.forEach(q => { if (!(q[0] in st.pics)) st.pics[q[0]] = wwPic(q[0]); }));
      Object.keys(st.pics).forEach(k => { if (!st.pics[k]) delete st.pics[k]; });
      st.view = h('div', { class: 'ww-view' });
      st.win = h('div', { class: 'ww-win' }, st.view, h('i', { class: 'ww-bars' }), h('i', { class: 'ww-cur l' }), h('i', { class: 'ww-cur r' }), h('i', { class: 'ww-sill' }));
      K.at(st.win, 4, 16, 46, 66); K.scene.append(st.win);
    },
    start() { ChunkVoice.preload(['u7-ww']); round(); },
    destroy() { ChunkVoice.stop(); if (st) st.gen++; c = K = st = null; }
  };
})());
