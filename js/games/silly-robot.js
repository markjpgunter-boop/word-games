'use strict';
const ROBOT_SVG = '<svg viewBox="0 0 200 270" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
  '<line x1="100" y1="34" x2="100" y2="12" stroke="#5b6b82" stroke-width="6"/><circle class="rb-light" cx="100" cy="12" r="11" fill="#ff5a5a"/>' +
  '<rect x="18" y="62" width="18" height="40" rx="8" fill="#8aa0bd"/><rect x="164" y="62" width="18" height="40" rx="8" fill="#8aa0bd"/>' +
  '<rect x="34" y="32" width="132" height="104" rx="26" fill="#cfdcec" stroke="#5b6b82" stroke-width="6"/>' +
  '<rect x="50" y="50" width="100" height="66" rx="16" fill="#1d2b44"/>' +
  '<g class="rb-eyes"><circle cx="78" cy="78" r="12" fill="#5ff0ff"/><circle cx="122" cy="78" r="12" fill="#5ff0ff"/></g>' +
  '<rect class="rb-mouth" x="78" y="100" width="44" height="8" rx="4" fill="#5ff0ff"/>' +
  '<rect x="88" y="136" width="24" height="12" fill="#8aa0bd"/>' +
  '<rect x="44" y="146" width="112" height="86" rx="18" fill="#cfdcec" stroke="#5b6b82" stroke-width="6"/>' +
  '<circle cx="78" cy="180" r="10" fill="#ffcf3a"/><circle cx="100" cy="180" r="10" fill="#4fd07a"/><circle cx="122" cy="180" r="10" fill="#ff7a59"/>' +
  '<rect x="70" y="202" width="60" height="12" rx="6" fill="#8aa0bd"/>' +
  '<g class="rb-arm"><rect x="150" y="160" width="46" height="16" rx="8" fill="#8aa0bd" stroke="#5b6b82" stroke-width="4"/><circle cx="196" cy="168" r="11" fill="#cfdcec" stroke="#5b6b82" stroke-width="4"/></g>' +
  '<rect x="10" y="160" width="40" height="16" rx="8" fill="#8aa0bd" stroke="#5b6b82" stroke-width="4"/>' +
  '<rect x="60" y="232" width="26" height="30" rx="6" fill="#8aa0bd"/><rect x="114" y="232" width="26" height="30" rx="6" fill="#8aa0bd"/>' +
  '<rect x="52" y="256" width="40" height="12" rx="6" fill="#5b6b82"/><rect x="108" y="256" width="40" height="12" rx="6" fill="#5b6b82"/></svg>';

/* ===== SILLY ROBOT (Unit 3): the robot names the picture, sometimes wrongly ===== */
Games.register((() => {
  let c, K, st;
  function robotIs(cls) { st.robot.classList.remove('oops', 'happy', 'think'); void st.robot.offsetWidth; if (cls) st.robot.classList.add(cls); }
  function bubble(text, kind) {
    if (st.bub) st.bub.remove();
    st.bub = h('div', { class: 'sc-bubble rb-bub' + (kind ? ' ' + kind : '') }, text);
    K.scene.append(st.bub);
  }
  function say(text, kind) { bubble(text, kind); robotSay(c, text, st.mouth); }
  function decoys(it, n) {
    const w = gWords(it), seen = new Set([w]), out = [];
    for (const p of shuffle(st.pool.slice())) { const k = gWords(p); if (!seen.has(k)) { seen.add(k); out.push(p); } if (out.length >= n) break; }
    return out;
  }
  function clear() {
    ['card', 'cover', 'bub', 'qb'].forEach(k => { if (st[k]) { st[k].remove(); st[k] = null; } });
  }
  function showCard(it) {
    st.card = K.card(it, 71, 78, 25); st.card.classList.add('rb-card'); K.scene.append(st.card);
  }
  function round() {
    if (st.i >= st.list.length) return c.finish();
    const it = st.list[st.i]; st.i++; c.progress(st.i, st.list.length);
    clear(); robotIs(null);
    if (K.T) K.T.setTurn(st.i === 1 ? 0 : (K.T.turn + 1) % K.T.n);
    const mode = c.g.mode === 'mix' ? (st.i % 2 ? 'says' : 'asks') : c.g.mode;
    if (mode === 'asks') asks(it); else says(it);
  }
  /* --- the robot says "This is a …" --- */
  function says(it) {
    const wrong = Math.random() < (c.g.silly === 'lots' ? 0.65 : 0.45);
    const claim = wrong ? (decoys(it, 1)[0] || it) : it, isWrong = claim !== it;
    st.q = { it, claim, isWrong, done: false };
    showCard(it);
    const line = 'This is ' + gsThing(claim) + '!';
    K.banner(K.who() + 'Is the robot right? 🤖');
    say(line);
    const yes = gsBtn('✅ Yes, it is!', 'yes', b => answer(true, b, yes, no)), no = gsBtn("❌ No, it isn't!", 'no', b => answer(false, b, yes, no));
    K.ctrl(gsBtn('🔊', 'hint', () => say(line)), yes, no);
  }
  function answer(saidYes, btn, yes, no) {
    const q = st.q; if (q.done) return; q.done = true;
    const right = saidYes === !q.isWrong, real = gsThing(q.it);
    (saidYes ? no : yes).classList.add('dim');
    if (right) { K.point(1); c.sfx('correct'); c.record(q.it, true, q.isWrong ? 'caught the robot' : ''); }
    else { K.shake(btn); c.sfx('wrong'); (q.isWrong ? no : yes).classList.add('right'); c.record(q.it, false, q.isWrong ? 'the robot said ' + gsThing(q.claim) : 'it was right'); }
    if (q.isWrong) {
      robotIs('oops');
      say(right ? 'Oops! Silly me! It\'s ' + real + '!' : 'Ha ha! No, it isn\'t! It\'s ' + real + '!', 'no');
      K.banner(right ? '⭐ You caught the silly robot!' : 'The robot was wrong! It\'s ' + real + '.');
    } else {
      robotIs(right ? 'happy' : 'think');
      say(right ? 'Yes, it is! It\'s ' + real + '!' : 'Yes, it is! It IS ' + real + '!', 'yes');
      K.banner(right ? '⭐ Right! It\'s ' + real + '.' : 'The robot was right this time!');
    }
    st.card.classList.add('ok');
    nextBtn();
  }
  /* --- the class asks "Is this a …?" --- */
  function asks(it) {
    const opts = shuffle([it, ...decoys(it, (+c.g.choices || 3) - 1)]);
    st.q = { it, done: false, tries: 0, peek: 0 };
    showCard(it);
    st.cover = h('div', { class: 'rb-cover' }, h('span', null, '?'));
    Object.assign(st.cover.style, { left: st.card.style.left, top: st.card.style.top, width: st.card.style.width, height: st.card.style.height });
    K.scene.append(st.cover);
    robotIs('think');
    K.banner(K.who() + 'Ask the robot: “Is this …?” 🙋');
    say('What is this? Guess!');
    const peek = gsBtn('👀 Peek', 'hint', () => {
      if (st.q.done || st.q.peek >= 2) return; st.q.peek++; st.cover.className = 'rb-cover peek' + st.q.peek; c.sfx('tile');
      if (st.q.peek >= 2) peek.classList.add('dim');
    });
    const btns = opts.map(o => {
      const b = h('button', { class: 'sc-btn rb-opt', 'aria-label': gWords(o), onclick: e => { e.preventDefault(); guess(o, b); } }, pic(o));
      return b;
    });
    K.ctrl(peek, ...btns, gsBtn('🏳️ Show', 'hint', () => reveal(false)));
    st.q.btns = btns;
  }
  function guess(o, b) {
    const q = st.q; if (q.done || b.classList.contains('dim')) return;
    q.tries++;
    const asked = 'Is this ' + gsThing(o) + '?';
    if (st.qb) st.qb.remove();
    st.qb = h('div', { class: 'sc-bubble r rb-ask' }, asked); K.scene.append(st.qb);
    if (o === q.it) {
      K.point(1); c.record(q.it, true, q.tries > 1 ? q.tries + ' guesses' : '');
      reveal(true);
    } else {
      b.classList.add('dim'); K.shake(b); c.sfx('wrong'); robotIs('think');
      say('No, it isn\'t!', 'no');
      K.next();
      K.banner(K.who() + 'Ask again! “Is this …?”');
      if (q.btns.filter(x => !x.classList.contains('dim')).length === 1) c.later(() => { if (!q.done) K.banner(K.who() + 'One left! Ask the robot.'); }, 1200);
    }
  }
  function reveal(won) {
    const q = st.q; if (q.done) return; q.done = true;
    if (!won) c.record(q.it, false, 'shown');
    st.cover.classList.add('off');
    q.btns.forEach(b => b.classList.add(b.getAttribute('aria-label') === gWords(q.it) ? 'right' : 'dim'));
    robotIs('happy'); c.sfx('correct');
    const real = gsThing(q.it);
    say(won ? 'Yes, it is! It\'s ' + real + '!' : 'It\'s ' + real + '!', 'yes');
    K.banner(won ? '⭐ ' + gsCap(real) + '!' + (K.T ? ' +1' : '') : gsCap(real) + '!');
    st.card.classList.add('ok');
    nextBtn();
  }
  function nextBtn() {
    c.later(() => { if (st) K.ctrl(gsBtn(st.i >= st.list.length ? 'Finish ▶' : 'Next ▶', 'go big', () => round())); }, 900);
  }
  return {
    id: 'robot', name: 'Silly robot', icon: '🤖', minItems: 3, noTimer: true, gsFrom: 3, listAnswered: true,
    blurb: 'The robot says “This is a …!” but sometimes it\'s wrong! Shout “Yes, it is!” or “No, it isn\'t!” Or ask the robot: “Is this a …?”',
    usable: hasPic,
    options: [
      { key: 'mode', label: 'Game', choices: [['says', 'Robot says “This is…”'], ['asks', 'Class asks “Is this…?”'], ['mix', 'Mix']], def: 'mix' },
      { key: 'silly', label: 'How silly?', choices: [['some', 'Sometimes wrong'], ['lots', 'Often wrong']], def: 'some' },
      { key: 'choices', label: 'Pictures to ask about', choices: [['3', '3'], ['4', '4']], def: '3' },
      { key: 'teams', label: 'Play as', choices: [['off', 'Whole class'], ['2', '2 teams'], ['3', '3 teams'], ['4', '4 teams']], def: 'off' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); K.scene.classList.add('rb-scene'); K.ctrlLeft = '32%';
      st = { i: 0, pool: c.pool.filter(it => hasPic(it) && gsKind(it)) };
      if (st.pool.length < 4) st.pool = st.pool.concat(gsItemsUpTo(Math.max(3, gsUnit(c.set))).filter(it => gsKind(it)));
      // the set's own things first; a set with few things (e.g. Weather) uses things from the units so far
      st.list = c.items.filter(it => gsKind(it));
      if (st.list.length < 3) st.list = shuffle(st.pool.slice()).slice(0, O.count === 'all' ? 10 : +O.count);
      c.items.splice(0, c.items.length, ...st.list);   // the end screen lists these
      st.robot = h('div', { class: 'rb-robot' }); st.robot.innerHTML = ROBOT_SVG;
      K.at(st.robot, 4, 22, 30, 74); K.scene.append(st.robot);
      st.mouth = st.robot;   // .talk on the robot moves the mouth and the light
    },
    start() { round(); },
    destroy() { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } c = K = st = null; }
  };
})());
