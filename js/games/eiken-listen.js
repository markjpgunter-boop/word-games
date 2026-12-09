'use strict';
/* ---------- EIKEN LISTENING (Dec 2026, Phase 4 of the Treasure hunt Eiken plan; Grade 5) ----------
   Three challenges for Treasure hunt's squares, from the same banks as eiken-kit.js (eiken/eiken-5.json):
     ekreply  Parrot talk     (Part 1: one line, three replies heard, number cards 1–3)
              { t: 'reply', d, who, line, by, o: [3 replies, o[0] right] }
     ekover   Overheard       (Part 2: two voices in a tent, then a question; four written answers, 1–4)
              { t: 'over', d, lines: [[who, text], [who, text]], q, o: [4], ev (the words in a line that give the answer) }
     ekpic    Which picture?  (Part 3: one picture, three sentences heard, 1–3)
              { t: 'pic', d, by, pic, o: [3 sentences, o[0] right] }
   Each card: round label + Go! → everything is played twice, like the test → thinking time (if on) → "3, 2, 1, show!".
   "Listen" plays it once more. The words stay hidden until the answer (option lwords 'while' shows them as they are said).
   Voices: ChunkVoice, keys in voices/lines.json: 'ekgirl|…', 'ekboy|…', 'ekwoman|…', 'ekman|…' and 'ekq|…' (the questions).
   The numbers ("One.") are separate clips, because the order of the answers changes every time.
   A new or changed line needs a recording; until then the iPad voice says it. */
const EKL_ART = {
  red: { still: 'pics/eiken-listen/parrot-red-still.webp', talk: 'pics/eiken-listen/parrot-red-talk.webp', fly: 'pics/eiken-listen/parrot-red-fly.webp' },
  blue: { still: 'pics/eiken-listen/parrot-blue-still.webp', talk: 'pics/eiken-listen/parrot-blue-talk.webp', fly: 'pics/eiken-listen/parrot-blue-fly.webp' },
  green: { still: 'pics/eiken-listen/parrot-green-still.webp', talk: 'pics/eiken-listen/parrot-green-talk.webp', fly: 'pics/eiken-listen/parrot-green-fly.webp' },
  tent: 'pics/eiken-listen/tent.webp'
};

const EikenListen = (() => {
  const { num, badge, optBtn, settle, answerTools, stopThink, castFor, person, shuffled, rightOf } = EikenKit.parts;
  const NUM = ['One.', 'Two.', 'Three.'];
  /** Which recorded voice for a speaker ("Mother", "Clerk (man)", "Boy" …). */
  const voiceOf = who => /girl|daughter|sister/i.test(who) ? 'ekgirl' : /boy|\bson\b|brother/i.test(who) ? 'ekboy'
    : /woman|mother|mom|aunt|grandma/i.test(who) ? 'ekwoman' : 'ekman';
  /** "Teacher (woman)" → "Teacher" for the screen. */
  const nameOf = who => who.replace(/\s*\(.*\)/, '');
  /** The picture for a speaker: the kit's cast, but a man teacher or clerk is a man. */
  function castOf(names) {
    const got = castFor(names.map(n => /teacher \(man\)/i.test(n) ? 'Man' : n));
    const o = {}; names.forEach(n => { o[n] = got[/teacher \(man\)/i.test(n) ? 'Man' : n]; }); return o;
  }
  /** Sound waves: three bars that move while someone is talking. */
  const waves = () => h('span', { class: 'el-waves', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  /** Words that stay hidden (sound waves instead) until they are shown. */
  function hidden(text, cls) {
    const t = h('span', { class: 'el-words' }, text), el = h('span', { class: 'el-hide ' + (cls || '') }, waves(), t);
    el.show = () => el.classList.add('on'); return el;
  }

  /** The frame for every listening card.
      steps() = [{who, text, el (gets class 'talking'), show (a hidden() to show in 'while' mode), gap (ms after)}] */
  function card(q, kind, o) {
    const c = q.c, easy = c.g.lwords === 'while';
    let tok = 0, opened = false;
    q.eiken = true; q.noAnswer = true; q.late = true; q.cls = 'ek-card el-card elc-' + kind; q.task = o.task;
    badge(q, q.ek.level);
    q.body.classList.add('ek-body');
    const pips = h('div', { class: 'el-pips' }, h('i', null, '1'), h('i', null, '2'));
    q.body.append(h('div', { class: 'el-main' }, o.scene));
    o.pips.append(pips);
    const quiet = () => { q.body.querySelectorAll('.talking').forEach(e => e.classList.remove('talking')); };
    const stop = () => { tok++; ChunkVoice.stop(); quiet(); };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    async function once(steps, my) {
      for (const s of steps) {
        if (my !== tok || !q.live()) return false;
        quiet(); if (s.el) s.el.classList.add('talking');
        if (easy && s.show) s.show.show();
        await ChunkVoice.say(s.who, s.text);
        if (my !== tok || !q.live()) return false;
        quiet(); await wait(s.gap || 350);
      }
      return my === tok && q.live();
    }
    /** Play it n times (twice at the start, like the test). */
    async function play(n) {
      stop(); const my = tok;
      for (let k = 0; k < n; k++) {
        if (n > 1) [...pips.children].forEach((p, i) => p.classList.toggle('on', i <= k));
        if (!(await once(o.steps(), my))) return;
        if (k < n - 1) { await wait(1300); if (my !== tok || !q.live()) return; }
      }
      if (!q.revealed && q.startThink) q.startThink();
    }
    const again = h('button', { class: 'g-btn', onclick: () => { open(); if (!q.revealed) stopThink(q); play(1); } }, art('sound', 'bi'), 'Listen');
    const open = () => { if (opened) return; opened = true; const g = q.body.querySelector('.th-gate'); if (g) g.remove(); };
    q.extra.push(again);
    q.onCount = () => { open(); stop(); };
    q.onReveal = () => {
      open(); stop();
      q.body.querySelectorAll('.el-hide').forEach(e => e.classList.add('on'));
      o.reveal(play);
    };
    answerTools(q);
    const close0 = q.close; q.close = () => { stop(); if (close0) close0(); };
    const stop0 = q.stop; q.stop = () => { if (stop0) stop0(); pips.remove(); };
    ChunkVoice.preloadLines(o.steps().map(s => [s.who, s.text]));
    q.gate(kind, () => { if (opened || !q.live()) return; opened = true; play(2); });
    return { play, stop };
  }

  /* ----- Parrot talk ----- */
  const BIRDS = ['red', 'blue', 'green'];
  thChallenge({
    id: 'ekreply', label: 'Parrot talk', rank: 2,
    build(q) {
      const it = q.ek.item, right = rightOf(it), opts = shuffled(it.o, right), cast = castOf([it.who]), v = voiceOf(it.by);
      const line = hidden(it.line), bub = h('div', { class: 'ek-bub l el-bub' }, h('b', { class: 'ek-who' }, nameOf(it.who)), line);
      const says = opts.map(o => hidden(o.text));
      const fly = b => { if (b.classList.contains('gone')) return; b.classList.add('gone'); b.disabled = true; };
      q.opts = opts.map((o, i) => {
        const a = EKL_ART[BIRDS[i]];
        const b = h('button', { class: 'el-bird', 'aria-label': 'Parrot ' + (i + 1), onclick: () => {
          if (q.revealed || b.disabled) return;
          if (o.ok) { q.c.sfx('correct'); q.reveal(); } else { q.c.sfx('wrong'); fly(b); }
        } }, h('span', { class: 'el-birdpic' }, ['still', 'talk', 'fly'].map(p => h('img', { class: p, src: a[p], alt: '', draggable: 'false' }))),
        h('span', { class: 'el-say' + (o.text.length > 22 ? ' long' : '') }, num(i + 1), says[i]));
        b._ok = o.ok; return b;
      });
      const scene = h('div', { class: 'el-parrots' }, person(cast[it.who], 'l'), h('div', { class: 'el-top' }, bub), h('div', { class: 'el-perch' }, q.opts));
      card(q, 'reply', {
        task: 'Parrot talk!', scene, pips: scene,
        steps: () => [{ who: voiceOf(it.who), text: it.line, el: bub, show: line, gap: 700 },
          ...opts.flatMap((o, i) => [{ who: v, text: NUM[i], el: q.opts[i], gap: 120 }, { who: v, text: o.text, el: q.opts[i], show: says[i], gap: 550 }])
            .filter(s => !q.revealed || s.el._ok).filter(s => !q.revealed || !NUM.includes(s.text))],
        reveal(play) {
          q.opts.forEach(b => { if (b._ok) { b.classList.add('good'); b.disabled = true; } else fly(b); });
          q.c.later(() => { if (q.live()) play(1); }, 700);
        }
      });
    }
  });

  /* ----- Overheard ----- */
  /** The line with the words that give the answer marked. */
  function marked(text, ev) {
    const i = ev ? text.indexOf(ev) : -1;
    return i < 0 ? [text] : [text.slice(0, i), h('mark', { class: 'ek-hl' }, ev), text.slice(i + ev.length)];
  }
  thChallenge({
    id: 'ekover', label: 'Overheard', rank: 2,
    build(q) {
      const it = q.ek.item, right = rightOf(it), opts = shuffled(it.o, right), names = it.lines.map(l => l[0]), cast = castOf(names);
      const lines = it.lines.map(([, t]) => hidden(marked(t, it.ev)));
      const bubs = it.lines.map(([who], i) => h('div', { class: 'ek-bub el-bub ' + (i ? 'r' : 'l') }, h('b', { class: 'ek-who' }, nameOf(who)), lines[i]));
      const people = () => [person(cast[names[0]], 'l'), person(cast[names[1]], 'r')];
      const ask = hidden(it.q), askEl = h('div', { class: 'el-ask' }, h('b', null, 'Question'), ask);
      const tent = h('div', { class: 'el-tent', style: 'background-image:url(' + EKL_ART.tent + ')' },
        h('div', { class: 'el-in' }, people()),
        ['l', 'r'].map(s => h('div', { class: 'el-flap ' + s }, h('div', { class: 'el-cloth' }, h('i', { class: 'el-bg', style: 'background-image:url(' + EKL_ART.tent + ')' }), h('div', { class: 'el-shadows' }, people())))),
        h('div', { class: 'el-bubs' }, bubs));
      q.opts = opts.map((o, i) => optBtn(q, i + 1, o.text, o.ok, 'ek-ans'));
      card(q, 'over', {
        task: 'Overheard!', pips: askEl,
        scene: h('div', { class: 'el-over2' }, tent, h('div', { class: 'el-side' }, askEl, h('div', { class: 'ek-anss' }, q.opts))),
        steps: () => [...it.lines.map(([who, t], i) => ({ who: voiceOf(who), text: t, el: bubs[i], show: lines[i], gap: i ? 800 : 450 })),
          ...(q.revealed ? [] : [{ who: 'ekq', text: 'Question.', el: askEl, gap: 300 }]),
          { who: 'ekq', text: it.q, el: askEl, show: ask, gap: 500 }],
        reveal(play) {
          settle(q); tent.classList.add('open'); q.c.sfx('magic');
          q.c.later(() => { if (q.live()) play(1); }, 1100);
        }
      });
    }
  });

  /* ----- Which picture? ----- */
  thChallenge({
    id: 'ekpic', label: 'Which picture?', rank: 1,
    build(q) {
      const it = q.ek.item, right = rightOf(it), opts = shuffled(it.o, right), v = voiceOf(it.by), says = opts.map(o => hidden(o.text));
      q.opts = opts.map((o, i) => optBtn(q, i + 1, says[i], o.ok, 'ek-ans el-sent'));
      const scene = h('div', { class: 'el-pic2' }, h('div', { class: 'el-frame' }, h('img', { src: it.pic, alt: '', draggable: 'false' })), h('div', { class: 'ek-anss' }, q.opts));
      card(q, 'pic', {
        task: 'Which picture?', scene, pips: scene,
        steps: () => opts.flatMap((o, i) => q.revealed ? (o.ok ? [{ who: v, text: o.text, el: q.opts[i] }] : [])
          : [{ who: v, text: NUM[i], el: q.opts[i], gap: 120 }, { who: v, text: o.text, el: q.opts[i], show: says[i], gap: 650 }]),
        reveal(play) { settle(q); q.c.later(() => { if (q.live()) play(1); }, 700); }
      });
    }
  });
  /** When Treasure hunt starts: the numbers and the pictures for Which picture?, so they're there straight away. */
  function preload() {
    ChunkVoice.preload('ek-n-');
    EikenKit.loadAll().then(() => (EikenKit.data[5] || []).filter(i => i.t === 'pic').forEach((i, k) => setTimeout(() => { new Image().src = i.pic; }, k * 60)));
  }
  return { voiceOf, preload };
})();
