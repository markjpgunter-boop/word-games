'use strict';
/* ===== CH OR SH? listen, then send the picture to the right shop ===== */
Games.register((() => {
  let c, K, st;
  const sound = it => gWords(it).slice(0, 2);
  function round() {
    if (st.round >= st.total) return c.finish();
    st.round++; c.progress(st.round, st.total);
    if (st.card) st.card.remove(); if (st.wrow) st.wrow.remove();
    if (!st.order.length) st.order = shuffle(c.pool.filter(it => /^(ch|sh)/.test(gWords(it))));
    const item = st.order.shift();
    st.q = { item, done: false, tries: 0 };
    K.next();
    st.card = hasPic(item) ? K.card(item, 50, 64, 20) : K.at(h('div', { class: 'sc-card' }, h('div', { class: 'pic' }, h('span', { style: 'font-size:calc(var(--u)*10)' }, '🔊'))), 40, 64 - 20 * 16 / 9, 20);
    st.card.append(h('button', { 'aria-label': 'Listen', onpointerdown: e => { e.preventDefault(); gSay(c, gWords(item)); } }));
    K.scene.append(st.card);
    const w = gWords(item);
    st.word = h('div', { class: 'sc-word' + (c.g.word === 'show' ? '' : ' hid') }, w);
    st.wrow = h('div', { class: 'sc-row', style: 'top:67%' }, st.word); K.scene.append(st.wrow);
    K.banner(K.who() + 'Listen! <i>ch</i> or <i>sh</i>? 👂');
    K.ctrl(c.canSpeak && K.btn('🔊 Listen', 'hint big', () => gSay(c, w)));
    gSay(c, w);
  }
  function choose(shop) {
    const q = st.q; if (!q || q.done) return;
    if (shop.key !== sound(q.item)) {
      q.tries++; K.shake(shop.el); c.sfx('wrong'); gSay(c, gWords(q.item));
      if (q.tries < 2) return;
    }
    q.done = true;
    const right = !q.tries, goal = st.shops.find(s => s.key === sound(q.item));
    if (right) { K.point(1); c.sfx('correct'); }
    c.record(q.item, right, right ? '' : 'it is ' + sound(q.item));
    goal.el.classList.add('ok'); c.later(() => goal.el.classList.remove('ok'), 1200);
    const w = gWords(q.item); st.word.innerHTML = '<b>' + K.esc(w.slice(0, 2)) + '</b>' + K.esc(w.slice(2)); st.word.classList.remove('hid');
    gSay(c, w);
    const el = st.card; el.style.zIndex = 9;
    c.later(() => { el.style.left = (goal.x - 4) + '%'; el.style.top = '52%'; el.style.transform = 'scale(.4)'; el.classList.add('gone'); }, 700);
    K.banner(right ? '⭐ Right!' + (K.T ? ' +1' : '') + ' <i>' + sound(q.item) + '</i>' : 'It is <i>' + sound(q.item) + '</i>');
    c.later(() => K.ctrl(K.btn(st.round >= st.total ? 'Finish ▶' : 'Next ▶', 'go big', () => round())), 900);
  }
  return {
    id: 'chsh', name: 'ch or sh?', icon: '🔤', minItems: 3, noTimer: true,
    blurb: 'Listen to the word. Does it start with ch (chair) or sh (ship)? Send it to the right shop.',
    usable: it => /^(ch|sh)/.test(gWords(it)) && !/^sch/.test(gWords(it)),
    options: [TEAM_OPT, { key: 'word', label: 'Word', choices: [['hide', 'Hidden until answered'], ['show', 'Show it']], def: 'hide' },
      { key: 'rounds', label: 'Rounds', choices: [['8', '8'], ['13', '13'], ['20', '20']], def: '13' }],
    init(ctx) {
      c = ctx; K = gKit(c);
      K.scene.style.background = 'linear-gradient(#bfe3ff 0 55%,#9fd27a 55% 58%,#d9c3a0 58%)';
      st = { round: 0, total: +c.g.rounds || 13, order: [], shops: [] };
      [['ch', 'chair 🪑', '#2b6fe8', 3], ['sh', 'ship 🚢', '#e8830f', 75]].forEach(([key, ex, col, x]) => {
        const el = h('button', { class: 'sc-shop', style: 'background:' + col, onpointerdown: e => { e.preventDefault(); choose(shop); } },
          h('span', { class: 'awn' }), h('span', { class: 'sign' }, key), h('span', { class: 'door' }));
        const shop = { key, el, x: x + 11 };
        K.at(el, x, 18, 22, 62); K.scene.append(el); st.shops.push(shop);
      });
    },
    start() { round(); },
    destroy() { c = K = st = null; }
  };
})());
