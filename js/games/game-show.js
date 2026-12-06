'use strict';
/* ---------- 12f. GAME SHOW QUIZ ---------- */
/* Multiple choice against the clock: faster = more points, streak bonus, three
   lifelines (each once per game, or once per team when teams take turns). */
Games.register((() => {
  let c = null, st = null, T = null;
  const LIFE = [['fifty', '50:50'], ['time', '+10 s'], ['double', '×2 points']];
  const same = (a, b) => c.word(a).toLowerCase() === c.word(b).toLowerCase();
  const who = () => T ? T.turn : 0;
  function fit() { const q = st && st.cur; if (q && q.promptPic) fitBox(q.promptPic, q.promptPic._box || q.mid, 4 / 3); }
  function round() {
    if (st.i >= c.items.length) return c.finish();
    const item = c.items[st.i]; c.progress(st.i + 1, c.items.length);
    if (T) T.setTurn(st.i % T.n);
    const q = makeQuestion(item, c.pool, c.word, c.g.qtype, 4), total = +c.g.time || 15, pics = q.type === 'w2p';
    const cur = st.cur = { q, total, left: total, max: total, double: false, phase: 'ask', btns: [], lastSec: -1 };
    cur.bar = h('i'); cur.secs = h('div', { class: 'gs-secs' }, total);
    const L = st.lives[who()];
    const lifeBtns = c.g.lifelines === 'on' ? LIFE.map(([k, label]) => { const b = h('button', { class: 'gs-life' + (L[k] ? '' : ' used'), onclick: () => useLife(k, b) }, label); return b; }) : [];
    const opts = h('div', { class: 'gs-opts n' + q.options.length + (!pics && Math.max(...q.options.map(o => c.word(o).length)) > 13 ? ' long' : '') });
    q.options.forEach((o, i) => {
      const b = h('button', { class: 'gs-opt' + (pics ? ' pic' : ''), onclick: () => choose(o, b) }, h('b', null, 'ABCD'[i]), pics ? pic(o, 'pfill') : h('span', null, c.word(o)));
      b._o = o; cur.btns.push(b); opts.append(b);
    });
    const prompt = questionPrompt(q, c.word); cur.promptPic = q.type === 'p2w' ? prompt : prompt._pic || null;
    cur.mid = h('div', { class: 'gs-mid' }, prompt);
    const s = st.streak[who()];
    cur.wrap = h('div', { class: 'gs-wrap' + (pics ? ' pics' : '') },
      h('div', { class: 'gs-top' }, h('div', { class: 'gs-timer' }, cur.bar), cur.secs, lifeBtns, h('div', { class: 'gs-streak' }, s >= 2 ? '🔥 ' + s + ' in a row' : '')),
      cur.mid, opts);
    st.body.innerHTML = ''; st.body.append(cur.wrap); fit();
  }
  function useLife(k, b) {
    const cur = st.cur, L = st.lives[who()]; if (!cur || cur.phase !== 'ask' || !L[k]) return;
    if (k === 'fifty') {
      const wrong = shuffle(cur.btns.filter(x => !same(x._o, cur.q.item) && !x.classList.contains('out')));
      const drop = wrong.slice(0, Math.min(2, wrong.length - 1)); if (!drop.length) return;   // nothing to remove: keep the lifeline
      drop.forEach(x => { x.classList.add('out'); x.disabled = true; });
    }
    if (k === 'time') { cur.left += 10; cur.max = Math.max(cur.max, cur.left); }
    if (k === 'double') { cur.double = true; cur.mid.append(h('div', { class: 'gs-x2' }, '×2')); }
    L[k] = false; b.classList.add('used'); c.sfx('life');
  }
  function choose(o, b) {
    const cur = st.cur; if (!cur || cur.phase !== 'ask') return;
    cur.phase = 'locked'; b.classList.add('lock'); c.sfx('lock');   // lock it in, short drum-roll pause, then the reveal
    const frac = clamp(cur.left / cur.total, 0, 1);
    c.later(() => reveal(o, b, frac), 950);
  }
  function reveal(o, b, frac) {
    const cur = st.cur; if (!cur) return;
    cur.phase = 'done';
    const ok = !!o && same(o, cur.q.item), w = who();
    cur.btns.forEach(x => { x.classList.remove('lock'); x.classList.add(same(x._o, cur.q.item) ? 'good' : x === b ? 'bad' : 'dim'); });
    let note = '', big, small = '';
    if (ok) {
      const s = ++st.streak[w], base = Math.round((50 + 50 * frac) / 5) * 5, bonus = Math.min(50, 10 * (s - 1)), pts = (base + bonus) * (cur.double ? 2 : 1);
      if (T) T.add(w, pts); else c.addScore(pts);
      c.sfx('correct'); big = '+' + pts; small = [cur.double ? 'Double points!' : '', bonus ? '🔥 ' + s + ' in a row: +' + bonus + ' bonus' : ''].filter(Boolean).join('  ');
    } else {
      st.streak[w] = 0; c.sfx(o ? 'wrong' : 'buzz'); big = o ? '✗' : 'Time’s up!';
      note = o ? 'answered “' + c.word(o) + '”' : 'ran out of time';
    }
    cur.mid.append(h('div', { class: 'centre' }, h('div', { class: 'gs-banner' + (ok ? '' : ' bad') }, big, small && h('small', null, small))));
    c.record(cur.q.item, ok, note); c.say(cur.q.item);
    st.i++; c.advance(round, 2400);
  }
  function frame(dt) {
    const cur = st && st.cur; if (!cur || cur.phase !== 'ask') return;
    cur.left -= dt;
    const s = Math.max(0, Math.ceil(cur.left));
    cur.bar.style.width = (clamp(cur.left / cur.max, 0, 1) * 100) + '%';
    if (s !== cur.lastSec) {
      cur.lastSec = s; cur.secs.textContent = s; cur.wrap.classList.toggle('low', s <= 5);
      if (s <= 5 && s > 0) c.sfx('tick');
    }
    if (cur.left <= 0) { cur.phase = 'locked'; reveal(null, null, 0); }
  }
  return {
    id: 'gameshow', name: 'Game show quiz', icon: '📺', minItems: 3, noTimer: true,
    blurb: 'A TV quiz against the clock. Answer fast for more points, build a streak and use your lifelines.',
    usable: hasVisual,
    options: [
      { key: 'qtype', label: 'Questions', choices: QTYPES, def: 'mix' },
      { key: 'time', label: 'Time each', choices: [[10, '10 s'], [15, '15 s'], [20, '20 s'], [30, '30 s']], def: 15 },
      { key: 'lifelines', label: 'Lifelines', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'players', label: 'Players', choices: [['solo', 'Whole class'], ['teams', 'Teams take turns']], def: 'solo' }
    ],
    init(ctx) {
      c = ctx; T = c.g.players === 'teams' ? c.teams(0, { step: 10 }) : null;
      const n = T ? T.n : 1;
      st = { i: 0, cur: null, streak: Array(n).fill(0), lives: Array.from({ length: n }, () => ({ fifty: true, time: true, double: true })), body: c.stage };
      if (T) { st.body = h('div', { class: 'tm-area' }); c.stage.append(h('div', { class: 'tm-wrap' }, T.el, st.body)); }
      c.onResize(fit);
    },
    start() { round(); c.loop(frame); },
    destroy() { c = null; st = null; T = null; },
    printLabel: 'Print quiz sheet',
    print(p) {
      const sheet = h('div'), key = h('ol', { class: 'pr-key' });
      p.items.forEach((it, n) => {
        const opts = shuffle([it, ...pickItems(it, p.pool, 3, p.word)]);
        sheet.append(h('div', { class: 'pr-card' }, h('b', { class: 'pr-num' }, n + 1),
          hasPic(it) ? pic(it) : h('div', { class: 'pr-clue' }, clueText(it)),
          h('div', { class: 'pr-choices' }, opts.map((o, i) => h('div', { class: 'pr-choice' }, h('span', { class: 'pr-letter' }, 'ABCD'[i]), p.word(o))))));
        key.append(h('li', null, 'ABCD'[opts.indexOf(it)] + '   ' + p.word(it)));
      });
      return { sheet, key, instruction: 'Quiz time! Circle the letter of the correct answer: A, B, C or D.' };
    }
  };
})());
