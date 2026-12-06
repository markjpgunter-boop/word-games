'use strict';
/* ===== THIS ONE OR THAT ONE? near things on the table, far things on the shelf ===== */
Games.register((() => {
  let c, K, st;
  const NEAR = { y: 86, w: 14, xs: [27, 50, 73] }, FAR = { y: 35.3, w: 6.2, xs: [40, 50, 60] };
  function round() {
    if (st.round >= st.total) return c.finish();
    st.round++; c.progress(st.round, st.total);
    st.els.forEach(e => e.remove()); st.els = [];
    const seen = new Set(), pool = shuffle(c.pool.filter(it => hasPic(it) && gNoun(it))).filter(it => { const k = gWords(it); if (seen.has(k)) return false; seen.add(k); return true; });
    const kinds = pool.slice(0, 3);
    let target = gPick(kinds);
    if (st.lastWord === gWords(target) && kinds.length > 1) target = kinds.find(k => k !== target);
    st.lastWord = gWords(target);
    const near = Math.random() < 0.5, plural = gKind(target) === 'p' || (gKind(target) === 'c' && gEndS(gWords(target)));
    const dem = near ? (plural ? 'these' : 'this') : (plural ? 'those' : 'that');
    const text = 'Can I have ' + dem + ' ' + gWords(target) + ', please?';
    const cards = [];
    const put = (row, isNear) => shuffle(kinds.slice()).forEach((it, i) => {
      const el = K.card(it, row.xs[i], row.y, row.w), e = { it, near: isNear, el };
      el.append(h('button', { 'aria-label': gWords(it), onpointerdown: ev => { ev.preventDefault(); tap(e); } }));
      K.scene.append(el); st.els.push(el); cards.push(e);
    });
    put(FAR, false); put(NEAR, true);
    [['far ↑', 24], ['near ↓', 60]].forEach(([t, y]) => { const e = h('div', { class: 'sc-tag', style: 'left:9%;top:' + y + '%' }, t); K.scene.append(e); st.els.push(e); });
    const goal = cards.find(e => e.it === target && e.near === near);
    const nT = K.T ? K.T.n : 1, mode = c.g.mode === 'mix' ? (Math.floor((st.round - 1) / nT) % 2 ? 'listen' : 'say') : c.g.mode;
    st.q = { target, near, dem, text, goal, cards, mode, done: false, tries: 0 };
    K.next();
    if (mode === 'say') sayRound(); else listenRound();
  }
  const sentenceHTML = q => 'Can I have <b class="dem">' + q.dem + '</b> ' + K.esc(gWords(q.target)) + ', please?';
  function bubble(html, cls, pos) {
    const b = h('div', { class: 'sc-bubble ' + (cls || '') }); b.innerHTML = html;
    Object.assign(b.style, pos); K.scene.append(b); st.els.push(b); return b;
  }
  function sayRound() {
    const q = st.q;
    q.goal.el.classList.add('target');
    const r = q.goal.el.getBoundingClientRect(), sr = K.scene.getBoundingClientRect();
    const ar = h('div', { class: 'sc-arrow' }, '👇');
    Object.assign(ar.style, { left: ((r.left + r.width / 2 - sr.left) / sr.width * 100) + '%', top: ((r.top - sr.top) / sr.height * 100 - (q.near ? 12 : 10)) + '%' });
    K.scene.append(ar); st.els.push(ar);
    K.banner(K.who() + 'Ask for it! <i>this</i> or <i>that</i>? 🗣️');
    K.ctrl(K.btn('👀 Check', 'go big', () => {
      bubble(sentenceHTML(q), '', { left: '4%', top: '14%', maxWidth: '55%' });
      bubble(q.near ? (q.dem === 'these' ? 'These ones?' : 'This one?') : (q.dem === 'those' ? 'Those ones?' : 'That one?'), 'r yes', { right: '4%', top: '14%' });
      gSay(c, q.text);
      K.banner(K.who() + 'Did you say it right?');
      K.ctrl(K.btn('👍 Yes! +1', 'yes big', () => { K.point(1); c.sfx('correct'); c.record(q.target, true, ''); nextBtn(); }),
        K.btn('✖ Not quite', 'no big', () => { c.sfx('wrong'); c.record(q.target, false, q.dem); nextBtn(); }));
    }));
  }
  function listenRound() {
    const q = st.q;
    K.banner(K.who() + 'Listen and tap! 👂');
    let shown = c.g.read === 'on';
    const sb = shown ? bubble(sentenceHTML(q), '', { left: '4%', top: '14%', maxWidth: '55%' }) : null;
    K.ctrl(c.canSpeak && K.btn('🔊 Listen again', 'hint big', () => gSay(c, q.text)),
      !shown && K.btn('💬 Read it', 'hint', b => { if (!shown) { shown = true; bubble(sentenceHTML(q), '', { left: '4%', top: '14%', maxWidth: '55%' }); b.remove(); } }));
    if (c.canSpeak) gSay(c, q.text); else if (!sb) { shown = true; bubble(sentenceHTML(q), '', { left: '4%', top: '14%', maxWidth: '55%' }); }
  }
  function tap(e) {
    const q = st.q; if (!q || q.done || q.mode !== 'listen') return;
    if (e !== q.goal) {
      q.tries++; K.shake(e.el); c.sfx('wrong');
      if (q.tries >= 2) { q.done = true; q.goal.el.classList.add('target'); c.record(q.target, false, 'shown'); K.banner('Here it is! 👀'); nextBtn(); }
      return;
    }
    q.done = true; e.el.classList.add('ok'); c.sfx('correct');
    if (!q.tries) K.point(1);
    c.record(q.target, !q.tries, q.tries ? '1 mistake' : '');
    const rep = q.near ? (q.dem === 'these' ? 'These ones? Here you are!' : 'This one? Here you are!') : (q.dem === 'those' ? 'Those ones? Here you are!' : 'That one? Here you are!');
    bubble(rep, 'r yes', { right: '4%', top: '14%' }); gSay(c, rep);
    K.banner(q.tries ? 'Got it!' : '⭐ Right!' + (K.T ? ' +1' : ''));
    nextBtn();
  }
  function nextBtn() { c.later(() => K.ctrl(K.btn(st.round >= st.total ? 'Finish ▶' : 'Next ▶', 'go big', () => round())), 500); }
  return {
    id: 'thisthat', name: 'This one or that one?', icon: '👆', minItems: 3, noTimer: true, onlyFor: /^English Code 2 · Unit 5/,
    blurb: 'In the toy shop: near things are "this", far things are "that". Say it, or listen and tap.',
    usable: it => hasPic(it) && gNoun(it),
    options: [
      TEAM_OPT,
      { key: 'mode', label: 'Game', choices: [['mix', 'Mix'], ['say', 'Say it (speaking)'], ['listen', 'Listen and tap']], def: 'mix' },
      { key: 'read', label: 'Listen: sentence', choices: [['off', 'Hear only'], ['on', 'Hear and read']], def: 'off' },
      { key: 'rounds', label: 'Rounds', choices: [['6', '6'], ['10', '10'], ['16', '16']], def: '10' }
    ],
    init(ctx) { c = ctx; K = gKit(c); K.bg('shop'); st = { round: 0, total: +c.g.rounds || 10, els: [] }; },
    start() { round(); },
    destroy() { c = K = st = null; }
  };
})());
