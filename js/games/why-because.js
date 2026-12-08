'use strict';
/* ===== WHY? BECAUSE! (Unit 8, Do You Know Why? chant) — 8 Dec 2026 =====
   A picture of someone doing something; the reason is hidden behind a little curtain.
   1. The class asks the question: "Why is she reading a book?" (🔊 = model). Mark taps ✓.
   2. A team answers: "Because she likes to read!" / "So they can play a game!" Mark taps ✓ for a good
      answer (✗ = wrong, the next team tries; ⏭ = just show it). The curtain opens on the reason picture.
   3. The last card is always "Why do I have ten fingers?" – "Hmm … I guess I don't know why!"
   The chant's two gender lines ("Because he is a man!" / "Because she is a girl!") are left out. */
const WB_ART = { reasons: 'pics/why/' };
const WB_CARDS = {
  'reading a book': { q: 'Why is she reading a book?', a: 'Because she likes to read!', pic: 'read' },
  'running fast': { q: 'Why are they running fast?', a: 'Because they want to swim!', pic: 'swim' },
  'ball': { q: 'Why do they want the ball?', a: 'So they can play a game!', pic: 'game' },
  'car': { q: 'Why does he have a car?', a: 'So he can go to work.', pic: 'work' },
  'two eyes': { q: 'Why do you have two eyes?', a: 'So you can see your friends!', pic: 'friends' },
  'ten fingers': { q: 'Why do I have ten fingers?', a: 'Hmm … I guess I don\'t know why!', pic: 'shrug', last: true }
};

Games.register((() => {
  let c = null, K = null, st = null;
  const alive = gen => st && gen === st.gen;
  const say = t => ChunkVoice.say('narrator', t);
  function cards() {
    let s = c.items.some(it => WB_CARDS[norm(it.word).toLowerCase()]) ? null : (APP.sets || []).find(s => /Do You Know Why/i.test(s.title || ''));
    const items = (s ? validItems(s) : c.items).filter(it => it.image && WB_CARDS[norm(it.word).toLowerCase()]);
    const list = items.map(it => Object.assign({ it }, WB_CARDS[norm(it.word).toLowerCase()]));
    const last = list.filter(x => x.last), rest = shuffle(list.filter(x => !x.last));
    return rest.concat(last);
  }
  function build() {
    K.scene.innerHTML = ''; K.ctl = null; K.ban = null;
    K.scene.classList.add('wb-scene');
    st.card = h('div', { class: 'wb-card' });
    st.box = h('div', { class: 'wb-box' }, h('div', { class: 'wb-reason' }), h('div', { class: 'wb-cur l' }), h('div', { class: 'wb-cur r' }), h('div', { class: 'wb-q' }, '?'));
    K.scene.append(st.card, h('div', { class: 'wb-arrow' }), st.box);
    ckHandOver(K);
  }
  async function round() {
    const gen = ++st.gen;
    if (st.i >= st.list.length) return end();
    const x = st.cur = st.list[st.i++]; c.progress(st.i, st.list.length);
    st.card.innerHTML = ''; st.card.append(h('img', { src: x.it.image, alt: '', draggable: 'false' }), h('b', { class: 'wb-word' }, norm(x.it.word)));
    st.box.classList.remove('open');
    const r = st.box.querySelector('.wb-reason'); r.innerHTML = '';
    r.append(h('img', { src: WB_ART.reasons + x.pic + '.webp', alt: '', draggable: 'false' }));
    st.card.animate([{ transform: 'translateY(-50%) scale(.5)', opacity: 0 }, { transform: 'translateY(-50%) scale(1)', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    c.sfx('pop');
    K.banner('Ask: “' + x.q + '”');
    ckCtl(K, { ok: () => answer(gen), mid: [gsBtn('🔊 Model', 'wb-model', () => say(x.q))] });
  }
  function answer(gen) {
    if (!alive(gen)) return;
    const x = st.cur;
    if (x.last) {
      K.banner('“' + x.q + '” <small>Do you know why?</small>');
      ckCtl(K, { okLabel: '✓ Open', ok: () => open(gen, false) });
      say(x.q);
      return;
    }
    K.banner((K.T ? K.who() + 'It\'s our turn! ' : '') + '“Because …!” · “So …!”');
    ckCtl(K, {
      ok: () => open(gen, true),
      skip: () => open(gen, false),
      again: () => { c.sfx('wrong'); if (K.T) { K.next(); K.banner(K.who() + 'It\'s our turn! “Because …!” · “So …!”'); } },
      mid: [gsBtn('🔊', 'wb-model', () => say(x.q))]
    });
    const a = K.ctl.querySelector('.ck-again'); if (a) a.textContent = '✗ Wrong';
  }
  async function open(gen, right) {
    if (!alive(gen)) return;
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    const x = st.cur;
    st.box.classList.add('open'); c.sfx(right ? 'win' : 'open');
    if (right) K.point(2);
    K.banner('“' + x.a + '”');
    await say(x.a);
    if (!alive(gen)) return;
    if (right) K.next();
    ckCtl(K, { okLabel: st.i >= st.list.length ? '✓ Finish' : '▶ Next', ok: () => round() });
  }
  function end() {
    K.banner('“May we play again?”');
    ckCtl(K, { okLabel: '✓ Finish', ok: () => c.finish(), mid: [gsBtn('↺ Again', 'wb-again', () => { st.i = 0; st.list = cards(); round(); })] });
  }
  return {
    id: 'why', name: 'Why? Because!', icon: '❓', minItems: 1, noTimer: true, noScore: true, gsFrom: 8,
    blurb: '"Why is she reading a book?" – "Because she likes to read!" The reason hides behind a curtain. The last one: "Why do I have ten fingers?" – "Hmm… I guess I don\'t know why!"',
    usable: () => true,
    options: [{ key: 'teams', label: 'Teams take turns', choices: [['off', 'Off (whole class)'], ['2', '2 teams'], ['3', '3 teams']], def: '2' }],
    init(ctx) { c = ctx; K = gKit(c); st = { gen: 0, i: 0 }; st.list = cards(); if (K.T && K.T.turn < 0) K.T.setTurn(0); build(); },
    start() { ChunkVoice.preload('u8-wb'); if (!st.list.length) { K.banner('This game needs the “Do You Know Why?” set.'); return; } round(); },
    destroy() { ChunkVoice.stop(); if (st) st.gen = -1; c = K = st = null; }
  };
})());
