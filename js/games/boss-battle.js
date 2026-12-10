'use strict';
/* ===================== BOSS BATTLE (Dec 2026) =====================
   A way to play Treasure hunt with a word set: on its own (id 'boss'), or as the finale after a hunt
   (the "Fight …!" button on Treasure hunt's end cards calls BossBattle.finale()). No Eiken questions.

   A turn: choose one of three attacks → a question (the same challenges as Treasure hunt, th-challenges.js) →
     Right: the attack flies, the boss reacts, his health drops. A right answer always does damage.
       Safe 2 (an easier question type), Strong 3 (a harder one), Lucky 1–5 (shout "Stop!"). 1 hit in 6 is a super hit (x2).
       5 attacks of each kind, one of each kind on the table; none comes back before the others of its kind (st.bag).
     Anger meter (st.anger, 0–3, also in his picture: cross → red → steam): +1 for each hit, full at once for a wrong answer.
       Full: he throws something silly. Duck or jump? A wrong guess costs a heart (whole class) or 1 point (teams);
       a right one bounces back and bonks him (1 damage). Then he cools down to 0.
   Every 5 right answers: the super move (everyone names three pictures in 12 seconds, 2 damage each; 3 of 3 = one heart back).
   At 2/3 of his health he hides (barrel, ice wall: the next hit counts half). At 1/3 he panics: he throws at once,
   begs, the music gets faster, and from now on he throws twice.
   Whole class: no hearts left = one last question for 2 hearts; if that's wrong he dances, and Try again gives the hearts back
   (his health stays). Teams: damage = points, the last hit +3, they can't lose; teams still owed a turn get a last shot.

   To add a boss: one entry in BOSSES (pictures, attacks, throws, lines), its recordings in voices/lines.json
   (who|text), its music in sounds/boss/ (BOSS_LOOPS = where the track loops, in seconds), and a choice in the options. */
const BOSS_ART = (() => {
  const P = 'pics/boss/', o = {};
  ['g-rwind', 'g-rthrow', 'g-pie', 'g-slip', 'g-dizzy', 'g-hide', 'g-beg', 'g-cry', 'g-run', 'f-rwind', 'f-rthrow', 'f-cocoa', 'f-jumper', 'f-dizzy', 'f-hide', 'f-beg', 'f-cry', 'f-run',
    ...['cross1', 'cross2', 'red1', 'red2', 'mad1', 'mad2', 'cool'].flatMap(k => ['g-' + k, 'f-' + k]),
    'g-wet', 'g-tickle', 'g-jelly', 'g-spaghetti', 'g-crabs', 'g-gum', 'g-monkeys', 'g-whale', 'g-sneeze', 'f-marshmallow', 'f-tinsel', 'f-earmuffs', 'f-pudding', 'f-hairdryer', 'f-gingerbread', 'f-penguins', 'f-sleigh', 'f-bearhug',
    'i-coconut', 'i-banana', 'i-pie', 'i-duck', 'i-duckling', 'i-parrots', 'i-octopus', 'i-sock', 'i-fish', 'i-chest',
    'i-balloon', 'i-feather', 'i-jelly', 'i-spaghetti', 'i-crabs', 'i-gum', 'i-monkeys', 'i-whale', 'i-elephant', 'i-boot', 'i-cheese', 'i-chicken', 'i-melon',
    's-snowball', 's-bells', 's-cocoa', 's-jumper', 's-reindeer', 's-snowman', 's-sock', 's-bigball', 's-sack',
    's-marshmallow', 's-tinsel', 's-earmuffs', 's-pudding', 's-hairdryer', 's-gingerbread', 's-penguins', 's-sleigh', 's-present', 's-bear', 's-sprouts', 's-icecream', 's-turkey', 's-mitten', 'steam',
    'bg-island', 'bg-snow', 'end-island', 'end-snow'].forEach(k => { o[k] = P + k + '.webp'; });
  return o;
})();
const BOSS_LOOPS = { island: [3.9358, 40.8915], 'island-fast': [11.4823, 46.4009], snow: [1.9389, 48.0266], 'snow-fast': [2.1943, 37.1121] };
/* pose: [picture, height compared with standing up]. Attack: kind, name, picture, how it moves (fx; sz, y = size and height for some), sound, his pose, what he says.
   hold: where his empty hand is in the 'wind' pose (x from his middle, height, size of the thing, all compared with his height). */
const BOSSES = {
  island: {
    name: 'Captain Grumble', who: 'pirate', prize: 'i-chest', prizeName: 'treasure',
    pose: {
      laugh: [TH_BREAK_ART.laugh, 1], point: [TH_BREAK_ART.point, 1], happy: [TH_BREAK_ART.happy, 1], sneaky: [TH_BREAK_ART.sneaky, 1], annoyed: [TH_BREAK_ART.annoyed, 1],
      ears: [TH_BREAK_ART.ears, 1], squirm: [TH_BREAK_ART.squirm, 1], shock: [TH_BREAK_ART.shock, 1.02], beaten: [TH_BREAK_ART.beaten, .88],
      wind: ['g-rwind', .99], throw: ['g-rthrow', .96], cross1: ['g-cross1', 1], cross2: ['g-cross2', 1], red1: ['g-red1', .99], red2: ['g-red2', 1], mad1: ['g-mad1', 1], mad2: ['g-mad2', 1.08], cool: ['g-cool', 1],
      wet: ['g-wet', 1.03], tickle: ['g-tickle', 1.04], jelly: ['g-jelly', 1.14], spaghetti: ['g-spaghetti', 1.12], crabs: ['g-crabs', 1.02], gum: ['g-gum', 1.03], monkeys: ['g-monkeys', 1.08], whale: ['g-whale', .84], sneeze: ['g-sneeze', 1.02],
      slip: ['g-slip', 1.04], pie: ['g-pie', 1], dizzy: ['g-dizzy', 1.06], hide: ['g-hide', 1], beg: ['g-beg', .94], cry: ['g-cry', 1], run: ['g-run', 1]
    },
    attacks: {
      safe: [
        { id: 'coconut', name: 'Coconut', pic: 'i-coconut', fx: 'lob', snd: 'coconut', pose: 'ears', say: ['Arrrgh! My beard! My beautiful beard!', 'Arrr! Who threw that? Walk the plank!'] },
        { id: 'banana', name: 'Banana skin', pic: 'i-banana', fx: 'slide', snd: 'banana', pose: 'slip', say: ['Arrr! My hat! Where\'s my pirate hat?', 'Arrr! Stop that, ye scallywags!'] },
        { id: 'balloon', name: 'Water balloon', pic: 'i-balloon', fx: 'lob', snd: 'waterballoon', pose: 'wet', spin: 1, say: ['Shiver me timbers! I\'m all wet!'] },
        { id: 'feather', name: 'Tickly feather', pic: 'i-feather', fx: 'tickle', snd: 'feather', pose: 'tickle', say: ['Har har, hee hee! Stop! Stop, matey!'] },
        { id: 'jelly', name: 'Wobbly jelly', pic: 'i-jelly', fx: 'plop', snd: 'jelly', pose: 'jelly', say: ['Arrr! There\'s jelly on my pirate hat!'] }],
      strong: [
        { id: 'pie', name: 'Cream pie', pic: 'i-pie', fx: 'lob', snd: 'splat', pose: 'pie', spin: 0, say: ['Blow me down! A pie in my face! Mmm, yummy!'] },
        { id: 'duck', name: 'Duck cannon', pic: 'i-duck', shot: 'i-duckling', fx: 'volley', snd: 'duck', pose: 'shock', say: ['Arrr! Who threw that? Walk the plank!', 'Arrr, har har! That tickles!'] },
        { id: 'spaghetti', name: 'Spaghetti bucket', pic: 'i-spaghetti', fx: 'plop', sz: 4, snd: 'spaghetti', pose: 'spaghetti', say: ['Arrr! Spaghetti? This pirate wanted pizza!'] },
        { id: 'crabs', name: 'Crab attack', pic: 'i-crabs', fx: 'walk', sz: 4.4, y: 88, snd: 'crabs', pose: 'crabs', say: ['Ow, ow, arrr! Crabs on my bottom!'] },
        { id: 'gum', name: 'Giant bubble gum', pic: 'i-gum', fx: 'grow', snd: 'gum', pose: 'gum', say: ['Arrrgh! Help! This pirate is stuck!'] }],
      lucky: [
        { id: 'parrots', name: 'Parrot squad', pic: 'i-parrots', fx: 'swarm', snd: 'parrots', pose: 'shock', say: ['Arrr! Stop that, ye scallywags!', 'Arrr, har har! That tickles!'] },
        { id: 'octopus', name: 'Giant octopus', pic: 'i-octopus', fx: 'rise', snd: 'octopus', pose: 'squirm', say: ['Arrr, har har! That tickles!', 'Nooooo! Blow me down! I can\'t take it!'] },
        { id: 'monkeys', name: 'Monkey gang', pic: 'i-monkeys', fx: 'run', sz: 4.8, y: 78, snd: 'monkeys', pose: 'monkeys', say: ['Come back, ye scurvy monkey! That\'s my hat!'] },
        { id: 'whale', name: 'Whale splash', pic: 'i-whale', fx: 'leap', snd: 'whale', pose: 'whale', say: ['Glub, glub! Man overboard! I can\'t swim!'] },
        { id: 'elephant', name: 'Elephant sneeze', pic: 'i-elephant', fx: 'sneeze', sz: 5.4, col: ['#a8d672', '#c9e8a0', '#8fc45a'], snd: 'sneeze', pose: 'sneeze', say: ['Yuck! Arrr! That\'s disgusting, elephant!'] }]
    },
    hold: [-.36, .8, .36],
    throws: [{ pic: 'i-sock', say: 'Arrr! My turn! Catch my smelly sock!' }, { pic: 'i-fish', say: 'Ahoy! Here comes a fish!' }, { pic: 'i-boot', say: 'Ahoy, mateys! Here comes my old boot!' }, { pic: 'i-cheese', say: 'Arrr! Do you like stinky cheese, matey?' },
      { pic: 'i-chicken', say: 'Yo ho ho! Catch my rubber chicken!' }, { pic: 'i-melon', say: 'Fire the cannon! Here comes a watermelon!' }],
    breakSnd: 'barrel',
    lines: {
      start: 'Ahoy, landlubbers! You want my treasure? Arrr! You have to beat me first!', super: 'Arrr, I can see ten parrots!', miss: 'Arrr! You moved! That\'s not fair, matey!', got: 'Yo ho ho! Got you, matey!',
      angry: ['Arrr! I\'m getting angry!', 'Arrrrr! Now I\'m very angry!', 'Arrrrrrr! That\'s it! I\'m really, really angry!'], again: 'Arrr! And one more!', bonk: 'Arrrgh! Ouch! That was mine!', cool: 'Phew! Yo ho ho. That\'s better.',
      hide: 'Har har! You can\'t hit a pirate in a barrel!', broke: 'Arrrgh! My barrel! That was my bed!', beg: 'Stop, me hearties! I\'ll give you my sandwich!', cry: 'Arrr! I want my teddy bear!', low: 'One more hit, and this pirate will cry!',
      move: 'Arrr? What\'s that noise? Oh no. Oh no, no, no!', last: 'Har har harrr! Tired, mateys? One last question!', win: 'Yo ho ho! I win! Try again, landlubbers?',
      beaten: 'Arrr, you win! Here\'s your treasure, me hearties!', party: 'Yo ho ho! Can I come to your party? Pirates can dance!'
    }
  },
  snow: {
    name: 'Mr Frost', who: 'frost', prize: 's-sack', prizeName: 'presents',
    pose: {
      laugh: [TH_SNOW.laugh, 1], point: [TH_SNOW.frost, 1], happy: [TH_SNOW.laugh, 1], sneaky: [TH_SNOW.frost, 1], annoyed: [TH_SNOW.annoyed, 1],
      ears: [TH_SNOW.ears, 1], squirm: [TH_SNOW.squirm, .84], shock: ['f-run', 1], beaten: [TH_SNOW.beaten, .54],
      wind: ['f-rwind', .99], throw: ['f-rthrow', .98], cross1: ['f-cross1', 1], cross2: ['f-cross2', 1], red1: ['f-red1', 1], red2: ['f-red2', 1.01], mad1: ['f-mad1', 1.01], mad2: ['f-mad2', 1.07], cool: ['f-cool', 1],
      marshmallow: ['f-marshmallow', 1], tinsel: ['f-tinsel', 1], earmuffs: ['f-earmuffs', 1], pudding: ['f-pudding', 1.12], hairdryer: ['f-hairdryer', 1.05], gingerbread: ['f-gingerbread', 1.03], penguins: ['f-penguins', .92], sleigh: ['f-sleigh', .86], bearhug: ['f-bearhug', 1.04],
      cocoa: ['f-cocoa', 1], jumper: ['f-jumper', 1.02], dizzy: ['f-dizzy', 1.04], hide: ['f-hide', .8], beg: ['f-beg', .94], cry: ['f-cry', 1], run: ['f-run', .98]
    },
    attacks: {
      safe: [
        { id: 'snowball', name: 'Snowball', pic: 's-snowball', fx: 'lob', snd: 'snowball', pose: 'ears', say: ['Ouch! My beautiful hair!', 'Who threw that?'] },
        { id: 'bells', name: 'Jingle bells', pic: 's-bells', fx: 'ring', snd: 'bells', pose: 'ears', say: ['Too jolly! My ears!', 'Hey! Stop that!'] },
        { id: 'marshmallow', name: 'Marshmallows', pic: 's-marshmallow', fx: 'shower', snd: 'marshmallow', pose: 'marshmallow', say: ['Oh no! I\'m a marshmallow man!'] },
        { id: 'tinsel', name: 'Tinsel tangle', pic: 's-tinsel', fx: 'wrap', snd: 'tinsel', pose: 'tinsel', say: ['Help! I\'m a Christmas tree!'] },
        { id: 'earmuffs', name: 'Fluffy earmuffs', pic: 's-earmuffs', fx: 'plop', snd: 'earmuffs', pose: 'earmuffs', say: ['Oh! They\'re so fluffy!'] }],
      strong: [
        { id: 'cocoa', name: 'Hot cocoa', pic: 's-cocoa', fx: 'lob', snd: 'cocoa', pose: 'cocoa', spin: 1, say: ['Hot cocoa? I hate hot cocoa! Mmm, it\'s yummy!', 'Yuck! That\'s warm!'] },
        { id: 'jumper', name: 'Christmas jumper', pic: 's-jumper', fx: 'lob', snd: 'jumper', pose: 'jumper', spin: 1, say: ['Not the Christmas jumper! It\'s too jolly!'] },
        { id: 'pudding', name: 'Christmas pudding', pic: 's-pudding', fx: 'plop', sz: 3.4, snd: 'pudding', pose: 'pudding', say: ['Pudding on my head? How rude!'] },
        { id: 'hairdryer', name: 'Hairdryer', pic: 's-hairdryer', fx: 'sneeze', sz: 4, y: 46, air: true, snd: 'hairdryer', pose: 'hairdryer', say: ['My hair! It\'s too big!'] },
        { id: 'gingerbread', name: 'Gingerbread army', pic: 's-gingerbread', fx: 'walk', sz: 4.4, y: 84, snd: 'gingerbread', pose: 'gingerbread', say: ['Cookies! Get off me!'] }],
      lucky: [
        { id: 'reindeer', name: 'Reindeer run', pic: 's-reindeer', fx: 'run', snd: 'reindeer', pose: 'squirm', say: ['Hey! Stop that!', 'Nooooo! I can\'t take it!'] },
        { id: 'snowman', name: 'Giant snowman', pic: 's-snowman', fx: 'drop', snd: 'snowman', pose: 'squirm', say: ['Nooooo! I can\'t take it!', 'Who threw that?'] },
        { id: 'penguins', name: 'Penguin party', pic: 's-penguins', fx: 'walk', sz: 5, y: 84, snd: 'penguins', pose: 'penguins', say: ['Penguins! You are my friends!'] },
        { id: 'sleigh', name: 'Santa\'s sleigh', pic: 's-sleigh', shot: 's-present', fx: 'flyby', snd: 'sleigh', pose: 'sleigh', say: ['Too many presents! Help!'] },
        { id: 'bear', name: 'Polar bear hug', pic: 's-bear', fx: 'walk', sz: 5.6, y: 66, snd: 'bearhug', pose: 'bearhug', say: ['Put me down, you big bear!'] }]
    },
    hold: [-.34, .75, .34],
    throws: [{ pic: 's-sock', say: 'My turn! Catch my frozen sock!' }, { pic: 's-bigball', say: 'Here comes a big snowball!' }, { pic: 's-sprouts', say: 'Here come my cold sprouts!' }, { pic: 's-icecream', say: 'Do you want some ice cream?' },
      { pic: 's-turkey', say: 'Catch my frozen turkey!' }, { pic: 's-mitten', say: 'Here comes my wet mitten!' }],
    breakSnd: 'icewall',
    lines: {
      start: 'Ha ha ha! You want the presents? You have to beat me first!', super: 'I can see ten snowmen!', miss: 'What? You moved! That\'s not fair!', got: 'Ha ha! Got you!',
      angry: ['Hmph! I\'m getting angry!', 'Grrr! Now I\'m very angry!', 'That\'s it! I\'m really, really angry!'], again: 'And one more!', bonk: 'Ouch! That was mine!', cool: 'Phew! I\'m cool again.',
      hide: 'You can\'t hit me behind my ice wall!', broke: 'Oh no! My wall! It took me all day!', beg: 'Stop, stop! I\'ll give you my ice cream!', cry: 'I want my teddy bear!', low: 'One more hit and I\'ll cry!',
      move: 'What\'s that noise? Oh no. Oh no, no, no!', last: 'Ha ha! Are you tired? One last question!', win: 'Ha ha! I win! Do you want to try again?',
      beaten: 'OK, OK! You win! Here are the presents!', party: 'This jumper is so warm. Can I stay for Christmas?'
    }
  }
};

/** Boss battle's recorded sounds and music (sounds/boss/, ElevenLabs), through the game's Web Audio. */
const BossAudio = (() => {
  const cache = {}, peaks = {}, MIX = { full: .38, soft: .18, low: .13 }; let mus = null, want = '', now = 'full', musOn = true;
  function load(f) {
    const a = Sfx.ac; if (!a) return Promise.reject(new Error('no audio'));
    if (!cache[f]) cache[f] = fetch('sounds/boss/' + f + '.mp3?v=' + (typeof BUILD !== 'undefined' ? BUILD : '')).then(r => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); })
      .then(b => new Promise((res, rej) => a.decodeAudioData(b, res, rej))).catch(e => { delete cache[f]; throw e; });
    return cache[f];
  }
  function play(f, v) {
    if (!O.sound || !Sfx.ac) return;
    load(f).then(b => {
      const a = Sfx.ac; if (!O.sound) return; if (a.state !== 'running') a.resume();
      const s = a.createBufferSource(), g = a.createGain(); if (!peaks[f]) { const d = b.getChannelData(0); let m = .01; for (let i = 0; i < d.length; i++) { const x = Math.abs(d[i]); if (x > m) m = x; } peaks[f] = m; }
      g.gain.value = Math.min(v || 1.5, .44 / peaks[f]); s.buffer = b;   // never loud enough to clip (Sfx.out adds x1.6): no harsh sounds
      s.connect(g); g.connect(Sfx.out || a.destination); s.start();
    }).catch(() => { /* no sound: the game goes on */ });
  }
  const level = () => (O.sound && musOn ? MIX[now] : 0.0001);
  function stopMusic(fade) {
    want = ''; const m = mus; mus = null; if (!m) return;
    try { const t = Sfx.ac.currentTime, f = fade || .25; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(.0001, t, f / 3); m.s.stop(t + f + .1); } catch (e) { /* ignore */ }
  }
  /** A track from its start; battle tracks then go round and round between their loop points. */
  function music(k) {
    if (want === k) return; stopMusic(.3); want = k; if (!musOn || !Sfx.ac) return;
    load('music-' + k).then(b => {
      if (want !== k) return; const a = Sfx.ac, s = a.createBufferSource(), g = a.createGain(), lp = BOSS_LOOPS[k];
      s.buffer = b; if (lp) { s.loop = true; s.loopStart = lp[0]; s.loopEnd = lp[1]; }
      g.gain.value = level(); s.connect(g); g.connect(Sfx.out || a.destination); s.start(); mus = { s, g };
    }).catch(() => { /* no music */ });
  }
  /** Music volume: 'full', 'soft' (a question is open) or 'low' (someone is talking). */
  function mix(k) { now = MIX[k] ? k : 'full'; if (mus) try { mus.g.gain.setTargetAtTime(level(), Sfx.ac.currentTime, .12); } catch (e) { /* ignore */ } }
  return {
    play, music, mix, stopMusic, setMusic(on) { musOn = on; },
    preload(list) { if (Sfx.ac && O.sound) list.forEach(f => load(f).catch(() => {})); },
    tick() { mix(now); },   // the sound button was tapped
    free() { stopMusic(.3); Object.keys(cache).filter(k => /^music/.test(k)).forEach(k => delete cache[k]); }
  };
})();

const BossBattle = { next: null,
  /** Treasure hunt's finale: the same words, map and question types, a short battle, team scores carried over. */
  finale(o) { this.next = o; if (!Runner.start('boss', o.set)) this.next = null; } };

Games.register((() => {
  let c = null, st = null, T = null;
  const HP = { short: 20, normal: 36, long: 54 }, CHARGE = 5, RAGE = 3, KIND = { safe: ['Safe', 'Easier question', '2'], strong: ['Strong', 'Harder question', '3'], lucky: ['Lucky', 'Any question', '1–5'] };
  const KINDS = [['flash', 'Quick flash'], ['blur', 'Blur reveal'], ['speed', 'Speed race'], ['order', 'Memory order'], ['say', 'Say it'], ['choose', 'Choose A–D'], ['spell', 'Write it'], ['unscramble', 'Unscramble'], ['sgap', 'Missing word'], ['sbridge', 'Rope bridge']];
  const src = k => BOSS_ART[k] || k, B = () => st.boss;
  const wait = ms => new Promise(r => c.later(r, ms));          // never ends if the game is closed, so nothing runs on
  const NEVER = new Promise(() => {});                           // the same for someone who was talking when the game was closed
  const img = (k, cls) => h('img', { src: src(k), class: cls || '', alt: '', draggable: 'false' });
  const heart = () => { const d = h('i', { class: 'bb-heart' }); d.innerHTML = '<svg viewBox="0 0 32 29"><path d="M16 27C6 19 2 14 2 9a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 5-4 10-14 18z"/></svg>'; return d; };
  const btn = (label, fn, cls) => h('button', { class: 'g-btn ' + (cls || ''), onclick: fn }, label);
  /** Wait for one of these buttons: [[label, value, class], …]. */
  const askBtns = (...list) => new Promise(r => { st.foot.replaceChildren(...list.filter(Boolean).map(([l, v, cls]) => btn(l, () => { st.foot.replaceChildren(); c.sfx('select'); r(v); }, cls))); });

  /* ----- the boss ----- */
  function pose(k, move) {
    const p = B().pose[k] || B().pose.laugh, im = st.bossImg; st.poseK = k;
    if (im.dataset.k !== k) { im.src = src(p[0]); im.dataset.k = k; im.style.height = p[1] * 100 + '%'; }
    st.bossEl.className = 'bb-boss' + (st.p3 && !st.anger ? ' scared' : ''); steam(0); if (st.hold) { st.hold.remove(); st.hold = null; }
    if (move) { void st.bossEl.offsetWidth; st.bossEl.classList.add(move); }
  }
  /** Puffs of steam from his head: 0 none, 1 a little, 2 from both ears, 3 boiling over. */
  function steam(n) {
    if (!st.steamEl) { st.steamEl = h('div', { class: 'bb-steam' }, [0, 1, 2, 3].map(i => h('img', { src: src('steam'), alt: '', draggable: 'false', style: '--i:' + i }))); st.bossEl.append(st.steamEl); }
    st.steamEl.dataset.n = n;
  }
  /** He says a line (bubble + recording). Resolves when he has finished. */
  async function say(text) {
    if (!text) return; const S = st, my = ++S.sayN; S.bub.textContent = text; S.bub.classList.remove('on'); void S.bub.offsetWidth; S.bub.classList.add('on'); BossAudio.mix('low');
    await ChunkVoice.say(B().who, text);
    if (st !== S) return NEVER; if (my !== S.sayN) return; BossAudio.mix(S.qOpen ? 'soft' : 'full');
    c.later(() => { if (my === S.sayN) S.bub.classList.remove('on'); }, 1100);
  }
  const hush = () => { st.sayN++; st.bub.classList.remove('on'); ChunkVoice.stop(); BossAudio.mix(st.qOpen ? 'soft' : 'full'); };
  const label = t => { const S = st; st.sayN++; return ChunkVoice.say('narrator', t).then(() => (st === S ? undefined : NEVER)); };
  const turnAbout = list => { const k = list[0]; st.said[k] = (st.said[k] || 0) + 1; return list[(st.said[k] - 1) % list.length]; };
  function msg(t) { st.msg.replaceChildren(...(t ? [T && st.showTeam ? h('b', { class: 'bb-team', style: '--tc:' + T.cols[T.turn] }, T.names[T.turn]) : '', h('span', null, t)] : [])); st.msg.classList.toggle('on', !!t); }
  /** How he stands while the class chooses. */
  function idle() {
    const a = Math.min(2, st.anger); if (!a || st.shield) calm(); else pose((a === 1 ? 'cross' : 'red') + (1 + st.n % 2), a === 1 ? 'idle' : 'fume');
    steam(a);
  }
  function calm() { pose(st.shield ? 'hide' : st.p3 ? (st.hp <= 6 ? 'beg' : 'squirm') : st.p2 ? 'annoyed' : ['laugh', 'point', 'sneaky'][st.n % 3], 'idle'); }
  function big(t, cls) { const e = h('div', { class: 'bb-big ' + (cls || '') }, t); st.scene.append(e); c.later(() => e.remove(), 1500); }

  /* ----- health, hearts, super move meter ----- */
  function draw() {
    const pc = Math.max(0, st.hp / st.max); st.bar.style.width = pc * 100 + '%'; st.barWrap.dataset.lv = pc > 2 / 3 ? 'a' : pc > 1 / 3 ? 'b' : 'c';
    st.hpTxt.textContent = Math.max(0, st.hp) + ' / ' + st.max; c.later(() => { st.ghost.style.width = pc * 100 + '%'; }, 450);
    if (st.heartsEl) [...st.heartsEl.children].forEach((e, i) => e.classList.toggle('off', i >= st.hearts));
    [...st.pips.children].forEach((e, i) => e.classList.toggle('on', i < st.charge));
    st.rage.dataset.n = st.anger; [...st.ragePips.children].forEach((e, i) => e.classList.toggle('on', i < st.anger));
    st.undoBtn.hidden = !st.hist.length || !st.choosing;
  }
  function burst(x, y, n, own) {
    const cols = own || ['#ffd23f', '#ffffff', '#ff8c1a', '#4cc9f0'], box = h('div', { class: 'bb-burst' + (own ? ' wet' : ''), style: 'left:' + x + '%;top:' + y + '%' });
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .4, d = 2.2 + Math.random() * 2.4; box.append(h('i', { style: 'background:' + cols[i % cols.length] + ';--x:calc(var(--su)*' + (Math.cos(a) * d).toFixed(2) + ');--y:calc(var(--su)*' + (Math.sin(a) * d).toFixed(2) + ')' })); }
    st.scene.append(box); c.later(() => box.remove(), 800);
  }
  function damage(d, strong) {
    st.hp = Math.max(0, st.hp - d); draw(); burst(BX, BY, strong ? 22 : 12);
    const e = h('div', { class: 'bb-num' + (strong ? ' big' : '') }, '−' + d); e.style.right = 3 + Math.random() * 4 + '%'; st.scene.append(e); c.later(() => e.remove(), 1300);
    st.scene.classList.remove('shake', 'shake2'); void st.scene.offsetWidth; st.scene.classList.add(strong ? 'shake2' : 'shake');
  }

  /* ----- things that fly (Web Animations; positions in % of the scene) ----- */
  const BX = 72, BY = 48, FLOOR = 90;
  function flyer(k, size, cls) { const e = h('div', { class: 'bb-fly ' + (cls || ''), style: '--s:' + size }, img(k)); st.scene.append(e); return e; }
  /** Move e along points [[x, y, scale, turn°], …] (arc = extra height in the middle, in %), then take it away unless keep. */
  function path(e, pts, ms, o) {
    o = o || {}; const W = st.scene.clientWidth, H = st.scene.clientHeight, N = 14, fr = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(t)), f = t - a, p = pts[a], q = pts[a + 1], m = j => (p[j] === undefined ? (j === 2 ? 1 : 0) : p[j]) * (1 - f) + (q[j] === undefined ? (j === 2 ? 1 : 0) : q[j]) * f;
      fr.push({ transform: 'translate(' + (m(0) * W / 100).toFixed(1) + 'px,' + ((m(1) - (o.arc || 0) * 4 * (i / N) * (1 - i / N)) * H / 100).toFixed(1) + 'px) translate(-50%,-50%) scale(' + (m(2) * (o.flip ? -1 : 1)).toFixed(3) + ',' + m(2).toFixed(3) + ') rotate(' + m(3).toFixed(0) + 'deg)' });
    }
    if (e.animate) e.animate(fr, { duration: ms, easing: o.ease || 'linear', fill: 'forwards' }); else e.style.transform = fr[N].transform;
    if (!o.keep) c.later(() => e.remove(), ms + 20);
    return wait(ms);
  }
  /** The attack's animation. Resolves at the moment it hits him. slow = the last hit, in slow motion. */
  async function launch(a, slow) {
    const z = slow ? 2.3 : 1, S = st; BossAudio.play('throw', 1.6);
    if (slow) S.world.classList.add('zoom');
    if (a.fx === 'lob') await path(flyer(a.pic, 2.4), [[14, 92, .7, 0], [BX, 36, 1.15, a.spin === 0 ? 0 : a.spin ? 380 : 720]], 720 * z, { arc: 26 });
    else if (a.fx === 'slide') await path(flyer(a.pic, 1.9), [[6, FLOOR, 1, -8], [40, FLOOR, 1, 8], [BX, FLOOR - 2, 1, 0]], 760 * z, { ease: 'ease-out' });
    else if (a.fx === 'ring') {
      const e = flyer(a.pic, 3); await path(e, [[14, 92, .6], [BX - 20, 30, 1.15]], 520 * z, { arc: 14, keep: true });
      path(e, [[BX - 20, 30, 1.15, -18], [BX - 20, 30, 1.15, 18], [BX - 20, 30, 1.15, -18], [BX - 20, 30, 1.15, 18], [BX - 20, 30, 1.15, 0]], 1100);
    } else if (a.fx === 'volley') {
      const can = flyer(a.pic, 4.2); path(can, [[-12, 80], [13, 80]], 320, { keep: true, ease: 'ease-out' }); await wait(420);
      for (let i = 0; i < 5; i++) c.later(() => { path(flyer(a.shot, 1.5), [[22, 70, .8, 0], [BX + (i % 3 - 1) * 4, 34 + i * 7, 1, 360]], 560 * z, { arc: 14 }); can.classList.remove('kick'); void can.offsetWidth; can.classList.add('kick'); }, i * 130);
      c.later(() => can.remove(), 1900 * z); await wait(540 * z);
    } else if (a.fx === 'swarm') {
      const e = flyer(a.pic, 4); await path(e, [[-12, 30], [BX - 4, 30]], 720 * z, { keep: true });
      path(e, [[BX - 4, 30], [112, 12]], 420, { keep: true }).then(() => path(e, [[112, 34], [BX, 34], [30, 10], [-14, 4]], 1100, { flip: true }));
    } else if (a.fx === 'rise') {
      const e = flyer(a.pic, 5.6); await path(e, [[BX - 17, 128, 1], [BX - 13, 62, 1.1], [BX - 11, 66, 1.1]], 640 * z, { keep: true, ease: 'ease-out' });
      path(e, [[BX - 11, 66, 1.1, -7], [BX - 11, 66, 1.1, 7], [BX - 11, 66, 1.1, -7], [BX - 11, 66, 1.1, 5]], 1100, { keep: true }).then(() => path(e, [[BX - 11, 66, 1.1], [BX - 14, 130, 1]], 420));
    } else if (a.fx === 'run') {
      const y = a.y || 78, e = flyer(a.pic, a.sz || 5.4, 'gallop'); await path(e, [[-18, y], [BX - 8, y]], 820 * z, { keep: true }); path(e, [[BX - 8, y], [125, y]], 480);
    } else if (a.fx === 'walk') {          // runs up and stays with him (it's in his picture)
      await path(flyer(a.pic, a.sz, 'gallop'), [[-18, a.y], [BX - 6, a.y]], 1000 * z);
    } else if (a.fx === 'plop') {          // up, over, and down on his head
      await path(flyer(a.pic, a.sz || 3), [[14, 96, .6, 0], [44, 12, 1, 0], [BX, 4, 1.1, 0], [BX, 27, 1.1, 0]], 860 * z);
    } else if (a.fx === 'tickle') {
      const e = flyer(a.pic, 3); await path(e, [[12, 96, .7, 0], [BX - 9, 56, 1.1, 20]], 520 * z, { arc: 16, keep: true });
      await path(e, [[BX - 9, 56, 1.1, 20], [BX - 5, 60, 1.1, -25], [BX - 9, 64, 1.1, 20], [BX - 4, 56, 1.1, -25], [BX - 8, 60, 1.1, 10]], 620 * z);
    } else if (a.fx === 'wrap') {
      const e = flyer(a.pic, 3.2); await path(e, [[12, 96, .6, 0], [BX - 12, 40, 1, 180]], 480 * z, { arc: 14, keep: true });
      await path(e, [[BX - 12, 36, 1, 180], [BX + 12, 44, .8, 300], [BX - 12, 52, 1.1, 420], [BX + 12, 60, .8, 540], [BX - 10, 66, 1.1, 660], [BX, 60, 1, 720]], 760 * z);
    } else if (a.fx === 'grow') {
      await path(flyer(a.pic, 5), [[12, 92, .2, 0], [30, 58, .5, 10], [52, 46, .85, -8], [BX - 4, 48, 1.25, 4]], 1150 * z, { ease: 'ease-in' });
    } else if (a.fx === 'shower') {
      for (let i = 0; i < 5; i++) c.later(() => st === S && path(flyer(a.pic, 1.9), [[8 + i * 6, 98, .7, 0], [BX + (i % 3 - 1) * 5, 30 + i * 8, 1, 300 + i * 60]], 560 * z, { arc: 22 }), i * 110);
      await wait(600 * z);
    } else if (a.fx === 'leap') {
      path(flyer(a.pic, 6), [[-16, 108, .9, -28], [24, 46, 1, -18], [52, 24, 1.05, 4], [BX, 40, 1.1, 34], [BX + 8, 120, 1.1, 60]], 1300 * z); await wait(950 * z);
      const blue = ['#7cc8ee', '#ffffff', '#3b9fe0', '#bfe6fb']; burst(BX, 70, 26, blue); burst(BX - 8, 84, 20, blue); burst(BX + 8, 84, 20, blue);
    } else if (a.fx === 'sneeze') {        // comes in from the left and blows at him (elephant, hairdryer)
      const y = a.y || 64, e = flyer(a.pic, a.sz); await path(e, [[-22, y], [27, y]], 560 * z, { keep: true, ease: 'ease-out' });
      if (!a.air) await path(e, [[27, y, 1, 0], [24, y, 1.04, -7], [23, y, 1.06, -9]], 420 * z, { keep: true });
      path(e, [[27, y, 1.05, 4], [26, y, 1.05, -2], [27, y, 1.05, 4], [26, y, 1.05, -2], [27, y, 1, 0]], 800, { keep: true }).then(() => path(e, [[27, y], [-26, y]], 480));
      for (let i = 0; i < 7; i++) c.later(() => { if (st !== S) return; if (a.air) path(flyer('steam', 1.5), [[42, y - 6, .4, 0], [BX, 34 + i % 3 * 12, 1.1, 60]], 420); else burst(44 + i * 4, y - 8 + i % 3 * 3, 8, a.col); }, i * 70);
      await wait(a.air ? 620 * z : 420 * z);
    } else if (a.fx === 'flyby') {         // Santa flies over and drops presents on him
      path(flyer(a.pic, 4.6), [[-18, 48, .9, -4], [40, 36, 1, 0], [BX, 33, 1, 0], [122, 22, .9, -10]], 1700 * z);
      for (let i = 0; i < 6; i++) c.later(() => st === S && path(flyer(a.shot, 1.5), [[BX - 16 + i * 4, 40, .8, 0], [BX - 7 + i * 3, 62 + i % 2 * 12, 1.1, i % 2 ? 200 : -200]], 420, { ease: 'ease-in' }), (700 + i * 95) * z);
      await wait(1180 * z);
    } else {   // drop
      const e = flyer(a.pic, 5.4); await path(e, [[BX, -30], [BX, 48]], 480 * z, { keep: true, ease: 'ease-in' });
      path(e, [[BX, 48], [BX + 6, 30, 1, 25], [118, 60, 1, 160]], 800);
    }
    if (st === S && slow) c.later(() => S.world.classList.remove('zoom'), 700);
  }

  /* ----- choose an attack ----- */
  /** One attack of each kind. Each kind has its own shuffled pile; a new pile starts with the ones the class hasn't used yet. */
  function deal() { st.hand = ['safe', 'strong', 'lucky'].map(k => Object.assign({ kind: k }, draw1(k, B().attacks[k], a => st.used.includes(a.id)))); }
  function draw1(k, all, old) {
    const bag = st.bag[k] = st.bag[k] || [];
    if (!bag.length) { const l = shuffle(all.slice()); const late = st.lastOf[k] || []; if (old) l.sort((a, b) => old(a) - old(b)); l.sort((a, b) => late.includes(a) - late.includes(b)); bag.push(...l); }   // the last two wait longest
    const a = bag.shift(); st.lastOf[k] = [a, ...(st.lastOf[k] || [])].slice(0, 2); return a;
  }
  function choose() {
    return new Promise(res => {
      msg('Choose your attack!'); let done = false; st.choosing = true;
      const pick = (a, el) => {
        if (done) return; done = true; st.choosing = false; c.sfx('select'); st.undoBtn.hidden = true;
        [...st.cards.children].forEach(x => x.classList.add(x === el ? 'go' : 'bye')); hush();
        c.later(() => { st.cards.replaceChildren(); msg(''); res(a); }, 380);
      };
      st.undoPick = () => { if (done) return; done = true; st.choosing = false; st.cards.replaceChildren(); msg(''); res('undo'); };
      st.cards.replaceChildren(...st.hand.map((a, i) => { const K = KIND[a.kind], el = h('button', { class: 'bb-card k-' + a.kind, style: '--i:' + i, onclick: () => pick(a, el) }, h('b', { class: a.name.length > 15 ? 'long xlong' : a.name.length > 12 ? 'long' : '' }, a.name), img(a.pic), h('span', { class: 'bb-hit' }, K[2]), h('small', null, h('em', null, K[0]), K[1])); return el; }));
      draw();
    });
  }

  /* ----- the question: the same challenges as Treasure hunt ----- */
  /** Safe = the easiest ticked type that suits the word, Strong = the hardest, Lucky = any. */
  function kindFor(it, how) {
    const env = { speak: c.canSpeak, pool: st.pool }, can = Object.values(TH_CHALLENGES).filter(ch => ch.word && ch.can(it, env)).map(ch => ch.id);
    const want = [].concat(st.kinds).filter(k => can.includes(k)), rk = k => TH_CHALLENGES[k].rank || 1;
    if (!want.length) return can.includes('say') ? 'say' : can[0] || 'read';
    const r = want.map(rk), lo = Math.min(...r), hi = Math.max(...r);
    let list = how === 'safe' ? want.filter(k => rk(k) === lo) : how === 'strong' ? want.filter(k => (hi > 1 ? rk(k) >= 2 : true)) : want;
    if (list.length > 1) list = list.filter(k => k !== st.lastKind);
    return (st.lastKind = list[rnd(list.length)]);
  }
  function nextWord() { if (!st.deck.length) { st.deck = shuffle(st.pool.slice()); if (st.deck.length > 1 && st.deck[st.deck.length - 1] === st.it) st.deck.reverse(); } return (st.it = st.deck.pop()); }
  /** Resolves true (right), false (wrong) or null (back to the attacks). */
  function ask(a, how, o) {
    o = o || {}; const S = st; S.qOpen = true; BossAudio.mix('soft'); c.sfx('open');
    return new Promise(res => {
      const it = a && a.item || nextWord(); if (a) a.item = it;
      const q = {
        c, it, w: c.word(it), pool: S.pool, x: { id: '', item: it, cat: { name: '', pool: S.pool } }, body: h('div', { class: 'jp-body' }), answer: h('div', { class: 'jp-answer' }), task: '', opts: [], extra: [], revealed: false,
        team: T ? T.turn : -1, level: 5, stars: 0, mem: S.mem, eiken: false, mapClue: () => null, live: () => st === S && S.q === q,
        timer(fn, ms) { if (S.qT) clearTimeout(S.qT); S.qT = fn ? c.later(fn, ms) : 0; },
        setTask(t) { q.task = t; const e = q.head && q.head.querySelector('.jp-task'); if (e) e.textContent = t; },
        gate: (k, go) => thStartGate(c, q.body, k, go)
      };
      q.reveal = () => {
        if (q.revealed) return; q.revealed = true; if (q.stop) { const f = q.stop; q.stop = null; f(); }
        if (q.onReveal) q.onReveal();
        else { q.answer.textContent = q.w; q.opts.forEach(b => b.classList.add(b._ok ? 'good' : 'dim')); c.say(it); q.body.querySelectorAll('.th-hide').forEach(e => e.classList.remove('th-hide')); q.body.querySelectorAll('.th-blur').forEach(e => e.classList.add('clear')); }
        if (q.showBtn) q.showBtn.remove();
      };
      q.done = t => { if (t != null) q.answer.textContent = t; q.revealed = true; if (q.showBtn) q.showBtn.remove(); };
      S.q = q; (TH_CHALLENGES[o.kind || kindFor(it, how)] || TH_CHALLENGES.read).build(q);
      const shut = v => { if (S.q !== q) return; q.timer(null); if (q.close) q.close(); Speech.stop(); over.remove(); S.q = null; S.qOpen = false; BossAudio.mix('full'); if (v !== null) c.record(it, v); res(v); };
      q.showBtn = btn('Show the answer', q.reveal, 'pri');
      q.head = h('div', { class: 'jp-head' }, o.noBack ? '' : btn('Back', () => shut(null), 'sm'), a && a.pic ? h('div', { class: 'bb-qa' }, img(a.pic), h('span', null, a.name)) : h('div', { class: 'bb-qa' }, h('span', null, o.title || '')),
        h('div', { class: 'jp-task' }, q.task), T && h('b', { class: 'th-who', style: 'background:' + T.cols[T.turn] }, T.names[T.turn]));
      q.foot = h('div', { class: 'jp-foot' }, q.extra, q.revealed ? null : q.showBtn, btn('Wrong', () => shut(false), 'th-no'), btn(o.yes || 'Right: attack!', () => shut(true), 'th-yes'));
      const over = h('div', { class: 'jp-q th-q bb-q ' + (q.cls || '') }, q.head, q.body, !q.opts.length && !q.noAnswer && q.answer, q.foot);
      S.area.append(over); if (q.shown) q.shown();
    });
  }

  /* ----- right: hit him ----- */
  /** Lucky attack: the number runs round 1–5 until someone taps Stop (or after 4 seconds). */
  function spin() {
    return new Promise(res => {
      let n = 1 + rnd(5), on = true; const num = h('b', null, n), box = h('div', { class: 'bb-spin' }, num); st.scene.append(box); msg('Shout "Stop!"'); st.msg.classList.add('top');
      const stop = () => { if (!on) return; on = false; st.foot.replaceChildren(); msg(''); st.msg.classList.remove('top'); box.classList.add('stop'); c.sfx('reelstop'); c.later(() => { box.remove(); res(n); }, 900); };
      const step = () => { if (!on) return; n = n % 5 + 1; num.textContent = n; c.sfx('wtick'); c.later(step, 75); }; step(); c.later(stop, 4000);
      st.foot.replaceChildren(btn('Stop!', stop, 'pri bb-stop'));
    });
  }
  async function strike(a, bonus) {
    if (!st.used.includes(a.id)) st.used.push(a.id);
    let d = a.kind === 'safe' ? 2 : a.kind === 'strong' ? 3 : await spin();
    const sup = !bonus && Math.random() < 1 / 6; if (sup) d *= 2;
    const sh = st.shield; if (sh) d = Math.max(1, Math.floor(d / 2));
    const last = !bonus && d >= st.hp; await launch(a, last);
    BossAudio.play(sh ? B().breakSnd : a.snd);
    st.shield = false; pose(sh ? 'shock' : a.pose, 'hurt'); if (bonus) { big('+' + d); burst(BX, BY, 14); } else damage(d, sup || last || d >= 4);
    if (T) T.add(T.turn, d);
    if (last) { if (T) T.add(T.turn, 3); return; }
    if (sup) { await wait(350); big('Super hit!', 'gold'); BossAudio.play('super', 1.3); label('Super hit!'); await wait(1000); pose(sh ? 'shock' : 'dizzy', 'sway'); }
    const p = say(sh ? B().lines.broke : sup ? B().lines.super : turnAbout(a.say)); await Promise.race([p.then(() => wait(250)), wait(5000)]); await wait(250);
  }

  /* ----- the anger meter, and how he fights back ----- */
  /** Another hit: one step angrier. At the top he boils over and attacks. */
  async function anger(n) {
    if (st.hp <= 0) return; st.anger = Math.min(RAGE, st.anger + (n || 1)); draw();
    if (st.anger >= RAGE) return attack(); BossAudio.play('steam1', 1.6); st.huff = st.anger;
  }
  /** Boiling over → throw (twice in the last third) → cool down. */
  async function attack() {
    const S = st, hid = S.shield; S.anger = RAGE; S.atk = S.n; draw(); S.boils++; hush(); BossAudio.play('steam2', 1.7);
    pose(S.boils % 2 ? 'mad1' : 'mad2', 'rage'); steam(3); S.scene.classList.remove('shake'); void S.scene.offsetWidth; S.scene.classList.add('shake');
    if (S.boils === 1) { big('Look out!', 'gold'); await label('Look out! He\'s angry!'); } else { c.later(() => BossAudio.play('stamp', 1.3), 250); await wait(500); }
    if (S.boils % 2) await Promise.race([say(B().lines.angry[2]), wait(4500)]); else await wait(700);
    await fightBack(false); if (S.p3 && S.hp > 0 && (T || !S.limit || S.hearts > 0)) await fightBack(true);
    S.anger = 0; S.shield = hid; draw(); pose('cool', 'sway'); BossAudio.play('cool', 1.6); await Promise.race([say(B().lines.cool), wait(3700)]);
  }
  const ARROW = up => { const d = h('i', { class: 'bb-arrow' }); d.innerHTML = '<svg viewBox="0 0 40 40"><path d="' + (up ? 'M20 4l15 17h-9v15H14V21H5z' : 'M20 36L5 19h9V4h12v15h9z') + '"/></svg>'; return d; };
  async function fightBack(again) {
    const w = draw1('throws', B().throws), H = st.bossEl.clientHeight, o = B().hold; pose('wind', 'windup'); steam(2);
    st.hold = h('img', { class: 'bb-hold', src: src(w.pic), alt: '', draggable: 'false', style: 'left:' + o[0] * H + 'px;bottom:' + o[1] * 100 + '%;height:' + o[2] * 100 + '%' }); st.bossEl.append(st.hold);
    const talk = say(again ? B().lines.again : w.say); await Promise.race([talk, wait(again ? 1100 : 1400)]);
    msg('Duck or jump?');
    const pick = await new Promise(r => { st.cards.replaceChildren(...['duck', 'jump'].map(k => h('button', { class: 'bb-dodge ' + k, onclick: () => { st.cards.replaceChildren(); r(k); } }, ARROW(k === 'jump'), k === 'duck' ? 'Duck!' : 'Jump!'))); });
    hush(); msg(''); big(pick === 'duck' ? 'Duck!' : 'Jump!', 'gold'); label(pick === 'duck' ? 'Duck!' : 'Jump!'); await wait(1150);
    const low = Math.random() < .5, safe = (pick === 'jump') === low, y = low ? 84 : 20, e = flyer(w.pic, 3.4, 'front'); pose('throw', 'lunge'); BossAudio.play('throw', 1.6);
    await path(e, [[BX - 12, 42, .35, 0], [30, y, safe ? 1.5 : 2.2, -300]], 620, { keep: !safe });
    if (safe) {   // it misses, bounces back and bonks him
      path(flyer(w.pic, 3.4, 'front'), [[30, y, 1.5, -300], [-12, low ? 88 : 8, 1.7, -440]], 260); BossAudio.play('dodge', 1.8); big('Missed!', 'gold');
      pose('annoyed', 'stamp'); await wait(560); c.sfx('boing'); await path(flyer(w.pic, 3, 'front'), [[-10, low ? 80 : 14, 1.5, 0], [BX, 34, .8, 620]], 520, { arc: 12 });
      BossAudio.play('bonk', 1.8); pose('ears', 'hurt'); if (st.hp > 1) { damage(1); if (T) T.add(T.turn, 1); } else burst(BX, BY, 10);   // never the last hit: that's the class's
      await wait(250); await Promise.race([say(st.bonks++ % 2 ? B().lines.miss : B().lines.bonk), wait(3800)]);
    } else {
      BossAudio.play('squelch', 2); e.classList.add('splat'); st.scene.classList.remove('shake'); void st.scene.offsetWidth; st.scene.classList.add('shake');
      path(e, [[30, y, 2.2, -300], [30, y + 5, 2.1, -294], [28, 130, 2, -280]], 1100);
      if (T) T.add(T.turn, -1); else if (st.limit) { st.hearts = Math.max(0, st.hearts - 1); draw(); }
      await wait(300); pose(st.p3 ? 'laugh' : 'happy', 'dance'); await Promise.race([say(B().lines.got), wait(3000)]);
    }
    await wait(250);
  }

  /* ----- his health changes him ----- */
  async function phases() {
    if (st.hp <= 0) return;
    if (!st.p3 && st.hp <= st.max / 3) {
      st.p2 = st.p3 = true; st.shield = false; BossAudio.music(st.key + '-fast'); pose('beg', 'shiver'); await say(B().lines.beg); await wait(200); if (st.atk !== st.n) await attack();
    } else if (!st.p2 && st.hp <= st.max * 2 / 3) { st.p2 = true; st.shield = true; pose('hide', 'pop'); c.sfx('boing'); await say(B().lines.hide); }
  }
  /* ----- the super move: everyone names three pictures in 12 seconds ----- */
  async function superMove() {
    st.charge = 0; BossAudio.play('charge', 1.5); big('Super move!', 'gold'); pose('squirm', 'shiver'); label('Super move!'); await wait(1300); await Promise.race([say(B().lines.move), wait(4700)]);
    const S = st, vis = S.pool.filter(hasPic), list = shuffle((vis.length >= 3 ? vis : S.pool).slice()).slice(0, 3), SECS = 12;
    const hits = await new Promise(res => {
      let i = -1, n = 0, on = false, over = false; const bar = h('i'), pips = h('div', { class: 'gm-pips' }, list.map(() => h('i'))), view = h('div', { class: 'bb-sview' }), foot = h('div', { class: 'jp-foot' });
      const card = h('div', { class: 'jp-q bb-super' }, h('div', { class: 'bb-stop-row' }, pips, h('div', { class: 'bb-clock' }, bar)), view, foot); S.area.append(card); S.qOpen = true; BossAudio.mix('soft');
      const end = () => { if (over) return; over = true; S.qOpen = false; view.replaceChildren(h('div', { class: 'bb-sres' }, n + ' / ' + list.length)); foot.replaceChildren(); c.sfx(n ? 'fanfare' : 'aww'); c.later(() => { card.remove(); BossAudio.mix('full'); res(n); }, 1000); };
      const show = () => { if (++i >= list.length) return end(); const it = list[i]; on = true; view.replaceChildren(hasPic(it) ? pic(it, 'pfill') : h('div', { class: 'q-word' }, clueText(it) || c.word(it))); c.sfx('swish'); };
      const mark = ok => { if (!on || over) return; on = false; if (ok) { n++; pips.children[i].classList.add('on'); c.sfx('correct'); } else c.sfx('back'); show(); };
      view.append(h('div', { class: 'bb-sgate' }, h('b', null, 'Super move!'), h('p', null, 'Everyone! Say three words in ' + SECS + ' seconds.')));
      foot.append(btn('Go!', () => {
        foot.replaceChildren(btn('Skip', () => mark(false)), btn('Right', () => mark(true), 'th-yes'));
        bar.style.transition = 'width ' + SECS + 's linear'; requestAnimationFrame(() => { bar.style.width = '0%'; }); c.later(end, SECS * 1000); show();
      }, 'pri'));
    });
    if (hits === list.length && !T && st.limit && st.hearts < st.limit) { st.hearts++; draw(); BossAudio.play('heart', 1.6); big('+1 heart!', 'gold'); const e = st.heartsEl.children[st.hearts - 1]; e.classList.add('new'); c.later(() => e.classList.remove('new'), 1500); await label('Perfect! One more heart!'); await wait(200); }
    if (!hits) { pose('laugh', 'dance'); await wait(900); return draw(); }
    const all = shuffle(Object.values(B().attacks).flat().filter(a => a.fx === 'lob'));
    for (let i = 0; i < hits && st.hp > 0; i++) {
      const a = all[i % all.length], d = st.shield ? 1 : 2, last = d >= st.hp; await path(flyer(a.pic, 2.8), [[8 + i * 10, 96, .7], [BX, 38, 1.2, 420]], last ? 1300 : 430, { arc: 22 });
      BossAudio.play(st.shield ? B().breakSnd : a.snd); st.shield = false; pose(i % 2 ? 'ears' : a.pose, 'hurt'); damage(d, true); if (T) T.names.forEach((_, t) => T.add(t, d)); await wait(330);
    }
    draw(); if (st.hp > 0) { pose('dizzy', 'sway'); await Promise.race([say(B().lines.super), wait(3500)]); }
  }

  /* ----- the endings ----- */
  async function lastChance() {
    pose('laugh', 'dance'); big('Last chance!', 'gold'); label('Last chance!'); await wait(1200); await Promise.race([say(B().lines.last), wait(4600)]); hush();
    const ok = await ask(null, 'safe', { noBack: true, title: 'Last chance!', yes: 'Right!' });
    if (ok) { st.hearts = 2; draw(); BossAudio.play('cheer', 1.4); big('2 hearts!', 'gold'); pose('shock', 'hurt'); await wait(1600); return true; }
    BossAudio.stopMusic(.6); pose('happy', 'dance'); c.sfx('aww'); msg(B().name + ' wins!'); say(B().lines.win);
    if (await askBtns(['Finish', 'end'], ['Try again', 'again', 'pri']) === 'end') { c.finish(); return false; }
    hush(); msg(''); st.hearts = st.limit; st.hist = []; BossAudio.music(st.key + (st.p3 ? '-fast' : '')); draw(); return true;
  }
  /** Teams that have had fewer turns get one last shot while he runs away. */
  async function lastShots() {
    const most = Math.max(...st.turns); let left = st.turns.map((n, i) => (n < most ? i : -1)).filter(i => i >= 0); if (!left.length) return;
    left = T.names.map((_, i) => (T.turn + 1 + i) % T.n).filter(i => left.includes(i));
    for (const i of left) {
      T.setTurn(i); st.showTeam = true; pose('run', 'runaway'); BossAudio.play('scamper', 1.6); big('One last shot!', 'gold'); await wait(1550); deal(); const a = await pickLast(); if (await ask(a, a.kind, { noBack: true })) await strike(a, true); else { c.sfx('aww'); pose('run', 'runaway'); await wait(900); }
    }
    hush();
  }
  const pickLast = async () => { st.hist = []; const a = await choose(); return a; };
  async function victory() {
    const S = st, boss = B(); S.hist = []; draw(); BossAudio.stopMusic(1.2); await wait(700); pose('dizzy', 'sway'); await wait(1100);
    if (T) await lastShots();
    S.showTeam = false; msg(''); pose('beaten', 'fall'); c.sfx('drop'); await wait(450);
    const prize = h('div', { class: 'bb-prize' }, img(boss.prize)); S.scene.append(prize); c.sfx('jackpot'); burst(36, 70, 20); await Promise.race([say(boss.lines.beaten), wait(5200)]); await wait(300);
    party();
  }
  function party() {
    const S = st, boss = B(); hush(); if (S.fw) S.fw();
    const cv = h('canvas', { class: 'bb-fw' }), title = h('div', { class: 'bb-title' }, 'You beat ' + boss.name + '!'), bub = h('div', { class: 'bb-pbub' }, boss.lines.party), all = Object.values(boss.attacks).flat(), got = all.filter(a => S.used.includes(a.id)).length;
    // what the class has used; the rest stay shadows (a reason to play again)
    const shelf = h('div', { class: 'bb-shelf' }, h('b', null, got === all.length ? 'You used all ' + all.length + ' weapons!' : 'You used ' + got + ' of ' + all.length + ' weapons!'), h('div', null, all.map((a, i) => h('i', { class: S.used.includes(a.id) ? '' : 'no', style: '--i:' + i }, img(a.pic))))), foot = h('div', { class: 'bb-pfoot' }, shelf);
    const conf = h('div', { class: 'bb-conf' }, Array.from({ length: 46 }, (_, i) => h('i', { style: 'left:' + rnd(100) + '%;background:' + ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#fff', '#ec4899'][i % 6] + ';animation-delay:' + (Math.random() * 3).toFixed(2) + 's;animation-duration:' + (2.6 + Math.random() * 2).toFixed(2) + 's' })));
    const el = h('div', { class: 'bb-party' }, h('div', { class: 'bb-pbg', style: 'background-image:url(' + src('end-' + S.key) + ')' }), cv, conf, title, bub, foot); S.area.append(el);
    BossAudio.music(S.key + '-end'); BossAudio.play('cheer', 1.6); c.later(() => BossAudio.play('cheer', 1.1), 3400);
    S.fw = fireworks(cv);
    c.later(() => { bub.classList.add('on'); BossAudio.mix('low'); ChunkVoice.say(boss.who, boss.lines.party).then(() => { if (st === S) BossAudio.mix('full'); }); }, 2200);
    c.later(() => { foot.prepend(btn('Watch again', () => { el.remove(); party(); })); foot.append(btn(T ? 'Scores' : 'Finish', () => c.finish(), 'pri')); }, 3200);
  }
  /** Silent fireworks on a canvas. Returns the function that stops them. */
  function fireworks(cv) {
    const x = cv.getContext('2d'), COL = ['#ff5d5d', '#ffd23f', '#4ade80', '#60a5fa', '#f472b6', '#ffffff']; let on = true, sp = [], next = 0, last = performance.now();
    const frame = now => {
      if (!on || !cv.isConnected) return; const W = cv.clientWidth, H = cv.clientHeight, dt = Math.min(.05, (now - last) / 1000); last = now; if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H; x.clearRect(0, 0, W, H);
      if (now > next) { next = now + 420 + Math.random() * 420; const cx = W * (.08 + Math.random() * .84), cy = H * (.08 + Math.random() * .24), col = COL[rnd(6)]; for (let i = 0; i < 54; i++) { const a = i / 54 * 6.283, v = H * (.14 + Math.random() * .16); sp.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1.3 + Math.random() * .5, col }); } }
      sp = sp.filter(p => { p.l -= dt; if (p.l <= 0) return false; p.vy += H * .16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = Math.min(1, p.l); x.fillStyle = p.col; x.beginPath(); x.arc(p.x, p.y, Math.max(2, W / 300), 0, 6.283); x.fill(); return true; }); x.globalAlpha = 1;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame); return () => { on = false; };
  }

  /* ----- the battle ----- */
  const KEEP = ['hp', 'hearts', 'charge', 'p2', 'p3', 'shield', 'chance', 'n', 'anger'];
  function snap() { const s = {}; KEEP.forEach(k => { s[k] = st[k]; }); s.turns = st.turns.slice(); s.used = st.used.slice(); if (T) { s.scores = T.scores.slice(); s.turn = T.turn; } return s; }
  function undo() {
    const s = st.hist.pop(); if (!s) return; KEEP.forEach(k => { st[k] = s[k]; }); st.turns = s.turns.slice(); st.used = s.used.slice(); st.huff = 0; if (T) { T.scores = s.scores.slice(); T.setTurn(s.turn); }
    BossAudio.music(st.key + (st.p3 ? '-fast' : '')); c.sfx('back'); draw();
  }
  async function battle() {
    const S = st; await S.ready; if (st !== S) return; S.scene.classList.remove('wait'); pose('laugh', 'enter'); await wait(500); say(B().lines.start); await askBtns(['Fight!', 1, 'pri bb-start']);
    hush(); BossAudio.music(S.key); S.showTeam = true; deal(); idle(); let first = true;
    while (st === S) {
      idle(); if (S.p3 && !S.cried && S.hp > 6) { S.cried = true; pose('cry', 'shiver'); say(B().lines.cry); } else if (S.p3 && S.hp <= 5 && !S.low) { S.low = true; say(B().lines.low); } else if (first) label('Choose your attack!');
      else if (S.huff && (S.grr[S.huff] = (S.grr[S.huff] || 0) + 1) <= 2) say(B().lines.angry[S.huff - 1]);   // he says how angry he is, the first two times
      first = false; S.huff = 0; const a = await choose(); if (a === 'undo') { undo(); continue; }
      const ok = await ask(a, a.kind); if (ok === null) continue;
      S.hist.push(S.before = snap()); if (S.hist.length > 30) S.hist.shift(); S.n++; if (T) S.turns[T.turn]++;
      if (ok) { S.charge++; draw(); await strike(a); const was = S.p3; await phases(); if (S.p3 === was) await anger(); await phases(); if (S.hp > 0 && S.charge >= CHARGE && (T || !S.limit || S.hearts > 0)) { await superMove(); await phases(); } }
      else { await attack(); await phases(); }
      if (S.hp <= 0) return victory();
      if (!T && S.limit && S.hearts <= 0 && !await lastChance()) return;
      if (T) T.nextTurn(); deal();
    }
  }

  return {
    id: 'boss', name: 'Boss battle', icon: '', minItems: 4, allItems: true, noScore: true, noTimer: true, teamTricks: false,
    blurb: 'Choose an attack and answer its question. Right: you hit the boss! Watch his anger. When he boils over, duck or jump!',
    options: [
      { key: 'boss', label: 'Boss', choices: [['island', 'Captain Grumble'], ['snow', 'Mr Frost']], def: 'island' },
      { key: 'teams', label: 'Play as', choices: [['off', 'Whole class'], ['on', 'Teams']], def: 'off' },
      { key: 'len', label: 'Length', choices: [['short', 'Short'], ['normal', 'Normal'], ['long', 'Long']], def: 'normal' },
      { key: 'kinds', label: 'Question types', multi: true, choices: KINDS, def: ['flash', 'blur', 'speed', 'order', 'say', 'choose'] },
      { key: 'hearts', label: 'Hearts', choices: [['3', '3'], ['5', '5'], ['off', 'The class can’t lose']], def: '5', show: g => g.teams !== 'on', more: true },
      { key: 'orderN', label: 'Memory order: cards', choices: [['3', '3'], ['4', '4'], ['5', '5']], def: '3', show: g => [].concat(g.kinds).includes('order'), more: true },
      { key: 'music', label: 'Battle music', choices: [['on', 'On'], ['off', 'Off']], def: 'on', more: true }
    ],
    init(ctx) {
      c = ctx; const F = BossBattle.next; BossBattle.next = null;
      const g = c.g = F ? Object.assign({}, c.g, { boss: F.boss, teams: F.scores ? 'on' : 'off', len: 'short', kinds: F.kinds, orderN: F.orderN }) : c.g;
      T = g.teams === 'on' ? c.teams(0, { step: 1 }) : null;
      const key = g.boss === 'snow' ? 'snow' : 'island', limit = T || g.hearts === 'off' ? 0 : +g.hearts || 5, pool = ThMini.unique(F && F.items && F.items.length >= 4 ? F.items : c.pool, c);
      st = { key, boss: BOSSES[key], pool: pool.length >= 2 ? pool : c.pool, kinds: g.kinds, max: HP[g.len] || HP.normal, limit, hearts: limit, charge: 0, p2: false, p3: false, shield: false, n: 0, anger: 0, boils: 0, bonks: 0, atk: -1, huff: 0, grr: {}, bag: {}, lastOf: {}, used: [], turns: T ? T.names.map(() => 0) : [0], deck: [], mem: { used: {} }, hist: [], said: {}, sayN: 0, qT: 0 };
      st.hp = st.max;
      st.bar = h('i', { class: 'bb-hp' }); st.ghost = h('i', { class: 'bb-ghost' }); st.hpTxt = h('span', { class: 'bb-hpt' });
      st.barWrap = h('div', { class: 'bb-bar' }, st.ghost, st.bar, h('em', { style: 'left:33.33%' }), h('em', { style: 'left:66.67%' }), h('b', null, st.boss.name), st.hpTxt);
      st.heartsEl = limit ? h('div', { class: 'bb-hearts', 'aria-label': 'Hearts' }, Array.from({ length: limit }, heart)) : null;
      st.pips = h('div', { class: 'bb-pips' }, Array.from({ length: CHARGE }, () => h('i')));
      st.ragePips = h('div', { class: 'bb-flames' }, Array.from({ length: RAGE }, () => h('i'))); st.rage = h('div', { class: 'bb-rage' }, h('small', null, 'Angry'), st.ragePips);
      st.undoBtn = h('button', { class: 'g-btn sm bb-undo', hidden: true, onclick: () => st.undoPick && st.undoPick() }, 'Undo');
      st.bossImg = h('img', { alt: st.boss.name, draggable: 'false' }); st.bossEl = h('div', { class: 'bb-boss' }, st.bossImg);
      st.bub = h('div', { class: 'bb-bub' }); st.msg = h('div', { class: 'bb-msg' }); st.cards = h('div', { class: 'bb-cards' }); st.foot = h('div', { class: 'bb-foot' });
      st.world = h('div', { class: 'bb-world' }, h('div', { class: 'bb-bg', style: 'background-image:url(' + src('bg-' + key) + ')' }), st.bossEl);
      st.scene = h('div', { class: 'bb-scene bb-' + key + (T ? ' bb-tm' : '') }, st.world, st.bub, st.barWrap, h('div', { class: 'bb-status' }, st.heartsEl, h('div', { class: 'bb-sm' }, h('small', null, 'Super move'), st.pips), st.undoBtn), st.rage, st.msg, st.cards, st.foot);
      st.area = h('div', { class: 'tm-area bb-area' }, st.scene); c.stage.append(h('div', { class: 'tm-wrap' }, T && T.el, st.area));
      if (T) { if (F && F.scores) { T.scores = T.names.map((_, i) => F.scores[i] || 0); } T.setTurn(F && F.turn >= 0 ? F.turn % T.n : 0); }
      const pre = k => new Promise(r => { const i = new Image(); i.onload = i.onerror = r; i.src = src(k); });
      st.scene.classList.add('wait'); st.ready = Promise.race([Promise.all([pre('bg-' + key), pre(st.boss.pose.laugh[0])]), wait(6000)]);   // the scene first, then everything else
      st.ready.then(() => st && [...Object.values(st.boss.pose).map(p => p[0]), ...Object.values(st.boss.attacks).flat().map(a => a.pic), ...st.boss.throws.map(w => w.pic), 'i-duckling', 's-present', 'steam', st.boss.prize, 'end-' + key].forEach(pre));
      st.snd = () => c && c.later(() => BossAudio.tick(), 30); $('#g-sound').addEventListener('click', st.snd);
      BossAudio.setMusic(g.music !== 'off'); BossAudio.mix('full');
      BossAudio.preload(['throw', 'steam1', 'steam2', 'stamp', 'bonk', 'cool', 'heart', 'super', 'squelch', 'dodge', 'charge', 'cheer', st.boss.breakSnd, ...Object.values(st.boss.attacks).flat().map(a => a.snd)].concat(g.music === 'off' ? [] : ['music-' + key, 'music-' + key + '-fast', 'music-' + key + '-end']));
      ChunkVoice.preload(['bb-' + st.boss.who, 'th-' + st.boss.who]); ChunkVoice.preload('bb-narrator'); if (key === 'snow') ChunkVoice.preload('frost-mood');
      if ([].concat(st.kinds).some(k => k === 'sgap' || k === 'sbridge')) EikenKit.loadAll();
      draw();
    },
    start() { battle(); },
    destroy() { if (st) { if (st.q && st.q.close) st.q.close(); if (st.fw) st.fw(); $('#g-sound').removeEventListener('click', st.snd); } BossAudio.free(); ChunkVoice.stop(); c = null; st = null; T = null; }
  };
})());
