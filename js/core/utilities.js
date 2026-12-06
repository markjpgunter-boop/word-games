'use strict';
/* ===================== 1. UTILITIES ===================== */
const $ = (s, r = document) => r.querySelector(s);
const PROPS = new Set(['value', 'checked', 'disabled', 'hidden', 'multiple', 'textContent']);
/** Tiny DOM builder: h('div',{class:'x',onclick:fn},'text',child,...) */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else if (PROPS.has(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false || c === '') continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (a, n) => ((a % n) + n) % n;
const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const norm = w => String(w || '').trim().replace(/\s+/g, ' ');
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
};

/* ----- item helpers ----- */
const hasPic = it => !!(it.image || it.emoji);
/** Picture element for an item: uploaded image, or an emoji drawn as scalable SVG. */
function pic(it, cls) {
  const d = h('div', { class: 'pic ' + (cls || '') });
  if (it.image) d.append(h('img', { src: it.image, alt: '', draggable: 'false' }));
  else if (it.emoji) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 100 100');
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', '50'); t.setAttribute('y', '76'); t.setAttribute('font-size', '72'); t.setAttribute('text-anchor', 'middle');
    t.textContent = it.emoji; s.append(t); d.append(s);
  }
  return d;
}
/** Clue with the answer blanked out, so a sentence clue never gives the word away. */
function clueText(it) {
  const w = norm(it.word); let c = norm(it.clue);
  if (c && w) c = c.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '＿＿＿');
  return c;
}
const hasVisual = it => hasPic(it) || !!clueText(it);
/** The clue is an example sentence that contains the word ("He has short hair."): on its own the gap sentence
    "He has ＿＿＿." cannot be answered, so it is only used together with the picture. */
const gapClue = it => { const w = norm(it.word).toLowerCase(), c = norm(it.clue).toLowerCase(); return !!(w && c && c.includes(w)); };
