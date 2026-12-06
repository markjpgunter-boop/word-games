'use strict';
/* ===================== 4. STORAGE (IndexedDB) ===================== */
/* One object store "sets", keyed by id. Images are stored inside each item as
   compressed JPEG data URLs, so a set is one self-contained record.
   If IndexedDB is unavailable the app still runs from memory (with a warning). */
const DB = {
  db: null, mem: null,
  open() {
    return new Promise(res => {
      let done = false;
      const fail = () => { if (done) return; done = true; this.mem = new Map(); res(false); };
      try {
        const rq = indexedDB.open('word-games', 1);
        rq.onupgradeneeded = () => rq.result.createObjectStore('sets', { keyPath: 'id' });
        rq.onsuccess = () => { if (done) { return; } done = true; this.db = rq.result; res(true); };
        rq.onerror = fail; rq.onblocked = fail;
      } catch (e) { fail(); }
      setTimeout(fail, 5000);
    });
  },
  tx(mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction('sets', mode), rq = fn(t.objectStore('sets'));
      t.oncomplete = () => res(rq && rq.result);
      t.onerror = t.onabort = () => rej(t.error || new Error('Storage error'));
    });
  },
  all() { return this.mem ? Promise.resolve([...this.mem.values()]) : this.tx('readonly', s => s.getAll()); },
  put(set) { if (this.mem) { this.mem.set(set.id, set); return Promise.resolve(); } return this.tx('readwrite', s => s.put(set)); },
  del(id) { if (this.mem) { this.mem.delete(id); return Promise.resolve(); } return this.tx('readwrite', s => s.delete(id)); }
};
const APP = { sets: [] };
const newSet = title => ({ id: uid(), title: title || 'New set', created: Date.now(), updated: Date.now(), items: [] });
const newItem = (word, extra) => Object.assign({ id: uid(), word: word || '', clue: '', emoji: '', image: '' }, extra || {});
const validItems = set => set.items.filter(i => norm(i.word));
async function storeSet(s) {
  if (!APP.sets.includes(s)) APP.sets.push(s);
  try { await DB.put(s); } catch (e) { toast('Could not save. The storage on this device may be full.'); }
}
async function saveSet(s) { s.updated = Date.now(); await storeSet(s); }
async function deleteSet(s) {
  APP.sets = APP.sets.filter(x => x !== s);
  try { await DB.del(s.id); } catch (e) { /* ignore */ }
}
function uniqueTitle(t) {
  const has = x => APP.sets.some(s => s.title.trim().toLowerCase() === x.toLowerCase());
  if (!has(t)) return t;
  let n = 2; while (has(t + ' (' + n + ')')) n++;
  return t + ' (' + n + ')';
}
/** Validate anything that comes from an imported file. */
function cleanSet(r) {
  if (!r || typeof r !== 'object' || !Array.isArray(r.items)) return null;
  const str = (v, n) => String(v == null ? '' : v).slice(0, n);
  return {
    id: typeof r.id === 'string' && r.id ? r.id.slice(0, 40) : uid(),
    title: norm(str(r.title, 120)) || 'Untitled set',
    created: +r.created || Date.now(), updated: +r.updated || Date.now(),
    items: r.items.filter(i => i && typeof i === 'object').slice(0, 500).map(i => ({
      id: typeof i.id === 'string' && i.id ? i.id.slice(0, 40) : uid(),
      word: str(i.word, 200), clue: str(i.clue, 400), emoji: str(i.emoji, 16), group: norm(str(i.group, 40)),
      image: typeof i.image === 'string' && (/^data:image\/(jpeg|png|gif|webp);base64,/.test(i.image) || /^pics\/[\w\/-]+\.(jpe?g|png|gif|webp)$/.test(i.image)) ? i.image : ''
    }))
  };
}
const SAMPLE = [['dog', '🐶', 'It says woof.'], ['cat', '🐱', 'It says meow.'], ['pig', '🐷', 'It is pink and says oink.'], ['cow', '🐮', 'It gives us milk.'],
  ['lion', '🦁', 'It is the king of the jungle.'], ['monkey', '🐵', 'It loves bananas.'], ['rabbit', '🐰', 'It has long ears.'], ['elephant', '🐘', 'It is very big and grey.']];
