'use strict';
/* ===================== 12z. HOMEWORK LINKS (QR) + PUPIL PRACTICE MODE =====================
   Teacher: Hub → "Homework link" makes a link + QR code for a set.
     A set from a website pack:  ?hw=p&f=<pack file>&s=<set id>   (pictures included)
     Any other set:              ?hw=w&t=<title>&w=word|word|...  (words only, no pictures)
   Pupil: opening the link skips the library and goes to a simple start screen. Each finished
   round switches game: Anagram → Spelling test → Anagram … (remembered on that device).
   Pupil settings are fixed in memory and never saved. Uses the qrcode() library above. */
const HW = {
  active: false, set: null, key: '', extra: false, GAMES: ['anagram', 'spell'],
  web: () => /^https?:$/.test(location.protocol),
  /* ---------- teacher side ---------- */
  /** Which pack file on the website holds this set? Remembered in wg.packOf (also filled by ClassSets.sync). */
  async findPack(set) {
    const map = LS.get('wg.packOf', {});
    if (map[set.id]) return map[set.id];
    let list;
    try { const r = await fetch('packs.json', { cache: 'no-store' }); if (!r.ok) return null; list = (await r.json()).packs || []; } catch (e) { return null; }
    const seen = new Set(Object.values(map));
    for (const p of list) {
      if (!p || !p.file || seen.has(p.file)) continue;
      try {
        const r = await fetch(p.file); if (!r.ok) continue;
        ((await r.json()).sets || []).forEach(s => { if (s && s.id) map[s.id] = p.file; });
        LS.set('wg.packOf', map);
        if (map[set.id]) return map[set.id];
      } catch (e) { /* skip this pack */ }
    }
    return null;
  },
  linkFor(set, file) {
    const u = new URL(location.origin + location.pathname);
    if (file) { u.searchParams.set('hw', 'p'); u.searchParams.set('f', file); u.searchParams.set('s', set.id); }
    else {
      u.searchParams.set('hw', 'w'); u.searchParams.set('t', norm(set.title).slice(0, 60));
      u.searchParams.set('w', validItems(set).map(i => norm(i.word).replace(/\|/g, ' ')).join('|'));
    }
    return u.toString();
  },
  /** QR code as a PNG data URL (black on white, with the standard quiet border). */
  qrPNG(text, px) {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(), quiet = 4, sc = Math.max(4, Math.floor(px / (n + quiet * 2)));
    const cv = document.createElement('canvas'); cv.width = cv.height = (n + quiet * 2) * sc;
    const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + quiet) * sc, (r + quiet) * sc, sc, sc);
    return cv.toDataURL('image/png');
  },
  async open(set) {
    const body = h('div', { class: 'hw-modal' }, h('p', null, 'Making the link…'));
    modal({ title: '🏠 Homework link: ' + set.title, body, wide: true, buttons: [{ label: 'Close', value: null, kind: 'primary' }] });
    if (!this.web()) { body.replaceChildren(h('p', null, 'Homework links only work when Word Games is opened from the website, not from a file on this device.')); return; }
    if (!validItems(set).length) { body.replaceChildren(h('p', null, 'This set has no words yet.')); return; }
    body.replaceChildren(h('p', null, 'Finding this set on the website… (the first time can take a few seconds)'));
    const file = set.temp ? null : await this.findPack(set);
    const url = this.linkFor(set, file), png = this.qrPNG(url, 720);
    const inp = h('input', { class: 'inp', type: 'text', value: url, readonly: true, onfocus: e => e.target.select() });
    const copy = async () => {
      try { await navigator.clipboard.writeText(url); toast('Link copied'); }
      catch (e) { inp.focus(); inp.select(); try { document.execCommand('copy'); toast('Link copied'); } catch (e2) { toast('Select the link and copy it'); } }
    };
    const fname = norm(set.title).replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-').slice(0, 50) || 'homework';
    body.replaceChildren(
      h('p', null, file ? 'Pupils practise “' + set.title + '” with its pictures, straight from the website.'
        : 'This set is not in a pack on the website, so the words go inside the link. Pupils see and hear the words, but there are no pictures.'),
      h('p', { class: 'hint' }, 'Each time a pupil plays, the game changes: Anagram, then Spelling test, then Anagram again.'),
      h('div', { class: 'hw-qr' }, h('img', { src: png, alt: 'QR code for the homework link' })),
      h('p', { class: 'hint', style: 'text-align:center' }, 'On the iPad you can also press and hold the QR code to copy it or save it to Photos.'),
      url.length > 1500 ? h('p', { class: 'hint' }, '⚠️ This is a long list, so the QR code is very detailed. Print it big, or split the words into two sets.') : null,
      inp,
      h('div', { class: 'modal-btns', style: 'justify-content:center' },
        h('button', { class: 'btn', onclick: copy }, '📋 Copy link'),
        h('a', { class: 'btn', href: png, download: 'QR-' + fname + '.png', style: 'text-decoration:none' }, '⬇ Download QR'),
        h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener', style: 'text-decoration:none' }, '👀 Try it')));
  },
  /* ---------- pupil side ---------- */
  hash(s) { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return (x >>> 0).toString(36); },
  nextGame() { return this.GAMES[(+LS.get(this.key, 0) || 0) % this.GAMES.length]; },
  async boot(params) {
    this.active = true; document.body.classList.add('student');
    // simple fixed settings for pupils (kept in memory only, never saved on the device)
    Object.assign(O, { timer: 'none', count: 'all', shuffle: true, advance: 'auto', letterCase: 'typed' });
    O.game = Object.assign({}, O.game, { anagram: { picture: 'on', hints: 'on', phrases: 'within' }, spell: { speak: 'on', picture: 'on', blanks: 'help' } });
    if (O.speak === 'off') O.speak = 'en-GB';
    show('hw'); $('#hw-box').replaceChildren(h('p', { class: 'hw-msg' }, 'Loading…'));
    try { this.set = await this.load(params); } catch (e) { this.set = null; }
    if (!this.set || !validItems(this.set).length) {
      $('#hw-box').replaceChildren(h('p', { class: 'hw-msg' }, 'Sorry, this practice link could not be opened. Check the internet connection and scan the QR code again.'));
      return;
    }
    this.key = 'wg.hw.' + this.hash([params.get('hw'), params.get('f'), params.get('s'), params.get('w')].join('~'));
    this.render();
  },
  async load(p) {
    const kind = p.get('hw');
    if (kind === 'w') {
      const s = newSet(norm(p.get('t')) || 'Spelling practice');
      s.items = (p.get('w') || '').split('|').map(norm).filter(Boolean).slice(0, 80).map(w => newItem(w.slice(0, 60)));
      return s;
    }
    if (kind === 'p') {
      const f = p.get('f') || '', id = p.get('s') || '';
      if (!/^[\w.-]+\.json$/.test(f)) return null;
      const r = await fetch(f); if (!r.ok) return null;
      const raw = ((await r.json()).sets || []).find(s => s && s.id === id);
      return raw ? cleanSet(raw) : null;
    }
    return null;
  },
  render() {
    Runner.stop(); show('hw');
    const set = this.set, g = Games.get(this.nextGame()), other = Games.get(this.GAMES.find(x => x !== g.id));
    const items = validItems(set), withPic = items.filter(hasPic).slice(0, 8);
    $('#hw-box').replaceChildren(
      h('div', { class: 'hw-kicker' }, '🏠 Spelling practice'),
      h('h1', { class: 'hw-title' }, set.title),
      withPic.length ? h('div', { class: 'hw-pics' }, withPic.map(it => pic(it))) : '',   // '' not null: replaceChildren would print "null"
      h('p', { class: 'hw-n' }, plural(items.length, 'word')),
      h('div', { class: 'hw-game' }, h('span', { class: 'hw-gi' }, art(g.id, '', g.icon)), h('div', null, h('small', null, 'Today’s game'), h('b', null, g.name))),
      h('button', { class: 'btn primary big hw-go', onclick: () => this.play() }, '▶ Start'),
      h('p', { class: 'hint' }, 'Next time: ' + other.name + '. Turn the sound on to hear the words.'));
  },
  play() { this.extra = false; Runner.start(this.nextGame(), this.set); },
  /** Extra practice of the words they missed: always the spelling test, and it does not change whose turn is next. */
  practise(items) { this.extra = true; Runner.start('spell', Object.assign({}, this.set, { items })); },
  finished(run) { if (!this.extra) LS.set(this.key, (+LS.get(this.key, 0) || 0) + 1); },
  endButtons(run) {
    const missed = run.items.filter(i => !(run.results.get(i.id) || {}).correct), next = Games.get(this.nextGame());
    return [h('div', { class: 'end-btns' },
      h('button', { class: 'btn big primary', onclick: () => this.play() }, '▶ Play again: ' + next.name),
      missed.length ? h('button', { class: 'btn big', onclick: () => this.practise(missed) }, '🔁 Practise the ' + plural(missed.length, 'word') + ' I missed') : null,
      h('button', { class: 'btn big', onclick: () => this.render() }, '🏠 Start screen'))];
  }
};
