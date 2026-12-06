'use strict';
/* ===================== 6b. TODAY'S LESSON (mix several sets) =====================
   Tick the sets for today (e.g. a song, a story and a poem) and play them as one deck.
   The deck is a temporary set ({temp:true}); it is never stored unless the teacher taps
   "Save as set". Words that appear in more than one ticked set are only used once
   (the copy with a picture wins). The ticks are remembered on this device. */
const Lesson = {
  picked: new Set(LS.get('wg.lesson', [])),
  show() { show('lesson'); this.render(); $('#scr-lesson .scroll').scrollTop = 0; },
  keep() { LS.set('wg.lesson', [...this.picked]); },
  chosen() { return APP.sets.filter(s => this.picked.has(s.id)); },
  /** One item per distinct word, in the order the sets were ticked on the screen. */
  items() {
    const out = [], at = new Map();
    this.order().forEach(s => validItems(s).forEach(it => {
      const k = norm(it.word).toLowerCase();
      const copy = Object.assign({}, it, { id: s.id + ':' + it.id, src: shortTitle(s) });
      if (!at.has(k)) { at.set(k, out.length); out.push(copy); }
      else if (!hasPic(out[at.get(k)]) && hasPic(it)) out[at.get(k)] = copy;
    }));
    return out;
  },
  order() { return this.groups().flatMap(g => g.sets).filter(s => this.picked.has(s.id)); },
  groups() {
    const folders = new Map(), loose = [];
    APP.sets.forEach(s => { const f = folderOf(s); if (f) { if (!folders.has(f)) folders.set(f, []); folders.get(f).push(s); } else loose.push(s); });
    const g = [...folders.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map(f => ({ name: f, sets: folders.get(f).sort(bySetOrder) }));
    if (loose.length) g.push({ name: 'Other sets', sets: loose.sort((a, b) => a.created - b.created) });
    return g;
  },
  title() {
    const names = this.order().map(shortTitle);
    return names.length ? 'Today: ' + (names.length <= 3 ? names.join(' + ') : names.slice(0, 2).join(' + ') + ' + ' + (names.length - 2) + ' more') : "Today's lesson";
  },
  render() {
    // forget ticks for sets that have been deleted
    [...this.picked].forEach(id => { if (!APP.sets.some(s => s.id === id)) this.picked.delete(id); });
    const box = $('#ls-list'); box.innerHTML = '';
    const q = $('#ls-search').value.trim().toLowerCase();
    let shown = 0;
    this.groups().forEach(g => {
      const sets = q ? g.sets.filter(s => s.title.toLowerCase().includes(q)) : g.sets;
      if (!sets.length) return;
      shown += sets.length;
      const all = sets.every(s => this.picked.has(s.id));
      box.append(h('div', { class: 'ls-group' },
        h('div', { class: 'ls-gh' }, h('h2', null, art('folder', 'bi'), g.name),
          h('button', { class: 'btn sm', onclick: () => { sets.forEach(s => all ? this.picked.delete(s.id) : this.picked.add(s.id)); this.keep(); this.render(); } }, all ? 'Untick all' : 'Tick all')),
        h('div', { class: 'ls-sets' }, sets.map(s => {
          const on = this.picked.has(s.id), p = s.items.find(hasPic);
          return h('button', { class: 'ls-set' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false',
            onclick: () => { on ? this.picked.delete(s.id) : this.picked.add(s.id); this.keep(); this.render(); } },
            h('span', { class: 'ls-tick' }, on ? '✓' : ''), p ? pic(p, 'ls-pic') : h('span', { class: 'ls-pic' }),
            h('span', { class: 'ls-name' }, h('b', null, g.name === 'Other sets' ? s.title : shortTitle(s)), h('small', null, plural(validItems(s).length, 'word'))));
        }))));
    });
    if (!shown) box.append(h('p', { class: 'empty' }, APP.sets.length ? 'No sets match your search.' : 'No word sets yet.'));
    const n = this.picked.size, w = this.items().length;
    $('#ls-sum').textContent = n ? plural(n, 'set') + ' ticked · ' + plural(w, 'word') : 'Tick the sets you are using today.';
    $('#ls-play').disabled = !w; $('#ls-save').disabled = !w; $('#ls-clear').disabled = !n;
  },
  deck() { const now = Date.now(); return { id: 'lesson-mix', temp: true, title: this.title(), created: now, updated: now, items: this.items() }; },
  play() { const d = this.deck(); if (d.items.length) Hub.show(d); },
  /** Store a copy of the mix as an ordinary set in the "Lessons" folder. */
  async save(deck) {
    deck = deck || this.deck(); if (!deck.items.length) return;
    const d = new Date(), def = 'Lessons' + FOLDER_SEP + d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    const t = await askText('Save this lesson as a set', def, 'Save'); if (!t) return;
    const s = newSet(uniqueTitle(norm(t)));
    s.items = deck.items.map(it => { const x = Object.assign({}, it, { id: uid() }); if (!x.group && x.src) x.group = x.src; delete x.src; return x; });
    await saveSet(s); toast('Saved “' + s.title + '”');
    if (deck.temp && Hub.set === deck) Hub.show(s);
  }
};
