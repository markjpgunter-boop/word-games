'use strict';
/* ===================== 8. HUB (choose a game + options) ===================== */
/** Row of big touch-friendly choice buttons. */
/** Option row where several choices can be on at once (value is an array; at least one stays on). */
function segMulti(label, choices, value, onpick) {
  const g = h('div', { class: 'seg multi' }), on = new Set((Array.isArray(value) ? value : [value]).map(String));
  choices.forEach(([v, l]) => {
    const b = h('button', { class: 'seg-b' + (on.has(String(v)) ? ' on' : ''), onclick: () => {
      const k = String(v);
      if (on.has(k)) { if (on.size <= 1) return toast('Keep at least one.'); on.delete(k); } else on.add(k);
      b.classList.toggle('on', on.has(k));
      onpick(choices.map(([x]) => x).filter(x => on.has(String(x))));
    } }, (on.has(String(v)) ? '' : '') + l);
    g.append(b);
  });
  return h('div', { class: 'opt' }, h('span', { class: 'opt-l' }, label, h('small', { class: 'opt-multi' }, ' (tap to choose several)')), g);
}
function seg(label, choices, value, onpick) {
  const g = h('div', { class: 'seg' });
  choices.forEach(([v, l]) => {
    const b = h('button', { class: 'seg-b' + (String(v) === String(value) ? ' on' : ''), onclick: () => {
      g.querySelectorAll('.seg-b').forEach(x => x.classList.remove('on')); b.classList.add('on'); onpick(v);
    } }, l);
    g.append(b);
  });
  return h('div', { class: 'opt' }, h('span', { class: 'opt-l' }, label), g);
}
/* Games are shown easiest first, in three groups. A game not listed here goes in the last group. */
const HUB_GROUPS = [
  ['★ Teach the words', 'Big flashcards to introduce and drill new words. Swipe to sort them.', ['present', 'magic']],
  ['★ GrapeSEED grammar', 'Say the sentence! Each unit\'s game unlocks at that unit and stays for later units.', ['robot', 'ant', 'colour', 'carrot', 'owl', 'beehive', 'soundclue', 'bday', 'weather', 'lost', 'race', 'guesswho', 'why', 'secret']],
  ['★ Youngest (4–6)', 'Look, listen, shout it out.', ['flash', 'speed', 'peek', 'spotlight', 'blurry', 'mystery', 'shadow', 'missing', 'magiceyes', 'hide', 'listen', 'pairs', 'boxes', 'wheel', 'snap', 'spotit', 'bingo', 'claw']],
  ['★★ Next step', 'Sort, order, remember and choose.', ['sort', 'odd', 'memory', 'imagequiz', 'balloon', 'tug', 'noughts', 'kingdoms', 'pegdrop', 'marblerace', 'fourrow', 'dotboxes', 'penalty', 'hoops', 'baseball', 'snakes', 'lava', 'tower', 'storydice']],
  ['★★ Phonics', 'Listen to the sounds and sort the words.', ['chsh']],
  ['★★★ Older (reading & quizzes)', 'Spelling, reading and team quizzes.', ['anagram', 'spell', 'croc', 'teamletters', 'pyramid', 'secretcard', 'gameshow', 'jeopardy', 'treasure', 'boss']],
  ['★★★ Grammar', 'Build sentences, ask politely, this or that. Use a grammar set for Sentence builder (a sentence in each line).', ['sentence', 'cafe', 'thisthat']]
];
/* Games kept in the code but left off the menu (Mark, 9 Dec 2026: Lucky dip, Robot run, Snow dig). Remove an id to bring a game back. */
const HUB_HIDDEN = new Set(['dip', 'robotrun', 'snowdig', 'eikenhunt']);   // eikenhunt: only in the Eiken section
/* Games shown big at the top of the menu until the iPad has a play history (then the most-played win). */
const HUB_FEATURED = ['imagequiz', 'speed', 'balloon', 'anagram'], HUB_FEATURED_N = 4;
/** A game's own picture, or nothing at all (no emoji stand-ins in the menus). */
const gameArt = (id, cls) => GAME_ART[id] ? art(id, cls || '') : null;
const Hub = {
  set: null, showSettings: false,
  show(set) { this.set = set; show('hub'); this.closePanel(); this.render(); },
  why(g) {
    const valid = validItems(this.set), usable = valid.filter(i => !g.usable || g.usable(i)).length;
    return valid.length < (g.minItems || 1) ? 'This game needs at least ' + plural(g.minItems, 'word') + '. This set has ' + valid.length + '.' :
      !usable ? 'This game needs words with a picture or a clue.' : '';
  },
  render() {
    const set = this.set;
    $('#hub-title').textContent = set.title;
    $('#hub-hw').hidden = $('#hub-edit').hidden = !!set.eiken;
    if (set.eiken) return EikenSection.render();
    $('#hub-back').textContent = set.temp ? "← Today's lesson" : '← Word sets';
    if (set.temp) artLabel($('#hub-edit'), 'save', 'Save as set'); else artLabel($('#hub-edit'), 'edit', 'Edit set');
    const games = $('#hub-games'); games.innerHTML = '';
    const placed = new Set(HUB_GROUPS.flatMap(g => g[2]));
    const forSet = g => gameForSet(g, set);   // some games belong to one book unit, or to GrapeSEED from a unit on
    const groups = HUB_GROUPS.map(([t, sub, ids]) => [t, sub, ids.map(id => Games.get(id)).filter(g => g && forSet(g))]);
    groups[groups.length - 1][2].push(...Games.list.filter(g => !placed.has(g.id) && !HUB_HIDDEN.has(g.id) && forSet(g)));
    // the most-played games for this kind of set go big at the top (until there is a history: HUB_FEATURED)
    const all = groups.flatMap(x => x[2]), plays = O.plays || {};
    const ranked = all.filter(g => plays[g.id]).sort((a, b) => plays[b.id] - plays[a.id]).map(g => g.id);
    const featIds = [...new Set([...ranked, ...HUB_FEATURED])].filter(id => all.some(g => g.id === id) && !this.why(Games.get(id))).slice(0, HUB_FEATURED_N);
    const go = g => { const why = this.why(g); why ? this.openPanel(g) : Runner.start(g.id, set); };
    if (featIds.length) games.append(h('div', { class: 'hub-feat' }, featIds.map(id => {
      const g = Games.get(id);
      return h('div', { class: 'hf' },
        h('button', { class: 'hf-top', onclick: () => go(g) }, gameArt(g.id), h('span', null, h('span', { class: 'hf-n' }, g.name), h('span', { class: 'hf-b' }, g.blurb))),
        h('div', { class: 'hf-acts' }, h('button', { class: 'btn primary big', onclick: () => go(g) }, 'Play'),
          h('button', { class: 'btn link', onclick: () => this.openPanel(g) }, 'Options')));
    })));
    groups.forEach(([t, sub, list]) => {
      list = list.filter(g => !featIds.includes(g.id));
      if (!list.length) return;
      games.append(h('section', { class: 'hub-sec' }, h('h2', null, t, h('small', null, sub)),
        h('div', { class: 'hub-tiles' }, list.map(g => {
          const why = this.why(g);
          return h('div', { class: 'gtile' + (why ? ' off' : '') },
            h('button', { class: 'gtile-play', onclick: () => go(g) },
              h('span', { class: 'gtile-i' }, gameArt(g.id)), h('span', { class: 'gtile-txt' }, h('span', { class: 'gtile-n' }, g.name), h('span', { class: 'gtile-b' }, why || g.blurb))),
            h('button', { class: 'gtile-opt', onclick: () => this.openPanel(g) }, 'Options'));
        }))));
    });
    // settings for every game live in the Settings drawer (top bar)
    $('#hub-opts').innerHTML = '';
  },
  /** One game's options, print button and Play button in a pop-up panel. */
  openPanel(g) {
    this.closePanel();
    const set = this.set, why = this.why(g), go = gopt(g);
    const box = h('div', { class: 'hub-pan' }), hasMore = (g.options || []).some(d => d.more);
    let more = false;   // options with more: true wait behind "More options"
    const same = (a, b) => [].concat(a).map(String).sort().join() === [].concat(b).map(String).sort().join();
    const draw = () => {
      box.innerHTML = '';
      const changed = (g.options || []).filter(d => d.more && (!d.show || d.show(go)) && !same(go[d.key], d.def)).length;
      box.append(h('div', null, h('div', { class: 'hub-pan-h' }, h('span', { class: 'gtile-i' }, gameArt(g.id)), h('h2', null, g.name),
          h('button', { class: 'btn sm', 'aria-label': 'Close', onclick: () => this.closePanel() }, '✕')),
        h('p', { class: 'hub-pan-b' }, why || g.blurb),
        // an option with show(go) appears only when it applies (e.g. a game's "Layers" only in its Pass the parcel mode); picking redraws
        (g.options || []).length ? (g.options || []).filter(d => (more || !d.more) && (!d.show || d.show(go))).map(d => (d.multi ? segMulti : seg)(d.label, d.choices, go[d.key], v => {
          (O.game[g.id] = O.game[g.id] || {})[d.key] = v; saveOpts(); go[d.key] = v;
          if (g.options.some(x => x.show)) { const top = box.scrollTop; draw(); box.scrollTop = top; }
        })) : h('p', { class: 'hint' }, 'This game has no extra options.'),
        g.hubExtra && g.hubExtra(set, draw, more),
        hasMore && h('p', { class: 'hub-more' }, h('button', { class: 'btn link', onclick: () => { more = !more; const top = box.scrollTop; draw(); box.scrollTop = top; } }, more ? 'Fewer options' : 'More options' + (changed ? ' (' + changed + ' changed)' : ''))),
        h('div', { class: 'hub-pan-btns' },
          g.print && h('button', { class: 'btn', disabled: !!why, onclick: () => { this.closePanel(); Print.open(g, set); } }, art('print', 'bi'), g.printLabel || 'Print worksheet'),
          h('button', { class: 'btn primary big', disabled: !!why, onclick: () => { this.closePanel(); Runner.start(g.id, set); } }, 'Play'))));
    };
    draw();
    this.panel = h('div', { class: 'hub-pan-back', onpointerdown: e => { if (e.target === this.panel) this.closePanel(); } }, box);
    $('#scr-hub').append(this.panel);
  },
  closePanel() { if (this.panel) { this.panel.remove(); this.panel = null; } },
  /** Settings for every game in a pop-up (from the ⚙️ Settings button in the top bar). */
  openSettings() {
    this.closePanel();
    const box = h('div', { class: 'hub-pan' });
    const draw = () => {
      box.innerHTML = '';
      box.append(h('div', null, h('div', { class: 'hub-pan-h' }, h('h2', null, 'Settings for every game'),
        h('button', { class: 'btn sm', 'aria-label': 'Close', onclick: () => this.closePanel() }, '✕')),
        this.settings(draw), h('div', { class: 'hub-pan-btns' }, h('button', { class: 'btn primary', onclick: () => this.closePanel() }, 'Done'))));
    };
    draw();
    this.panel = h('div', { class: 'hub-pan-back', onpointerdown: e => { if (e.target === this.panel) this.closePanel(); } }, box);
    $('#scr-hub').append(this.panel);
  },
  settings(redraw) {
    const set1 = (k, rerender) => v => { O[k] = v; saveOpts(); if (rerender) (redraw || (() => this.render()))(); };
    const o = h('div', { class: 'panel hub-set-body' });
    o.append(...[
      seg('Timer', [['none', 'None'], ['up', 'Count up'], ['down', 'Count down']], O.timer, set1('timer', true)),
      O.timer === 'down' && seg('Count down from', [[30, '30 s'], [60, '1 min'], [90, '1½ min'], [120, '2 min'], [180, '3 min'], [300, '5 min']], O.seconds, set1('seconds')),
      seg('Questions', [['all', 'All'], [5, '5'], [8, '8'], [10, '10'], [15, '15'], [20, '20']], O.count, set1('count')),
      seg('Order', [[true, 'Shuffle'], [false, 'In order']], O.shuffle, v => { O.shuffle = v === true || v === 'true'; saveOpts(); }),
      seg('Letters', [['typed', 'As typed'], ['lower', 'lowercase'], ['upper', 'UPPERCASE']], O.letterCase, set1('letterCase')),
      seg('Next question', [['auto', 'Automatic'], ['tap', 'Tap “Next”']], O.advance, set1('advance')),
      seg('Sound effects', [[true, 'On'], [false, 'Off']], O.sound, v => { O.sound = v === true || v === 'true'; saveOpts(); }),
      h('div', { class: 'opt' }, h('span', { class: 'opt-l' }, 'Check the sound'),
        h('button', { class: 'btn sm', onclick: () => { Sfx.unlock(); const was = O.sound; O.sound = true; Sfx.play('correct'); O.sound = was; if (Speech.ok && O.speak !== 'off') Speech.say('Hello! Can you hear me?'); } }, '🔈 Play a test sound'),
        h('span', { class: 'hint', style: 'margin:0' }, 'No sound on the iPad? Check the volume, and that the iPad is not on silent.')),
      Speech.ok && seg('Speak the word', [['off', 'Off'], ['en-GB', 'British voice'], ['en-US', 'American voice']], O.speak, set1('speak')),
      h('h2', { style: 'margin-top:1rem' }, 'Teams (for team games)'),
      seg('Number of teams', [[2, '2'], [3, '3'], [4, '4']], O.teamCount, set1('teamCount', true)),
      seg('Double points near the end', [['on', 'On'], ['off', 'Off']], O.teamDouble || 'on', set1('teamDouble')),
      seg('Secret scores in the last round', [['on', 'On'], ['off', 'Off']], O.teamHide || 'on', set1('teamHide')),
      h('div', { class: 'opt' }, h('span', { class: 'opt-l' }, 'Team names'),
        h('div', { class: 'team-names' }, TEAM_COLS.slice(0, clamp(+O.teamCount || 2, 2, 4)).map((col, i) =>
          h('input', { class: 'inp team-inp', type: 'text', value: O.teamNames[i] || '', placeholder: TEAM_DEFAULT[i], maxlength: '16', autocomplete: 'off', style: '--tc:' + col,
            oninput: e => { O.teamNames[i] = e.target.value; saveOpts(); } }))))].filter(Boolean));
    return o;
  }
};
