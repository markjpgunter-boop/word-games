'use strict';
/* ===================== 9. GAME REGISTRY + RUNNER ===================== */
const Games = { list: [], register(g) { this.list.push(g); }, get(id) { return this.list.find(g => g.id === id); } };

/** Runner owns the shared shell: top bar, timer, score, results and clean-up.
    Game modules only draw inside ctx.stage. */
const Runner = (() => {
  let cur = null;
  const stage = $('#stage');
  function measure() {
    const r = stage.getBoundingClientRect(), su = Math.max(8, Math.min(r.width / 16, r.height / 9));
    stage.style.setProperty('--su', su + 'px');
    return { W: r.width, H: r.height, su };
  }
  function start(gameId, set) {
    const game = Games.get(gameId), valid = validItems(set), usable = valid.filter(i => !game.usable || game.usable(i));
    if (valid.length < (game.minItems || 1)) { modal({ title: game.name, body: 'This game needs at least ' + plural(game.minItems, 'word') + '. Add a few more words to “' + set.title + '” and try again.' }); return false; }
    if (!usable.length) { modal({ title: game.name, body: 'This game needs words that have a picture or a clue. Add some in the editor and try again.' }); return false; }
    stop();
    (O.plays = O.plays || {})[gameId] = (O.plays[gameId] || 0) + 1; saveOpts();
    let items = usable.slice();
    if (O.shuffle) shuffle(items);
    if (O.count !== 'all' && !game.allItems) items = items.slice(0, +O.count);
    show('game');
    const run = { game, set, items, results: new Map(), score: 0, teams: null, timed: O.timer !== 'none' && !game.noTimer, alive: true, timeouts: new Set(), raf: 0, resize: [], dim: null, t0: performance.now(), lastTick: null };
    cur = run;
    stage.className = 'stage g-' + game.id; stage.innerHTML = ''; stage.removeAttribute('style');
    run.dim = measure();
    try { WordAudio.preload(items.map(i => norm(i.word))); } catch (e) { /* ignore */ }
    const ctx = run.ctx = {
      set, items, pool: valid, g: gopt(game), stage, canSpeak: Speech.ok && O.speak !== 'off',
      word: it => caseWord(norm(it.word)),
      size: () => run.dim,
      onResize: fn => run.resize.push(fn),
      later(fn, ms) { const id = setTimeout(() => { run.timeouts.delete(id); if (run.alive) fn(); }, ms); run.timeouts.add(id); return id; },
      loop(fn) {
        let last = performance.now();
        const step = now => { if (!run.alive) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; fn(dt); run.raf = requestAnimationFrame(step); };
        run.raf = requestAnimationFrame(step);
      },
      addScore(n) { run.score += n; const el = $('#g-score'); el.textContent = '★ ' + run.score; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); },
      progress(i, n) {
        $('#g-progress').textContent = i + ' / ' + n;
        if (run.teams && run.teams.round && game.teamTricks !== false) { const ev = run.teams.round(i, n); if (ev.double || ev.hide) teamFlash(ev); }
      },
      record(item, correct, note) { run.results.set(item.id, { correct, note }); },
      sfx: name => Sfx.play(name),
      say: it => Speech.say(norm(it.word)),
      /** Move on after feedback: automatically, or with a big Next button (teacher-paced). */
      advance(fn, ms) {
        if (O.advance === 'auto') return ctx.later(fn, ms || 1900);
        const b = h('button', { class: 'next-btn', onclick: () => { b.remove(); if (run.alive) fn(); } }, 'Next'); stage.append(b);
      },
      /** Shared team scoreboard (see makeTeams in c.js). Calling this makes it a team game. */
      teams(n, opt) { run.teams = makeTeams(n, opt); $('#g-score').hidden = true; return run.teams; },
      /** The last answer is in: stop the clock, so an ending animation doesn't count (and "Time's up!" can't cut it off). */
      stopClock() { if (!run.tEnd) run.tEnd = performance.now(); run.timed = false; },
      finish: () => finish('done')
    };
    // top bar
    $('#g-name').replaceChildren(game.name); $('#g-set').textContent = set.title;
    $('#g-score').textContent = '★ 0'; $('#g-score').hidden = !!game.noScore; $('#g-progress').textContent = '';
    const tm = $('#g-timer'); tm.hidden = !run.timed; tm.classList.remove('low'); tm.textContent = '⏱ ' + fmtTime(O.timer === 'down' ? O.seconds : 0);
    $('#g-sound').replaceChildren(art(O.sound ? 'sound' : 'mute', 'gb-i'));
    const sw = $('#g-switch'); sw.innerHTML = ''; { const m = $('#gsw-menu'); if (m) m.remove(); }
    // one "Games" button opens a menu of every game (grouped like the hub) to switch with the same words
    if (!set.eiken) sw.append(h('button', { class: 'gbtn gsw-btn', 'aria-label': 'Switch game', onclick: () => {
      const old = $('#gsw-menu'); if (old) return old.remove();
      const menu = h('div', { id: 'gsw-menu', class: 'gsw-menu', onpointerdown: e => { if (e.target === menu) menu.remove(); } }, h('div', { class: 'gsw-box' },
        h('div', { class: 'gsw-h' }, h('b', null, 'Switch game'), h('small', null, 'same words'), h('button', { class: 'btn sm', onclick: () => menu.remove() }, '✕')),
        HUB_GROUPS.filter(([, , ids]) => ids.some(id => { const g = Games.get(id); return g && (!g.gsFrom || gameForSet(g, set)); })).map(([t, , ids]) => h('div', { class: 'gsw-sec' }, h('div', { class: 'gsw-t' }, t),
          h('div', { class: 'gsw-list' }, ids.map(id => Games.get(id)).filter(g => g && (!g.gsFrom || gameForSet(g, set))).map(g => h('button', { class: 'gsw-g' + (g === game ? ' on' : ''), title: g.name, 'aria-label': g.name,
            onclick: () => { menu.remove(); if (g !== game) start(g.id, set); } }, gameArt(g.id, 'gsw-i'), g.name)))))));
      $('#scr-game').append(menu);
    } }, art('switch', 'gb-i', '🎮')));
    game.init(ctx); game.start();
    run.iv = setInterval(() => {
      if (!run.timed) return;
      const el = (performance.now() - run.t0) / 1000;
      if (O.timer === 'up') { tm.textContent = '⏱ ' + fmtTime(Math.floor(el)); return; }
      const rem = O.seconds - el, s = Math.ceil(rem);
      tm.textContent = '⏱ ' + fmtTime(s); tm.classList.toggle('low', rem <= 10);
      if (rem <= 5 && rem > 0 && s !== run.lastTick) { run.lastTick = s; Sfx.play('tick'); }
      if (rem <= 0) finish('time');
    }, 200);
    return true;
  }
  function stop() {
    const run = cur; if (!run) return;
    cur = null; run.alive = false;
    clearInterval(run.iv); run.timeouts.forEach(clearTimeout); cancelAnimationFrame(run.raf);
    try { run.game.destroy(); } catch (e) { /* ignore */ }
    stage.innerHTML = ''; Speech.stop();
  }
  /** "Double points!" / "Secret scores!" across the middle of the screen for two seconds. */
  function teamFlash(ev) {
    const el = h('div', { class: 'tm-flash' }, ev.double && h('b', null, 'Double points!'), ev.hide && h('b', { class: 'sec' }, 'Secret scores!'));
    stage.append(el); Sfx.play('magic');
    setTimeout(() => el.remove(), 2300);
  }
  function finish(reason) {
    const run = cur; if (!run) return;
    const elapsed = ((run.tEnd || performance.now()) - run.t0) / 1000;
    stop();
    if (HW.active) HW.finished(run);
    const t = O.timer === 'down' && reason === 'time' ? O.seconds : elapsed;
    if (run.teams) End.showTeams(run, reason, t); else if (run.game.noScore) End.showPlain(run, reason, t); else End.show(run, reason, t);
  }
  window.addEventListener('resize', () => { if (!cur) return; cur.dim = measure(); cur.resize.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } }); });
  return { start, stop, get set() { return cur && cur.set; } };
})();
