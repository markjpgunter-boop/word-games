'use strict';
/* ---------- TREASURE HUNT BREAKS (Dec 2026, Phase 3 of the Eiken plan) ----------
   Every 5, 8 or 12 squares a break takes the place of a square's question; afterwards the square is dug.
   Skip (top left) goes to the square's ordinary question instead. Breaks never land on star or game squares.
     bkaraoke  Karaoke: any song (a list of names + YouTube karaoke links; the words come from the video) or the
               built-in "We Wish You a Merry Christmas"; the microphone meter wears the villain down
     bworkout  the workout video / built-in moves (treasure-hunt.js)
     bcharades one child has their back to the TV, the others act the word, that child guesses (the TV can't keep a secret)
     bsimon    Simon says with Eiken verbs at the team's grade (Lily's voice), with trick lines
     bdance    music plays, it stops: "Freeze like a penguin!"
     btwist    tongue twister: slow, normal, fast (the words light up)
     brps      rock-paper-scissors: two champions for +2 (teams), or the class against the villain
   Challenge modules with brk: true, can(q) and build(q) (a card, q.own) or run(q) (its own screens).
   q.env, from the map engine: { villain, vsay(text), teams, snow, karaoke(), workout(done), danger }
   q.finish(kind, extra): 'dig' (extra: { back: danger steps back, team: [i, points], toast }) or 'skip'. */

/* The villain of each map: pictures and lines. moods: [meter %, picture, line]. */
const TH_VILLAINS = {
  snow: {
    who: 'frost', name: 'Mr Frost', pic: k => TH_SNOW[k] || TH_SNOW.frost,
    intro: 'Ha ha! This square is mine! You can\'t dig here! Unless… you sing!', go: 'Ha ha ha! Go on then. Sing!',
    moods: [[0, 'laugh', 'Ha ha ha! You can\'t sing!'], [22, 'annoyed', 'Hey! Stop that!'], [45, 'ears', 'Too jolly! My ears!'], [70, 'squirm', 'Nooooo! I can\'t take it!'], [100, 'beaten', 'Oh no! You win!']],
    win: 'Oh no! The singing is too jolly! I give up!', lose: 'Ha ha! Is that all? I can\'t hear you!', dare: ''
  },
  island: {
    who: 'pirate', name: 'Captain Grumble', pic: k => TH_BREAK_ART[k] || TH_BREAK_ART.laugh,
    intro: 'Arrr! This square is mine, landlubbers! No digging, unless you sing!', go: 'Har har harrr! You can\'t sing, landlubbers!',
    moods: [[0, 'laugh', 'Har har harrr! You can\'t sing, landlubbers!'], [22, 'annoyed', 'Arrr! Stop that, ye scallywags!'], [45, 'ears', 'Shiver me timbers! My ears!'], [70, 'squirm', 'Nooooo! Blow me down! I can\'t take it!'], [100, 'beaten', 'Arrr, all right! You win, mateys! Dig your silly square!']],
    win: 'Arrr, all right! You win, mateys! Dig your silly square!', lose: 'Har har harrr! Is that all? I can\'t hear ye!', dare: 'Ahoy! Play me, if ye dare!'
  }
};

/* Simon says: things a class can do standing up, from the Eiken verbs new at each grade. Recorded in Lily (voices/lines.json, simon|…). */
const TH_SIMON = {
  5: ['Jump!', 'Run!', 'Walk!', 'Swim!', 'Dance!', 'Sing a song!', 'Go to sleep!', 'Sit down!', 'Stand up!', 'Eat a hamburger!', 'Drink some milk!', 'Read a book!', 'Play the piano!', 'Wash your face!', 'Play soccer!', 'Write your name!'],
  4: ['Touch your nose!', 'Ride a bicycle!', 'Climb a tree!', 'Carry a heavy box!', 'Brush your teeth!', 'Catch a ball!', 'Turn around!', 'Fly like a bird!', 'Smile!', 'Take a picture!', 'Hold an umbrella!'],
  3: ['Throw a ball!', 'Put on your helmet!', 'Take off your shoes!', 'Pick up a pencil!', 'Bake a cake!', 'Smell a flower!', 'Look for your key!', 'Build a robot!', 'Relax!', 'Hurry up!']
};
/* Tongue twisters: written by Claude, or traditional ones from before 1929 (marked t). American spelling, like the Eiken papers. */
const TH_TWISTERS = {
  5: ['Six sleepy sheep sleep.', 'Red bus, blue bus, red bus, blue bus.', 'A big black bug bit a big black bear.' /* t */, 'Five fat frogs fly fast.', 'Lily likes little yellow lemons.',
    'Seven sisters sing in the sun.', 'Two tiny tigers take ten tomatoes.', 'Please play the purple piano.'],
  4: ['She sells seashells by the seashore.' /* t */, 'Fred’s friend Frank found five fresh fish.', 'Three brothers threw three balls.', 'Larry’s red robot runs along the long road.',
    'Which watch did the white witch wash?', 'Good cooks cook good cookies.', 'Betty bought a bit of better butter.' /* t */, 'My mother makes many muffins on Monday mornings.'],
  3: ['Peter Piper picked a peck of pickled peppers.' /* t */, 'How much wood would a woodchuck chuck if a woodchuck could chuck wood?' /* t */, 'I thought about the things that Theo thinks about on Thursdays.',
    'Really large red roses rarely grow in the river.', 'The sixth sick sheep stood still on the steep street.', 'Becky’s very best vest is a very blue vest.',
    'If two witches watch two watches, which witch watches which watch?', 'Shelly should show Sherry seven shiny silver shoes.']
};
/* Words that make a good pose ("Freeze like a penguin!") or are easy to act. */
const TH_POSE = new Set(('dog cat bird fish rabbit horse cow pig lion tiger elephant monkey bear panda koala zebra giraffe penguin kangaroo gorilla chimpanzee snake frog duck chicken chick rooster sheep goat mouse turtle crab shark whale dolphin octopus ' +
  'butterfly bee spider ant owl crow swan ostrich peacock eagle parrot bat fox wolf deer squirrel hippo rhino crocodile alligator dinosaur dragon camel seal jellyfish starfish lobster caterpillar snail fly beetle reindeer polar-bear snowman ' +
  'robot ghost witch pirate king queen clown ninja princess baby tree star teacher doctor nurse farmer firefighter singer pilot chef cook artist vet dentist dancer photographer soccer-player baseball-player basketball-player police-officer mail-carrier astronaut angel elf').split(' ').map(w => w.replace(/-/g, ' ')));

const ThBreak = (() => {
  const btn = ThMini.btn;
  const bare = w => norm(w).toLowerCase().replace(/^(a|an|the) /, '').replace(/[.!?]+$/, '');
  const isPose = it => TH_POSE.has(bare(it.word));
  const isAct = it => /ing\b/i.test(norm(it.word)) && !/(king|ring|string|thing|building|morning|evening|spring|wing|swing)\b/i.test(norm(it.word)) || ['Verbs', 'Animals', 'Sports', 'Jobs'].includes(it.topic);
  const article = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
  const all = () => Object.values(TH_CHALLENGES).filter(ch => ch.brk);
  /** The next break: a ticked one that works here, never the same twice running. */
  function pick(q) {
    const k = [].concat(q.c.g.bkinds || []), can = all().filter(ch => k.includes(ch.id) && (!ch.can || ch.can(q)));
    if (!can.length) return null;
    const m = q.mem.breaks || (q.mem.breaks = { n: {}, last: '' });
    let list = can.length > 1 ? can.filter(ch => ch.id !== m.last) : can;
    const low = Math.min(...list.map(ch => m.n[ch.id] || 0)); list = list.filter(ch => (m.n[ch.id] || 0) === low);
    const ch = list[rnd(list.length)]; m.n[ch.id] = (m.n[ch.id] || 0) + 1; m.last = ch.id;
    return ch;
  }
  /** A break card: q.own, a stage and its own buttons. Returns { stage, set, later, alive }. */
  function card(q, task) {
    q.own = true; q.noAnswer = true; q.task = task; q.cls = 'gm-card gm-break'; q.body.classList.add('gm-body');
    const stage = h('div', { class: 'gm-stage' }), ctl = h('div', { class: 'gm-ctl' }); q.body.append(stage); q.extra.push(ctl);
    let shut = false; const b = {
      stage, off: null, alive: () => !shut && q.live(), set: (...x) => { ctl.innerHTML = ''; ctl.append(...x.filter(Boolean)); },
      later: (fn, ms) => q.c.later(() => { if (b.alive()) fn(); }, ms),
      dig: extra => btn('Dig!', () => q.finish('dig', extra), 'th-yes')
    };
    q.close = () => { shut = true; if (b.off) b.off(); ChunkVoice.stop(); Speech.stop(); };
    return b;
  }
  /** Grades a team can get: its own and the ones below (its own more often). */
  const gradeMix = (table, level) => { const own = table[level] || table[5], low = [5, 4, 3].filter(n => n > level).flatMap(n => table[n]); return shuffle(own.slice()).concat(shuffle(low)); };
  const img = (k, cls) => h('img', { src: TH_BREAK_ART[k] || k, class: cls || '', alt: '', draggable: 'false' });

  /* ----- microphone (same way as Mr Frost's karaoke: its own audio context, opened on a tap) ----- */
  function mic() {
    let stream = null, ctx = null, an = null, buf = null;
    return {
      async ask() {
        try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) { /* ignore */ }
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); return true; } catch (e) { return false; }
      },
      open() {
        try {
          const AC = window.AudioContext || window.webkitAudioContext, tr = stream.getAudioTracks()[0], rate = tr && tr.getSettings ? tr.getSettings().sampleRate : 0;
          try { ctx = rate ? new AC({ sampleRate: rate }) : new AC(); } catch (e) { ctx = new AC(); }
          if (ctx.state !== 'running') ctx.resume();
          an = ctx.createAnalyser(); an.fftSize = 2048; buf = new Float32Array(an.fftSize); ctx.createMediaStreamSource(stream).connect(an); return true;
        } catch (e) { an = null; return false; }
      },
      level() { if (!an) return 0; an.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i]; return Math.sqrt(s / buf.length); },
      stop() {
        if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; an = null;
        try { if (ctx) ctx.close(); } catch (e) { /* ignore */ } ctx = null;
        try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) { /* ignore */ }
      }
    };
  }
  /** Karaoke with a YouTube video. o: { area, villain, vsay, song: {n, id}, sens, sfx, win(), no() } → { stop }.
      Start the song → tap Sing! when the words start (the music alone, just before, is the starting level) → the
      louder the class sings, the more the villain hates it. "Loud!" adds to the meter by hand if the microphone can't hear. */
  function video(o) {
    const V = o.villain, M = mic(); let on = true, raf = 0, power = 0, base = 0, mood = 0, won = false, hist = [], last = 0, heard = false;
    const face = h('img', { class: 'th-frost', src: V.pic('laugh'), alt: '', draggable: 'false' }), say = h('div', { class: 'th-frost-say' }, V.moods[0][2]);
    const meter = h('i'), micBar = h('i'), micShow = h('div', { class: 'gm-mic' }, h('small', null, 'Microphone'), h('span', null, micBar));
    const status = h('div', { class: 'th-k-status' }, o.song.n), screen = h('div', { class: 'gm-video' }), foot = h('div', { class: 'jp-foot' });
    const box = h('div', { class: 'th-kara gm-kara' },
      h('div', { class: 'th-k-left' }, face, say, h('div', { class: 'th-k-meter' }, meter), micShow), h('div', { class: 'th-k-right' }, status, screen, foot));
    const stop = () => { on = false; cancelAnimationFrame(raf); M.stop(); box.remove(); };
    const setPower = p => {
      power = Math.min(100, p); meter.style.width = power + '%';
      let m = 0; V.moods.forEach(([lim], i) => { if (power >= lim) m = i; }); if (m === V.moods.length - 1) m--;
      if (m !== mood) { mood = m; const [, k, line] = V.moods[m]; face.src = V.pic(k); face.classList.remove('wob'); void face.offsetWidth; face.classList.add('wob'); say.textContent = line; if (m > 0) o.vsay(line); }
      if (power >= 100 && !won) { won = true; face.src = V.pic('beaten'); say.textContent = V.win; status.textContent = 'You beat ' + V.name + '!'; o.sfx('fanfare'); o.vsay(V.win); buttons(); }
    };
    const finish = () => {
      if (won || power >= 60) { if (!won) setPower(100); else { stop(); o.win(); } return; }
      o.vsay(V.lose); say.textContent = V.lose; status.textContent = 'Louder!';
      foot.replaceChildren(btn('Dig anyway', () => { stop(); o.win(true); }), btn('Keep singing', buttons, 'pri'));
    };
    const loud = btn('Loud!', () => { if (!won) setPower(power + 6); });
    const sing = btn('Sing!', () => start(), 'pri');
    function buttons() { foot.replaceChildren(...[btn('Open on YouTube', () => window.open('https://www.youtube.com/watch?v=' + o.song.id, '_blank')), !won && !base && sing, !won && loud, btn(won ? 'Dig!' : 'Finish the song', finish, won ? 'th-yes' : '')].filter(Boolean)); }
    function start() {
      const s = hist.map(x => x[1]).sort((a, b) => a - b); base = Math.max(0.008, s[Math.floor(s.length * 0.75)] || 0.01);
      status.textContent = 'Sing!'; buttons();
    }
    function loop(now) {
      if (!on || !box.isConnected) return;
      const l = M.level(), dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; if (l > 0) heard = true;
      micBar.style.width = Math.min(100, Math.max(0, (Math.log10(l + 1e-5) + 3.2) * 45)) + '%';
      hist.push([now, l]); while (hist.length && now - hist[0][0] > 3000) hist.shift();
      if (base && !won && l > 0) {
        const r = l / base, sens = { low: 1.2, mid: 1.6, high: 2.2 }[o.sens] || 1.6;
        if (r > 1.25) setPower(power + dt * 3 * Math.min(3, (r - 1) * sens));
        box.style.setProperty('--shake', Math.min(1, Math.max(0, (r - 1) / 3)).toFixed(2));
      }
      raf = requestAnimationFrame(loop);
    }
    foot.append(btn('Not now', () => { stop(); o.no(); }));
    o.area.append(box);
    M.ask().then(ok => {
      if (!on || !box.isConnected) return M.stop();
      if (!ok) { micShow.hidden = true; status.textContent = 'No microphone: use the Loud! button'; }
      foot.append(btn('Start the song', () => {
        if (ok && !M.open()) micShow.hidden = true;
        screen.append(h('iframe', { class: 'th-yt', src: 'https://www.youtube.com/embed/' + o.song.id + '?autoplay=1&rel=0&playsinline=1', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowfullscreen: '' }));
        status.textContent = ok ? 'Tap Sing! when the words start' : 'Tap Loud! when they sing loudly'; if (!ok) base = 1;
        buttons(); raf = requestAnimationFrame(loop);
        setTimeout(() => { if (on && ok && !heard) { micShow.hidden = true; base = base || 1; status.textContent = 'Tap Loud! when they sing loudly'; buttons(); } }, 9000);
      }, 'pri'));
    });
    return { stop };
  }
  return { pick, card, gradeMix, img, btn, video, isPose, isAct, article, bare };
})();

{
  const B = ThBreak, btn = ThMini.btn;

  thChallenge({ id: 'bkaraoke', label: 'Karaoke', brk: true, can: q => q.env.songs().length > 0, run: q => q.env.karaoke() });
  thChallenge({ id: 'bworkout', label: 'Workout', brk: true, run: q => q.env.workout(() => q.finish('dig')) });

  /* Charades: the guesser can't see the TV, everyone else acts. As many as they can in 60 seconds; the square is dug anyway. */
  thChallenge({
    id: 'bcharades', label: 'Charades', brk: true, can: q => ThMini.words(q.c, q.level).filter(hasPic).length >= 5,
    build(q) {
      const c = q.c, W = ThMini.words(c, q.level).filter(hasPic), easy = W.filter(it => B.isAct(it) || B.isPose(it));
      const next = ThMini.deck(easy.length >= 8 ? easy : W, q.mem), b = B.card(q, 'Charades');
      ThMini.gate(q, { label: 'Charades', pic: TH_BREAK_ART.charades, sub: 'One child: back to the TV. Everyone else acts!' }, () => {
        let n = 0, left = 60, it = null, busy = false;
        const word = h('div', { class: 'gm-act' }), count = h('b', null, '0'), clock = h('b', null, '60');
        b.stage.append(h('div', { class: 'gm-act-side' }, h('small', null, 'Words'), count, h('small', null, 'Time'), clock), word);
        const go = () => { busy = false; it = next(); word.replaceChildren(pic(it, 'pfill'), h('b', null, c.word(it))); c.sfx('swish'); };
        const iv = setInterval(() => { if (!b.alive()) return clearInterval(iv); clock.textContent = --left; if (left <= 5 && left > 0) c.sfx('tick'); if (left <= 0) end(); }, 1000);
        b.off = () => clearInterval(iv);
        const end = () => { clearInterval(iv); busy = true; b.stage.replaceChildren(h('div', { class: 'gm-result ok' }, h('b', null, plural(n, 'word') + '!'))); c.sfx('fanfare'); b.set(b.dig()); };
        b.set(btn('Skip', () => { if (!busy) go(); }), btn('Right', () => { if (busy) return; busy = true; n++; count.textContent = n; c.sfx('correct'); c.say(it); b.later(() => { if (left > 0) go(); }, 900); }, 'th-yes'), btn('Stop', () => end()));
        go();
      });
    }
  });

  /* Simon says: listen first, the words come up after a moment; about one in three is a trick. */
  thChallenge({
    id: 'bsimon', label: 'Simon says', brk: true,
    build(q) {
      const c = q.c, b = B.card(q, 'Simon says'), N = 8, list = B.gradeMix(TH_SIMON, q.level);
      const own = list.slice(0, TH_SIMON[q.level].length), low = list.slice(own.length), lines = shuffle(own.slice(0, low.length ? 5 : N).concat(low.slice(0, 3)));
      // 2 or 3 tricks, never the first one, never two together
      const trick = Array(N).fill(false); let left = 2 + rnd(2);
      for (const i of shuffle([2, 3, 4, 5, 6, 7])) if (left && !trick[i - 1] && !trick[i + 1]) { trick[i] = true; left--; }
      ThMini.gate(q, { label: 'Simon says', pic: TH_BREAK_ART.simon, sub: 'Everybody stand up!' }, () => {
        let i = -1, tok = 0;
        const who = B.img('simon', 'gm-simon'), bub = h('div', { class: 'gm-bub' }), pips = h('div', { class: 'gm-pips' }, lines.map(() => h('i')));
        b.stage.append(who, h('div', { class: 'gm-simon-r' }, bub, pips));
        const speak = async () => {
          const my = ++tok, line = lines[i], t = trick[i]; who.src = TH_BREAK_ART.simon; who.classList.remove('hop'); void who.offsetWidth; who.classList.add('hop');
          bub.className = 'gm-bub wait'; bub.textContent = '…'; buttons(false);
          if (!t) await ChunkVoice.say('simon', 'Simon says ' + (1 + rnd(3)));
          if (my !== tok || !b.alive()) return;
          await ChunkVoice.say('simon', line);
          if (my !== tok || !b.alive()) return;
          b.later(() => { if (my !== tok) return; bub.className = 'gm-bub'; bub.textContent = t ? line : 'Simon says: ' + line; buttons(true); }, 700);
          if (t) b.later(() => { if (my !== tok) return; who.src = TH_BREAK_ART.simonLaugh; bub.className = 'gm-bub trick'; bub.replaceChildren(line, h('small', null, 'Simon didn’t say it!')); c.sfx('boing'); }, 2200);
        };
        const step = () => {
          if (i >= 0) pips.children[i].classList.add('on');
          if (++i >= N) { tok++; who.src = TH_BREAK_ART.simonLaugh; bub.className = 'gm-bub'; bub.textContent = 'Well done!'; c.sfx('fanfare'); return b.set(b.dig()); }
          speak();
        };
        const buttons = on => b.set(btn('Say it again', () => { if (on) speak(); }), btn('Next', () => { if (on) step(); }, 'pri' + (on ? '' : ' wait')));
        step();
      });
    }
  });

  /* Dance break: dance while the music plays; when it stops, freeze like the picture. */
  thChallenge({
    id: 'bdance', label: 'Dance break', brk: true,
    build(q) {
      const c = q.c, b = B.card(q, 'Dance break'), W = ThMini.words(c, q.level).filter(hasPic);
      let pool = W.filter(it => B.isPose(it) || B.isAct(it));
      if (pool.length < 4) pool = ThMini.unique(pool.concat([5, 4].flatMap(n => ThMini.ofGrade(n)).filter(B.isPose)), c);
      if (pool.length < 4) pool = W;
      const next = pool.length ? ThMini.deck(pool, q.mem) : () => null, M = q.env.snow ? XmasMusic : PartyMusic, N = 4;
      ThMini.gate(q, { label: 'Dance break', say: 'Dance time!', pic: TH_BREAK_ART.dance, sub: 'Dance! When the music stops, freeze!', go: 'Dance!' }, () => {
        let r = 0, tok = 0; const pips = h('div', { class: 'gm-pips' }, Array.from({ length: N }, () => h('i'))), view = h('div', { class: 'gm-dance' }); b.stage.append(view, pips);
        b.off = () => M.stop();
        const dance = () => {
          const my = ++tok; view.className = 'gm-dance on'; view.replaceChildren(B.img('dance')); M.start();
          b.set(btn('Stop the music', freeze, 'pri')); b.later(() => { if (my === tok) freeze(); }, 7000 + rnd(6000));
        };
        const freeze = () => {
          tok++; M.stop(); c.sfx('ding'); const it = next(), w = it ? B.bare(it.word) : ''; pips.children[r].classList.add('on'); r++;
          view.className = 'gm-dance freeze';
          view.replaceChildren(h('b', null, 'Freeze' + (it && B.isPose(it) ? ' like ' + B.article(w) + '!' : '!')), it ? pic(it, 'pfill') : '', it && !B.isPose(it) ? h('span', null, c.word(it)) : '');
          ChunkVoice.say('narrator', 'Freeze!').then(() => { if (b.alive() && it) c.say(it); });
          b.set(r >= N ? b.dig() : btn('Dance!', dance, 'pri'));
        };
        dance();
      });
    }
  });

  /* Tongue twister: the words light up at three speeds. */
  thChallenge({
    id: 'btwist', label: 'Tongue twister', brk: true,
    build(q) {
      const c = q.c, b = B.card(q, 'Tongue twister'), used = q.mem.twist || (q.mem.twist = {}), list = B.gradeMix(TH_TWISTERS, q.level).slice(0, TH_TWISTERS[q.level].length);
      let sentence = ''; const take = () => { sentence = list.find(s => !used[s]) || (Object.keys(used).forEach(k => delete used[k]), list[rnd(list.length)]); used[sentence] = 1; };
      take();
      ThMini.gate(q, { label: 'Tongue twister', pic: TH_BREAK_ART.twister }, () => {
        const line = h('div', { class: 'gm-twist' }), speeds = [['Slow', 620], ['Normal', 400], ['Fast', 240]], did = new Set(); let tok = 0;
        b.stage.append(B.img('twister', 'gm-twist-i'), line);
        const draw = () => { tok++; did.clear(); line.replaceChildren(...sentence.split(' ').flatMap(w => [h('span', null, w), ' '])); buttons();
          let k = 1; line.style.setProperty('--tk', 1); while (k > 0.5 && line.offsetHeight > b.stage.clientHeight) { k -= 0.05; line.style.setProperty('--tk', k.toFixed(2)); } };
        const run = k => {
          const my = ++tok, sp = [...line.querySelectorAll('span')]; let i = -2; did.add(k); buttons(); sp.forEach(s => s.classList.remove('on'));
          const step = () => { if (my !== tok) return; sp.forEach((s, j) => s.classList.toggle('on', j === i)); if (i < 0) c.sfx('tick'); i++; if (i <= sp.length) b.later(step, speeds[k][1] * (i > 0 && sp[i - 1] && sp[i - 1].textContent.length > 7 ? 1.35 : 1)); };
          step();
        };
        const buttons = () => b.set(btn('Another', () => { take(); draw(); c.sfx('swish'); }), c.canSpeak && btn('Listen', () => Speech.say(sentence)),
          ...speeds.map(([l], k) => btn(l, () => run(k), did.has(k) ? 'gm-did' : 'pri')), b.dig());
        draw();
      });
    }
  });

  /* Rock, paper, scissors. */
  const HANDS = ['rock', 'paper', 'scissors'];
  thChallenge({
    id: 'brps', label: 'Rock, paper, scissors', brk: true,
    build(q) {
      const c = q.c, V = q.env.villain, T = q.env.teams, b = B.card(q, 'Rock, paper, scissors');
      /** "Rock! Paper! Scissors! Shoot!" with the hands, then fn. */
      const chant = async (view, fn) => {
        b.set();
        for (const w of HANDS) { view.replaceChildren(B.img(w, 'gm-hand bob')); await Promise.all([ChunkVoice.say('narrator', w[0].toUpperCase() + w.slice(1) + '!'), ckSleep(620)]); if (!b.alive()) return; }
        view.replaceChildren(h('b', { class: 'gm-shoot' }, 'Shoot!')); ChunkVoice.say('narrator', 'Shoot!'); c.sfx('ding'); b.later(fn, T ? 900 : 450);
      };
      if (T) {
        const me = q.team; let other = T.n === 2 ? 1 - me : -1;
        ThMini.gate(q, { label: 'Rock, paper, scissors', pic: TH_BREAK_ART.scissors, sub: 'One champion from each team. The winner gets 2 points!' }, () => {
          const side = i => h('div', { class: 'gm-champ', style: '--tc:' + T.cols[i] }, T.names[i]), view = h('div', { class: 'gm-rps' });
          const play = () => { b.stage.replaceChildren(h('div', { class: 'gm-duel' }, side(me), view, side(other))); chant(view, () => { view.replaceChildren(h('b', { class: 'gm-shoot' }, 'Who won?')); b.set(btn('Draw: again', play), ...[me, other].map(i => { const x = btn(T.names[i], () => won(i), 'gm-team'); x.style.setProperty('--tc', T.cols[i]); return x; })); }); };
          const won = i => { b.stage.replaceChildren(h('div', { class: 'gm-result ok' }, h('b', null, T.names[i] + ' +2'))); c.sfx('fanfare'); b.set(b.dig({ team: [i, 2] })); };
          if (other >= 0) return play();
          b.stage.replaceChildren(h('div', { class: 'gm-msg' }, 'Who do you want to play?'));
          b.set(...T.names.map((nm, i) => { if (i === me) return null; const x = btn(nm, () => { other = i; play(); }, 'gm-team'); x.style.setProperty('--tc', T.cols[i]); return x; }));
        });
        return;
      }
      ThMini.gate(q, { label: 'Rock, paper, scissors', pic: V.pic(V.who === 'pirate' ? 'sneaky' : 'laugh'), sub: 'Everybody stand up! Play ' + V.name + '. If you lose, sit down.' }, () => {
        const N = 3; let r = 0; const face = h('img', { class: 'gm-vil', src: '', alt: '', draggable: 'false' }), view = h('div', { class: 'gm-rps' }), msg = h('div', { class: 'gm-msg' }), pips = h('div', { class: 'gm-pips' }, Array.from({ length: N }, () => h('i')));
        b.stage.append(face, h('div', { class: 'gm-rps-r' }, msg, view, pips));
        const round = () => {
          face.src = V.pic(V.who === 'pirate' ? 'sneaky' : 'laugh'); msg.textContent = 'Round ' + (r + 1);
          chant(view, () => {
            const k = HANDS[rnd(3)]; view.replaceChildren(B.img(k, 'gm-hand pop')); c.sfx('place'); pips.children[r].classList.add('on'); r++;
            face.src = V.pic(V.who === 'pirate' ? 'point' : 'laugh');
            msg.textContent = V.name + ': ' + k + '!\n' + { rock: 'Scissors', paper: 'Rock', scissors: 'Paper' }[k] + ', sit down.';
            b.set(btn('Nobody is standing', () => end(false)), r < N ? btn('Next round', round, 'pri') : btn('Someone is standing!', () => end(true), 'th-yes'));
          });
        };
        const end = ok => {
          face.src = V.pic(ok ? 'beaten' : V.who === 'pirate' ? 'happy' : 'laugh'); view.replaceChildren(h('b', { class: 'gm-shoot' }, ok ? 'You win!' : V.name + ' wins!')); msg.textContent = ok ? q.env.danger + ' goes back 1 step!' : 'Never mind. You can still dig!';
          c.sfx(ok ? 'fanfare' : 'aww'); b.set(b.dig(ok ? { back: 1 } : null));
        };
        if (V.dare) q.env.vsay(V.dare).then(() => { if (b.alive()) round(); }); else round();
      });
    }
  });
}
