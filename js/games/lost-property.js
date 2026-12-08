'use strict';
/* ===== LOST PROPERTY (Unit 8, Water Play at Gorilla School) =====
   Each team has a colour. Things pop out of the lost-property box in a team's colour.
   Gary asks "Whose towel is this?" (the class asks too). The owners: "It's mine!" (plural: "They're mine!"),
   everyone else: "It's not mine!" Mark taps ✓ and it flies to that team's bench.
   Trick: a colour nobody owns, so everyone says "It's not mine!". Some rounds: "Who has a red cap?" – "I do!"
   Bonus: "Who wants to play ball?" – "We do!" · "Look out!" – "Here I come!" (cannonball + splash).
   Finale: Gary's own shoes and socks are left. Nobody owns them… "Oh, they are my shoes and socks!" */
Object.assign(CK_VOICE_FILES, {
  'gary|Whose towel is this?': 'u8-gary-whose-towel', 'gary|Whose ball is this?': 'u8-gary-whose-ball',
  'gary|Whose shoes are these?': 'u8-gary-whose-shoes', 'gary|Whose socks are these?': 'u8-gary-whose-socks',
  'gary|Whose cap is this?': 'u8-gary-whose-cap', 'gary|Whose bag is this?': 'u8-gary-whose-bag',
  'gary|Whose bucket is this?': 'u8-gary-whose-bucket', 'gary|Whose swimsuit is this?': 'u8-gary-whose-swimsuit', 'gary|Whose goggles are these?': 'u8-gary-whose-goggles',
  'gorilla|It\'s mine!': 'u8-its-mine', 'gorilla|It\'s not mine!': 'u8-its-not-mine', 'gorilla|They\'re mine!': 'u8-theyre-mine', 'gorilla|They\'re not mine!': 'u8-theyre-not-mine',
  'gorilla|I do!': 'u8-i-do',
  'gary|Who wants to play ball?': 'u8-gary-play-ball', 'gorillas|We do!': 'u8-we-do',
  'gracie|Look out!': 'u8-gracie-look-out', 'gorilla|Here I come!': 'u8-here-i-come',
  'gracie|Gary, you are the only one who has no shoes and socks!': 'u8-gracie-no-shoes',
  'gary|Oh, they are my shoes and socks!': 'u8-gary-my-shoes', 'gorillas|Ha ha ha!': 'u8-group-laugh'
});
/* "Who has a red cap?" for every team colour and thing (ElevenLabs, Gary) */
['red', 'blue', 'green', 'purple'].forEach(col => ['towel', 'ball', 'shoes', 'socks', 'cap', 'bag', 'bucket', 'goggles', 'swimsuit'].forEach(k => {
  const pl = k === 'shoes' || k === 'socks' || k === 'goggles';
  CK_VOICE_FILES['gary|Who has ' + (pl ? col + ' ' + k : 'a ' + col + ' ' + k) + '?'] = 'u8-gary-who-has-' + col + '-' + k;
}));
/* Things in the box. Drawn in code so one drawing comes in any colour (fill = the colour). */
const LP_ITEMS = (() => {
  const S = (inner) => '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke="rgba(0,0,0,.4)" stroke-width="2.5" stroke-linejoin="round">' + inner + '</svg>';
  const W = 'fill="#fff" stroke="none" opacity=".85"';
  const shoe = (x, y) => '<path transform="translate(' + x + ' ' + y + ')" d="M4 28 Q4 6 20 6 L30 8 Q38 18 52 22 Q66 24 66 36 L66 40 L4 40 Z" fill="C"/><path transform="translate(' + x + ' ' + y + ')" d="M4 36 H66" stroke="#fff" stroke-width="4"/>';
  const sock = (x, y) => '<path transform="translate(' + x + ' ' + y + ')" d="M8 0 H28 V40 Q28 54 14 58 H-4 Q-14 58 -12 48 Q-10 40 6 36 Z" fill="C"/><path transform="translate(' + x + ' ' + y + ')" d="M8 6 H28" stroke="#fff" stroke-width="4"/>';
  return [
    { k: 'towel', pl: false, svg: S('<rect x="14" y="16" width="72" height="68" rx="6" fill="C"/><rect x="14" y="30" width="72" height="6" ' + W + '/><rect x="14" y="64" width="72" height="6" ' + W + '/><path d="M20 84 v8 M30 84 v8 M40 84 v8 M50 84 v8 M60 84 v8 M70 84 v8 M80 84 v8"/>') },
    { k: 'ball', pl: false, svg: S('<circle cx="50" cy="50" r="38" fill="C"/><path d="M14 44 Q50 30 86 44" fill="none" stroke="#fff" stroke-width="6"/><path d="M50 12 Q36 50 50 88" fill="none" stroke="#fff" stroke-width="6"/>') },
    { k: 'shoes', pl: true, svg: S(shoe(2, 50) + shoe(28, 20)) },
    { k: 'socks', pl: true, svg: S(sock(26, 18) + sock(62, 28)) },
    { k: 'cap', pl: false, svg: S('<path d="M18 64 Q16 22 52 20 Q84 22 82 62 Z" fill="C"/><path d="M60 62 Q92 58 96 70 Q80 76 54 70 Z" fill="C"/><circle cx="50" cy="21" r="4" fill="C"/>') },
    { k: 'bag', pl: false, svg: S('<path d="M34 32 Q34 12 50 12 Q66 12 66 32" fill="none" stroke="C" stroke-width="7"/><rect x="18" y="30" width="64" height="58" rx="10" fill="C"/><rect x="30" y="48" width="40" height="22" rx="4" ' + W + '/>') },
    { k: 'bucket', pl: false, svg: S('<path d="M22 26 Q50 -6 78 26" fill="none" stroke="#666" stroke-width="4"/><path d="M18 30 H82 L74 88 H26 Z" fill="C"/><rect x="16" y="26" width="68" height="8" rx="3" fill="C"/>') },
    { k: 'goggles', pl: true, svg: S('<path d="M8 50 Q50 34 92 50" fill="none" stroke="C" stroke-width="7"/><ellipse cx="33" cy="54" rx="16" ry="12" fill="#cfefff" stroke="C" stroke-width="7"/><ellipse cx="67" cy="54" rx="16" ry="12" fill="#cfefff" stroke="C" stroke-width="7"/>') },
    { k: 'swimsuit', pl: false, svg: S('<path d="M30 10 L38 10 Q42 30 50 30 Q58 30 62 10 L70 10 Q72 40 68 52 Q78 72 74 88 Q62 80 50 80 Q38 80 26 88 Q22 72 32 52 Q28 40 30 10 Z" fill="C"/><path d="M34 60 Q50 66 66 60" fill="none" stroke="#fff" stroke-width="4"/>') }
  ];
})();
/* The things as Gemini pictures (white, coloured in code): pics/u8-thing-<name>.webp */
const LP_PIC = {};
function lpLoadPics() { LP_ITEMS.forEach(it => { if (!LP_PIC[it.k]) { const im = new Image(); im.src = 'pics/u8-thing-' + it.k + '.webp'; LP_PIC[it.k] = im; } }); }
const LP_TRICK = [['yellow', '#ffcf1f'], ['orange', '#ff8a1f'], ['pink', '#ff7ab6']];
const LP_TEAM_COL = ['red', 'blue', 'green', 'purple'];   // names of TEAM_COLS
const LP_GARY = '#8a5a34';                                   // Gary's own shoes and socks (brown)
/* Gemini pictures (2 Dec 2026): pool background and gorillas, transparent WebP in pics/ */
['u8-gary', 'u8-gary-oh', 'u8-gary-lol', 'u8-gracie', 'u8-swim1', 'u8-swim2', 'u8-swim3', 'u8-gorilla-jump', 'u8-box', 'u8-pool-bg'].forEach(k => { CK_ART[k] = 'pics/' + k + '.webp'; });
Games.register((() => {
  let c, K, st;
  const say = (who, text) => ChunkVoice.say(who, text);
  const alive = my => st && st.gen === my;
  const spd = () => st.speed ? 0.55 : 1;
  const wait = ms => ckSleep(ms * spd());
  /** A thing in a colour: the Gemini picture (white with grey shading) multiplied by the colour; the code drawing if it hasn't loaded. */
  function itemEl(item, col) {
    const e = h('div', { class: 'lp-item' }), im = LP_PIC[item.k];
    if (im && im.complete && im.naturalWidth) {
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
      x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, cv.width, cv.height);
      x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
      e.append(cv);
    } else e.innerHTML = item.svg.replace(/"C"/g, '"' + col + '"');
    return e;
  }
  const q = it => 'Whose ' + it.k + (it.pl ? ' are these?' : ' is this?');
  const yes = it => it.pl ? 'They\'re mine!' : 'It\'s mine!';
  const no = it => it.pl ? 'They\'re not mine!' : 'It\'s not mine!';
  function bubble(text, x, y, cls) { const b = h('div', { class: 'sc-bubble ' + (cls || '') }, text); Object.assign(b.style, { left: x + '%', top: y + '%' }); K.scene.append(b); st.bubs.push(b); return b; }
  function clearBubbles() { st.bubs.forEach(b => b.remove()); st.bubs = []; }
  function face(f) {   // '' | 'ask' | 'oh' | 'lol'
    st.gary.dataset.f = f;
    const img = st.gary.querySelector('img');
    if (img) img.src = CK_ART[f === 'oh' ? 'u8-gary-oh' : f === 'lol' ? 'u8-gary-lol' : 'u8-gary'];
  }
  function shakeBox() { st.box.classList.remove('shake'); void st.box.offsetWidth; st.box.classList.add('shake'); c.sfx('bounce'); }
  function splashSound() {
    if (!O.sound || !Sfx.ac) return;
    Sfx.noise(0.7, 0.5); Sfx.tone(180, 0, .4, 'sine', .3, 60);
  }
  /** The round plan: normal rounds, with tricks, "Who has…?" rounds, bonus rounds and a speed burst near the end. */
  function plan() {
    const n = +c.g.rounds || 12, out = [];
    let trickN = 0;
    for (let i = 0; i < n; i++) {
      const trick = c.g.tricks !== 'off' && i >= 2 && trickN < Math.ceil(n / 5) && Math.random() < 0.25;
      if (trick) trickN++;
      out.push({ type: trick ? 'trick' : (i % 4 === 3 ? 'who' : 'whose'), speed: c.g.speed !== 'off' && i >= n - 3 });
    }
    if (c.g.bonus !== 'off') { out.splice(Math.round(n * 2 / 3), 0, { type: 'look' }); out.splice(Math.round(n / 3), 0, { type: 'ball' }); }
    if (c.g.finale !== 'off') out.push({ type: 'finale' });
    return out;
  }
  function pickItem() {
    let a = LP_ITEMS.filter(it => it.k !== st.lastK);
    if (c.g.finale !== 'off') a = a.filter(it => it.k !== 'shoes' && it.k !== 'socks' || Math.random() < 0.5);   // keep shoes and socks rarer: they are the finale
    const it = gPick(a); st.lastK = it.k; return it;
  }
  function benchAdd(team, item, col) {
    const slot = st.benches[team].querySelector('.lp-stack'), e = itemEl(item, col);
    e.classList.add('mini'); slot.append(e);
  }
  /** Fly the item on show to a team's bench (or back into the box). */
  async function fly(my, team) {
    const e = st.show; st.show = null;
    if (team < 0) { Object.assign(e.style, { left: '6%', top: '36%', width: '7%', height: '12%', opacity: '0' }); }
    else {
      const r = st.benches[team].getBoundingClientRect(), R = K.scene.getBoundingClientRect();
      const x = (r.left - R.left + r.width / 2) / R.width * 100, y = (r.top - R.top) / R.height * 100;
      Object.assign(e.style, { left: (x - 3) + '%', top: (y + 1) + '%', width: '6%', height: '10.7%', transform: 'rotate(360deg)' });
    }
    await wait(800);
    e.remove();
  }
  async function popOut(my, item, col) {
    shakeBox();
    await wait(700);
    if (!alive(my)) return false;
    const e = itemEl(item, col); e.classList.add('show');
    Object.assign(e.style, { left: '7%', top: '38%', width: '6%', height: '10.7%' });
    K.scene.append(e); st.show = e;
    c.sfx('pop');
    requestAnimationFrame(() => requestAnimationFrame(() => Object.assign(e.style, { left: '42%', top: '13%', width: '19%', height: '33.8%' })));
    await wait(750);
    return alive(my);
  }

  /* ----- one round ----- */
  async function round() {
    if (!st) return;
    clearBubbles(); face('');
    const r = st.plan[st.i++];
    if (!r) return c.finish();
    c.progress(Math.min(st.i, st.plan.length), st.plan.length);
    const my = st.gen;
    st.speed = !!r.speed;
    if (r.type === 'ball') return ballRound(my);
    if (r.type === 'look') return lookRound(my);
    if (r.type === 'finale') return finale(my);
    const item = pickItem();
    if (r.speed && !st.saidSpeed) { st.saidSpeed = true; K.banner('⚡ Speed round!'); c.sfx('lock'); await ckSleep(1100); if (!alive(my)) return; }
    if (r.type === 'who') return whoRound(my, item);
    const team = r.type === 'trick' ? -1 : rnd(K.T.n), tc = team < 0 ? gPick(LP_TRICK) : [LP_TEAM_COL[team], K.T.cols[team]];
    K.banner(st.speed ? '⚡ What\'s in the box?' : '📦 What\'s in the lost-property box?');
    if (!await popOut(my, item, tc[1])) return;
    face('ask'); bubble(q(item), 2, 12);
    K.banner('Everyone asks: “' + q(item) + '” 🗣️');
    say('gary', q(item));
    let hint = null;
    ckCtl(K, {
      ok: async () => {
        clearBubbles(); if (hint) hint.remove();
        c.sfx('correct');
        if (team >= 0) {
          bubble(yes(item), 70, 16, 'yes'); say('gorilla', yes(item));
          K.banner(K.whoAt(team) + (item.pl ? 'They\'re ' : 'It\'s ') + 'theirs! 🎉');
          K.pointTo(team, 1); benchAddLater(team, item, tc[1]);
          await fly(my, team);
        } else {
          bubble(no(item), 62, 16, 'no'); say('gorilla', no(item));
          K.banner('Nobody has ' + (item.pl ? tc[0] + ' ' + item.k : gAn(tc[0]) + ' ' + tc[0] + ' ' + item.k) + '! Back in the box. 📦');
          face('lol'); await fly(my, -1);
        }
        if (!alive(my)) return;
        await wait(500);
        if (alive(my)) round();
      },
      again: () => c.sfx('back'),
      skip: async () => { clearBubbles(); await fly(my, -1); if (alive(my)) round(); },
      mid: [
        gsBtn('🔊', 'hint', () => say('gary', q(item))),
        gsBtn('💬', 'hint', () => { if (hint) hint.remove(); hint = h('div', { class: 'sc-bubble lp-hint' }, h('div', null, '😀 “' + yes(item) + '”'), h('div', null, '🙅 “' + no(item) + '”')); K.scene.append(hint); st.bubs.push(hint); })
      ]
    });
  }
  function benchAddLater(team, item, col) { setTimeout(() => { if (st) benchAdd(team, item, col); }, 800 * spd()); }
  /* "Who has a red cap?" – the thing stays in the box until its team says "I do!" */
  async function whoRound(my, item) {
    const team = rnd(K.T.n), col = LP_TEAM_COL[team], one = item.pl ? item.k : gAn(col) + ' ' + col + ' ' + item.k;
    const text = 'Who has ' + (item.pl ? col + ' ' + item.k : one) + '?';
    shakeBox(); face('ask');
    bubble(text, 2, 12);
    K.banner('Gary asks: “' + text + '” 🗣️ Who says “I do!”?');
    say('gary', text);
    ckCtl(K, {
      ok: async () => {
        clearBubbles(); bubble('I do!', 70, 16, 'yes'); c.sfx('correct'); say('gorilla', 'I do!');
        if (!await popOut(my, item, K.T.cols[team])) return;
        K.banner(K.whoAt(team) + 'has it! 🎉'); K.pointTo(team, 1); benchAddLater(team, item, K.T.cols[team]);
        await fly(my, team);
        await wait(400);
        if (alive(my)) round();
      },
      again: () => c.sfx('back'),
      skip: () => round(),
      mid: [gsBtn('🔊', 'hint', () => say('gary', text))]
    });
  }
  /* Bonus: "Who wants to play ball?" – "We do!" */
  async function ballRound(my) {
    face('ask'); bubble('Who wants to play ball?', 2, 12);
    K.banner('⭐ Bonus! Gary asks: “Who wants to play ball?” Everyone: “We do!”');
    say('gary', 'Who wants to play ball?');
    ckCtl(K, {
      ok: async () => {
        clearBubbles(); bubble('We do!', 60, 16, 'yes'); say('gorillas', 'We do!'); face('lol');
        const b = itemEl(LP_ITEMS[1], '#ff5a5a'); b.className = 'lp-beach'; K.scene.append(b);
        st.heads.forEach(e => e.classList.add('cheer'));
        await ckSleep(3200);
        b.remove(); st.heads.forEach(e => e.classList.remove('cheer'));
        if (alive(my)) round();
      },
      again: () => c.sfx('back'), skip: () => round()
    });
  }
  /* Bonus: "Look out!" – "Here I come!" (cannonball) */
  async function lookRound(my) {
    K.banner('⭐ Bonus! Say: “Look out!” … “Here I come!” 💦');
    bubble('Look out!', 74, 14);
    ckCtl(K, {
      ok: async () => {
        clearBubbles();
        const g = h('div', { class: 'lp-jumper' }, ckArt('u8-gorilla-jump', '🦍')); K.scene.append(g);
        say('gorilla', 'Here I come!'); bubble('Here I come!', 66, 14, 'yes');
        requestAnimationFrame(() => requestAnimationFrame(() => g.classList.add('go')));
        await ckSleep(1300);
        if (!alive(my)) return;
        splashSound(); g.remove();
        const sp = h('div', { class: 'lp-splash' }); for (let i = 0; i < 34; i++) { const d = h('i'); d.style.cssText = 'left:' + rnd(100) + '%;top:' + rnd(100) + '%;width:' + (3 + rnd(6)) + '%;animation-delay:' + (Math.random() * .3).toFixed(2) + 's'; sp.append(d); }
        K.scene.append(sp); st.heads.forEach(e => e.classList.add('cheer'));
        await ckSleep(2600);
        sp.remove(); clearBubbles(); st.heads.forEach(e => e.classList.remove('cheer'));
        if (alive(my)) round();
      },
      again: () => c.sfx('back'), skip: () => round()
    });
  }
  /* Finale: Gary's own shoes and socks */
  async function finale(my) {
    st.speed = false;
    K.banner('📦 Two things are left in the box…');
    const socks = LP_ITEMS[3], shoes = LP_ITEMS[2];
    if (!await popOut(my, socks, LP_GARY)) return;
    Object.assign(st.show.style, { left: '36%', top: '14%', width: '15%', height: '26.7%' });
    const sh = itemEl(shoes, LP_GARY); sh.classList.add('show'); Object.assign(sh.style, { left: '7%', top: '38%', width: '6%', height: '10.7%' }); K.scene.append(sh);
    requestAnimationFrame(() => requestAnimationFrame(() => Object.assign(sh.style, { left: '55%', top: '14%', width: '15%', height: '26.7%' })));
    face('ask'); bubble('Whose socks are these?', 2, 12);
    K.banner('Everyone asks: “Whose socks are these?” 🤔');
    say('gary', 'Whose socks are these?');
    ckCtl(K, {
      okLabel: '🤐 Nobody knows!',
      ok: async () => {
        clearBubbles();
        st.gracie.classList.add('in');
        await ckSleep(700); if (!alive(my)) return;
        bubble('Gary, you are the only one who has no shoes and socks!', 30, 14);
        K.banner('Gracie says…');
        await say('gracie', 'Gary, you are the only one who has no shoes and socks!');
        if (!alive(my)) return;
        clearBubbles(); face('oh'); st.gary.classList.add('look');
        c.sfx('wrong');
        await ckSleep(1300); if (!alive(my)) return;
        bubble('Oh, they are my shoes and socks!', 2, 12);
        await say('gary', 'Oh, they are my shoes and socks!');
        if (!alive(my)) return;
        clearBubbles(); face('lol'); st.gary.classList.remove('look');
        st.heads.forEach(e => e.classList.add('cheer')); st.gracie.classList.add('cheer');
        bubble('Ha ha ha!', 60, 20, 'yes');
        await say('gorillas', 'Ha ha ha!');
        if (!alive(my)) return;
        end();
      },
      again: () => c.sfx('back')
    });
  }
  function end() {
    K.banner('Say: “May we play again?” 🔁');
    ckCtl(K, {
      okLabel: '🔁 May we play again?', ok: () => restart(),
      mid: [gsBtn('Finish ▶', 'go', () => c.finish())]
    });
  }

  /* ----- the scene ----- */
  function build() {
    K.scene.innerHTML = ''; K.ctl = K.ban = null; st.bubs = []; st.show = null;
    const art = !!CK_ART['u8-pool-bg'];
    K.scene.classList.toggle('lp-art', art);
    if (art) { K.scene.style.background = 'url(' + CK_ART['u8-pool-bg'] + ') center/cover no-repeat'; [CK_ART['u8-gary-oh'], CK_ART['u8-gary-lol']].forEach(u => { new Image().src = u; }); }
    else K.scene.append(h('i', { class: 'lp-pool' }), h('i', { class: 'lp-ladder' }));
    st.heads = (art ? [50, 68, 86] : [56, 71, 86]).map((x, i) => { const e = h('div', { class: 'lp-head' }, ckArt('u8-swim' + (i + 1), '🦍')); e.style.cssText = 'left:' + x + '%;animation-delay:' + (-i * .5) + 's'; K.scene.append(e); return e; });
    st.box = h('div', { class: 'lp-box' }, CK_ART['u8-box'] && h('img', { src: CK_ART['u8-box'], alt: '' }), h('b', null, 'LOST PROPERTY'));
    st.gary = h('div', { class: 'lp-gary' }, ckArt('u8-gary', '🦍'), h('i', { class: 'lp-face' }), h('i', { class: 'lp-feet' }, '🦶🦶'));
    st.gracie = h('div', { class: 'lp-gracie' }, ckArt('u8-gracie', '🦍'), h('i', { class: 'lp-bow' }, '🎀'));
    K.scene.append(st.box, st.gary, st.gracie);
    const n = K.T.n, w = 94 / n;
    st.benches = K.T.names.map((nm, i) => {
      const b = h('div', { class: 'lp-bench' }, h('div', { class: 'lp-stack' }), h('b', null, nm));
      b.style.cssText = 'left:' + (3 + i * w + 0.6) + '%;width:' + (w - 1.2) + '%;--tc:' + K.T.cols[i];
      K.scene.append(b); return b;
    });
    ckHandOver(K);
  }
  function restart() { ChunkVoice.stop(); st.gen++; st.i = 0; st.plan = plan(); st.saidSpeed = false; build(); round(); }
  return {
    id: 'lost', name: 'Lost property', icon: '📦', minItems: 1, noTimer: true, noScore: true, gsFrom: 8,
    blurb: 'Gary finds things by the pool. “Whose towel is this?” The team with that colour shouts “It\'s mine!” Everyone else: “It\'s not mine!”',
    usable: () => true,
    options: [
      { key: 'teams', label: 'Teams', choices: [['2', '2 (red, blue)'], ['3', '3 (+ green)'], ['4', '4 (+ purple)']], def: '2' },
      { key: 'rounds', label: 'Things in the box', choices: [['8', '8'], ['12', '12'], ['16', '16']], def: '12' },
      { key: 'tricks', label: 'Trick colours', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'speed', label: 'Speed round at the end', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'bonus', label: 'Bonus rounds', choices: [['on', 'On'], ['off', 'Off']], def: 'on' },
      { key: 'finale', label: 'Gary\'s socks ending', choices: [['on', 'On'], ['off', 'Off']], def: 'on' }
    ],
    init(ctx) {
      c = ctx; K = gKit(c); K.scene.classList.add('lp-scene'); lpLoadPics();
      st = { gen: 1, i: 0, bubs: [] };
      st.plan = plan();
      build();
    },
    start() {
      // 9 Dec 2026: each team's colour, big, before the first round, so 5-year-olds remember whose is whose
      // (give each team a card or ribbon in its colour to hold)
      K.banner('Lost property! Hold up your team colour.');
      const rib = h('div', { class: 'lp-colours' }, ...K.T.names.map((nm, i) => h('div', { class: 'lp-ribbon', style: '--tc:' + K.T.cols[i] }, h('i', { class: 'lp-rosette' }), h('b', null, nm), h('small', null, LP_TEAM_COL[i]))));
      K.scene.append(rib);
      rib.querySelectorAll('.lp-ribbon').forEach((el, i) => el.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 450, delay: 150 + i * 180, easing: 'ease-out', fill: 'backwards' }));
      ckCtl(K, { okLabel: '▶ Start', ok: () => { rib.remove(); ChunkVoice.preload(['u8-gary', 'u8-its', 'u8-theyre', 'u8-i-do', 'u8-we-do', 'u8-gracie', 'u8-here', 'u8-group']); round(); } });
    },
    destroy() { ChunkVoice.stop(); if (st) st.gen = -1; c = K = st = null; }
  };
})());
