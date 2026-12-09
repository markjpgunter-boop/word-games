'use strict';
/* ===================== 10. END SCREENS ===================== */
/* Three endings: show() = score + per-word results; showTeams() = team winner
   screen; showPlain() = simple "all done" for games without scoring. */
const End = {
  open() { show('end'); const box = $('#end-box'); box.innerHTML = ''; box.parentNode.scrollTop = 0; $('#confetti').innerHTML = ''; return box; },
  buttons(run) {
    if (HW.active) return HW.endButtons(run);
    return [h('div', { class: 'end-btns' },
      h('button', { class: 'btn big primary', onclick: () => Runner.start(run.game.id, run.set) }, 'Again'),
      h('button', { class: 'btn big', onclick: () => Hub.show(run.set) }, 'All games')),
    h('div', { class: 'end-more' }, (run.set.eiken ? [] : Games.list).filter(g => g !== run.game && !HUB_HIDDEN.has(g.id)).map(g =>
      h('button', { class: 'btn', onclick: () => Runner.start(g.id, run.set) }, g.name)))];
  },
  back() { if (HW.active) return null; return h('div', { class: 'end-btns' }, h('button', { class: 'btn', onclick: () => Library.show() }, '← Word sets')); },
  confetti(cols) {
    const layer = $('#confetti');
    for (let i = 0; i < 44; i++) layer.append(h('i', { style: 'left:' + (Math.random() * 100) + '%;background:' + cols[i % cols.length] +
      ';animation-delay:' + (Math.random() * 1.5) + 's;animation-duration:' + (2.4 + Math.random() * 2) + 's' }));
  },
  show(run, reason, elapsed) {
    const box = this.open();
    const list = run.game.listAnswered ? run.items.filter(i => run.results.has(i.id)) : run.items;
    const total = list.length, right = list.filter(i => (run.results.get(i.id) || {}).correct).length;
    const frac = total ? right / total : 0, stars = frac >= 0.9 ? 3 : frac >= 0.6 ? 2 : right > 0 ? 1 : 0;
    const stat = (l, v) => h('div', { class: 'end-num' }, l, h('b', null, v));
    const word = it => caseWord(norm(it.word));
    add(box, 
      h('h2', { class: 'end-h' }, reason === 'time' ? 'Time’s up!' : stars === 3 ? 'Brilliant!' : stars === 2 ? 'Well done!' : 'Good try!'),
      h('div', { class: 'end-stars' }, [0, 1, 2].map(i => h('span', { class: i < stars ? 'on' : '' }, '★'))),
      h('div', { class: 'end-nums' }, stat('Score', run.score), stat('Correct', right + ' / ' + total), stat('Time', fmtTime(elapsed))),
      this.buttons(run),
      h('div', { class: 'end-list' }, list.map(it => {
        const r = run.results.get(it.id);
        return h('div', { class: 'end-item ' + (r ? (r.correct ? 'y' : 'n') : '') },
          h('span', { class: 'end-mark' }, r ? (r.correct ? '✓' : '✗') : '–'), hasPic(it) && pic(it),
          h('span', { class: 'end-w' }, word(it), h('small', null, r ? (r.note || '') : 'not answered')));
      })),
      this.back());
    Sfx.play(stars >= 2 ? 'win' : 'done');
  },
  /** Team games: who won, every team's score, celebration. */
  showTeams(run, reason, elapsed) {
    const box = this.open(), T = run.teams, max = Math.max(...T.scores);
    const win = T.winner != null ? [T.winner] : T.scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
    const draw = win.length !== 1;
    add(box, 
      h('h2', { class: 'end-h' }, draw ? 'It’s a draw!' : 'Winner: ' + T.names[win[0]] + '!'),
      h('div', { class: 'end-trophy' }),
      h('div', { class: 'end-teams' }, T.names.map((nm, i) => h('div', { class: 'end-team' + (!draw && win[0] === i ? ' win' : ''), style: '--tc:' + T.cols[i] },
        !draw && win[0] === i && h('span', { class: 'end-crown' }, '★'), h('span', null, nm), h('b', null, T.scores[i])))),
      h('p', { class: 'hint' }, (reason === 'time' ? 'Time’s up!  ' : '') + 'Time: ' + fmtTime(elapsed)),
      this.buttons(run), this.back());
    this.confetti(draw ? T.cols : [T.cols[win[0]], '#ffd23f', '#ffffff']);
    Sfx.play('win');
  },
  /** Games with no scoring (Spin the wheel, Open the box without teams). */
  showPlain(run, reason, elapsed) {
    const box = this.open();
    add(box, h('h2', { class: 'end-h' }, reason === 'time' ? 'Time’s up!' : 'All done!'), h('div', { class: 'end-trophy' }),
      h('p', { class: 'hint' }, 'Time: ' + fmtTime(elapsed)), this.buttons(run), this.back());
    this.confetti(['#ffd23f', '#ff8fab', '#7ae582', '#70d6ff']);
    Sfx.play('win');
  }
};
