'use strict';
/* ===================== 12b5. GRAPESEED GRAMMAR GAMES =====================
   Grammar games for GrapeSEED word sets (titles "U3 · …", "U7 · …").
   A game with gsFrom: n shows for a GrapeSEED set from Unit n onwards (for Today's lesson:
   the highest unit ticked), so each unit's game stays available in later units.
   Silly Robot (Unit 3): "This is a …" / "Is this a …?" → "Yes, it is!" / "No, it isn't!"
   Birthday table (Unit 7): "May I have …, please?" → "Yes, you may have …" */
function gsUnitOf(s) { const m = /^U(\d+) · /.exec((s && s.title) || ''); return m ? +m[1] : 0; }
function gsUnit(set) {
  if (!set) return 0;
  if (set.temp) { try { return Math.max(0, ...Lesson.order().map(gsUnitOf)); } catch (e) { return 0; } }
  return gsUnitOf(set);
}
/** Is this game shown for this set? (onlyFor = one book unit; gsFrom = GrapeSEED Unit n and later) */
const gameForSet = (g, set) => (!g.onlyFor || g.onlyFor.test((set && set.title) || '')) && (!g.gsFrom || gsUnit(set) >= g.gsFrom);
/** All GrapeSEED items (with pictures) from Unit 1 up to unit u, one per word. */
function gsItemsUpTo(u) {
  const out = [], seen = new Set();
  (APP.sets || []).forEach(s => { const n = gsUnitOf(s); if (!n || n > u) return; validItems(s).forEach(it => { const k = gWords(it); if (hasPic(it) && !seen.has(k)) { seen.add(k); out.push(it); } }); });
  return out;
}
/* Words that are not "things" for "This is a …" (colours, numbers, weather, times, actions). */
const GS_NOT_THING = new Set(['red', 'blue', 'yellow', 'green', 'pink', 'purple', 'brown', 'orange', 'white', 'black', 'gray', 'grey',
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'sunny', 'cloudy', 'rainy', 'snowy', 'windy', 'hot', 'warm', 'cool', 'cold', 'wet', 'dry', 'sick', 'well', 'big', 'small', 'happy', 'sad',
  'morning', 'noon', 'evening', 'night', 'weather', 'weekend',
  'shiver', 'blow', 'sneeze', 'cough', 'bend', 'bounce', 'throw', 'climb', 'wave', 'jump', 'paint', 'swim', 'run', 'walk', 'hop', 'fly', 'dance', 'cry', 'yawn', 'kick', 'hit', 'fix', 'talk', 'smell', 'spill', 'pinch', 'scratch', 'hiccup', 'fight', 'hurt', 'reach', 'spin', 'shake', 'laugh',
  'left', 'right', 'inside', 'outside', 'up', 'down', 'yes', 'no', 'hello', 'goodbye', 'please', 'thank you']);
const GS_VERB_START = /^(clap|stomp|touch|pat|rub|stand|sit|turn|spin|swim|walk|eat|get|sing|play|read|go|mark|give|put|shake|make|take|ride|wear|look|have|jump|run)\b/;
const GS_UNCOUNT = new Set(['hair', 'trash', 'breakfast', 'lunch', 'dinner', 'water', 'sand', 'snow', 'rain', 'paper', 'play dough', 'milk', 'juice', 'ice cream', 'popcorn', 'rice', 'soup', 'bread', 'cheese', 'jam', 'butter', 'candy', 'meat', 'spaghetti', 'salad', 'noodles']);
const GS_THE = new Set(['moon', 'sun', 'sky', 'ground']);
const GS_COUNT = new Set(['lamb', 'cake', 'chicken', 'turkey']);   // countable things here (a lamb is an animal)
/** 'c' = a/an thing, 'u' = no article ("This is milk"), 't' = the ("This is the moon"); null = not usable. */
function gsKind(it) {
  const w = gWords(it);
  if (!w || /[.?!,]/.test(w) || w.split(' ').length > 3 || GS_NOT_THING.has(w) || GS_VERB_START.test(w)) return null;
  if (GS_THE.has(w)) return 't';
  if (GS_UNCOUNT.has(w)) return 'u';
  if (GS_COUNT.has(w)) return 'c';
  const k = gKind(it);
  if (k === 'p' || (k === 'c' && gEndS(w))) return null;   // plurals ("balloons") need "These are …"
  return k === 'u' ? 'u' : 'c';
}
/** "a pencil", "an eraser", "milk", "the moon" */
function gsThing(it) {
  const w = gWords(it), k = gsKind(it);
  return k === 't' ? 'the ' + w : k === 'u' ? w : gAn(w) + ' ' + w;
}
const gsCap = t => t.charAt(0).toUpperCase() + t.slice(1);
/** The robot voice: the iPad voice, higher and a little faster, with a beep-boop.
    iPad Safari only speaks when speak() is called straight inside a tap (a click, not
    pointerdown, and not after a delay), so this must be called directly from a click handler. */
function robotSay(c, text, mouthEl) {
  Sfx.play('robot');
  if (mouthEl) { mouthEl.classList.add('talk'); clearTimeout(mouthEl._t); mouthEl._t = setTimeout(() => mouthEl.classList.remove('talk'), 600 + text.length * 75); }
  if (!Speech.ok) return;
  try {
    const lang = O.speak === 'off' ? 'en-GB' : O.speak;
    const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = 0.95; u.pitch = 1.6; u.volume = 1;
    const v = Speech.voice(lang); if (v) u.voice = v;
    if (mouthEl) u.onend = () => { clearTimeout(mouthEl._t); mouthEl.classList.remove('talk'); };
    Speech.speak(u);
  } catch (e) { /* ignore */ }
}
/** A scene button that acts on a real tap (click), so the iPad allows speech. */
const gsBtn = (label, cls, fn) => { const b = h('button', { class: 'sc-btn ' + (cls || ''), onclick: e => { e.preventDefault(); fn(b); } }, label); return b; };
