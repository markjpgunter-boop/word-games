'use strict';
/* ---------- 12b4. SCENE GAMES: cafe counter, this one or that one, a or some, ch or sh ----------
   Pictures for the scenes are in SCENES (cafe, shop, market backgrounds and people[] customers).
   Every game plays in a 16:9 scene that is fitted to the screen; positions are in % of the scene. */
const SCENES = {
  cafe: "pics/cafe/cafe.webp",
  shop: "pics/cafe/shop.webp",
  people: ["pics/cafe/people-0.webp", "pics/cafe/people-1.webp", "pics/cafe/people-2.webp", "pics/cafe/people-3.webp", "pics/cafe/people-4.webp", "pics/cafe/people-5.webp", "pics/cafe/people-6.webp", "pics/cafe/people-7.webp", "pics/cafe/people-8.webp"]
};
const UNCOUNT = new Set(['bread', 'cheese', 'chess', 'juice', 'milk', 'pasta', 'rice', 'salad', 'soup', 'water', 'ice cream', 'butter', 'sugar', 'salt',
  'tea', 'coffee', 'meat', 'jam', 'honey', 'cereal', 'yoghurt', 'yogurt', 'toast', 'spaghetti', 'vanilla', 'wheat', 'money', 'paper', 'glue', 'sand', 'snow', 'rain',
  'music', 'lemonade', 'cola', 'chocolate', 'popcorn', 'porridge', 'fruit', 'beef', 'pork', 'lamb', 'corn', 'flour', 'oil', 'soap', 'homework', 'furniture']);
const ALWAYS_PL = new Set(['shorts', 'trousers', 'jeans', 'glasses', 'sunglasses', 'scissors', 'pyjamas', 'pants', 'clothes', 'chips', 'chopsticks', 'headphones']);
const NOT_NOUN = new Set(['healthy', 'pick', 'big', 'small', 'happy', 'sad', 'hot', 'cold', 'run', 'jump', 'swim', 'eat', 'drink', 'go', 'come in', 'hello', 'goodbye', 'yes', 'no']);
const gWords = it => norm(it.word).toLowerCase();
const gEndS = w => /s$/.test(w) && !/(ss|us|is)$/.test(w);
const PL_SAME = new Set(['fish', 'sheep', 'deer', 'salmon', 'tuna']);
/** Item kind: 'u' uncountable, 'p' always plural, 'c' countable. Override per item: clue box  a / an  → countable,  some → uncountable. */
function gKind(it) {
  const m = /^\s*(a|an|some)\s*$/i.exec(norm(it.clue || '')), w = gWords(it);
  if (m) return m[1].toLowerCase() === 'some' ? (gEndS(w) ? 'p' : 'u') : 'c';
  if (UNCOUNT.has(w)) return 'u';
  if (ALWAYS_PL.has(w)) return 'p';
  return 'c';
}
const IE_WORDS = new Set(['cookie', 'movie', 'pie', 'tie', 'zombie', 'hoodie', 'brownie', 'smoothie', 'selfie', 'rookie', 'genie', 'magpie', 'beanie', 'onesie',
  'auntie', 'birdie', 'calorie', 'pixie', 'goalie', 'veggie', 'nightie', 'sweetie', 'eerie', 'lie', 'die', 'doggie', 'kiddie', 'bootie', 'prairie', 'walkie-talkie']);
function gSing(w) {
  if (!gEndS(w)) return w;
  { const last = w.split(' ').pop().slice(0, -1); if (IE_WORDS.has(last)) return w.slice(0, -1); }   // cookies → cookie, not cooky
  if (/[^aeiou]ies$/.test(w)) return w.slice(0, -3) + 'y';
  if (/(ch|sh|x|ss|z)es$/.test(w) || /(potato|tomato|hero|mango|echo|volcano)es$/.test(w)) return w.slice(0, -2);
  return w.slice(0, -1);
}
function gPl(w) {
  if (gEndS(w) || PL_SAME.has(w)) return w;
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
  if (/(ch|sh|x|s|z)$/.test(w) || /(potato|tomato|mango)$/.test(w)) return w + 'es';
  return w + 's';
}
const gAn = w => /^[aeiou]/.test(w) && !/^(uni|use|eu|one)/.test(w) ? 'an' : 'a';
/** The noun phrase for one (n=1) or many (n>1): "a pear", "some pears", "some rice". */
function gPhrase(it, n) {
  const k = gKind(it), w = gWords(it);
  if (k !== 'c') return 'some ' + w;
  return n > 1 ? 'some ' + gPl(gSing(w)) : gAn(gSing(w)) + ' ' + gSing(w);
}
const gNoun = it => { const w = gWords(it); return !!w && w.split(' ').length <= 3 && !/[.?!,]/.test(w) && !NOT_NOUN.has(w); };
const gSay = (c, text) => { if (c.canSpeak) Speech.say(text); };
const gPick = a => a[rnd(a.length)];
const TEAM_OPT = { key: 'teams', label: 'Play as', choices: [['2', '2 teams'], ['3', '3 teams'], ['4', '4 teams'], ['off', 'Whole class']], def: '2' };
/** Shared bits: teams, scene, people, banner, buttons. */
function gKit(c) {
  const K = {};
  K.T = c.g.teams && c.g.teams !== 'off' ? c.teams(+c.g.teams) : null;
  K.scene = h('div', { class: 'sc-scene' });
  K.area = h('div', { class: 'tm-area sc-area' }, K.scene);
  c.stage.append(h('div', { class: 'tm-wrap' }, K.T && K.T.el, K.area));
  K.fit = () => {
    const W = K.area.clientWidth, H = K.area.clientHeight; if (!W || !H) return;
    let w = W, hh = W * 9 / 16; if (hh > H) { hh = H; w = H * 16 / 9; }
    K.scene.style.width = w + 'px'; K.scene.style.height = hh + 'px'; K.scene.style.setProperty('--u', (w / 100) + 'px');
  };
  c.onResize(K.fit); K.fit();
  K.bg = key => { K.scene.style.backgroundImage = SCENES[key] ? 'url(' + SCENES[key] + ')' : ''; };
  /** absolute place in % of the scene; size given as width % (height follows for squares) */
  K.at = (el, x, y, w, hgt) => { Object.assign(el.style, { left: x + '%', top: y + '%', width: w + '%', height: (hgt == null ? w * 16 / 9 : hgt) + '%' }); return el; };
  K.card = (it, x, y, w) => K.at(h('div', { class: 'sc-card' }, pic(it)), x - w / 2, y - w * 16 / 9, w);   // x = centre, y = bottom
  K.team = () => K.T ? K.T.turn : -1;
  K.teamName = () => K.T ? K.T.names[K.T.turn] : 'Everyone';
  K.next = () => { if (K.T) K.T.nextTurn(); };
  K.point = (pts) => { if (K.T) K.T.add(Math.max(0, K.T.turn), pts); else c.addScore(pts * 10); };
  K.pointTo = (i, pts) => { if (K.T) K.T.add(i, pts); else c.addScore(pts * 10); };
  K.whoAt = i => K.T ? '<i style="color:' + K.T.cols[i] + ';background:#fff;border-radius:.3em;padding:0 .3em">' + K.esc(K.T.names[i]) + '</i> ' : '';
  K.banner = html => { if (K.ban) K.ban.remove(); K.ban = h('div', { class: 'sc-banner' }); K.ban.innerHTML = html; if (K.T) K.ban.style.setProperty('--tc', '#ffd400'); K.scene.append(K.ban); return K.ban; };
  K.ctrl = (...btns) => { if (K.ctl) K.ctl.remove(); K.ctl = h('div', { class: 'sc-ctrl' }, ...btns.filter(Boolean)); if (K.ctrlLeft) K.ctl.style.paddingLeft = K.ctrlLeft; K.scene.append(K.ctl); return K.ctl; };
  K.btn = (label, cls, fn) => { const b = h('button', { class: 'sc-btn ' + (cls || ''), onpointerdown: e => { e.preventDefault(); fn(b); } }, label); return b; };
  K.shake = el => { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); };
  let lastP = -1;
  K.person = (x, w, key) => {
    const ppl = SCENES[key || 'people'] || [];
    let el;
    if (ppl.length) { let i = rnd(ppl.length); if (i === lastP) i = (i + 1) % ppl.length; lastP = i; el = h('div', { class: 'sc-person out' }, h('img', { src: ppl[i], alt: '' })); }
    else el = h('div', { class: 'sc-person out' }, h('span', { class: 'emo' }, gPick(['🧒', '👧', '👦', '👵', '👨', '👩', '👴'])));
    Object.assign(el.style, { left: x + '%', width: w + '%', height: (w * 16 / 9 * 0.95) + '%', top: 'auto' });
    K.scene.append(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('out')));
    return el;
  };
  K.esc = t => String(t).replace(/[&<>]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[ch]);
  K.who = () => K.T ? '<i style="color:' + K.T.cols[K.T.turn] + ';background:#fff;border-radius:.3em;padding:0 .3em">' + K.esc(K.teamName()) + '</i> ' : '';
  return K;
}
