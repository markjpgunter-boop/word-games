'use strict';
/* ===================== 6. LIBRARY ===================== */
/* Folders: a set whose title starts "U3 · " belongs to the folder "Unit 3" (any text before " · "
   becomes the folder name; U1–U8 are shown as Unit 1–8). No change to how sets are stored. */
const FOLDER_SEP = ' · ';
function folderOf(s) {
  const i = s.title.indexOf(FOLDER_SEP); if (i < 1) return '';
  const k = s.title.slice(0, i).trim(), m = /^U(\d+)$/i.exec(k);
  return m ? 'Unit ' + m[1] : k;
}
const shortTitle = s => folderOf(s) ? s.title.slice(s.title.indexOf(FOLDER_SEP) + FOLDER_SEP.length) : s.title;
/** Order sets inside a folder: Starter first, then Unit 1, 2, 3 ... (numbers in order), "All words" last in each unit. */
function setOrderKey(s) {
  const t = shortTitle(s), m = t.match(/unit\s*(\d+)/i);
  return [/starter/i.test(t) ? 0 : m ? +m[1] : 999, /all words/i.test(t) ? 1 : 0];
}
function bySetOrder(a, b) {
  const x = setOrderKey(a), y = setOrderKey(b);
  return x[0] - y[0] || x[1] - y[1] || (a.created - b.created) || shortTitle(a).localeCompare(shortTitle(b), undefined, { numeric: true });
}
const Library = {
  folder: '',
  show() { show('library'); this.render(); },
  open(f) { this.folder = f; $('#lib-search').value = ''; this.render(); $('#scr-library .scroll').scrollTop = 0; },
  render() {
    const q = $('#lib-search').value.trim().toLowerCase(), grid = $('#lib-grid'); grid.innerHTML = '';
    if (this.folder && !APP.sets.some(s => folderOf(s) === this.folder)) this.folder = '';
    const byNewest = (a, b) => b.updated - a.updated;
    const crumb = $('#lib-crumb'); crumb.innerHTML = '';
    if (q) {   // searching: show every matching set, whatever folder it is in
      const list = APP.sets.filter(s => s.title.toLowerCase().includes(q) || s.items.some(i => i.word.toLowerCase().includes(q))).sort(byNewest);
      if (!list.length) grid.append(h('p', { class: 'empty' }, 'No sets match your search.'));
      list.forEach(s => grid.append(this.card(s, true)));
    } else if (this.folder) {   // inside a folder
      const list = APP.sets.filter(s => folderOf(s) === this.folder).sort(bySetOrder);
      crumb.append(h('button', { class: 'btn', onclick: () => this.open('') }, '← All folders'), h('h2', { class: 'lib-fold-h' }, art('folder', 'bi'), this.folder),
        h('button', { class: 'btn sm', onclick: () => exportSets(list, this.folder) }, art('export', 'bi'), 'Export this folder'));
      list.forEach(s => grid.append(this.card(s, false)));
    } else {   // top level: folders first (in number order), then loose sets
      const folders = new Map();
      APP.sets.forEach(s => { const f = folderOf(s); if (f) { if (!folders.has(f)) folders.set(f, []); folders.get(f).push(s); } });
      [...folders.keys()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).forEach(f => grid.append(this.folderCard(f, folders.get(f))));
      const loose = APP.sets.filter(s => !folderOf(s)).sort(byNewest);
      loose.forEach(s => grid.append(this.card(s, true)));
      if (!APP.sets.length) grid.append(h('p', { class: 'empty' }, 'No word sets yet. Tap “New set” to make one.'));
    }
    $('#lib-foot').textContent = DB.mem ? '⚠️ Storage is not available in this browser window, so sets will not be saved. Export anything you want to keep.' :
      'Sets are stored on this device only. Use Export to back them up or move them to another device. Tip: name a set “U4 · Food” and it goes into a “Unit 4” folder.';
  },
  folderCard(f, sets) {
    const words = sets.reduce((n, s) => n + validItems(s).length, 0), pics = sets.map(s => s.items.find(hasPic)).filter(Boolean).slice(0, 4);
    return h('div', { class: 'card folder' },
      h('button', { class: 'card-main', onclick: () => this.open(f) },
        h('div', { class: 'thumbs' }, pics.map(i => pic(i))),
        h('div', { class: 'card-t' }, art('folder', 'bi'), f), h('div', { class: 'card-n' }, plural(sets.length, 'set') + ' · ' + plural(words, 'word'))),
      h('div', { class: 'card-acts' },
        h('button', { class: 'btn sm primary', onclick: () => this.open(f) }, 'Open'),
        h('button', { class: 'btn sm link', onclick: () => exportSets(sets, f) }, art('export', 'bi'), 'Export')));
  },
  card(s, full) {
    const n = validItems(s).length;
    return h('div', { class: 'card' },
      h('button', { class: 'card-main', onclick: () => Hub.show(s) },
        h('div', { class: 'thumbs' }, s.items.filter(hasPic).slice(0, 4).map(i => pic(i))),
        h('div', { class: 'card-t' }, full ? s.title : shortTitle(s)), h('div', { class: 'card-n' }, plural(n, 'word'))),
      h('div', { class: 'card-acts' },
        h('button', { class: 'btn sm primary', onclick: () => Hub.show(s) }, 'Play'),
        h('button', { class: 'btn sm', onclick: () => Editor.open(s, 'library') }, art('edit', 'bi'), 'Edit'),
        h('button', { class: 'btn sm link', onclick: async () => { const t = await askText('Rename set', s.title); if (t) { s.title = t; await saveSet(s); this.render(); } } }, 'Rename'),
        h('button', { class: 'btn sm link', onclick: async () => {
          const c = JSON.parse(JSON.stringify(s)); c.id = uid(); c.title = uniqueTitle(s.title + ' copy'); c.created = Date.now(); c.items.forEach(i => { i.id = uid(); });
          await saveSet(c); this.render(); toast('Duplicated');
        } }, 'Duplicate'),
        h('button', { class: 'btn sm link', onclick: () => exportSets([s], s.title) }, art('export', 'bi'), 'Export'),
        h('button', { class: 'btn sm link', onclick: async () => {
          const r = await modal({ title: 'Delete “' + s.title + '”?', body: 'This removes the set and its pictures from this device. It cannot be undone.', buttons: [{ label: 'Cancel', value: null }, { label: 'Delete', value: 1, kind: 'danger' }] });
          if (r) { await deleteSet(s); this.render(); }
        } }, art('trash', 'bi'), 'Delete')));
  }
};
