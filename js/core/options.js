'use strict';
/* ===================== 2. OPTIONS ===================== */
const O = Object.assign({
  theme: 'classroom', timer: 'none', seconds: 60, shuffle: true, count: 'all',
  letterCase: 'typed', sound: true, speak: 'en-GB', advance: 'auto', game: {},
  teamCount: 2, teamNames: ['Team A', 'Team B', 'Team C', 'Team D'],
  teamDouble: 'on', teamHide: 'on'   // scoreboard tricks (9 Dec 2026): double points near the end, secret scores in the last round(s)
}, LS.get('wg.opts', {}));
const saveOpts = () => LS.set('wg.opts', O);
const caseWord = w => O.letterCase === 'lower' ? w.toLowerCase() : O.letterCase === 'upper' ? w.toUpperCase() : w;
/** Resolve one game's own options (saved value or its default). */
function gopt(game) {
  const o = {}, saved = O.game[game.id] || {};
  (game.options || []).forEach(d => { o[d.key] = saved[d.key] === undefined ? d.def : saved[d.key]; });
  return o;
}
function applyTheme() { document.body.setAttribute('data-theme', O.theme); $('#theme-sel').value = O.theme; }
