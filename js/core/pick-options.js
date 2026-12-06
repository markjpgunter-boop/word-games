'use strict';
/* ===================== 12. GAMES ===================== */
/** Correct word + distractors taken from other words in the set (no duplicates). */
function pickOptions(item, pool, n, word) {
  const right = word(item), seen = new Set([right.toLowerCase()]), ds = [];
  for (const p of shuffle(pool.slice())) {
    if (ds.length >= n - 1) break;
    const w = word(p), k = w.toLowerCase();
    if (!seen.has(k)) { seen.add(k); ds.push(w); }
  }
  return shuffle([right, ...ds]);
}
