'use strict';
/* ---------- 12l4. PRESENTATION and MAGIC CARDS (5 Dec 2026) ----------
   Teacher-led flashcard decks shown big on the TV, for introducing and drilling new words.
     swipe left   = say it again later: the card goes to the back of the deck
     swipe up/down = the class knows it: the card leaves the deck (this game only)
     swipe right  = undo the last swipe
     tap the card = show / hide the hidden word (Picture only) or picture (Word only)
   Buttons under the card do the same (and the arrow keys on a keyboard).
   Magic cards = the same deck with surprise cards mixed in. Camera: strike a pose (3-2-1 click).
   Bomb: 5-4-3-2-1 BOOM, everybody down (placed near the end). Extras: freeze, jump, spin, clap,
   and three voice cards (whisper / shout / robot voice) that put a banner on the next word.
   Rounds (Magic cards, 7 Dec 2026, Mark's rule): the bomb ends the round. The next round deals every
   word and the magic cards again, with the bomb a little closer to the front each round, until it comes
   straight after the first card; then it goes back near the end. A round without a bomb ends when the
   deck runs out. */
const MAGIC_SVG = {
  camera: '<svg viewBox="0 0 100 100"><rect x="34" y="17" width="24" height="16" rx="4" fill="#2b2d42"/><rect x="10" y="28" width="80" height="54" rx="10" fill="#2b2d42"/><circle cx="50" cy="55" r="19" fill="#8d99ae"/><circle cx="50" cy="55" r="12" fill="#1b1d2e"/><circle cx="45" cy="50" r="4" fill="#fff" opacity=".7"/><rect x="72" y="34" width="10" height="7" rx="2" fill="#ffd23f"/></svg>',
  bomb: '<svg viewBox="0 0 100 100"><path d="M60 30Q66 14 80 15" stroke="#8d6e3a" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="49" y="25" width="18" height="13" rx="3" transform="rotate(40 58 31)" fill="#4a4e69"/><circle cx="44" cy="60" r="30" fill="#1b1d2e"/><circle cx="33" cy="49" r="7" fill="#fff" opacity=".3"/><g stroke="#ff8c1a" stroke-width="4" stroke-linecap="round"><path d="M82 15L82 5M82 15L91 9M82 15L93 18M82 15L87 24M82 15L74 7"/></g><circle cx="82" cy="15" r="4" fill="#ffd23f"/></svg>',
  boom: '<svg viewBox="0 0 100 100"><path d="M50 4L60 30L86 16L74 42L98 52L72 60L84 86L58 72L50 98L42 72L16 86L28 60L2 52L26 42L14 16L40 30Z" fill="#ffd23f" stroke="#c1121f" stroke-width="4" stroke-linejoin="round"/><path d="M50 26L56 42L70 36L64 50L76 56L62 60L66 74L54 66L50 78L46 66L34 74L38 60L24 56L36 50L30 36L44 42Z" fill="#fff"/></svg>',
  freeze: '<svg viewBox="0 0 100 100"><g stroke="#1d5f9e" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M50 8V92M39 17L50 28L61 17M39 83L50 72L61 83"/><g transform="rotate(60 50 50)"><path d="M50 8V92M39 17L50 28L61 17M39 83L50 72L61 83"/></g><g transform="rotate(120 50 50)"><path d="M50 8V92M39 17L50 28L61 17M39 83L50 72L61 83"/></g></g></svg>',
  jump: '<svg viewBox="0 0 100 100"><g fill="none" stroke="#1b5e20" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M28 44L50 22L72 44"/><path d="M28 66L50 44L72 66"/></g><rect x="16" y="80" width="68" height="8" rx="4" fill="#1b5e20"/></svg>',
  spin: '<svg viewBox="0 0 100 100"><path d="M78 50A28 28 0 1 1 64 25.8" fill="none" stroke="#3c1f8a" stroke-width="9" stroke-linecap="round"/><path d="M75 32L57 35L68 16Z" fill="#3c1f8a"/></svg>',
  clap: '<svg viewBox="0 0 100 100"><rect x="28" y="32" width="22" height="54" rx="11" transform="rotate(-16 39 59)" fill="#c44536"/><rect x="50" y="32" width="22" height="54" rx="11" transform="rotate(16 61 59)" fill="#e76f51"/><g stroke="#6a040f" stroke-width="5" stroke-linecap="round"><path d="M50 8V20M27 13L34 23M73 13L66 23"/></g></svg>',
  whisper: '<svg viewBox="0 0 100 100"><path d="M20 28h60a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H46L30 86V72H20a8 8 0 0 1-8-8V36a8 8 0 0 1 8-8z" fill="#fff" stroke="#3a4a8a" stroke-width="4" stroke-linejoin="round"/><g fill="#3a4a8a"><circle cx="37" cy="50" r="3.5"/><circle cx="50" cy="50" r="3.5"/><circle cx="63" cy="50" r="3.5"/></g></svg>',
  shout: '<svg viewBox="0 0 100 100"><path d="M14 40h16l34-20v60L30 60H14z" fill="#8a1c0c" stroke-linejoin="round"/><rect x="20" y="58" width="11" height="22" rx="3" fill="#8a1c0c"/><g fill="none" stroke="#8a1c0c" stroke-width="6" stroke-linecap="round"><path d="M74 38q7 12 0 24"/><path d="M83 28q14 22 0 44"/></g></svg>',
  robot: '<svg viewBox="0 0 100 100"><path d="M8 50h12V30h14v40h14V30h14v40h14V50h16" fill="none" stroke="#264653" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/></svg>'
};
const MAGIC = {
  camera: { say: 'Strike a pose!', bg: '#ffd23f', count: 3, step: 850, after: 'Click!', sfx: 'shutter', flash: '#ffffff' },
  bomb: { say: 'Bomb!', bg: '#ff6b5e', count: 5, step: 1000, after: 'BOOM! Get down!', sfx: 'boom', flash: '#ff8c1a', boom: true },
  freeze: { say: 'Freeze! Don’t move!', bg: '#a8dcf0', count: 5, step: 1000, after: 'OK, you can move!', sfx: 'correct' },
  jump: { say: 'Jump 3 times!', bg: '#a7e07a' },
  spin: { say: 'Turn around!', bg: '#c9b3ff' },
  clap: { say: 'Clap 3 times!', bg: '#ffc2b0' },
  whisper: { say: 'Whisper the next word!', bg: '#dbe6ff', voice: 'Whisper it!' },
  shout: { say: 'Shout the next word!', bg: '#ffb347', voice: 'Shout it!' },
  robot: { say: 'Say the next word like a robot!', bg: '#c5ccd6', voice: 'Robot voice!' }
};
const MAGIC_EXTRAS = ['freeze', 'jump', 'spin', 'clap', 'whisper', 'shout', 'robot'];
const svgEl = (s, cls) => { const d = h('div', { class: cls }); d.innerHTML = s; return d; };
/* Gemini pictures for the magic cards (8 Dec 2026); the SVG drawings above are the fallback */
const MAGIC_PIC = {};
['camera', 'bomb', 'boom', 'freeze', 'jump', 'spin', 'clap', 'whisper', 'shout', 'robot'].forEach(k => { MAGIC_PIC[k] = 'pics/magic/' + k + '.webp'; });
const magicPic = (k, cls) => {
  if (!MAGIC_PIC[k]) return svgEl(MAGIC_SVG[k], cls);
  const d = h('div', { class: cls + ' pic' }), im = h('img', { src: MAGIC_PIC[k], alt: '', draggable: 'false' });
  im.onerror = () => { d.innerHTML = MAGIC_SVG[k] || ''; };
  d.append(im); return d;
};

function makeDeckGame(magicMode) {
  let c = null, st = null;
  const rnd = n => Math.floor(Math.random() * n);
  /** The starting deck: every word once (set order or shuffled), plus the magic cards. */
  function build() {
    const its = c.g.order === 'set' ? c.pool.filter(i => c.items.includes(i)) : shuffle(c.items.slice());
    const words = its.map(it => ({ it })), n = words.length;
    if (!magicMode) return words;
    const slots = new Map(), used = new Set();
    // "at" = how many word cards come before it (1..n): never the very first card
    const put = (m, lo, hi) => {
      lo = Math.max(1, Math.min(lo, n)); hi = Math.max(lo, Math.min(hi, n));
      let at = lo + rnd(hi - lo + 1);
      for (let k = 0; k < 12 && used.has(at); k++) at = lo + rnd(hi - lo + 1);
      used.add(at); (slots.get(at) || slots.set(at, []).get(at)).push({ m });
    };
    // the bomb first: round 1 near the end, then a little closer to the front each round, down to
    // straight after the first card, then back near the end
    let bombAt = 0;
    if (c.g.bomb === 'end') {
      const prev = st.bombAt, lo = Math.ceil(n * 0.7);
      if (!prev || prev <= 1 || n < 2) bombAt = lo + rnd(n - lo + 1);
      else { const step = Math.max(1, Math.ceil(n * 0.3)), a = Math.max(1, prev - step); bombAt = a + rnd(prev - a); }
    } else if (c.g.bomb === 'any') bombAt = 1 + rnd(n);
    if (bombAt) { bombAt = Math.max(1, Math.min(n, bombAt)); used.add(bombAt); }
    st.bombAt = bombAt;
    const before = bombAt ? Math.max(1, bombAt - 1) : n - 1;   // other magic cards come before the bomb
    for (let k = 0; k < (+c.g.camera || 0); k++) put('camera', 1, before);
    shuffle(MAGIC_EXTRAS.slice()).slice(0, +c.g.extras || 0).forEach(m => put(m, 1, before));
    const out = [];
    for (let i = 0; i <= n; i++) {
      (slots.get(i) || []).forEach(e => out.push(e));
      if (i === bombAt && bombAt) out.push({ m: 'bomb' });
      if (i < n) out.push(words[i]);
    }
    return out;
  }
  function reset() {
    st.round = 1; st.bombAt = 0;
    st.deck = build(); st.total = st.deck.filter(e => e.it).length;
    st.known = []; st.hist = []; st.again = new Map(); st.voice = null;
  }
  /* ----- drawing ----- */
  /** Counter in the top bar's pill, so the card can use the whole table. */
  function top() {
    const left = st.deck.filter(e => e.it).length;
    $('#g-progress').textContent = magicMode ? 'Round ' + st.round : left + ' to go · ' + st.known.length + ' known';
  }
  function wordCard(e) {
    const it = e.it, p = hasPic(it), mode = p ? c.g.show : 'word';
    const card = h('div', { class: 'pm-card m-' + mode + (p ? '' : ' nopic') });
    if (st.voice) {
      card.classList.add('has-voice');
      card.append(h('div', { class: 'pm-voice', style: '--vb:' + MAGIC[st.voice].bg }, magicPic(st.voice, 'pm-vi'), MAGIC[st.voice].voice));
    }
    if (p) card.append(pic(it, 'pfill pm-pic'));
    card.append(h('div', { class: 'pm-word' }, c.word(it)));
    card.append(h('div', { class: 'pm-stamp' }));
    return card;
  }
  function magicCard(e) {
    const m = MAGIC[e.m];
    const card = h('div', { class: 'pm-card pm-magic' + (m.count ? ' has-count' : ''), style: '--mg:' + m.bg },
      magicPic(e.m, 'pm-mi'), h('div', { class: 'pm-mname' }, m.say), h('div', { class: 'pm-count' }), h('div', { class: 'pm-stamp' }));
    return card;
  }
  function fitWord(card) {
    const w = card && card.querySelector('.pm-word'); if (!w) return;
    w.style.fontSize = '';
    if (!w.offsetParent) return;
    const solo = card.classList.contains('nopic') || (card.classList.contains('m-word') && !card.classList.contains('rev'));
    const maxH = card.clientHeight * (solo ? 0.85 : 0.3);
    let fs = parseFloat(getComputedStyle(w).fontSize);
    for (let k = 0; k < 40 && fs > 10 && (w.scrollWidth > w.clientWidth + 1 || w.offsetHeight > maxH); k++) { fs *= 0.92; w.style.fontSize = fs + 'px'; }
  }
  /** Card size: the whole table (full screen), leaving just room for its border. */
  function fit(card) {
    const pad = c.size().su * 0.1;
    card.style.width = Math.max(60, Math.floor(st.area.clientWidth - pad * 2)) + 'px';
    card.style.height = Math.max(60, Math.floor(st.area.clientHeight - pad * 2)) + 'px';
  }
  function layout() {
    if (!st) return;
    st.area.querySelectorAll('.pm-card').forEach(card => { fit(card); fitWord(card); });
  }
  function controls(magic) {
    const b = (label, fn, pri) => h('button', { class: 'g-btn' + (pri ? ' pri' : ''), onclick: fn }, label);
    const list = [b('Undo', () => act('undo'))];
    if (magic) list.push(b('Next', () => act('known', -1), true));
    else {
      list.push(b('Again later', () => act('again')), b('Got it', () => act('known', -1), true));
      if (c.canSpeak) list.push(b('Say it', () => { const e = st.deck[0]; if (e && e.it) c.say(e.it); }));
    }
    st.btns.replaceChildren(...list);
  }
  /** Magic cards: a fresh round (all the words and magic cards again, the bomb moved forward). */
  function nextRound() {
    st.round++; st.deck = build(); st.voice = null; c.sfx('open');
    const lab = h('div', { class: 'pm-round' }, 'Round ' + st.round);
    st.wrap.append(lab); c.later(() => lab.remove(), 1300);
  }
  /** Put the top card of the deck on the table (underneath a card that is still flying away). */
  function show(from) {
    st.token++; top();
    const old = st.area.querySelector('.pm-done'); if (old) old.remove();
    if (!st.deck.length) {
      if (!magicMode) return finished();
      st.hist = []; nextRound(); top();   // no bomb this round: the next round starts when the deck runs out
    }
    const e = st.deck[0], card = e.it ? wordCard(e) : magicCard(e);
    controls(!e.it);   // buttons first, so the table has its final height when the card is sized
    st.card = card; st.area.prepend(card);
    fit(card); fitWord(card);
    hook(card, e);
    if (from) {   // undo: the card slides back in from the side it left
      card.style.transform = 'translate(-50%,-50%) translate(' + (from === 'l' ? -1 : 0) * st.area.clientWidth + 'px,' + (from === 'u' ? -1 : from === 'd' ? 1 : 0) * st.area.clientHeight + 'px)';
      void card.offsetWidth;
      card.style.transition = 'transform .25s ease-out'; card.style.transform = '';
      c.later(() => { if (card.isConnected) card.style.transition = ''; }, 300);
    }
    if (e.m) runMagic(e, card);
  }
  function runMagic(e, card) {
    const m = MAGIC[e.m], tok = st.token, cnt = card.querySelector('.pm-count');
    c.sfx('magic');
    if (!m.count) return;
    let n = m.count;
    const tick = () => {
      if (!st || tok !== st.token) return;
      if (n > 0) {
        cnt.textContent = n; cnt.classList.remove('go'); void cnt.offsetWidth; cnt.classList.add('go');
        c.sfx(e.m === 'bomb' ? 'btick' : 'tick'); n--;
        return c.later(tick, m.step);
      }
      cnt.textContent = ''; card.classList.remove('has-count');
      card.querySelector('.pm-mname').textContent = m.after;
      c.sfx(m.sfx);
      if (m.flash) { const f = h('div', { class: 'pm-flash', style: 'background:' + m.flash }); st.wrap.append(f); c.later(() => f.remove(), 900); }
      if (m.boom) {
        card.querySelector('.pm-mi').replaceWith(magicPic('boom', 'pm-mi')); card.style.setProperty('--mg', '#ff8c1a');
        st.area.classList.remove('shake'); void st.area.offsetWidth; st.area.classList.add('shake');
      }
      fit(card);
    };
    c.later(tick, 1100);
  }
  /* ----- swiping ----- */
  function hook(card, e) {
    const stamp = card.querySelector('.pm-stamp');
    let d = null;
    const dirOf = (dx, dy) => Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : (dy < 0 ? 'u' : 'd');
    card.addEventListener('pointerdown', ev => {
      if (st.busy || d) return;
      d = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, dy: 0 };
      try { card.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
      card.style.transition = '';
    });
    card.addEventListener('pointermove', ev => {
      if (!d || ev.pointerId !== d.id) return;
      d.dx = ev.clientX - d.x; d.dy = ev.clientY - d.y;
      card.style.transform = 'translate(-50%,-50%) translate(' + d.dx + 'px,' + d.dy + 'px) rotate(' + (d.dx / 25) + 'deg)';
      const dist = Math.hypot(d.dx, d.dy), dir = dirOf(d.dx, d.dy);
      if (dist < 12) { stamp.style.opacity = 0; return; }
      const label = dir === 'r' ? 'Undo' : e.m ? 'Next' : dir === 'l' ? 'Again' : 'Got it!';
      stamp.textContent = label; stamp.className = 'pm-stamp ' + (dir === 'd' ? 'u' : dir) + (e.m ? ' mg' : '');
      stamp.style.opacity = Math.min(1, dist / thr(card));
    });
    const end = ev => {
      if (!d || ev.pointerId !== d.id) return;
      const { dx, dy } = d; d = null; stamp.style.opacity = 0;
      const dist = Math.hypot(dx, dy), dir = dirOf(dx, dy);
      if (ev.type !== 'pointercancel' && dist >= thr(card)) {
        if (dir === 'r') { back(card); act('undo'); }
        else act(dir === 'l' ? 'again' : 'known', dir === 'd' ? 1 : -1, { dx, dy });
        return;
      }
      back(card);
      if (ev.type !== 'pointercancel' && dist < 12 && e.it) {   // a tap: show / hide the hidden part
        card.classList.toggle('rev'); fitWord(card);
      }
    };
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
  }
  const thr = card => Math.max(50, card.clientWidth * 0.16);
  function back(card) {
    card.style.transition = 'transform .2s ease-out'; card.style.transform = '';
    c.later(() => { if (card.isConnected) card.style.transition = ''; }, 250);
  }
  /** Throw the current card off the table. */
  function fly(card, dir, sign, from) {
    const W = st.area.clientWidth, H = st.area.clientHeight;
    let x = from ? from.dx : 0, y = from ? from.dy : 0;
    if (dir === 'l') { x = -W * 1.1; y = y * 2; } else { y = sign * H * 1.2; x = x * 2; }
    card.style.pointerEvents = 'none'; card.style.zIndex = 3;
    card.style.transition = 'transform .3s ease-in, opacity .3s ease-in';
    card.style.transform = 'translate(-50%,-50%) translate(' + x + 'px,' + y + 'px) rotate(' + (dir === 'l' ? -14 : x / 40) + 'deg)';
    card.style.opacity = 0;
    setTimeout(() => card.remove(), 340);
  }
  function act(kind, sign, drag) {
    if (!st || st.busy) return;
    if (kind === 'undo') return undo();
    const e = st.deck[0]; if (!e) return;
    st.busy = true; c.later(() => { if (st) st.busy = false; }, 200);
    st.deck.shift();
    const card = st.card;
    if (e.m === 'bomb') {   // the bomb ends the round
      st.hist.push({ k: 'round', e, voice: st.voice, deck: st.deck, round: st.round, bombAt: st.bombAt });
      c.sfx('swish'); fly(card, kind === 'again' ? 'l' : 'u', sign || -1, drag);
      nextRound(); return show();
    }
    if (e.m) {
      st.hist.push({ k: 'magic', e, voice: st.voice });
      st.voice = MAGIC[e.m].voice ? e.m : st.voice;
      c.sfx('swish');
      fly(card, kind === 'again' ? 'l' : 'u', sign || -1, drag);
      return show();
    }
    st.hist.push({ k: kind, e, voice: st.voice });
    st.voice = null;
    if (kind === 'again') {
      st.deck.push(e); st.again.set(e.it.id, (st.again.get(e.it.id) || 0) + 1); c.sfx('swish');
      fly(card, 'l', 0, drag);
    } else {
      st.known.push(e); c.sfx(st.deck.some(x => x.it) ? 'place' : 'correct');
      fly(card, 'u', sign || -1, drag);
    }
    show();
  }
  function undo() {
    const last = st.hist.pop(); if (!last) return;
    st.busy = true; c.later(() => { if (st) st.busy = false; }, 200);
    if (last.k === 'again') {
      const i = st.deck.lastIndexOf(last.e); if (i >= 0) st.deck.splice(i, 1);
      const n = (st.again.get(last.e.it.id) || 1) - 1; if (n > 0) st.again.set(last.e.it.id, n); else st.again.delete(last.e.it.id);
    } else if (last.k === 'known') {
      const i = st.known.lastIndexOf(last.e); if (i >= 0) st.known.splice(i, 1);
    } else if (last.k === 'round') {   // back to the end of the last round (the bomb card)
      st.deck = last.deck; st.round = last.round; st.bombAt = last.bombAt;
    }
    st.voice = last.voice;
    st.deck.unshift(last.e);
    const cur = st.card; if (cur && cur.isConnected) { cur.style.pointerEvents = 'none'; cur.style.transition = 'opacity .2s'; cur.style.opacity = 0; setTimeout(() => cur.remove(), 220); }
    c.sfx('back');
    show(last.k === 'again' ? 'l' : 'u');
  }
  function finished() {
    st.card = null; st.btns.replaceChildren();
    const n = st.known.length;
    st.area.append(h('div', { class: 'pm-done' },
      h('h2', null, 'All done!'),
      h('p', null, n ? 'The class knows all ' + plural(n, 'word') + '.' : 'No cards left.'),
      h('div', { class: 'pm-btns' },
        h('button', { class: 'g-btn', onclick: () => act('undo') }, 'Undo'),
        h('button', { class: 'g-btn', onclick: () => { reset(); show(); } }, 'Play again'),
        h('button', { class: 'g-btn pri', onclick: done } , 'Finish'))));
    c.sfx('win');
  }
  function done() {
    st.known.forEach(e => { const a = st.again.get(e.it.id) || 0; c.record(e.it, true, a ? 'again ' + plural(a, 'time') : ''); });
    c.finish();
  }
  function onKey(ev) {
    if (!st || ev.metaKey || ev.ctrlKey || ev.altKey) return;
    const k = ev.key, e = st.deck[0];
    if (k === 'ArrowLeft') act('again');
    else if (k === 'ArrowUp' || k === 'ArrowDown') act('known', k === 'ArrowDown' ? 1 : -1);
    else if (k === 'ArrowRight') act('undo');
    else if ((k === ' ' || k === 'Enter') && e && e.it && st.card) { st.card.classList.toggle('rev'); fitWord(st.card); }
    else return;
    ev.preventDefault();
  }
  const showOpt = { key: 'show', label: 'Show', choices: [['both', 'Picture + word'], ['pic', 'Picture only'], ['word', 'Word only']], def: 'both' };
  const game = magicMode ? {
    id: 'magic', name: 'Magic cards', icon: '✨', minItems: 2,
    blurb: 'Flashcards with magic cards hidden in the deck. Camera: strike a pose! Bomb: 5, 4, 3, 2, 1, get down! The bomb ends the round and comes a little sooner each round. Plus freeze, jump, whisper and more.',
    options: [
      showOpt,
      { key: 'camera', label: 'Camera cards', choices: [[0, 'Off'], [1, '1'], [2, '2'], [3, '3']], def: 1 },
      { key: 'bomb', label: 'Bomb card', choices: [['end', 'Closer each round'], ['any', 'Anywhere'], ['off', 'Off']], def: 'end' },
      { key: 'extras', label: 'New magic cards', choices: [[0, 'Off'], [2, '2'], [4, '4'], [7, 'All 7']], def: 2 },
      { key: 'order', label: 'Order', choices: [['mix', 'Shuffled'], ['set', 'Set order']], def: 'mix' }
    ]
  } : {
    id: 'present', name: 'Presentation', icon: '🃏', minItems: 1,
    blurb: 'Big flashcards for teaching new words. Swipe left: again later. Swipe up or down: they know it. Swipe right: undo.',
    options: [showOpt, { key: 'order', label: 'Order', choices: [['set', 'Set order'], ['mix', 'Shuffled']], def: 'set' }]
  };
  return Object.assign(game, {
    allItems: true, noTimer: true, noScore: true, listAnswered: true,
    init(ctx) {
      c = ctx; st = { token: 0, busy: false, card: null };
      st.area = h('div', { class: 'pm-area' });
      st.btns = h('div', { class: 'pm-btns' });
      st.wrap = h('div', { class: 'pm-wrap' }, st.area, st.btns);
      c.stage.append(st.wrap);
      c.onResize(layout);
      document.addEventListener('keydown', onKey);
    },
    start() { reset(); show(); },
    destroy() { document.removeEventListener('keydown', onKey); c = null; st = null; }
  });
}
Games.register(makeDeckGame(false));
Games.register(makeDeckGame(true));
