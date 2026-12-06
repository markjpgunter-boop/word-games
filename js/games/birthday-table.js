'use strict';
/* ===== BIRTHDAY TABLE (Unit 7): "May I have …, please?" / "Yes, you may have …" ===== */
const GS_GIFTS = new Set(['balloon', 'balloons', 'teddy bear', 'yo-yo', 'jump rope', 'puzzle', 'puppet', 'ball', 'truck', 'blocks', 'cake', 'candles', 'presents', 'present',
  'ribbon', 'ice cream', 'cookies', 'cookie', 'milk', 'crayon', 'pencil', 'marker', 'eraser', 'paper', 'tape', 'book', 'bag', 'play dough', 'card', 'scissors', 'box',
  'hat', 'hats', 'gloves', 'coat', 'jacket', 'socks', 'shoes', 'boots', 'sled', 'donut', 'pizza', 'popcorn', 'sandwich', 'hot dog', 'hamburger', 'juice', 'candy', 'sweets',
  'pancake', 'jam', 'chips', 'egg', 'cheese', 'banana', 'apple', 'orange', 'watermelon', 'grapes', 'cherries', 'strawberries', 'pumpkin', 'airplane', 'boat', 'bus', 'train', 'fire truck', 'tricycle', 'whistle', 'letter', 'towel']);
/* Party guests for Birthday table: nine children (Gemini, 3×3 grid, cut out). */
SCENES.kids = [
  "pics/birthday-table/kids-0.webp",
  "pics/birthday-table/kids-1.webp",
  "pics/birthday-table/kids-2.webp",
  "pics/birthday-table/kids-3.webp",
  "pics/birthday-table/kids-4.webp",
  "pics/birthday-table/kids-5.webp",
  "pics/birthday-table/kids-6.webp",
  "pics/birthday-table/kids-7.webp",
  "pics/birthday-table/kids-8.webp"
];
const GS_PARTY = new Set(['balloons', 'balloon', 'teddy bear', 'yo-yo', 'jump rope', 'puzzle', 'puppet', 'ball', 'truck', 'blocks', 'cake', 'candles', 'presents', 'ribbon', 'ice cream', 'cookies', 'milk', 'box']);
Games.register((() => {
  let c, K, st;
  const TABLE_Y = 70;
  /** "a yo-yo", "some balloons" (the picture shows several), "some ice cream" */
  const thing = it => { const w = gWords(it), k = gKind(it); return k === 'u' || k === 'p' || gEndS(w) ? 'some ' + w : gAn(w) + ' ' + w; };
  const ask = it => 'May I have ' + thing(it) + ', please?';
  const yes = it => 'Yes, you may have ' + thing(it) + '.';
  function layout() {
    const n = st.stock.length, w = Math.min(10, 54 / n), gap = w * 0.28, total = n * w + (n - 1) * gap, x0 = 60 - total / 2;
    st.stock.forEach((s, i) => {
      const x = x0 + w / 2 + i * (w + gap);
      if (!s.el) {
        s.el = K.card(s.item, x, TABLE_Y + 2, w);
        s.el.append(h('button', { 'aria-label': gWords(s.item), onclick: e => { e.preventDefault(); pickFree(s); } }));
        K.scene.append(s.el);
      } else K.at(s.el, x - w / 2, TABLE_Y + 2 - w * 16 / 9, w);   // slide along to close the gap
    });
  }
  function setup() {
    const seen = new Set(), pool = shuffle(st.pool.slice()).filter(it => { const k = gWords(it); if (seen.has(k)) return false; seen.add(k); return true; });
    st.stock = pool.slice(0, Math.min(+c.g.gifts || 6, pool.length)).map(item => ({ item, el: null }));
    layout();
  }
  function round() {
    if (st.round >= st.total) return c.finish();
    st.round++; c.progress(st.round, st.total);
    ['kid', 'say', 'think', 'reply'].forEach(k => { if (st[k]) { st[k].remove(); st[k] = null; } });
    if (!st.stock.length) { setup(); K.banner('🎁 More presents!'); c.sfx('open'); }
    if (K.T) K.T.setTurn(st.askTeam == null ? 0 : (st.askTeam + 1) % K.T.n);
    st.askTeam = K.T ? K.T.turn : -1; st.yesTeam = K.T ? (K.T.turn + 1) % K.T.n : -1;
    st.kid = K.person(2, 21, 'kids');
    st.q = { s: null, phase: 'ask' };
    if (c.g.choose === 'bubble') {
      let s = gPick(st.stock); if (st.last === s && st.stock.length > 1) s = gPick(st.stock.filter(x => x !== s));
      st.last = s; st.q.s = s;
      st.think = h('div', { class: 'sc-bubble think' }, pic(s.item)); Object.assign(st.think.style, { left: '15%', top: '13%' }); K.scene.append(st.think);
      askPhase();
    } else {
      K.banner(K.whoAt(st.askTeam) + 'Ask for something! “May I have …, please?” 🎈');
      st.stock.forEach(s => s.el && s.el.classList.add('target'));
      K.ctrl(gsBtn('👆 Tap what they asked for', 'hint', () => { st.stock.forEach(s => s.el && K.shake(s.el)); }));
    }
  }
  function pickFree(s) {
    if (!st || c.g.choose === 'bubble' || st.q.phase !== 'ask' || st.q.s) return;
    st.q.s = s; st.stock.forEach(x => x.el && x.el.classList.remove('target'));
    s.el.classList.add('ok'); c.sfx('place');
    showSay(ask(s.item), true);
    K.pointTo(st.askTeam, 1); c.sfx('correct');
    replyPhase();
  }
  function showSay(text, quiet) {
    if (st.say) st.say.remove();
    st.say = h('div', { class: 'sc-bubble' }, text); Object.assign(st.say.style, { left: '3%', top: '14%', maxWidth: '50%' });
    if (st.think) st.think.style.visibility = 'hidden';
    K.scene.append(st.say); if (!quiet) gSay(c, text);
  }
  function askPhase() {
    const s = st.q.s;
    K.banner(K.whoAt(st.askTeam) + 'Ask for it! 🗣️');
    K.ctrl(c.canSpeak && gsBtn('🔊', 'hint', () => gSay(c, ask(s.item))), gsBtn('💬 Sentence', 'hint', () => showSay(ask(s.item), true)),
      gsBtn('👍 Good asking!', 'go big', () => { if (st.q.phase !== 'ask') return; K.pointTo(st.askTeam, 1); c.sfx('correct'); showSay(ask(s.item)); replyPhase(); }),
      gsBtn('🔁 Try again', 'hint', () => c.sfx('back')));
  }
  function replyPhase() {
    const s = st.q.s; st.q.phase = 'reply';
    if (K.T) K.T.setTurn(st.yesTeam);
    K.banner(K.whoAt(st.yesTeam) + 'Say yes! “Yes, you may have …” 🎁');
    const help = gsBtn('💬 Sentence', 'hint', () => { if (st.reply) st.reply.remove(); st.reply = h('div', { class: 'sc-bubble r yes' }, yes(s.item)); Object.assign(st.reply.style, { right: '5%', top: '14%', maxWidth: '50%' }); K.scene.append(st.reply); });
    K.ctrl(c.canSpeak && gsBtn('🔊', 'hint', () => gSay(c, yes(s.item))), help,
      gsBtn('👍 Good answer!', 'go big', () => give()), gsBtn('🔁 Try again', 'hint', () => c.sfx('back')));
  }
  function give() {
    const s = st.q.s; if (st.q.phase !== 'reply') return; st.q.phase = 'done';
    K.pointTo(st.yesTeam, 1); c.sfx('correct'); c.record(s.item, true, '');
    if (st.say) st.say.remove();
    if (st.reply) st.reply.remove();
    st.reply = h('div', { class: 'sc-bubble r yes' }, yes(s.item)); Object.assign(st.reply.style, { right: '5%', top: '14%', maxWidth: '50%' }); K.scene.append(st.reply);
    gSay(c, yes(s.item));
    K.banner('🎉 Here you are!' + (K.T ? ' +1 each' : ''));
    const el = s.el; el.style.zIndex = 9; el.classList.remove('ok');
    c.later(() => { el.style.left = '9%'; el.style.top = '52%'; el.style.transform = 'scale(.7)'; if (st && st.kid) st.kid.classList.add('happy'); }, 350);
    c.later(() => el.classList.add('gone'), 1400);
    c.later(() => { if (!st) return; el.remove(); st.stock = st.stock.filter(x => x !== s); if (st.stock.length) layout(); }, 1900);
    c.later(() => { if (st) K.ctrl(gsBtn(st.round >= st.total ? 'Finish ▶' : 'Next child ▶', 'go big', () => round())); }, 900);
  }
  return {
    id: 'bday', name: 'Birthday table', icon: '🎂', minItems: 1, noTimer: true, noScore: true, gsFrom: 7,
    blurb: 'Party time! One team asks: “May I have a yo-yo, please?” The next team says: “Yes, you may have a yo-yo.”',
    usable: () => true,
    options: [
      TEAM_OPT,
      { key: 'choose', label: 'What to ask for', choices: [['bubble', 'Picture in a bubble'], ['free', 'The children choose']], def: 'bubble' },
      { key: 'gifts', label: 'Things on the table', choices: [['4', '4'], ['6', '6'], ['8', '8']], def: '6' },
      { key: 'rounds', label: 'Children', choices: [['6', '6'], ['10', '10'], ['16', '16']], def: '10' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); K.scene.classList.add('bd-scene'); K.bg('party'); K.ctrlLeft = '24%';
      const gift = it => hasPic(it) && GS_GIFTS.has(gWords(it));
      let pool = c.pool.filter(gift);
      if (pool.length < 6) {   // top up: party things and toys first, then other things from the units so far
        const more = shuffle(gsItemsUpTo(Math.max(7, gsUnit(c.set))).filter(gift)), party = it => GS_PARTY.has(gWords(it));
        pool = pool.concat(more.filter(party)); if (pool.length < 6) pool = pool.concat(more.filter(it => !party(it)));
      }
      st = { round: 0, total: +c.g.rounds || 10, stock: [], pool };
      K.scene.append(h('div', { class: 'bd-bunting' }));
    },
    start() { setup(); round(); },
    destroy() { c = K = st = null; }
  };
})());
