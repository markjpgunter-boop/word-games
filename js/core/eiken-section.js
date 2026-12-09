'use strict';
/* ===================== EIKEN SECTION (Mark, 10 Dec 2026) =====================
   Everything for Eiken lives here, apart from the word sets: the Eiken button on the first screen (or index.html#eiken)
   opens it. It uses the hub screen with a built-in set (set.eiken = true, never saved), and holds the Eiken treasure hunt
   (game id 'eikenhunt', js/games/treasure-hunt.js) and the older Eiken Quiz page (eiken.html).
   A new Eiken game = its id in GAMES below and in HUB_HIDDEN (hub.js). */
const EikenSection = (() => {
  const GAMES = ['eikenhunt'];
  let set = null;
  /** The squares need words to exist, but every question comes from the Eiken banks. */
  function theSet() {
    if (!set) { set = newSet('Eiken'); set.eiken = true; set.items = ['red', 'blue', 'green', 'dog', 'cat', 'bird', 'fish', 'apple', 'book', 'pen', 'desk', 'chair', 'bus', 'car', 'train', 'sunny', 'rainy', 'happy', 'park', 'school'].map(w => newItem(w)); }
    return set;
  }
  const show = () => Hub.show(theSet());
  function render() {
    $('#hub-back').textContent = '← Word sets';
    const card = (pic, name, blurb, play, options) => h('div', { class: 'hf' },
      h('button', { class: 'hf-top', onclick: play }, pic, h('span', null, h('span', { class: 'hf-n' }, name), h('span', { class: 'hf-b' }, blurb))),
      h('div', { class: 'hf-acts' }, h('button', { class: 'btn primary big', onclick: play }, 'Play'), options && h('button', { class: 'btn link', onclick: options }, 'Options')));
    $('#hub-games').replaceChildren(h('div', { class: 'hub-feat' },
      GAMES.map(id => Games.get(id)).map(g => card(gameArt(g.id), g.name, g.blurb, () => Runner.start(g.id, theSet()), () => Hub.openPanel(g))),
      card(gameArt('gameshow'), 'Eiken Quiz', 'Choose a question set and play it as a quiz.', () => { location.href = 'eiken.html'; })));
    $('#hub-opts').innerHTML = '';
  }
  return { show, render };
})();
