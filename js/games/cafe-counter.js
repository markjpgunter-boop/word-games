'use strict';
/* ===== CAFE COUNTER: ask for food, then answer as the shopkeeper ===== */
Games.register((() => {
  let c, K, st;
  const COUNTER_Y = 75;          // top of the counter in the cafe picture (% of height)
  function layout() {
    const n = st.stock.length, w = Math.min(11, 52 / n), gap = w * 0.28, total = n * w + (n - 1) * gap, x0 = 63 - total / 2;
    st.stock.forEach((s, i) => {
      const x = x0 + w / 2 + i * (w + gap);
      if (!s.el) { s.el = K.card(s.item, x, COUNTER_Y + 1, w); K.scene.append(s.el); }
      s.x = x; s.w = w;
      s.el.classList.toggle('sold', s.sold);
    });
  }
  function setup() {
    const seen = new Set(), pool = shuffle(c.pool.filter(it => hasPic(it) && gNoun(it))).filter(it => { const k = gWords(it); if (seen.has(k)) return false; seen.add(k); return true; });
    const n = Math.min(+c.g.foods || 6, pool.length);
    st.stock = pool.slice(0, n).map(item => ({ item, sold: false }));
    const so = c.g.soldout === 'off' ? 0 : Math.max(1, Math.round(n / 3));
    shuffle(st.stock.slice()).slice(0, Math.min(so, n - 1)).forEach(s => { s.sold = true; });
    layout();
  }
  function restock() {
    st.stock.forEach(s => { if (s.el) s.el.remove(); s.el = null; });
    setup(); K.banner('🚚 New food has arrived!'); c.sfx('open');
  }
  function round() {
    if (st.round >= st.total) return c.finish();
    st.round++; c.progress(st.round, st.total);
    if (st.cust) st.cust.remove(); if (st.say) st.say.remove(); if (st.think) st.think.remove(); if (st.reply) st.reply.remove();
    let inS = st.stock.filter(s => !s.sold), sold = st.stock.filter(s => s.sold);
    if (!inS.length) { restock(); inS = st.stock.filter(s => !s.sold); sold = st.stock.filter(s => s.sold); }
    let pick = sold.length && (Math.random() < 0.4 || inS.length === 0) ? gPick(sold) : gPick(inS);
    if (st.last === pick && st.stock.length > 1) pick = gPick(st.stock.filter(s => s !== pick));
    st.last = pick;
    const text = 'Can I have ' + gPhrase(pick.item, 1) + ', please?';
    st.q = { s: pick, text, phase: 'ask' };
    if (K.T) K.T.setTurn(st.custTeam == null || st.custTeam < 0 ? 0 : (st.custTeam + 1) % K.T.n);
    st.cust = K.person(2, 22);
    st.think = h('div', { class: 'sc-bubble think' }, pic(pick.item));
    Object.assign(st.think.style, { left: '16%', top: '13%' });
    K.scene.append(st.think);
    askPhase();
  }
  function askPhase() {
    const q = st.q;
    st.custTeam = K.T ? K.T.turn : -1; st.shopTeam = K.T ? (K.T.turn + 1) % K.T.n : -1;
    K.banner(K.whoAt(st.custTeam) + 'You are the customer. Ask for it! 🗣️');
    const sentence = K.btn('💬 Sentence', 'hint', () => showSay(true));
    K.ctrl(
      c.canSpeak && K.btn('🔊', 'hint', () => gSay(c, q.text)),
      c.g.text === 'always' ? null : sentence,
      K.btn('👍 Good asking!', 'go big', () => { K.pointTo(st.custTeam, 1); c.sfx('correct'); showSay(false); replyPhase(); }),
      K.btn('🔁 Try again', 'hint', () => { c.sfx('back'); })
    );
    if (c.g.text === 'always') showSay(true);
  }
  function showSay(hint) {
    if (st.say) st.say.remove();
    st.say = h('div', { class: 'sc-bubble' }, st.q.text);
    Object.assign(st.say.style, { left: '3%', top: '14%', maxWidth: '48%' });
    if (st.think) st.think.style.visibility = 'hidden';
    K.scene.append(st.say);
    if (!hint) gSay(c, st.q.text);
  }
  /** "Sorry, we don't have any water." / "... any pears." */
  function noLine(it) { const w = gWords(it); return "Sorry, we don't have any " + (gKind(it) === 'c' ? gPl(gSing(w)) : w) + '.'; }
  function replyPhase() {
    const q = st.q; q.phase = 'reply';
    if (K.T) K.T.setTurn(st.shopTeam);
    K.banner(K.whoAt(st.shopTeam) + 'You are the shopkeeper. What do you say?');
    const yes = K.btn('✅ Sure! Here you are.', 'yes', b => answer(b, false, yes, no));
    const no = K.btn('❌ ' + noLine(q.s.item), 'no', b => answer(b, true, yes, no));
    K.ctrl(yes, no);
  }
  function answer(btn, saidNo, yes, no) {
    const q = st.q; if (q.phase !== 'reply') return; q.phase = 'done';
    const right = q.s.sold === saidNo, ans = q.s.sold ? noLine(q.s.item) : 'Sure! Here you are.';
    if (right) { K.pointTo(st.shopTeam, 1); c.sfx('correct'); c.record(q.s.item, true, ''); }
    else { K.shake(btn); c.sfx('wrong'); (q.s.sold ? no : yes).classList.add('right'); c.record(q.s.item, false, 'answer: ' + ans); }
    (saidNo ? yes : no).classList.add('dim');
    if (st.say) st.say.remove();
    st.reply = h('div', { class: 'sc-bubble r ' + (q.s.sold ? 'no' : 'yes') }, ans);
    Object.assign(st.reply.style, { right: '6%', top: '22%' });
    K.scene.append(st.reply); gSay(c, ans);
    K.banner(right ? '⭐ Right!' + (K.T ? ' +1' : '') : 'Look! It is ' + (q.s.sold ? 'sold out.' : 'on the counter.'));
    if (q.s.sold) { K.shake(q.s.el); st.cust.style.opacity = '.75'; }
    else {
      const el = q.s.el; el.style.zIndex = 9;
      c.later(() => { el.style.left = '6%'; el.style.top = '30%'; el.style.transform = 'scale(.8)'; st.cust.classList.add('happy'); }, 350);
      c.later(() => { el.classList.add('gone'); }, 1400);
      c.later(() => { el.remove(); q.s.el = null; q.s.sold = true; layout(); }, 1900);   // that food is now sold out
    }
    c.later(() => K.ctrl(K.btn(st.round >= st.total ? 'Finish ▶' : 'Next customer ▶', 'go big', () => round())), 900);
  }
  return {
    id: 'cafe', name: 'Café counter', icon: '🍽️', minItems: 3, noTimer: true, onlyFor: /^English Code 2 · Unit 5/,
    blurb: 'One team is the customer and asks for the food. The next team is the shopkeeper: "Sure! Here you are." or "Sorry, we don\'t have any …"',
    usable: it => hasPic(it) && gNoun(it),
    options: [
      TEAM_OPT,
      { key: 'foods', label: 'Food on the counter', choices: [['4', '4'], ['6', '6'], ['8', '8']], def: '6' },
      { key: 'soldout', label: 'Sold out at the start', choices: [['on', 'Some'], ['off', 'None']], def: 'on' },
      { key: 'text', label: 'Sentence', choices: [['tap', 'Show on tap'], ['always', 'Always show']], def: 'tap' },
      { key: 'rounds', label: 'Customers', choices: [['6', '6'], ['10', '10'], ['16', '16']], def: '10' }
    ],
    init(ctx) { c = ctx; K = gKit(c); K.bg('cafe'); K.ctrlLeft = '25%'; st = { round: 0, total: +c.g.rounds || 10, stock: [] }; c.onResize(() => {}); },
    start() { setup(); round(); },
    destroy() { c = K = st = null; }
  };
})());
