'use strict';
/* ===================== 5. MODAL, TOAST, FILES ===================== */
function show(name) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 'scr-' + name)); }
/** Promise-based dialog. Resolves with the tapped button's value (null if dismissed). */
function modal({ title, body, buttons, wide }) {
  return new Promise(res => {
    const close = v => { back.remove(); res(v); };
    const back = h('div', { class: 'modal-back', onpointerdown: e => { if (e.target === back) close(null); } },
      h('div', { class: 'modal' + (wide ? ' wide' : '') },
        title && h('h2', null, title),
        h('div', null, typeof body === 'string' ? h('p', null, body) : body),
        h('div', { class: 'modal-btns' }, (buttons || [{ label: 'OK', value: true, kind: 'primary' }]).map(b =>
          h('button', { class: 'btn ' + (b.kind || ''), onclick: () => close(b.value) }, b.label)))));
    $('#modal-root').append(back);
  });
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }
async function askText(title, value, okLabel) {
  const inp = h('input', { class: 'inp', type: 'text', value: value || '', autocomplete: 'off' });
  const r = await modal({ title, body: inp, buttons: [{ label: 'Cancel', value: null }, { label: okLabel || 'Save', value: 1, kind: 'primary' }] });
  return r ? norm(inp.value) : null;
}
function pickFiles(input, multiple) {
  return new Promise(res => { input.value = ''; input.multiple = !!multiple; input.onchange = () => res([...input.files]); input.click(); });
}
/** Resize to max 800px on the longest side and compress to JPEG (white background). */
function fileToDataURL(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      try {
        const w = im.naturalWidth || 800, hh = im.naturalHeight || 800, m = Math.max(w, hh), s = m > 800 ? 800 / m : 1;
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(hh * s));
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8));
      } catch (e) { URL.revokeObjectURL(url); rej(e); }
    };
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('not an image')); };
    im.src = url;
  });
}
const isImageFile = f => /^image\//.test(f.type) || /\.(jpe?g|png|gif|webp|heic|bmp|svg)$/i.test(f.name);
function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = h('a', { href: url, download: name, class: 'vh' });
  document.body.append(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
}
/** Export one or more sets as a single .json file with the images embedded. */
async function exportSets(sets, name) {
  if (!sets.length) return toast('There is nothing to export yet.');
  const text = JSON.stringify({ app: 'word-games', version: 1, exported: new Date().toISOString(), sets });
  const full = (norm(name).replace(/[^\p{L}\p{N}\- _]+/gu, '').replace(/\s+/g, '-').slice(0, 60) || 'word-sets') + '.wordgames.json';
  let file = null; try { file = new File([text], full, { type: 'application/json' }); } catch (e) { /* old browser */ }
  let canShare = false; try { canShare = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { /* no share */ }
  if (canShare) {
    const r = await modal({
      title: 'Export', body: '“Share” opens the share sheet, so you can AirDrop the file straight to another device. “Download” saves it on this device.',
      buttons: [{ label: 'Cancel', value: null }, { label: '⬇ Download', value: 'dl' }, { label: 'Share / AirDrop', value: 'share', kind: 'primary' }]
    });
    if (!r) return;
    if (r === 'share') {
      try { await navigator.share({ files: [file], title: full }); } catch (e) { if (!e || e.name !== 'AbortError') download(full, text); }
      return;
    }
  }
  download(full, text); toast('Saved ' + full);
}
/** Import one or more files. Never overwrites silently: asks Replace / Keep both / Skip,
    with "… all" choices when several sets are already on this device. */
async function importFile(file) { return importFiles([file]); }
async function importFiles(files) {
  const sets = [], bad = [];
  for (const file of files) {
    let data;
    try { data = JSON.parse(await new Response(file).text()); } catch (e) { bad.push(file.name); continue; }
    const raw = Array.isArray(data) ? data : (data && Array.isArray(data.sets)) ? data.sets : [data];
    const got = raw.map(cleanSet).filter(Boolean);
    if (!got.length) bad.push(file.name);
    got.forEach(s => { if (!sets.some(x => x.id === s.id)) sets.push(s); });   // the same set in two files: import it once
  }
  if (!sets.length) return toast(bad.length ? 'That file is not a Word Games export.' : 'No word sets were found in that file.');
  const existing = s => APP.sets.find(x => x.id === s.id) || APP.sets.find(x => x.title.trim().toLowerCase() === s.title.toLowerCase());
  let n = 0, all = null, dupsLeft = sets.filter(existing).length;
  for (const s of sets) {
    const ex = existing(s);
    if (ex) {
      let r = all;
      if (!r) {
        const many = dupsLeft > 1;
        r = await modal({
          title: '“' + s.title + '” is already here',
          body: 'This device already has a set with this name (' + plural(validItems(ex).length, 'word') + '). The imported one has ' + plural(validItems(s).length, 'word') + '. What would you like to do?' +
            (many ? ' (' + dupsLeft + ' sets in this import are already here.)' : ''),
          buttons: [{ label: 'Skip', value: 'skip' }, { label: 'Keep both', value: 'both' }, { label: 'Replace', value: 'replace', kind: 'danger' }]
            .concat(many ? [{ label: 'Skip all ' + dupsLeft, value: 'skip*' }, { label: 'Replace all ' + dupsLeft, value: 'replace*', kind: 'primary' }] : [])
        });
        if (r && r.slice(-1) === '*') { r = r.slice(0, -1); all = r; }
      }
      dupsLeft--;
      if (r === 'replace') { s.id = ex.id; APP.sets[APP.sets.indexOf(ex)] = s; await storeSet(s); n++; }
      else if (r === 'both') { s.id = uid(); s.title = uniqueTitle(s.title); await storeSet(s); n++; }
    } else { await storeSet(s); n++; }
  }
  Library.render();
  toast((n ? plural(n, 'set') + ' imported' : 'Nothing was imported') + (bad.length ? ' · ' + plural(bad.length, 'file') + ' could not be read' : ''));
}
