'use strict';
/* ===================== 7. EDITOR ===================== */
const Editor = {
  set: null, from: 'library', saveT: null,
  open(set, from) { this.set = set; this.from = from || 'library'; show('editor'); $('#ed-title').value = set.title; this.render(); },
  touch() { clearTimeout(this.saveT); this.saveT = setTimeout(() => saveSet(this.set), 350); },
  flush() { clearTimeout(this.saveT); return saveSet(this.set); },
  render() {
    const box = $('#ed-rows'); box.innerHTML = '';
    this.set.items.forEach((it, i) => box.append(this.row(it, i)));
    if (!this.set.items.length) box.append(h('p', { class: 'empty' }, 'No words yet. Add a word, paste a list, or add pictures.'));
  },
  row(it, i) {
    const items = this.set.items;
    const picBtn = h('button', { class: 'ed-pic', title: 'Choose a picture', onclick: async () => { const [f] = await pickFiles($('#file-image'), false); if (f) this.setImage(it, f); } });
    const drawPic = () => { picBtn.innerHTML = ''; picBtn.append(hasPic(it) ? pic(it) : h('span', null, '＋', h('br'), 'Picture')); };
    drawPic();
    const move = d => { const j = i + d; if (j < 0 || j >= items.length) return; items.splice(j, 0, items.splice(i, 1)[0]); this.touch(); this.render(); };
    const r = h('div', { class: 'ed-row' },
      h('span', { class: 'ed-n' }, i + 1), picBtn,
      h('div', { class: 'ed-fields' },
        h('input', { class: 'inp ed-word', type: 'text', placeholder: 'Word or phrase', value: it.word, autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false',
          oninput: e => { it.word = e.target.value; this.touch(); } }),
        h('input', { class: 'inp', type: 'text', placeholder: 'Clue or sentence (optional)', value: it.clue || '', autocomplete: 'off',
          oninput: e => { it.clue = e.target.value; this.touch(); } })),
      h('div', { class: 'ed-side' },
        h('input', { class: 'inp ed-emoji', type: 'text', placeholder: 'emoji 🙂', title: 'Use an emoji instead of a picture', value: it.emoji || '', maxlength: '16', autocomplete: 'off',
          oninput: e => { it.emoji = e.target.value.trim(); this.touch(); if (!it.image) drawPic(); } }),
        h('input', { class: 'inp ed-group', type: 'text', placeholder: 'group', title: 'Optional group, for the Sorting and Odd one out games', value: it.group || '', maxlength: '40', autocomplete: 'off',
          oninput: e => { it.group = e.target.value; this.touch(); } }),
        it.image && h('button', { class: 'btn sm', onclick: () => { it.image = ''; this.touch(); this.render(); } }, 'Remove pic')),
      h('div', { class: 'ed-move' },
        h('button', { class: 'btn sm', disabled: i === 0, 'aria-label': 'Move up', onclick: () => move(-1) }, '▲'),
        h('button', { class: 'btn sm', disabled: i === items.length - 1, 'aria-label': 'Move down', onclick: () => move(1) }, '▼'),
        h('button', { class: 'btn sm', 'aria-label': 'Delete word', onclick: () => { items.splice(i, 1); this.touch(); this.render(); } }, art('trash', 'bi solo', '🗑'))));
    // Drag a picture from the Mac onto this row
    r.addEventListener('dragover', e => { e.preventDefault(); e.stopPropagation(); r.classList.add('drop'); });
    r.addEventListener('dragleave', () => r.classList.remove('drop'));
    r.addEventListener('drop', e => {
      e.preventDefault(); e.stopPropagation(); r.classList.remove('drop'); $('#ed-scroll').classList.remove('drop');
      const f = [...(e.dataTransfer ? e.dataTransfer.files : [])].find(isImageFile); if (f) this.setImage(it, f);
    });
    return r;
  },
  async setImage(it, file) {
    try { it.image = await fileToDataURL(file); this.touch(); this.render(); }
    catch (e) { toast('That picture could not be read. Try a JPEG or PNG.'); }
  },
  /** Several pictures at once: each becomes a new word named after its file. */
  async addPictures(files) {
    const imgs = files.filter(isImageFile); if (!imgs.length) return;
    let bad = 0;
    for (const f of imgs) {
      try {
        const image = await fileToDataURL(f);
        this.set.items.push(newItem(norm(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ')), { image }));
      } catch (e) { bad++; }
    }
    this.touch(); this.render();
    toast(bad ? plural(bad, 'picture') + ' could not be read' : plural(imgs.length, 'picture') + ' added');
  },
  async pasteList() {
    const ta = h('textarea', { class: 'inp', placeholder: 'dog\ncat\nice cream | It is cold and sweet.', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
    const r = await modal({
      title: 'Paste a word list', wide: true,
      body: h('div', null, h('p', null, 'One word or phrase per line. To add a clue, put it after a | or a tab.'), ta),
      buttons: [{ label: 'Cancel', value: null }, { label: 'Add words', value: 1, kind: 'primary' }]
    });
    if (!r) return;
    let n = 0;
    ta.value.split(/\r?\n/).forEach(line => {
      const p = line.split(/\t|\|/), w = norm(p[0]);
      if (w) { this.set.items.push(newItem(w, { clue: norm(p.slice(1).join(' ')) })); n++; }
    });
    if (n) { this.touch(); this.render(); toast(plural(n, 'word') + ' added'); }
  },
  async leave(to) {
    const s = this.set;
    s.title = norm($('#ed-title').value) || 'Untitled set';
    if (!s.items.length && /(^| · )New set$/.test(s.title)) { clearTimeout(this.saveT); await deleteSet(s); return Library.show(); }
    await this.flush();
    if (to === 'hub' || this.from === 'hub') Hub.show(s); else Library.show();
  }
};
