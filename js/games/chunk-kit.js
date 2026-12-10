'use strict';
/* ===================== 12b6. GRAPESEED CHUNK GAMES (Units 4 and 8) =====================
   From the build brief of 2 Dec 2026 (GrapeSEED Plus project: games/chunk-screen-games.md).
   Mark is the judge: the iPad never listens. Each game waits for his tap: a big "✓ Said it!"
   (bottom right), "↺ Try again" and "⏭" skip (bottom left). Rituals: 🤲 hand-over button
   ("Here you are!" – "Thank you!"), "It's our turn!" on team turns, "Again, please!" (U4) /
   "May we play again?" (U8) at the end.
   Voices: ElevenLabs MP3s in voices/, named in CK_VOICE_FILES. A line without a file (or a file
   that can't play) uses the iPad voice with a pitch for each character, so games work now.
   Pictures: emoji/CSS stand-ins until Mark's Gemini PNGs arrive. To use a picture, put the PNG
   in pics/ and add its key to CK_ART, e.g. CK_ART['u4-horse'] = 'pics/u4-horse.png'. */
const CK_VOICE_FILES = {
  // Pull the carrot (Unit 4)
  'farmer|I want to eat my carrot for dinner. I think I will pull it up.': 'u4-farmer-pull-it-up',
  'narrator|But the carrot did not come up.': 'u4-narrator-did-not-come-up',
  'farmer|Pull! Pull! Pull!': 'u4-farmer-pull',
  'narrator|POP!': 'u4-pop',
  'farmer|Thank you, my friends!': 'u4-farmer-thank-you',
  'farmer|Now we can all eat dinner!': 'u4-farmer-dinner',
  'model|Please help me pull up my carrot!': 'u4-model-help-me',
  'model|Please help us pull up my carrot!': 'u4-model-help-us',
  'horse|Neigh!': 'u4-horse-neigh', 'cow|Moo!': 'u4-cow-moo', 'dog|Woof woof!': 'u4-dog-woof',
  'cat|Meow!': 'u4-cat-meow', 'rabbit|Squeak!': 'u4-rabbit-squeak', 'mouse|Squeak squeak!': 'u4-mouse-squeak'
};
/* More recorded lines (ElevenLabs, 8 Dec 2026): voices/lines.json maps 'who|text' -> file name in voices/ */
const CK_VOICE_IDX = {};
fetch('voices/lines.json?v=' + (typeof BUILD !== 'undefined' ? BUILD : Date.now()), { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).then(m => Object.assign(CK_VOICE_IDX, m || {})).catch(() => {});
const CK_ART = {};   // key -> picture URL (Gemini PNGs, when they arrive)
/** A picture if Mark has made one, else the emoji stand-in. */
const ckArt = (key, emoji) => CK_ART[key] ? h('img', { src: CK_ART[key], alt: '' }) : h('span', { class: 'ck-emo' }, emoji);
const ChunkVoice = (() => {
  const cache = {}, missing = new Set();
  let src = null, n = 0;
  // iPad voice stand-ins: [pitch, rate] for each character
  const PV = { farmer: [0.75, 0.9], narrator: [1, 0.88], model: [1.15, 0.85], horse: [0.6, 1], cow: [0.5, 0.8], dog: [1.2, 1.1], cat: [1.7, 1], rabbit: [2, 1.1], mouse: [2, 1.2],
    pirate: [0.5, 0.9], frost: [0.35, 0.9], ekgirl: [1.3, 0.88], ekboy: [1.05, 0.88], ekwoman: [1.1, 0.88], ekman: [0.7, 0.88], ekq: [1, 0.85], simon: [1.15, 0.9], gary: [1.25, 1], gracie: [1.6, 1], gorilla: [0.9, 1.05], gorillas: [1.1, 1.1] };
  function load(f) {
    const a = Sfx.ac;
    if (!a || missing.has(f)) return Promise.reject(new Error('no clip'));
    if (!cache[f]) cache[f] = fetch('voices/' + f + '.mp3').then(r => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); })
      .then(buf => new Promise((res, rej) => a.decodeAudioData(buf, res, rej)))
      .catch(e => { delete cache[f]; missing.add(f); throw e; });
    return cache[f];
  }
  function stop() { n++; if (src) { try { src.stop(); } catch (e) { /* ignore */ } src = null; } Speech.stop(); }
  /** Say a line as a character. Resolves when it has finished (or after a safe time, so a game never gets stuck).
      Tries, in order: the CK_VOICE_FILES name, the voices/lines.json name, a word-set recording of the same text,
      then the iPad voice. (8 Dec 2026: a missing CK_VOICE_FILES file used to skip straight to the iPad voice.) */
  function say(who, text) {
    stop();
    const my = n, key = who + '|' + text, est = 900 + text.length * 75;
    const files = [...new Set([CK_VOICE_FILES[key], CK_VOICE_IDX[key]].filter(Boolean))];
    return new Promise(res => {
      let done = false;
      const fin = () => { if (!done) { done = true; clearTimeout(guard); res(); } };
      const guard = setTimeout(fin, est + 3000);
      const tts = () => {
        if (my !== n) return fin();
        if (!Speech.ok) return void setTimeout(fin, est * 0.6);
        try {
          const lang = O.speak === 'off' ? 'en-GB' : O.speak, pv = PV[who] || [1, 0.9];
          const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.pitch = pv[0]; u.rate = pv[1];
          const v = Speech.voice(lang); if (v) u.voice = v;
          u.onend = fin; u.onerror = fin;
          Speech.speak(u);
        } catch (e) { fin(); }
      };
      const play = buf => {
        if (my !== n) return fin();
        const a = Sfx.ac; if (a.state === 'suspended') a.resume();
        const s = a.createBufferSource(), g = a.createGain(); g.gain.value = 1.4;
        s.buffer = buf; s.connect(g); g.connect(Sfx.out || a.destination); s.onended = fin; s.start(); src = s;
      };
      const wa = typeof WordAudio !== 'undefined' && WordAudio.has(text);   // a word-set recording of the same text
      const next = i => {
        if (my !== n) return fin();
        if (i < files.length) return load(files[i]).then(play, () => next(i + 1));
        if (wa) return WordAudio.get(text).then(play, tts);
        tts();
      };
      if ((files.length || wa) && O.sound && Sfx.ac) next(0); else tts();
    });
  }
  /** Load a game's clips at the start, so they play straight away later. */
  function preload(prefix) { if (!Sfx.ac || !O.sound) return; const ps = [].concat(prefix); [...new Set([...Object.values(CK_VOICE_FILES), ...Object.values(CK_VOICE_IDX)])].filter(f => ps.some(p => f.startsWith(p))).forEach(f => load(f).catch(() => {})); }
  /** Load the clips for these lines: [[who, text], …]. */
  function preloadLines(list) { if (!Sfx.ac || !O.sound) return; list.forEach(([who, text]) => { const f = CK_VOICE_FILES[who + '|' + text] || CK_VOICE_IDX[who + '|' + text]; if (f) load(f).catch(() => {}); }); }
  return { say, stop, preload, preloadLines };
})();
/** Mark's buttons: ↺ Try again and ⏭ skip at the bottom left, the big ✓ at the bottom right, anything else in the middle.
    All act on a real tap (click), so the iPad allows speech. */
function ckCtl(K, o) {
  if (K.ctl) K.ctl.remove();
  let used = false;
  const once = fn => b => { if (used) return; used = true; if (K.ctl === bar) { bar.remove(); K.ctl = null; } fn(b); };
  const bar = K.ctl = h('div', { class: 'ck-ctl' },
    h('div', { class: 'ck-l' },
      o.again && gsBtn('↺ Try again', 'ck-again', b => { K.shake(b); o.again(b); }),
      o.skip && gsBtn('⏭', 'ck-skip', once(o.skip))),
    h('div', { class: 'ck-m' }, ...(o.mid || []).filter(Boolean)),
    h('div', { class: 'ck-r' }, o.ok && gsBtn(o.okLabel || '✓ Said it!', 'ck-ok', once(o.ok))));
  K.scene.append(K.ctl);
  return K.ctl;
}
/** The 🤲 hand-over ritual button (top right): "Here you are!" – "Thank you!" */
function ckHandOver(K) {
  let bub = null, t = 0;
  const b = gsBtn('🤲', 'ck-hand', () => {
    if (bub) bub.remove(); clearTimeout(t);
    bub = h('div', { class: 'sc-bubble ck-hand-b' }, h('div', null, '“Here you are!”'), h('div', null, '“Thank you!”'));
    K.scene.append(bub); t = setTimeout(() => { if (bub) bub.remove(); bub = null; }, 4000);
  });
  b.title = 'Handing the iPad over'; b.setAttribute('aria-label', 'Handing the iPad over');
  K.scene.append(b);
}
const ckSleep = ms => new Promise(r => setTimeout(r, ms));
