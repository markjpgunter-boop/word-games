'use strict';
/* ---------- EIKEN KIT (Dec 2026, Phase 1 of the Treasure hunt Eiken plan) ----------
   Eiken-style challenges for Treasure hunt's squares (see th-challenges.js for how a challenge works):
   - From the Eiken banks (eiken/eiken-5.json, -4, -3: original questions in the Eiken format):
       ekgap   Missing word   (Part 1, gap fill: four stones, the wrong ones crumble)
       ektalk  Talk bubbles   (Part 2, conversation gap: two characters, then the conversation is read out)
       ekorder Rope bridge    (Part 3, word order: build the bridge plank by plank; Eiken question "1st and 3rd?")
       ekread  Reading        (Grades 4 and 3, Part 4 / Part 3: a notice, emails or a story, then 2–5 questions one at a time;
                               Phase 2, Dec 2026). The text also holds a clue to the map (column or row of a treasure),
                               which lights up on the map when the team gets it right.
     Each team has its own grade (5, 4 or 3); the map engine passes it as q.level. Star squares pass q.stars:
     0 = easier items, 1 = medium/hard, 2 = hard, 3 = a question from the next grade up (5 → 4, 4 → 3).
   - From the set's own words (Mark's answer 7b):
       sgap    Missing word from the word's example sentence (its clue), with the picture
       sbridge Rope bridge from a sentence in the set (a sentence item, or a clue sentence)
   Listening (Grade 5; Phase 4, Dec 2026) is in eiken-listen.js: ekreply, ekover, ekpic (bank types reply, over, pic).
   Everyone answers with number cards 1–4 ("3, 2, 1, show!"); EikenKit.printCards() prints them in team colours.
   Bank format: { grade, version, items: [ {id, t: 'gap'|'talk'|'order', d: 1-3, …} ] }
     gap:   text ("A: …\nB: … ( ) …"), o: [4 options, o[a-1] right]
     talk:  lines: [[speaker, text], …] (one text has "( )"), o, a
     order: ja, before, after, c: [pieces in the right order], ask: [1, 3] (Grade 5) or [2, 4] (Grade 4)
     read:  kind 'notice' | 'email' | 'story'; title + text (notice, story) or mails: [{from, to, date, subject, text}];
            qs: [{q, o (o[0] right), ev (the words in the text that give the answer)}]
   The banks are fetched when Treasure hunt starts (and once after start-up) and kept in localStorage,
   so they still work if the wifi drops. */
const EK_ART = {
  girl: 'pics/eiken/girl.webp', girl2: 'pics/eiken/girl2.webp', boy: 'pics/eiken/boy.webp', boy2: 'pics/eiken/boy2.webp',
  woman: 'pics/eiken/woman.webp', woman2: 'pics/eiken/woman2.webp', man: 'pics/eiken/man.webp', man2: 'pics/eiken/man2.webp',
  teacher: 'pics/eiken/teacher.webp', canyon: 'pics/eiken/canyon.webp', plank: 'pics/eiken/plank.webp', stone: 'pics/eiken/stone.webp', sign: 'pics/eiken/sign.webp'
};

const EikenKit = (() => {
  const data = {}, LSK = n => 'wg.eiken.' + n, GRADES = [5, 4, 3];
  GRADES.forEach(n => { const d = LS.get(LSK(n), null); if (d && Array.isArray(d.items)) data[n] = d.items; });
  let loading = null;
  function loadAll() {
    if (loading) return loading;
    if (!/^https?:$/.test(location.protocol)) return Promise.resolve();
    loading = Promise.all(GRADES.map(n => fetch('eiken/eiken-' + n + '.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d && Array.isArray(d.items)) { data[n] = d.items; LS.set(LSK(n), d); } })
      .catch(() => { /* offline: keep the saved copy */ }))).then(() => { loading = null; });
    return loading;
  }
  const has = (n, t) => (data[n] || []).some(i => i.t === t);
  const TYPE = { gap: 'ekgap', talk: 'ektalk', order: 'ekorder', read: 'ekread', reply: 'ekreply', over: 'ekover', pic: 'ekpic' };   // the last three: eiken-listen.js

  /** Choose an Eiken challenge and question for a square (sets q.ek). Returns the challenge id, or null. */
  function typeFor(q, kinds) {
    const want = [].concat(kinds && kinds.length ? kinds : ['gap', 'talk', 'order', 'read']), lv = q.level;
    let g = q.stars >= 3 && lv > 3 ? lv - 1 : lv;   // three stars: one grade up
    let types = want.filter(t => has(g, t));
    if (!types.length && g !== lv) { g = lv; types = want.filter(t => has(g, t)); }
    if (!types.length) types = ['gap', 'talk', 'order'].filter(t => has(g, t));   // none of the ticked types at this grade
    if (!types.length) return null;
    // a reading text takes a few minutes, so it comes up half as often as the other types
    const wt = t => t === 'read' && types.length > 1 ? 0.5 : 1, sum = types.reduce((n, t) => n + wt(t), 0);
    let r = Math.random() * sum, t = types[types.length - 1];
    for (const k of types) { r -= wt(k); if (r < 0) { t = k; break; } }
    const up = g !== lv;
    const item = pickItem(g, t, q, up);
    if (!item) return null;
    q.ek = { item, level: g, up };
    return TYPE[t];
  }
  function pickItem(g, t, q, up) {
    const used = q.mem.used || (q.mem.used = {}), all = (data[g] || []).filter(i => i.t === t);
    if (!all.length) return null;
    const ds = up ? [1, 2] : q.stars >= 2 ? [3] : q.stars === 1 ? [2, 3] : [1, 2];
    let pool = all.filter(i => ds.includes(+i.d || 2)); if (!pool.length) pool = all;
    let fresh = pool.filter(i => !used[i.id]);
    if (!fresh.length) fresh = all.filter(i => !used[i.id]);
    if (!fresh.length) { all.forEach(i => { delete used[i.id]; }); fresh = pool; }
    if (t === 'gap' && !q.c.set.eiken) {   // now and then, a question whose answer is one of this set's words
      const words = new Set(q.c.pool.map(it => norm(it.word).toLowerCase()));
      const m = fresh.filter(i => words.has(String(rightOf(i)).toLowerCase()));
      if (m.length && Math.random() < 0.7) fresh = m;
    }
    const it = fresh[rnd(fresh.length)]; used[it.id] = 1; return it;
  }
  const rightOf = i => i.o[clamp((+i.a || 1) - 1, 0, i.o.length - 1)];

  /* ----- small parts ----- */
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3 6.4 7 .8-5.2 4.8 1.4 6.9L12 17.2l-6.2 3.5 1.4-6.9L2 9l7-.8z"/></svg>';
  function stars(n, cls) { const e = h('span', { class: (cls || 'ek-stars') + ' n' + n, 'aria-label': n + ' stars' }); for (let i = 0; i < n; i++) { const s = h('i'); s.innerHTML = STAR; e.append(s); } return e; }
  const starText = n => stars(n, 'ek-stars big');   // gold stars for a message
  const CIRC = ['', '①', '②', '③', '④', '⑤', '⑥'];
  const num = (n, cls) => h('span', { class: 'ek-n' + (cls ? ' ' + cls : '') }, String(n));
  /** The grade and stars in the card's header. */
  function badge(q, lv) {
    q.badge = h('span', { class: 'ek-badge' + (q.ek && q.ek.up ? ' up' : '') }, lv ? h('b', null, lv + '級') : null, q.stars ? stars(q.stars) : null);
  }
  /** Sentence lines with the gap as a box: "A: Look at the ( )!" → speaker + text + gap. */
  function lineEl(text, who) {
    const parts = String(text).split(/\(\s*\)/), el = h('div', { class: 'ek-line' }, who && h('b', { class: 'ek-who' }, who));
    parts.forEach((p, i) => { if (i) el.append(h('span', { class: 'ek-gap' }, '?')); if (p) el.append(document.createTextNode(p)); });
    return el;
  }
  function splitSpeaker(line) {
    const m = /^([A-Z][\w .']{0,14}?)\s*:\s*(.*)$/.exec(line);
    return m ? [m[1], m[2]] : ['', line];
  }
  const fill = (text, word) => String(text).replace(/\(\s*\)/, word).replace(/\s+([?.,!])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  const joinWords = parts => parts.filter(Boolean).join(' ').replace(/\s+([?.,!])/g, '$1').replace(/\s{2,}/g, ' ').trim();

  /* ----- voices: the iPad voice, a different pitch for each speaker (recordings come in Phase 4) ----- */
  let sayTok = 0;
  function sayLines(lines, onLine) {
    const tok = ++sayTok; let i = 0;
    const next = () => {
      if (tok !== sayTok) return;
      if (onLine) onLine(i);
      if (i >= lines.length) return;
      const L = lines[i++];
      if (!Speech.ok || O.speak === 'off' || !L.text) return setTimeout(next, 900);
      try {
        const u = new SpeechSynthesisUtterance(L.text); u.lang = O.speak; u.rate = 0.85; u.pitch = L.pitch || 1;
        const v = Speech.voice(O.speak); if (v) u.voice = v;
        let gone = false; const go = () => { if (gone) return; gone = true; setTimeout(next, 300); };
        u.onend = go; u.onerror = go; setTimeout(go, 1500 + L.text.length * 110);   // in case the iPad never says "end"
        Speech.speak(u);
      } catch (e) { setTimeout(next, 900); }
    };
    next();
  }
  const stopLines = () => { sayTok++; };

  /* ----- answering: number buttons, crumbling stones, countdown, thinking time ----- */
  /** A numbered answer button. Tap the right one: the answer shows. Tap a wrong one: it crumbles. */
  function optBtn(q, n, content, ok, cls) {
    const b = h('button', { class: 'ek-opt ' + (cls || ''), onclick: () => {
      if (q.revealed || b.disabled) return;
      if (b._ok) { q.c.sfx('correct'); q.reveal(); }
      else { crumble(b); b.disabled = true; q.c.sfx('wrong'); }
    } }, num(n), h('span', { class: 'ek-t' }, content));
    b._ok = ok; return b;
  }
  /** The stone splits in two and falls away. */
  function crumble(b) {
    if (b.classList.contains('crumble')) return;
    const r = b.getBoundingClientRect(), host = b.offsetParent || b.parentNode;
    if (!r.width || !host) { b.classList.add('crumble', 'gone'); return; }
    const hr = host.getBoundingClientRect();
    ['l', 'r'].forEach(side => {
      const piece = b.cloneNode(true); piece.className = b.className + ' ek-piece ' + side; piece.disabled = true;
      piece.style.cssText = 'position:absolute;left:' + (r.left - hr.left + host.scrollLeft) + 'px;top:' + (r.top - hr.top + host.scrollTop) + 'px;width:' + r.width + 'px;height:' + r.height + 'px;margin:0';
      host.append(piece);
      setTimeout(() => piece.remove(), 1100);
    });
    b.classList.add('crumble');
  }
  /** Mark the options after the answer is shown: the right one shines, the others crumble. */
  function settle(q) { q.opts.forEach(b => { if (b._ok) { b.classList.add('good'); b.disabled = true; } else if (!b.classList.contains('crumble')) { crumble(b); b.disabled = true; } }); }
  /** Big "3, 2, 1, Show!" over the card: everyone holds up a number card at the same moment. */
  function countdown(q) {
    const host = q.body.parentNode || q.body;
    if (host.querySelector('.ek-count')) return;
    const n = h('b'), el = h('div', { class: 'ek-count' }, n); host.append(el);
    const seq = ['3', '2', '1', 'Show!']; let i = 0;
    const step = () => {
      if (!q.live() || i >= seq.length) { el.remove(); return; }
      n.textContent = seq[i]; n.className = i === 3 ? 'go' : ''; void n.offsetWidth; n.classList.add('pop');
      q.c.sfx(i === 3 ? 'ding' : 'place'); i++;
      q.c.later(step, i === 4 ? 1000 : 800);
    };
    step();
  }
  /** Countdown button, and the thinking-time bar (Thinking time option) that starts the countdown by itself. */
  function answerTools(q) {
    const cd = h('button', { class: 'g-btn ek-cd', onclick: () => { stopThink(q); if (q.onCount) q.onCount(); countdown(q); } }, '3, 2, 1, show!');
    q.extra.unshift(cd);
    const secs = +q.c.g.think;
    if (secs > 0) {
      const bar = h('i'), think = h('div', { class: 'ek-think' }, bar);
      q.body.prepend(think);
      q.thinkEl = think;
      const before = q.shown, begin = () => {
        if (q.thinkT || q.revealed || !think.isConnected) return;
        requestAnimationFrame(() => { bar.style.transition = 'width ' + secs + 's linear'; bar.style.width = '0%'; });
        q.thinkT = q.c.later(() => { if (q.live() && !q.revealed) { think.remove(); countdown(q); } }, secs * 1000);
      };
      if (q.late) q.startThink = begin;   // listening: the time starts after the second listen
      else q.shown = () => { if (before) before(); begin(); };
    }
    const shown0 = q.shown;
    q.shown = () => { if (shown0) shown0(); fitCard(q); };
    const rev0 = q.onReveal;
    if (rev0) q.onReveal = () => { rev0(); requestAnimationFrame(() => fitCard(q)); };
    const prevStop = q.stop;
    q.stop = () => { stopThink(q); cd.remove(); if (prevStop) prevStop(); };
    q.close = () => { stopThink(q); stopLines(); };
  }
  /** Make the card fit: if the parts are taller than the card, shrink everything a little (CSS --k);
      then shrink any word that is wider than its button or plank. */
  function fitCard(q) {
    const b = q.body; if (!b.isConnected) return;
    let k = 1; b.style.setProperty('--k', '1');
    const need = () => {
      const kids = [...b.children].filter(e => getComputedStyle(e).position !== 'absolute');
      const gap = parseFloat(getComputedStyle(b).rowGap) || 0;
      return kids.reduce((n, e) => n + e.getBoundingClientRect().height, 0) + gap * Math.max(0, kids.length - 1);
    };
    for (let i = 0; i < 7 && need() > b.clientHeight + 1; i++) { k -= 0.07; b.style.setProperty('--k', k.toFixed(2)); }
    b.querySelectorAll('.ek-t, .ek-fix').forEach(fitText);
  }
  function fitText(el) {
    el.style.fontSize = ''; let s = 1;
    for (let i = 0; i < 9 && el.scrollWidth > el.clientWidth + 1; i++) { s *= 0.9; el.style.fontSize = s.toFixed(3) + 'em'; }
  }
  function stopThink(q) { if (q.thinkT) { clearTimeout(q.thinkT); q.thinkT = 0; } if (q.thinkEl) { q.thinkEl.remove(); q.thinkEl = null; } }

  /* ----- Missing word (bank and set) ----- */
  function gapCard(q, lines, options, picEl) {
    q.task = 'Missing word!'; q.cls = 'ek-card';
    q.body.classList.add('ek-body');
    const sent = h('div', { class: 'ek-sent' + (lines.length > 1 ? ' two' : '') }, lines.map(([who, t]) => lineEl(t, who)));
    const long = options.some(o => o.text.length > 7);
    q.opts = options.map((o, i) => optBtn(q, i + 1, o.text, o.ok, 'ek-stone'));
    const top = picEl ? h('div', { class: 'ek-gtop' }, picEl, sent) : sent;
    add(q.body, top, h('div', { class: 'ek-stones' + (long ? ' two' : '') }, q.opts));
    const right = options.find(o => o.ok).text;
    q.onReveal = () => {
      q.body.querySelectorAll('.ek-gap').forEach(g => { g.textContent = right; g.classList.add('filled'); });
      settle(q);
      const pitch = [1.12, 0.9, 1.12];
      sayLines(lines.map(([, t], i) => ({ text: fill(t, right), pitch: lines.length > 1 ? pitch[i] : 1 })));
    };
    answerTools(q);
  }
  /** Options in a random order: [{text, ok}]. */
  const shuffled = (texts, right) => shuffle(texts.map(t => ({ text: t, ok: t === right })));

  thChallenge({
    id: 'ekgap', label: 'Missing word', rank: 2,
    build(q) {
      const it = q.ek.item; q.eiken = true; badge(q, q.ek.level);
      const lines = String(it.text).split('\n').map(splitSpeaker);
      gapCard(q, lines, shuffled(it.o, rightOf(it)));
    }
  });
  /** The word's example sentence (its clue) with the word as the gap. */
  function gapSentence(it) {
    const w = norm(it.word), c = norm(it.clue);
    if (!w || !c) return '';
    const re = new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    return re.test(c) ? c.replace(re, '( )') : '';
  }
  thChallenge({
    id: 'sgap', label: 'Missing word (Eiken style)', rank: 2, word: true,
    can: (it, env) => { const s = gapSentence(it); return !!s && s.split(' ').length >= 2 && pickItems(it, env.pool || [], 3, i => norm(i.word)).length >= 3; },
    build(q) {
      const it = q.it; badge(q, 0);
      const others = pickItems(it, q.pool.length > 3 ? q.pool : q.c.pool, 3, q.c.word);
      gapCard(q, [['', gapSentence(it)]], shuffled([q.w, ...others.map(q.c.word)], q.w), hasPic(it) ? pic(it, 'pfill ek-gpic') : null);
      q.eiken = true;
    }
  });

  /* ----- Talk bubbles ----- */
  /** Which picture for a speaker ("Girl 1", "Mother", "Clerk" …); two people never share one. */
  function castFor(names) {
    const kind = nm => /girl|daughter|sister/i.test(nm) ? 'girl' : /boy|son\b|brother/i.test(nm) ? 'boy'
      : /teacher/i.test(nm) ? 'teacher' : /grand(ma|mother)/i.test(nm) ? 'woman2' : /clerk|waiter|shop/i.test(nm) ? 'man2'
      : /woman|mother|mom|wife|aunt|ms\.|mrs\./i.test(nm) ? 'woman'
      : /man|father|dad|husband|grand(pa|father)|uncle|mr\./i.test(nm) ? 'man' : 'kid';
    const got = {}, used = new Set();
    names.forEach(nm => {
      let k = kind(nm);
      if (k === 'kid') k = used.has('boy') ? 'girl' : used.has('girl') ? 'boy' : (Math.random() < 0.5 ? 'girl' : 'boy');
      if (used.has(k)) k = k === 'teacher' ? 'woman' : /2$/.test(k) ? k.slice(0, -1) : k + '2';
      if (used.has(k)) k = ['girl', 'boy', 'woman', 'man'].find(x => !used.has(x)) || k;
      used.add(k); got[nm] = k;
    });
    return got;
  }
  function person(k, side) {
    const src = EK_ART[k] || EK_ART[k.replace(/2$/, '')];
    const d = h('div', { class: 'ek-person ' + side });
    if (src) { const im = h('img', { src, alt: '', draggable: 'false' }); im.onerror = () => { im.remove(); d.classList.add('none'); }; d.append(im); }
    else d.classList.add('none');
    return d;
  }
  thChallenge({
    id: 'ektalk', label: 'Talk bubbles', rank: 2,
    build(q) {
      const it = q.ek.item; q.eiken = true; badge(q, q.ek.level);
      q.task = 'Talk time!'; q.cls = 'ek-card';
      const names = [...new Set(it.lines.map(l => l[0]))], cast = castFor(names), sideOf = nm => names.indexOf(nm) % 2 ? 'r' : 'l';
      const bubs = it.lines.map(([who, t]) => h('div', { class: 'ek-bub ' + sideOf(who) }, lineEl(t, who)));
      const right = rightOf(it), opts = shuffled(it.o, right);
      q.opts = opts.map((o, i) => optBtn(q, i + 1, o.text, o.ok, 'ek-say'));
      q.body.classList.add('ek-body');
      add(q.body, h('div', { class: 'ek-talk' }, person(cast[names[0]], 'l'), h('div', { class: 'ek-bubs' }, bubs), person(cast[names[1]] || 'boy', 'r')),
        h('div', { class: 'ek-says' }, q.opts));
      const play = () => sayLines(it.lines.map(([who, t]) => ({ text: fill(t, right), pitch: sideOf(who) === 'l' ? 1.15 : 0.88 })),
        i => bubs.forEach((b, k) => b.classList.toggle('talking', k === i)));
      q.onReveal = () => {
        q.body.querySelectorAll('.ek-gap').forEach(g => { g.textContent = right; g.classList.add('filled'); });
        settle(q); play();
        if (q.foot) q.foot.prepend(h('button', { class: 'g-btn', onclick: play }, art('sound', 'bi'), 'Listen again'));
      };
      answerTools(q);
    }
  });

  /* ----- Rope bridge (word order) ----- */
  /** right = pieces in the right order; ask = [p, p] places the Eiken question asks about (or null). */
  function bridgeCard(q, right, before, after, hint, ask) {
    const c = q.c, n = right.length;
    q.task = 'Rope bridge!'; q.cls = 'ek-card ek-bridgecard';
    q.body.classList.add('ek-body');
    const lab = shuffle(Array.from({ length: n }, (_, i) => i + 1));   // lab[i] = the number on the plank of piece i
    const byLab = Array.from({ length: n }, (_, k) => lab.indexOf(k + 1));   // pieces in number order, like the test
    let next = 0;
    const slots = right.map((_, i) => h('div', { class: 'ek-slot' + (ask && ask.includes(i + 1) ? ' ask' : '') }, h('small', null, ord(i + 1))));
    const planks = byLab.map(pi => {
      const b = h('button', { class: 'ek-plank', onclick: () => {
        if (b.disabled) return;
        if (pi === next) { place(pi, b); c.sfx(next >= n ? 'correct' : 'place'); if (next >= n) q.reveal(); }
        else { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); c.sfx('wrong'); }
      } }, num(lab[pi]), h('span', { class: 'ek-t' }, right[pi]));
      b._pi = pi; return b;
    });
    const place = (pi, b) => {
      const s = slots[pi]; s.innerHTML = ''; s.classList.add('on');
      s.append(h('span', { class: 'ek-plank in' }, num(lab[pi]), h('span', { class: 'ek-t' }, right[pi])));
      b.disabled = true; b.classList.add('used'); next = pi + 1;
      requestAnimationFrame(() => deck.querySelectorAll('.ek-t, .ek-fix').forEach(fitText));
    };
    const walker = h('div', { class: 'ek-walker' });
    { const team = q.team >= 0 ? q.team : 0, src = typeof SL_TOKENS !== 'undefined' ? SL_TOKENS[team % SL_TOKENS.length] : ''; if (src) walker.append(h('img', { src, alt: '', draggable: 'false' })); }
    // the words that are given (like "What … ?") are fixed planks at each end of the bridge
    const deck = h('div', { class: 'ek-deck' }, before ? h('span', { class: 'ek-fix' }, before) : null, slots, after ? h('span', { class: 'ek-fix' + (/^[?.!,]+$/.test(after) ? ' mark' : '') }, after) : null);
    const scene = h('div', { class: 'ek-scene' + (EK_ART.canyon ? ' pic' : '') },
      h('div', { class: 'ek-span' }, h('i', { class: 'ek-rope t' }), deck, h('i', { class: 'ek-rope b' })), walker);
    if (EK_ART.canyon) scene.style.backgroundImage = 'url(' + EK_ART.canyon + ')';
    add(q.body, hint, scene, h('div', { class: 'ek-planks' }, planks));
    if (ask) {
      const rightPair = ask.map(p => lab[p - 1]), pairs = [rightPair], key = p => p.join('-');
      const seen = new Set([key(rightPair)]);
      let guard = 0;
      while (pairs.length < 4 && guard++ < 200) {
        const a = 1 + rnd(n), b = 1 + rnd(n); if (a === b) continue;
        const p = [a, b]; if (seen.has(key(p))) continue; seen.add(key(p)); pairs.push(p);
      }
      const ordered = shuffle(pairs);
      q.opts = ordered.map((p, i) => optBtn(q, i + 1, h('span', { class: 'ek-pair' }, num(p[0], 'sm'), '–', num(p[1], 'sm')), key(p) === key(rightPair), 'ek-pairb'));
      q.body.append(h('div', { class: 'ek-ask' }, h('b', null, ord(ask[0]) + ' and ' + ord(ask[1]) + '?', h('small', null, ' ' + ask[0] + '番目と' + ask[1] + '番目')), h('div', { class: 'ek-pairs' }, q.opts)));
    }
    q.noAnswer = true;   // the bridge itself shows the sentence
    const sentence = joinWords([before, ...right, after]);
    q.onReveal = () => {
      right.forEach((_, pi) => { if (!slots[pi].classList.contains('on')) place(pi, planks.find(b => b._pi === pi)); });
      settle(q);
      scene.classList.add('done');
      c.later(() => { walker.classList.add('go'); c.sfx('magic'); }, 350);
      c.later(() => walker.classList.add('off'), 3200);   // then off the bridge, so the sentence can be read
      sayLines([{ text: sentence, pitch: 1 }]);
    };
    answerTools(q);
  }
  const ord = n => n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n] || 'th');
  thChallenge({
    id: 'ekorder', label: 'Rope bridge', rank: 3,
    build(q) {
      const it = q.ek.item; q.eiken = true; badge(q, q.ek.level);
      const n = it.c.length, ask = Array.isArray(it.ask) && it.ask.length === 2 ? it.ask : n === 4 ? [1, 3] : n === 5 ? [2, 4] : null;
      bridgeCard(q, it.c, it.before, it.after, it.ja ? h('div', { class: 'ek-ja' }, it.ja) : null, ask);
    }
  });
  /** A sentence from the set for the bridge: a sentence item, or the word's example sentence. */
  function bridgeSentence(it) {
    const w = norm(it.word), c = norm(it.clue), words = s => s.split(' ').filter(Boolean).length;
    if (words(w) >= 3 && words(w) <= 10) return w;
    if (c && words(c) >= 3 && words(c) <= 10 && c.toLowerCase().includes(w.toLowerCase())) return c;
    return '';
  }
  /** Split a sentence into 3–5 pieces (short neighbours join up), the end mark apart. */
  function pieces(s) {
    const m = /^(.*?)([.?!]+)?$/.exec(s.trim()), end = m[2] || '';
    let p = m[1].split(' ').filter(Boolean);
    while (p.length > 5) {
      let best = 0, bl = 1e9;
      for (let i = 0; i < p.length - 1; i++) { const l = p[i].length + p[i + 1].length; if (l < bl) { bl = l; best = i; } }
      p.splice(best, 2, p[best] + ' ' + p[best + 1]);
    }
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i].toLowerCase() === p[j].toLowerCase() && p.length > 3) { const k = j < p.length - 1 ? j : j - 1; p.splice(k, 2, p[k] + ' ' + p[k + 1]); i = -1; break; }
    if (p.length && !/^I('|$|\s)/.test(p[0]) && p[0] !== p[0].toUpperCase()) p[0] = p[0][0].toLowerCase() + p[0].slice(1);   // like the test: no capital to give the first piece away
    return { p, end };
  }
  thChallenge({
    id: 'sbridge', label: 'Rope bridge (Eiken style)', rank: 3, word: true,
    can: it => !!bridgeSentence(it),
    build(q) {
      const it = q.it, { p, end } = pieces(bridgeSentence(it)); badge(q, 0); q.eiken = true;
      const ask = p.length === 4 ? [1, 3] : p.length === 5 ? [2, 4] : null;
      bridgeCard(q, p, '', end, hasPic(it) ? h('div', { class: 'ek-hintpic' }, pic(it, 'pfill')) : null, ask);
    }
  });

  /* ----- Reading (Grades 4 and 3; Phase 2, Dec 2026) ----- */
  const READ_KIND = { notice: 'Notice', email: 'Email', story: 'Story' };
  /** "Reading 3": the text's number among the grade's reading texts (the same number as on the printed sheets). */
  const readNo = (g, it) => (data[g] || []).filter(i => i.t === 'read').indexOf(it) + 1;
  /** One line of a notice or a story: "Date: Sunday" gets a bold label. */
  function docLine(t) {
    const m = /^([A-Z][A-Za-z ]{1,16}):\s+(.+)$/.exec(t);
    return m ? h('p', null, h('b', null, m[1] + ': '), m[2]) : h('p', null, t);
  }
  /** The text as it looks in the world: a poster on a board, emails on a screen, a page of a book.
      clue (optional) = { text, img } is pinned to the poster, written as a P.S., or left as a note in the book. */
  function docEl(it, clue, label) {
    const kind = READ_KIND[it.kind] ? it.kind : 'story';
    const d = h('div', { class: 'ek-doc ' + kind }, label && h('small', { class: 'ek-docno' }, label));
    const note = cls => !clue ? '' : h('div', { class: cls }, clue.img && h('img', { src: clue.img, alt: '', draggable: 'false' }), h('span', null, clue.text));
    if (kind === 'email') {
      (it.mails || []).forEach((m, i, all) => {
        const lines = String(m.text || '').split('\n');
        d.append(h('div', { class: 'ek-mail' },
          h('div', { class: 'ek-mhead' }, [['From', m.from], ['To', m.to], ['Date', m.date], ['Subject', m.subject]].filter(r => r[1]).map(([k, v]) => h('div', null, h('b', null, k + ':'), ' ' + v))),
          h('div', { class: 'ek-mbody' }, lines.map(l => h('p', null, l)), i === all.length - 1 ? note('ek-ps') : null)));
      });
    } else {
      if (kind === 'notice') d.append(h('i', { class: 'ek-pin' }));
      if (it.title) d.append(h('h3', null, it.title));
      String(it.text || '').split(/\n\n+/).forEach(par => d.append(h('div', { class: 'ek-par' }, par.split('\n').map(docLine))));
      if (clue) d.append(note(kind === 'notice' ? 'ek-sticky' : 'ek-scrap'));
    }
    return d;
  }
  /** Mark the words that give the answer (ev) in the text, so everyone sees where it says so. */
  function highlight(doc, ev) {
    if (!ev) return null;
    const had = [...doc.querySelectorAll('.ek-hl')].find(e => e.textContent === ev || (e.tagName === 'P' && e.textContent.includes(ev)));
    if (had) return had;
    const tw = document.createTreeWalker(doc, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      const i = n.nodeValue.indexOf(ev);
      if (i < 0 || n.parentNode.closest('mark')) continue;
      const after = n.splitText(i); after.splitText(ev.length);
      const m = h('mark', { class: 'ek-hl' }); after.replaceWith(m); m.append(after);
      return m;
    }
    const p = [...doc.querySelectorAll('p')].find(e => e.textContent.includes(ev));   // across a label: mark the line
    if (p) p.classList.add('ek-hl');
    return p || null;
  }
  /** Make the text as big as it can be and still fit (it scrolls if even the smallest size is too big). */
  function fitDoc(doc, su) {
    if (!doc.isConnected) return;
    let fs = su * 0.56; const min = su * 0.3;
    doc.style.fontSize = fs + 'px';
    for (let i = 0; i < 24 && doc.scrollHeight > doc.clientHeight + 1 && fs > min; i++) { fs = Math.max(min, fs * 0.94); doc.style.fontSize = fs.toFixed(1) + 'px'; }
  }
  /** The questions to ask: all of them, or 2 or 3 of them, in the text's order (the last "What is this story about?" stays if there is one). */
  function readQs(it, how) {
    const all = (it.qs || []).map((x, i) => Object.assign({ i }, x)), n = how === 'all' ? all.length : clamp(+how || 3, 1, all.length);
    if (all.length <= n) return all;
    const keepLast = /about\?$/.test(all[all.length - 1].q), pool = keepLast ? all.slice(0, -1) : all.slice();
    const pick = shuffle(pool).slice(0, keepLast ? n - 1 : n);
    if (keepLast) pick.push(all[all.length - 1]);
    return pick.sort((a, b) => a.i - b.i);
  }
  /** The clue in the text: a column (notice, email) or a row (story) of a treasure still hidden. */
  function readClue(q, kind) {
    const m = q.mapClue && q.mapClue(); if (!m) return null;
    const byRow = kind === 'story';
    const text = kind === 'notice' ? 'LOST: the ' + m.name + '! Someone saw it ' + (m.near ? 'near ' + m.near + ', ' : '') + 'in column ' + m.col + '.'
      : kind === 'email' ? 'P.S. I found an old map! It says the ' + m.name + ' is in column ' + m.col + '.'
      : 'Someone wrote on the last page: "The ' + m.name + ' is in row ' + m.row + '."';
    q.mapHint = byRow ? { ri: m.ri, text: 'The ' + m.name + ' is in row ' + m.row + '.' } : { ci: m.ci, text: 'The ' + m.name + ' is in column ' + m.col + '.' };
    return { text, img: m.img };
  }
  thChallenge({
    id: 'ekread', label: 'Reading', rank: 3,
    build(q) {
      const it = q.ek.item, c = q.c, kind = READ_KIND[it.kind] ? it.kind : 'story';
      q.eiken = true; badge(q, q.ek.level);
      q.task = kind === 'notice' ? 'Notice board!' : kind === 'email' ? 'New email!' : 'Story time!';
      q.cls = 'ek-card ek-readcard'; q.noAnswer = true;
      q.body.classList.add('ek-body');
      const no = readNo(q.ek.level, it), doc = docEl(it, readClue(q, kind), no ? 'Reading ' + no : '');
      const qs = readQs(it, c.g.readQs), firstTry = [];
      const pane = h('div', { class: 'ek-qpane' });
      add(q.body, h('div', { class: 'ek-read' }, doc, pane));
      let cur = -1, thinkT = 0;
      const stopT = () => { if (thinkT) { clearTimeout(thinkT); thinkT = 0; } const b = pane.querySelector('.ek-think'); if (b) b.remove(); };
      const secs = +c.g.think || 0;
      const sayQA = (x, right) => sayLines(/\?$/.test(x.q) ? [{ text: x.q, pitch: 1.1 }, { text: right, pitch: 0.92 }] : [{ text: joinWords([x.q.replace(/[,]$/, ','), right]), pitch: 1 }]);
      const show = i => {
        stopT(); cur = i; pane.innerHTML = '';
        const x = qs[i], right = x.o[clamp((+x.a || 1) - 1, 0, x.o.length - 1)];
        let missed = false;
        const opts = shuffled(x.o, right).map((o, k) => {
          const b = h('button', { class: 'ek-opt ek-say ek-ans', onclick: () => {
            if (q.revealed || b.disabled) return;
            if (!b._ok) { crumble(b); b.disabled = true; missed = true; c.sfx('wrong'); return; }
            stopT(); c.sfx('correct'); firstTry[i] = !missed;
            opts.forEach(o2 => { if (o2._ok) { o2.classList.add('good'); o2.disabled = true; } else if (!o2.classList.contains('crumble')) { crumble(o2); o2.disabled = true; } });
            const m = highlight(doc, x.ev); if (m && m.scrollIntoView) m.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            sayQA(x, right);
            if (i < qs.length - 1) pane.append(h('button', { class: 'g-btn pri ek-next', onclick: () => { stopLines(); show(i + 1); } }, 'Next question'));
            else c.later(() => { if (q.live() && !q.revealed) q.reveal(); }, 1400);
          } }, num(k + 1), h('span', { class: 'ek-t' }, o.text));
          b._ok = o.ok; return b;
        });
        q.opts = opts;
        pane.append(h('div', { class: 'ek-qnum' }, 'Question ' + (i + 1), h('small', null, ' of ' + qs.length)),
          h('div', { class: 'ek-qtext' }, /\?$/.test(x.q) ? x.q : x.q + ' …'), h('div', { class: 'ek-anss' }, opts));
        if (secs > 0) {   // thinking time: double for the first question (there is the text to read too)
          const bar = h('i'), think = h('div', { class: 'ek-think' }, bar); pane.prepend(think);
          const t = i === 0 ? secs * 2 : secs;
          requestAnimationFrame(() => { bar.style.transition = 'width ' + t + 's linear'; bar.style.width = '0%'; });
          thinkT = c.later(() => { thinkT = 0; if (q.live() && !q.revealed && cur === i) { think.remove(); countdown(q); } }, t * 1000);
        }
        requestAnimationFrame(() => pane.querySelectorAll('.ek-t').forEach(fitText));
      };
      const cd = h('button', { class: 'g-btn ek-cd', onclick: () => { stopT(); countdown(q); } }, '3, 2, 1, show!');
      q.extra.unshift(cd);
      q.onReveal = () => {   // the end (or Show the answer): every question with its answer, and where the text says so
        stopT(); stopLines(); cd.remove(); pane.innerHTML = '';
        const ok = firstTry.filter(Boolean).length;
        pane.append(h('div', { class: 'ek-qnum' }, ok === qs.length ? 'Well read!' : 'Answers'),
          h('ol', { class: 'ek-rsum' }, qs.map((x, i) => {
            highlight(doc, x.ev);
            const right = x.o[clamp((+x.a || 1) - 1, 0, x.o.length - 1)];
            return h('li', { class: firstTry[i] ? 'ok' : '' }, h('span', null, /\?$/.test(x.q) ? x.q : x.q + ' …'), h('b', null, right));
          })),
          firstTry.length ? h('div', { class: 'ek-rscore' }, 'Right first time: ' + ok + ' of ' + qs.length) : '');
        c.sfx(ok === qs.length ? 'fanfare' : 'ding');
      };
      q.shown = () => { show(0); fitDoc(doc, c.size().su); };
      q.close = () => { stopT(); stopLines(); };
    }
  });

  /* ----- reading texts to print (one text and its questions per A4 page, answer key at the end) ----- */
  async function printReading() {
    await loadAll();
    const grades = [4, 3].filter(g => has(g, 'read'));
    if (!grades.length) return toast('The reading texts have not loaded yet. Try again in a moment (wifi needed the first time).');
    const sel = h('select', { class: 'sel' }, grades.map(g => h('option', { value: g }, g + '級 (' + data[g].filter(i => i.t === 'read').length + ' texts)')));
    const key = h('input', { type: 'checkbox', checked: true });
    const ok = await modal({ title: 'Print Eiken reading', body: h('div', null,
      h('p', null, 'Each reading text with its questions on one A4 page, numbered like on the TV ("Reading 3"). The children can read on paper and answer with their number cards. The map clues are only on the TV.'),
      h('label', { class: 'chk' }, 'Grade ', sel), h('label', { class: 'chk' }, key, ' Answer key on the last page')),
    buttons: [{ label: 'Cancel', value: null }, { label: 'Print', value: 1, kind: 'primary' }] });
    if (!ok) return;
    const g = +sel.value, texts = data[g].filter(i => i.t === 'read'), keys = [];
    const root = $('#print-root'); root.innerHTML = '';
    texts.forEach((it, n) => {
      const ans = [];
      const qsEl = h('ol', { class: 'ek-pqs' }, (it.qs || []).map(x => {
        const right = x.o[clamp((+x.a || 1) - 1, 0, x.o.length - 1)], opts = shuffle(x.o.slice());
        ans.push(opts.indexOf(right) + 1);
        return h('li', null, h('p', null, /\?$/.test(x.q) ? x.q : x.q + ' …'), h('div', { class: 'ek-popts' }, opts.map((o, k) => h('span', null, h('b', null, k + 1), ' ' + o))));
      }));
      keys.push([n + 1, READ_KIND[it.kind] || 'Story', ans]);
      root.append(h('div', { class: 'ek-ptext' + (n ? ' pr-break' : '') },
        h('div', { class: 'ek-phead' }, h('b', null, 'Eiken ' + g + '級 · Reading ' + (n + 1)), h('span', null, 'Name ______________________')),
        docEl(it, null, ''), qsEl));
    });
    if (key.checked) root.append(h('div', { class: 'ek-ptext pr-break' }, h('div', { class: 'ek-phead' }, h('b', null, 'Eiken ' + g + '級 · Reading answers')),
      h('table', { class: 'ek-pkey' }, keys.map(([n, k, a]) => h('tr', null, h('th', null, 'Reading ' + n), h('td', null, k), h('td', null, a.map((v, i) => '(' + (i + 1) + ') ' + v).join('   ')))))));
    setTimeout(() => { try { window.print(); } catch (e) { toast('Printing is not available in this browser.'); } }, 300);
  }

  /* ----- number cards to print (1–4 in each team's colour, one A4 page per set) ----- */
  async function printCards() {
    const n = clamp(+O.teamCount || 2, 2, 4), sel = h('select', { class: 'sel' }, [1, 2, 3, 4, 5, 6].map(v => h('option', { value: v }, v)));
    sel.value = '1';
    const ok = await modal({ title: 'Print number cards', body: h('div', null,
      h('p', null, 'Cards 1, 2, 3 and 4 in each team\'s colour (' + plural(n, 'team') + ' in Settings → Teams), four to an A4 page. Everyone holds one up at "3, 2, 1, show!".'),
      h('label', { class: 'chk' }, 'Sets for each team ', sel)),
    buttons: [{ label: 'Cancel', value: null }, { label: 'Print', value: 1, kind: 'primary' }] });
    if (!ok) return;
    const root = $('#print-root'); root.innerHTML = '';
    let first = true;
    for (let t = 0; t < n; t++) for (let k = 0; k < +sel.value; k++) {
      const name = norm((O.teamNames || [])[t]) || TEAM_DEFAULT[t];
      root.append(h('div', { class: 'ek-pcards' + (first ? '' : ' pr-break'), style: '--tc:' + TEAM_COLS[t] },
        [1, 2, 3, 4].map(v => h('div', { class: 'ek-pcard' }, h('b', null, v), h('small', null, name)))));
      first = false;
    }
    setTimeout(() => { try { window.print(); } catch (e) { toast('Printing is not available in this browser.'); } }, 300);
  }

  setTimeout(() => loadAll(), 3000);   // keep a fresh copy for the next game, even offline
  return { loadAll, typeFor, stars, starText, printCards, printReading, countdown, data, CIRC,
    parts: { num, badge, optBtn, settle, crumble, answerTools, stopThink, fitCard, castFor, person, shuffled, rightOf } };   // used by eiken-listen.js
})();
