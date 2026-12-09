'use strict';
/* ---------- TREASURE HUNT GAME SQUARES (Dec 2026, Phase 3 of the Eiken plan) ----------
   A game square (gold token on the map) starts a 60-second version of one of Mark's favourite games:
     gflash  Quick flash       5 words          gshadow  Shadow match   5 words
     gmiss   What's missing    2 of 3 rounds    gpairs   Memory pairs   4 pairs
     gpen    Penalty shootout  2 goals          gcroc    Hungry Crocodile  spell 1 word
   They are challenge modules (th-challenges.js) with two extra fields:
     game: true             only for game squares
     can(q, W)              can this game be played with the words W (items)?
   and they set q.own = true: the card has no Show / Wrong / Right buttons, the game uses its own.
   ThMini.play(q, { label, pic, sub, secs, target, start(g) }) is the shared frame: round label → clock and
   pips → result. g, given to start():
     g.stage · g.set(...buttons) · g.point() (a pip; enough pips = won) · g.later(fn, ms) · g.hold(on) (stop the clock)
     g.alive() · g.end(ok, title) · g.off = fn (runs once when the game stops)
   Won = the square is dug. Time up = no dig, the danger stays where it is, the turn passes and the square becomes an
   ordinary question (Mark can still tap "Dig anyway"). Tap the clock to pause it.
   Words: the set's words, or (option "Words for games and breaks") Eiken words at the team's grade that have a
   picture in one of the class sets (eiken/pics.json). */
const TH_BREAK_ART = {
  token: 'pics/th-breaks/token.webp', rock: 'pics/th-breaks/rock.webp', paper: 'pics/th-breaks/paper.webp', scissors: 'pics/th-breaks/scissors.webp',
  simon: 'pics/th-breaks/simon.webp', simonLaugh: 'pics/th-breaks/simon-laugh.webp', charades: 'pics/th-breaks/charades.webp',
  dance: 'pics/th-breaks/dance.webp', twister: 'pics/th-breaks/twister.webp',
  laugh: 'pics/th-breaks/p-laugh.webp', annoyed: 'pics/th-breaks/p-annoyed.webp', ears: 'pics/th-breaks/p-ears.webp', squirm: 'pics/th-breaks/p-squirm.webp',
  beaten: 'pics/th-breaks/p-beaten.webp', point: 'pics/th-breaks/p-point.webp', sneaky: 'pics/th-breaks/p-sneaky.webp', happy: 'pics/th-breaks/p-happy.webp', shock: 'pics/th-breaks/p-shock.webp'
};

const ThMini = (() => {
  /* ----- words ----- */
  const KEY = 'wg.eikenpics';
  let index = LS.get(KEY, null);
  function load() {
    if (!/^https?:$/.test(location.protocol)) return Promise.resolve();
    return fetch('eiken/pics.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
      .then(d => { if (d && Array.isArray(d['5'])) { index = d; LS.set(KEY, d); } }).catch(() => { /* offline: the saved copy */ });
  }
  /** Eiken words of one grade that have a picture: [{ id, word, image, topic }]. */
  const gradeItems = {};
  function ofGrade(n) {
    if (!index) return [];
    const sig = n + ':' + APP.sets.length; if (gradeItems[sig]) return gradeItems[sig];
    const byTitle = new Map(APP.sets.map(s => [s.title, s])), out = [];
    (index[n] || []).forEach(([w, topic, title, iw]) => {
      const s = byTitle.get(title), it = s && s.items.find(i => i.word === iw);
      if (it && it.image) out.push({ id: 'ek:' + w, word: w, image: it.image, clue: '', topic });
    });
    return (gradeItems[sig] = out);
  }
  /** The words for a team's grade: the grade's own words, and about as many from the grades below. */
  function eikenWords(level) {
    const own = ofGrade(level); if (level >= 5) return own.slice();
    const low = level === 4 ? ofGrade(5) : ofGrade(4).concat(shuffle(ofGrade(5).slice()).slice(0, 30));
    return own.concat(shuffle(low.slice()).slice(0, Math.max(40, own.length)));
  }
  const usesEiken = g => g.gwords === 'eiken' && (g.eiken === 'mix' || g.eiken === 'only');
  /** One item per word (no doubles). */
  function unique(items, c) { const seen = new Set(); return items.filter(it => { const k = c.word(it).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }); }
  function words(c, level) {
    const ek = usesEiken(c.g) ? eikenWords(level) : [];
    return unique(ek.length >= 8 ? ek : c.pool, c);
  }
  /** Endless shuffled deck; words used earlier in this hunt come last. mem = q.mem (shared by the whole hunt). */
  function deck(items, mem) {
    const used = mem.gw || (mem.gw = {}); let d = [];
    return () => {
      if (!d.length) d = shuffle(items.slice()).sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0));
      const it = d.pop(); used[it.id] = (used[it.id] || 0) + 1; return it;
    };
  }

  /* ----- the frame ----- */
  const btn = (label, fn, cls) => h('button', { class: 'g-btn' + (cls ? ' ' + cls : ''), onclick: fn }, label);
  /** Round label: a picture, a short name, one line for the teacher, Go! */
  function gate(q, o, go) {
    const el = h('div', { class: 'th-gate gm-gate' }, o.pic && h('div', { class: 'gm-gate-i' }, h('img', { src: o.pic, alt: '', draggable: 'false' })),
      h('p', null, o.label), o.sub && h('small', null, o.sub),
      h('button', { class: 'g-btn pri', onclick: () => { el.remove(); q.c.sfx('open'); go(); } }, o.go || 'Go!'));
    q.body.append(el); q.c.sfx('magic');
    if (o.say !== false) q.shown = () => ChunkVoice.say('narrator', o.say || o.label + '!');
    return el;
  }
  function play(q, o) {
    const c = q.c; q.own = true; q.noAnswer = true; q.task = o.task || o.label; q.cls = 'gm-card';
    q.body.classList.add('gm-body');
    const secs = o.secs || 60, n = o.target;
    const pips = h('div', { class: 'gm-pips' }, Array.from({ length: n }, () => h('i')));
    const num = h('b', null, String(secs)), bar = h('i');
    const clock = h('button', { class: 'gm-clock', 'aria-label': 'Pause the clock', onclick: () => { if (!started || over) return; paused = !paused; clock.classList.toggle('paused', paused); c.sfx('tick'); } }, h('span', null, bar), num);
    const stage = h('div', { class: 'gm-stage' }), ctl = h('div', { class: 'gm-ctl' });
    add(q.body, h('div', { class: 'gm-top' }, pips, clock), stage); q.extra.push(ctl);
    let left = secs, held = false, paused = false, started = false, over = false, got = 0, last = 0, iv = 0;
    const g = {
      stage, off: null, n,
      alive: () => !over && q.live(),
      set: (...b) => { ctl.innerHTML = ''; ctl.append(...b.filter(Boolean)); },
      later: (fn, ms) => c.later(() => { if (g.alive()) fn(); }, ms),
      hold: on => { held = on; },
      got: () => got,
      point() { if (over) return false; const p = pips.children[got]; got++; if (p) p.classList.add('on'); if (got >= n) { g.hold(true); g.later(() => g.end(true), o.winWait == null ? 1100 : o.winWait); return true; } return false; },
      end(ok, title) {
        if (over) return; stop(); g.set(); clock.classList.add('off');
        if (ok) for (const p of pips.children) p.classList.add('on');
        title = title || (ok ? 'You did it!' : 'Time’s up!');
        stage.append(h('div', { class: 'gm-result' + (ok ? ' ok' : '') }, h('b', null, title), n > 1 && h('span', null, Math.min(ok ? n : got, n) + ' of ' + n)));
        c.sfx(ok ? 'fanfare' : 'pass');
        ChunkVoice.say('narrator', ok ? 'You did it!' : 'Time\'s up!');
        g.set.call(null, ...(ok ? [btn('Dig!', () => q.finish('dig'), 'th-yes')] : [btn('Dig anyway', () => q.finish('dig')), btn(q.team >= 0 ? 'Next team' : 'Back to the map', () => q.finish('miss'), 'pri')]));
      }
    };
    function stop() { over = true; clearInterval(iv); if (g.off) { const f = g.off; g.off = null; f(); } }
    const tick = () => {
      if (!q.live()) return stop();
      const now = performance.now(), dt = (now - last) / 1000; last = now;
      if (held || paused) return;
      const before = Math.ceil(left); left = Math.max(0, left - dt); const s = Math.ceil(left);
      bar.style.width = (left / secs * 100) + '%';
      if (s !== before) { num.textContent = s; clock.classList.toggle('low', s <= 10); if (s <= 5 && s > 0) c.sfx('tick'); }
      if (left <= 0) g.end(false);
    };
    const prev = q.close; q.close = () => { if (prev) prev(); if (!over) stop(); ChunkVoice.stop(); };
    gate(q, o, () => { started = true; last = performance.now(); iv = setInterval(tick, 100); o.start(g); });
  }

  /* ----- which game ----- */
  const all = () => Object.values(TH_CHALLENGES).filter(ch => ch.game);
  const ticked = g => { const k = [].concat(g.gkinds || []); return all().filter(ch => k.includes(ch.id)); };
  /** The next game for a square: a ticked one that works with these words, not the one just played. */
  function pick(q) {
    const W = words(q.c, q.level), can = ticked(q.c.g).filter(ch => ch.can(q, W));
    if (!can.length) return null;
    const m = q.mem.games || (q.mem.games = {}), low = Math.min(...can.map(ch => m[ch.id] || 0));
    const fresh = can.filter(ch => (m[ch.id] || 0) === low), ch = fresh[rnd(fresh.length)];
    m[ch.id] = (m[ch.id] || 0) + 1; q.W = W;
    return ch;
  }
  /** Can any ticked game be played with this set? (shadows aren't measured yet when the map starts) */
  const any = (c, level) => { const W = words(c, level), q = { c, level, mem: {} }; return ticked(c.g).some(ch => ch.id === 'gshadow' ? W.filter(hasPic).length >= 5 : ch.can(q, W)); };
  /** Measure the shadows in the background, a few at a time, so Shadow match can skip photos. */
  function prep(c, levels) {
    if (typeof shadowOf === 'undefined') return;
    const list = [...new Set(levels.flatMap(l => words(c, l)))].filter(it => it.image).slice(0, 90); let i = 0;
    const next = () => { if (i < list.length) shadowOf(list[i++]).then(() => setTimeout(next, 15)); };
    next();
  }
  setTimeout(load, 5000);   // once after start-up, so the list is there if the wifi drops later
  return { load, words, deck, play, gate, btn, pick, any, prep, ofGrade, usesEiken, unique };
})();

/* ===== the six games ===== */
{
  const pics = W => W.filter(hasPic);
  const gp = id => GAME_ART[id] && typeof GAME_ART[id] === 'string' ? GAME_ART[id] : '';
  const btn = ThMini.btn;
  const face = (it, w) => h('div', { class: 'gm-face' }, pic(it, 'pfill'), w && h('b', null, w));

  /* Quick flash: the picture shows for a moment; shout the word. */
  thChallenge({
    id: 'gflash', label: 'Quick flash', game: true, can: (q, W) => pics(W).length >= 5,
    build(q) {
      const c = q.c, next = ThMini.deck(pics(q.W), q.mem);
      ThMini.play(q, { label: 'Quick flash', pic: gp('flash'), sub: '5 words in 60 seconds', target: 5, start(g) {
        const card = h('div', { class: 'gm-square' }), cover = h('div', { class: 'qf-cover' }, h('span', null, '?')); g.stage.append(card);
        let it = null, busy = false, tok = 0;
        const flash = () => { const my = ++tok; cover.classList.add('off'); c.sfx('place'); g.later(() => { if (my === tok) cover.classList.remove('off'); }, 550); };
        const go = () => { it = next(); busy = false; tok++; card.replaceChildren(face(it), cover); cover.classList.remove('off'); g.later(flash, 450); };
        const show = ok => {
          if (busy || !it) return; busy = true; tok++;
          card.replaceChildren(face(it, c.word(it))); c.say(it); c.sfx(ok ? 'correct' : 'pass');
          if (ok && g.point()) return; g.later(go, 1100);
        };
        g.set(btn('Flash again', () => { if (!busy) flash(); }), btn('Skip', () => show(false)), btn('Right', () => show(true), 'th-yes'));
        go();
      } });
    }
  });

  /* Shadow match: whose shadow? Photos that make a solid black box are left out. */
  const goodShadow = it => { if (!it.image) return !!it.emoji; const f = shadowFill.get(it.image); return f > 0.05 && f < 0.8; };
  thChallenge({
    id: 'gshadow', label: 'Shadow match', game: true, can: (q, W) => W.filter(goodShadow).length >= 5,
    build(q) {
      const c = q.c, next = ThMini.deck(q.W.filter(goodShadow), q.mem);
      ThMini.play(q, { label: 'Shadow match', pic: gp('shadow'), sub: '5 words in 60 seconds', target: 5, start(g) {
        const card = h('div', { class: 'gm-square gm-shadow' }); g.stage.append(card);
        let it = null, busy = true;
        const go = () => {
          it = next(); card.classList.remove('lit');
          shadowOf(it).then(url => {
            if (!g.alive()) return; busy = false;
            card.replaceChildren(face(it, c.word(it)), url ? h('div', { class: 'gm-face sh' }, h('div', { class: 'pic pfill' }, h('img', { src: url, alt: '' }))) : h('div', { class: 'gm-face sh emo' }, pic(it, 'pfill')));
            c.sfx('swish');
          });
        };
        const show = ok => { if (busy) return; busy = true; card.classList.add('lit'); c.say(it); c.sfx(ok ? 'correct' : 'pass'); if (ok && g.point()) return; g.later(go, 1300); };
        g.set(btn('Skip', () => show(false)), btn('Right', () => show(true), 'th-yes'));
        go();
      } });
    }
  });

  /* What's missing: 6 pictures, eyes closed, one goes. Three quick rounds, two right wins. */
  thChallenge({
    id: 'gmiss', label: 'What’s missing', game: true, can: (q, W) => pics(W).length >= 5,
    build(q) {
      const c = q.c, next = ThMini.deck(pics(q.W), q.mem);
      ThMini.play(q, { label: 'What’s missing?', say: 'What\'s missing?', pic: gp('missing'), sub: '3 rounds: get 2 right', target: 2, start(g) {
        const grid = h('div', { class: 'wc-grid' }), area = h('div', { class: 'wc-area' }, grid), msg = h('div', { class: 'gm-msg' }); g.stage.append(msg, area);
        let round = 0, wrong = 0, cards = [], miss = null, at = 0;
        const N = Math.min(6, pics(q.W).length);
        const fit = () => fitCards(grid, area, N); c.onResize(() => { if (g.alive()) fit(); });
        const go = () => {
          round++; const shown = []; while (shown.length < N) { const it = next(); if (!shown.includes(it)) shown.push(it); }
          at = rnd(N); miss = shown[at]; grid.innerHTML = ''; cards = shown.map(it => wordCard(it, c.word(it), false)); grid.append(...cards);
          g.hold(false); msg.textContent = 'Look!'; g.set(btn('Close your eyes!', close, 'pri')); fit();
          const my = round; g.later(() => { if (my === round && !closed) close(); }, 5000); closed = false;
        };
        let closed = false;
        const close = () => {
          if (closed) return; closed = true; g.set(); g.hold(true); msg.textContent = 'Close your eyes!'; c.sfx('open');
          const cov = h('div', { class: 'gm-eyes' }, h('b', null, '3')); area.append(cov);
          [2, 1].forEach((k, i) => g.later(() => { cov.firstChild.textContent = k; c.sfx('tick'); }, 800 * (i + 1)));
          g.later(() => {
            const gap = h('div', { class: 'wc wm-gap' }, '?'); cards[at].replaceWith(gap); cards[at] = gap; cov.remove(); g.hold(false); c.sfx('ding');
            msg.textContent = 'What’s missing?'; g.set(btn('Wrong', () => show(false), 'th-no'), btn('Right', () => show(true), 'th-yes'));
          }, 2400);
        };
        const show = ok => {
          g.set(); g.hold(true); const f = wordCard(miss, c.word(miss), true, 'wm-found'); cards[at].replaceWith(f); cards[at] = f;
          msg.textContent = c.word(miss); c.say(miss); c.sfx(ok ? 'correct' : 'pass');
          if (ok) { if (g.point()) return; } else if (++wrong >= 2) return g.later(() => g.end(false, 'So close!'), 1600);
          g.later(go, 1600);
        };
        go();
      } });
    }
  });

  /* Memory pairs: 8 numbered cards; the children call two numbers. */
  thChallenge({
    id: 'gpairs', label: 'Memory pairs', game: true, can: (q, W) => pics(W).length >= 4,
    build(q) {
      const c = q.c, next = ThMini.deck(pics(q.W), q.mem);
      ThMini.play(q, { label: 'Memory pairs', pic: gp('pairs'), sub: 'Find 4 pairs in 60 seconds. Call the numbers!', target: 4, start(g) {
        const chosen = []; while (chosen.length < 4) { const it = next(); if (!chosen.includes(it)) chosen.push(it); }
        const grid = h('div', { class: 'wc-grid' }), area = h('div', { class: 'wc-area' }, grid); g.stage.append(area);
        let openC = [], busy = false;
        shuffle(chosen.concat(chosen)).forEach((it, i) => {
          const k = { it, up: false };
          k.el = h('button', { class: 'mp-card', 'aria-label': 'Card ' + (i + 1), onclick: () => flip(k) },
            h('div', { class: 'mp-in' }, h('div', { class: 'mp-back', style: '--bc:' + BRIGHT[i % BRIGHT.length] }, h('span', null, i + 1)), wordCard(it, c.word(it), false, 'mp-face')));
          grid.append(k.el);
        });
        const fit = () => fitCards(grid, area, 8, 0.16); fit(); c.onResize(() => { if (g.alive()) fit(); });
        const flip = k => {
          if (busy || k.up || !g.alive()) return; k.up = true; k.el.classList.add('up'); c.sfx('place'); openC.push(k);
          if (openC.length < 2) return; const [a, b] = openC; openC = []; busy = true;
          if (a.it === b.it) g.later(() => { busy = false; a.el.classList.add('done'); b.el.classList.add('done'); c.sfx('correct'); c.say(a.it); g.point(); }, 350);
          else g.later(() => { busy = false; [a, b].forEach(x => { x.up = false; x.el.classList.remove('up'); }); c.sfx('back'); }, 1000);
        };
      } });
    }
  });

  /* Penalty shootout: say the word, pick 1–6, shoot. Two goals win. The clock stops while the ball is in the air. */
  thChallenge({
    id: 'gpen', label: 'Penalty shootout', game: true, can: (q, W) => pics(W).length >= 4,
    build(q) {
      const c = q.c, next = ThMini.deck(pics(q.W), q.mem);
      ThMini.play(q, { label: 'Penalty shootout', pic: gp('penalty'), sub: 'Say the word, pick a number. Score 2 goals!', target: 2, winWait: 1500, start(g) {
        const zones = Array.from({ length: 6 }, (_, z) => h('button', { class: 'pk-z', onclick: () => kick(z) }, String(z + 1)));
        const goal = h('div', { class: 'pk-goal' }, h('div', { class: 'pk-net' }), h('div', { class: 'pk-zones' }, zones));
        const keeper = h('img', { class: 'pk-keeper', src: PK_ART.ready, alt: '', draggable: 'false' });
        let ball = null; const msg = h('div', { class: 'gm-flag' });
        const field = h('div', { class: 'pk-field', style: 'background-image:url(' + PK_ART.bg + ')' }, goal, keeper, msg), card = h('div', { class: 'gm-pkq' });
        g.stage.append(field, card);
        const fit = () => { const w = Math.min(g.stage.clientWidth, g.stage.clientHeight * 16 / 9); field.style.width = w + 'px'; field.style.height = w * 9 / 16 + 'px'; };
        fit(); c.onResize(() => { if (g.alive()) fit(); });
        let it = null;
        const go = () => {
          it = next(); keeper.src = PK_ART.ready; keeper.className = 'pk-keeper'; zones.forEach(z => z.classList.remove('goal', 'save')); msg.textContent = '';
          if (ball) ball.remove(); ball = h('img', { class: 'pk-ball', src: PK_ART.ball, alt: '', draggable: 'false' }); field.append(ball);   // a new ball, so it doesn't roll back
          card.replaceChildren(face(it)); card.classList.add('on'); g.hold(false);
          g.set(btn('Skip', () => { c.sfx('pass'); go(); }), btn('Right', right, 'th-yes'));
        };
        const right = () => { c.say(it); c.sfx('correct'); card.classList.remove('on'); g.set(); goal.classList.add('pick'); msg.textContent = 'Pick a number!'; };
        const kick = z => {
          if (!goal.classList.contains('pick') || !g.alive()) return; goal.classList.remove('pick'); msg.textContent = ''; g.hold(true); c.sfx('swish');
          const col = z % 3, kc = rnd(3), saved = kc === col, zr = zones[z].getBoundingClientRect(), fr = field.getBoundingClientRect();
          ball.classList.add('fly'); ball.style.left = ((zr.left + zr.width / 2 - fr.left) / fr.width * 100) + '%'; ball.style.top = ((zr.top + zr.height / 2 - fr.top) / fr.height * 100) + '%';
          g.later(() => { keeper.src = kc === 0 ? PK_ART.left : kc === 2 ? PK_ART.right : PK_ART.up; keeper.classList.add(['dl', 'dc', 'dr'][kc]); }, 150);
          g.later(() => {
            zones[z].classList.add(saved ? 'save' : 'goal'); msg.textContent = saved ? 'Saved!' : 'Goal!';
            if (saved) { ball.classList.add('saved'); c.sfx('aww'); } else { ball.classList.add('in'); c.sfx('jackpot'); if (g.point()) return; }
            g.later(go, 1500);
          }, 650);
        };
        c.sfx('whistle'); go();
      } });
    }
  });

  /* Hungry Crocodile: the real game (hungry-crocodile.js) with one word, inside the card. */
  const crocWord = (c, it) => { const w = norm(it.word), L = [...w].filter(ch => /[a-z]/i.test(ch)).length; return hasPic(it) && L >= 3 && L <= 9 && /^[a-z' -]+$/i.test(w); };
  thChallenge({
    id: 'gcroc', label: 'Hungry Crocodile', game: true, can: (q, W) => !!Games.get('croc') && W.some(it => crocWord(q.c, it)),
    build(q) {
      const c = q.c, next = ThMini.deck(q.W.filter(it => crocWord(c, it)), q.mem);
      ThMini.play(q, { label: 'Hungry Crocodile', pic: gp('croc'), sub: 'Spell the word in 60 seconds', target: 1, start(g) {
        const game = Games.get('croc'), it = next(), box = h('div', { class: 'gm-croc' }); g.stage.append(box);
        const size = () => { const W = box.clientWidth, H = box.clientHeight, su = Math.max(8, Math.min(W / 16, H / 8)); box.style.setProperty('--su', su + 'px'); return { W, H, su }; };
        let res = null, off = false;
        const done = () => { if (res !== null && g.alive()) g.end(res, res ? '' : 'So close!'); };
        g.off = () => { off = true; g.later = () => {}; setTimeout(() => { try { game.destroy(); } catch (e) { /* ignore */ } }, 0); box.classList.add('done'); };
        size();
        game.init({
          set: c.set, items: [it], pool: [it], g: { stones: '6', keys: '3', keyShare: 0.52 }, stage: box, canSpeak: c.canSpeak, word: c.word, size, onResize: fn => c.onResize(() => { if (!off) fn(); }),
          later: (fn, ms) => c.later(() => { if (!off) fn(); }, ms), loop() {}, addScore() {}, progress() {}, sfx: c.sfx, say: c.say, advance() {}, finish: done,
          record(_, ok) { res = ok; g.hold(true); g.later(done, ok ? 1700 : 3400); }
        });
        game.start();
      } });
    }
  });
}
