'use strict';
/* ===== GUESS WHO BLUR (Unit 8, Guess Who? song) + SOUND CLUE (Unit 4, Sounds on the Farm) — 8 Dec 2026 =====
   One engine, two skins.
   U8 "Guess who": a very blurry worker. "Who am I? Try to guess if you can." + the song line
   ("I come to put big fires out.") + "Now who do you think I am?" The class answers "A firefighter!".
   U4 "Sound clue": a very blurry farm animal and its sound ("Moo! Moo!"). The class says "It's a cow!"
   or asks "What does the cow say?".
   "I don't know!" or a wrong guess (✗) sharpens the picture one step and replays the clue.
   ✓ = the picture snaps into focus, the answer is said, points 3/2/1 by how blurry it still was. */
const GB_STEPS = [0.09, 0.062, 0.042, 0.026, 0.014];   // blur as a share of the picture width
const GB_SKINS = {
  guesswho: {
    id: 'guesswho', name: 'Guess who', icon: '🕵️', gsFrom: 8, cls: 'gb-u8', end: 'May we play again?',
    blurb: '"Who am I? Try to guess if you can." A blurry worker and a line from the song. "Now who do you think I am?" – "A firefighter!"',
    set: /Guess Who/i,
    ok: it => !!(it.image && it.clue),
    intro: 'Who am I? Try to guess if you can.',
    // 8 Dec 2026: everyone chants the song's first lines with the voice, and after the reveal says the worker's line with an action
    async clue(it, say, ban) {
      ban('Everyone: “Who am I? Try to guess if you can.”'); await say('narrator', 'Who am I? Try to guess if you can.');
      ban('“' + K_esc(norm(it.clue)) + '”'); await say('worker', norm(it.clue));
      ban('Everyone: “Now who do you think I am?”'); await say('narrator', 'Now who do you think I am?');
    },
    replay: (it, say) => say('worker', norm(it.clue)),
    banner: it => '“' + K_esc(norm(it.clue)) + '”',
    answer: it => 'A ' + norm(it.word).toLowerCase() + '!',
    async reveal(it, say, ban) {
      await say('narrator', 'A ' + norm(it.word).toLowerCase() + '!');
      ban('Everyone, with an action: “' + K_esc(norm(it.clue)) + '”'); await say('worker', norm(it.clue));
    }
  },
  soundclue: {
    id: 'soundclue', name: 'Sound clue', icon: '👂', gsFrom: 4, cls: 'gb-u4', end: 'Again, please!',
    blurb: 'A blurry farm animal makes its sound: "Moo! Moo!" Who is it? "What does the cow say?"',
    set: /Animal sounds/i,
    ok: it => !!(it.image && it.clue),
    intro: 'Listen! Who is it?',
    async clue(it, say) { await say('narrator', norm(it.clue)); },
    replay: (it, say) => say('narrator', norm(it.clue)),
    banner: () => 'Listen! Who is it? <small>“It\'s a …!” · “What does the … say?”</small>',
    answer: it => 'It\'s a ' + norm(it.word).toLowerCase() + '!',
    async reveal(it, say) { const w = norm(it.word).toLowerCase(); await say('narrator', 'What does the ' + w + ' say?'); await say('narrator', norm(it.clue)); }
  }
};
const K_esc = t => String(t).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]);

function makeGuessBlur(SK) {
  let c = null, K = null, st = null;
  const alive = gen => st && gen === st.gen;
  const say = (who, text) => ChunkVoice.say(who, text);
  /** The pictures: this set if it fits, else the skin's own song/sound set. */
  function pool() {
    let items = c.items.filter(SK.ok);
    if (items.length < 3) { const s = (APP.sets || []).find(s => SK.set.test(s.title || '')); if (s) items = validItems(s).filter(SK.ok); }
    return shuffle(items.slice());
  }
  function build() {
    K.scene.innerHTML = ''; K.ctl = null; K.ban = null;
    K.scene.classList.add('gb-scene', SK.cls);
    st.frame = h('div', { class: 'gb-frame' }); K.scene.append(st.frame);
    ckHandOver(K);
  }
  function blur(anim) {
    const w = st.frame.clientWidth || 300, px = st.lit ? 0 : GB_STEPS[Math.min(st.step, GB_STEPS.length - 1)] * w;
    st.pic.style.transition = anim ? 'filter .8s ease-out, transform .8s ease-out' : 'none';
    st.pic.style.filter = px ? 'blur(' + px.toFixed(1) + 'px)' : 'none';
    st.pic.style.transform = px ? 'scale(1.08)' : 'none';
  }
  async function round() {
    const gen = ++st.gen;
    if (st.r >= st.rounds || !st.items.length) return end();
    st.r++; c.progress(st.r, st.rounds);
    st.it = st.items.pop(); st.step = 0; st.lit = false;
    st.frame.innerHTML = ''; st.frame.classList.remove('lit');
    st.pic = h('img', { src: st.it.image, alt: '', draggable: 'false' });
    st.frame.append(h('div', { class: 'gb-clip' }, st.pic), h('div', { class: 'gb-steps' }, ...GB_STEPS.map(() => h('i'))));
    blur(false); steps();
    st.frame.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    c.sfx('magic');
    const pre = K.T ? K.who() + 'It\'s our turn! ' : '';
    K.banner(pre + SK.banner(st.it));
    controls(gen);
    await SK.clue(st.it, say, t => { if (alive(gen) && !st.lit) K.banner((/^Everyone/.test(t) ? '' : pre) + t); });
    if (alive(gen) && !st.lit) K.banner(pre + SK.banner(st.it));
  }
  function steps() { [...st.frame.querySelectorAll('.gb-steps i')].forEach((d, i) => d.classList.toggle('on', i >= st.step)); }
  function controls(gen) {
    ckCtl(K, {
      ok: () => reveal(gen, true),
      skip: () => reveal(gen, false),
      again: () => sharpen(gen, true),
      mid: [gsBtn('“I don\'t know!”', 'gb-idk', () => sharpen(gen, false)), gsBtn('🔊', 'gb-say', () => SK.replay(st.it, say))]
    });
    const a = K.ctl.querySelector('.ck-again'); if (a) a.textContent = '✗ Wrong guess';
  }
  /** One step clearer (wrong = the turn passes to the next team). */
  async function sharpen(gen, wrong) {
    if (!alive(gen) || st.lit) return;
    if (wrong) { c.sfx('wrong'); if (K.T) { K.next(); K.banner(K.who() + 'It\'s our turn! ' + SK.banner(st.it)); } }
    else c.sfx('place');
    if (st.step < GB_STEPS.length - 1) { st.step++; blur(true); steps(); }
    else return reveal(gen, false);
    await SK.replay(st.it, say);
  }
  async function reveal(gen, right) {
    if (!alive(gen)) return;
    if (K.ctl) { K.ctl.remove(); K.ctl = null; }
    st.lit = true; blur(true); st.frame.classList.add('lit');
    c.sfx(right ? 'win' : 'open');
    const pts = right ? (st.step <= 1 ? 3 : st.step <= 3 ? 2 : 1) : 0;
    if (pts) { K.point(pts); st.frame.append(h('b', { class: 'gb-pts' }, '+' + pts)); }
    c.record(st.it, right, '');
    K.banner('“' + K_esc(SK.answer(st.it)) + '”');
    await SK.reveal(st.it, say, t => { if (alive(gen)) K.banner(t); });
    if (!alive(gen)) return;
    if (right) K.next();
    ckCtl(K, { okLabel: st.r >= st.rounds ? '✓ Finish' : '▶ Next', ok: () => round() });
  }
  function end() {
    st.frame.innerHTML = '';
    K.banner('“' + SK.end + '”');
    ckCtl(K, { okLabel: '✓ Finish', ok: () => c.finish(), mid: [gsBtn('↺ Again', 'gb-again', () => { st.r = 0; st.items = pool(); round(); })] });
  }
  return {
    id: SK.id, name: SK.name, icon: SK.icon, minItems: 1, noTimer: true, noScore: true, gsFrom: SK.gsFrom, blurb: SK.blurb,
    usable: () => true,
    options: [
      { key: 'rounds', label: 'Pictures', choices: [['5', '5'], ['8', '8'], ['all', 'All']], def: '8' },
      { key: 'teams', label: 'Teams take turns', choices: [['off', 'Off (whole class)'], ['2', '2 teams'], ['3', '3 teams']], def: '2' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); st = { gen: 0, r: 0 };
      st.items = pool(); st.rounds = c.g.rounds === 'all' ? st.items.length : Math.min(+c.g.rounds || 8, st.items.length);
      if (K.T && K.T.turn < 0) K.T.setTurn(0);
      build(); c.onResize(() => { if (st && st.pic) blur(false); });
    },
    start() { ChunkVoice.preload(SK.gsFrom === 8 ? 'u8-gb' : 'u4-gb'); round(); },
    destroy() { ChunkVoice.stop(); if (st) st.gen = -1; c = K = st = null; }
  };
}
Games.register(makeGuessBlur(GB_SKINS.guesswho));
Games.register(makeGuessBlur(GB_SKINS.soundclue));
