'use strict';
/* ===================== NAME PICKER (8 Dec 2026) =====================
   Picks which child chooses the next square in Treasure hunt (could be reused by other games).
   One name list (typed before class, saved on the iPad in O.pickNames). Names roll like the
   Spinner Snap spinner and stop on one; a picked child is ticked off until everyone has had a
   turn, then the list starts again (O.pickDone).
   Skins: Santa's list (snowy village), treasure chest or treasure map (island).
   Modes: 'small' = a box at the bottom of the side panel; 'big' = a pop-up over the game. */
const PICKER_ART = { santa: 'pics/picker/santa-list.webp', chest: 'pics/picker/chest.webp', map: 'pics/picker/map.webp' };
const PICKER_TITLE = { santa: "Santa's list", chest: 'Treasure chest', map: 'Treasure map' };

const NamePicker = {
  names() { return (O.pickNames || []).filter(Boolean); },
  done() { const n = this.names(); return (O.pickDone || []).filter(x => n.includes(x)); },
  /** Who can still be picked (everyone again once all have had a turn). */
  pool() { const n = this.names(), d = this.done(); const left = n.filter(x => !d.includes(x)); return left.length ? left : n; },
  tick(name) {
    let d = this.done(); if (d.length >= this.names().length) d = [];
    if (!d.includes(name)) d.push(name);
    if (d.length >= this.names().length) d = [];   // everyone has had a turn: start again next time
    O.pickDone = d; saveOpts();
  },
  /** Names editor (the game's options panel). */
  async edit() {
    const ta = h('textarea', { class: 'inp', rows: 10, placeholder: 'Yuki\nHaruto\nSora\n…', autocapitalize: 'words', autocomplete: 'off', spellcheck: 'false', style: 'width:100%;font-size:18px' });
    ta.value = this.names().join('\n');
    const ok = await modal({
      title: 'Names for the name picker', wide: true,
      body: h('div', null, h('p', null, 'One name per line (or separate them with commas). Change them before each class.'), ta),
      buttons: [{ label: 'Cancel', value: null }, { label: 'Clear ticks', value: 2 }, { label: 'Save', value: 1, kind: 'primary' }]
    });
    if (!ok) return;
    if (ok === 1) O.pickNames = ta.value.split(/[\n,、]+/).map(s => s.trim()).filter(Boolean).slice(0, 60);
    O.pickDone = []; saveOpts();
  },
  /**
   * The picker for a running game. opts: { c (game ctx), skin, mode: 'small' | 'big', onPick(name) }.
   * Returns { el } — the small box (mode small) or a "Who's next?" button (mode big).
   */
  make(opts) {
    const c = opts.c, skin = opts.skin || 'chest', P = this;
    let busy = false;
    const pic = () => h('img', { class: 'np-pic', src: PICKER_ART[skin], alt: '', draggable: 'false' });
    /** A one-name window with a rolling strip. */
    function reel(cls) {
      const strip = h('div', { class: 'np-strip' }), win = h('div', { class: 'np-win ' + (cls || '') }, strip);
      strip.append(h('div', { class: 'np-name' }, P.names().length ? '?' : 'Add names'));
      return { win, strip };
    }
    /** Roll the names and stop on one from the pool. */
    function spin(r, done) {
      const all = P.names(); if (!all.length) { P.edit().then(() => { refresh(); }); return; }
      if (busy) return; busy = true;
      const pool = P.pool(), pick = pool[Math.floor(Math.random() * pool.length)];
      const cells = [];
      for (let i = 0; i < 22 + Math.floor(Math.random() * 6); i++) cells.push(all[Math.floor(Math.random() * all.length)]);
      cells.push(pick);
      r.strip.style.transition = 'none'; r.strip.style.transform = 'translateY(0)';
      r.strip.innerHTML = ''; cells.forEach(n => r.strip.append(h('div', { class: 'np-name' }, n)));
      void r.strip.offsetWidth;
      const hgt = r.win.clientHeight, ms = 2600;
      r.strip.style.transition = 'transform ' + ms + 'ms cubic-bezier(.12,.6,.22,1.02)';
      r.strip.style.transform = 'translateY(' + (-(cells.length - 1) * hgt) + 'px)';
      for (let t = 0; t < ms - 500; t += 120) c.later(() => c.sfx('wtick'), t);
      c.later(() => {
        busy = false; c.sfx('reelstop'); c.later(() => c.sfx('magic'), 120);
        r.win.classList.add('np-got'); c.later(() => r.win && r.win.classList.remove('np-got'), 900);
        P.tick(pick); if (c.canSpeak) Speech.say(pick);
        refresh(); if (opts.onPick) opts.onPick(pick); if (done) done(pick);
      }, ms + 60);
    }
    const ticks = () => {
      const d = P.done(), n = P.names();
      return h('div', { class: 'np-ticks' }, n.map(x => h('span', { class: 'np-chip' + (d.includes(x) ? ' got' : '') }, d.includes(x) ? '✓ ' + x : x)));
    };
    const count = () => { const n = P.names().length, d = P.done().length; return n ? d + ' / ' + n + ' had a turn' : 'No names yet'; };
    let refresh = () => {};
    if (opts.mode === 'big') {
      // a button in the side panel opens the big pop-up
      const btn = h('button', { class: 'g-btn pri np-open' }, h('img', { src: PICKER_ART[skin], alt: '' }), "Who's next?");
      btn.onclick = () => {
        if (!P.names().length) { P.edit(); return; }
        const r = reel('big'), list = h('div'), cnt = h('div', { class: 'np-count' });
        const close = h('button', { class: 'g-btn', onclick: () => ov.remove() }, 'Close');
        const go = h('button', { class: 'g-btn pri', onclick: () => spin(r) }, 'Spin');
        refresh = () => { list.replaceChildren(ticks()); cnt.textContent = count(); };
        const ov = h('div', { class: 'np-pop' }, h('div', { class: 'np-card np-' + skin },
          h('div', { class: 'np-head' }, pic(), h('b', null, PICKER_TITLE[skin])),
          r.win, cnt, list, h('div', { class: 'np-btns' }, close, go)));
        r.win.onclick = () => spin(r);
        (document.querySelector('#stage') || document.body).append(ov); refresh();
        c.later(() => spin(r), 400);
      };
      return { el: h('div', { class: 'np-small np-' + skin }, btn) };
    }
    // small: picture + one-name window + count; tap anywhere on it to spin
    const r = reel('small'), cnt = h('small', { class: 'np-count' });
    refresh = () => { cnt.textContent = count(); };
    const box = h('button', { class: 'np-small np-' + skin, 'aria-label': "Who's next?" }, pic(),
      h('div', { class: 'np-body' }, h('b', null, "Who's next?"), r.win, cnt));
    box.onclick = () => spin(r);
    refresh();
    return { el: box };
  }
};
