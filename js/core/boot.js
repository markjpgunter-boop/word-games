'use strict';
/* ===================== 13. BOOT ===================== */
/* CLASS SETS ON THE WEBSITE. Word files uploaded to the website next to index.html are
   listed in packs.json: {"packs":[{"file":"grapeseed.json","name":"GrapeSEED","version":"2026-11-18"}]}.
   Every device that opens the site loads a pack the first time, and again whenever its
   version changes. Sets with the same id are replaced; the teacher's own sets are never touched.
   Nothing happens when the page is opened as a file or offline. */
const ClassSets = {
  async sync() {
    if (!/^https?:$/.test(location.protocol)) return;
    let list;
    try { const r = await fetch('packs.json', { cache: 'no-store' }); if (!r.ok) return; list = (await r.json()).packs || []; } catch (e) { return; }
    const done = [];
    for (const p of list) {
      if (!p || !p.file || LS.get('wg.pack.' + p.file) === String(p.version)) continue;
      try {
        const r = await fetch(p.file, { cache: 'no-store' }); if (!r.ok) continue;
        const data = await r.json(), sets = (Array.isArray(data.sets) ? data.sets : []).map(cleanSet).filter(Boolean);
        for (const s of sets) {
          const i = APP.sets.findIndex(x => x.id === s.id);
          if (i >= 0) APP.sets[i] = s;
          await storeSet(s);
        }
        { const pm = LS.get('wg.packOf', {}); sets.forEach(s => { pm[s.id] = p.file; }); LS.set('wg.packOf', pm); }
        LS.set('wg.pack.' + p.file, String(p.version)); done.push((p.name || p.file) + ' (' + plural(sets.length, 'set') + ')');
      } catch (e) { /* try again next time */ }
    }
    if (done.length) { Library.render(); toast('Class sets loaded: ' + done.join(', ')); }
  }
};

// show the games everywhere (top bar, end screen) in the same easy-to-hard order as the menu
(function orderGames() {
  const ids = HUB_GROUPS.flatMap(g => g[2]), at = id => { const i = ids.indexOf(id); return i < 0 ? 999 : i; };
  Games.list.sort((a, b) => at(a.id) - at(b.id));
})();
(function wire() {
  // library
  $('#btn-new').onclick = async () => { const f = Library.folder, pre = f ? (/^Unit (\d+)$/.exec(f) ? 'U' + /^Unit (\d+)$/.exec(f)[1] : f) + FOLDER_SEP : ''; const s = newSet(pre + 'New set'); await saveSet(s); Editor.open(s, 'library'); const t = $('#ed-title'); t.focus(); t.select(); };
  $('#btn-import').onclick = async () => { const fs = await pickFiles($('#file-import'), true); if (fs.length) importFiles(fs); };
  $('#btn-export-all').onclick = () => exportSets(APP.sets, 'all-word-sets');
  $('#lib-search').oninput = () => Library.render();
  $('#theme-sel').onchange = e => { O.theme = e.target.value; saveOpts(); applyTheme(); themeArt(); };
  // editor
  $('#ed-back').onclick = () => Editor.leave();
  $('#ed-play').onclick = () => Editor.leave('hub');
  $('#ed-title').oninput = e => { Editor.set.title = e.target.value; Editor.touch(); };
  $('#ed-add').onclick = () => { Editor.set.items.push(newItem()); Editor.touch(); Editor.render(); const w = document.querySelectorAll('.ed-word'); const last = w[w.length - 1]; if (last) { last.focus(); last.scrollIntoView({ block: 'center' }); } };
  $('#ed-paste').onclick = () => Editor.pasteList();
  $('#ed-pics').onclick = async () => { const fs = await pickFiles($('#file-image'), true); if (fs.length) Editor.addPictures(fs); };
  const sc = $('#ed-scroll');
  sc.addEventListener('dragover', e => { e.preventDefault(); sc.classList.add('drop'); });
  sc.addEventListener('dragleave', e => { if (e.target === sc) sc.classList.remove('drop'); });
  sc.addEventListener('drop', e => { e.preventDefault(); sc.classList.remove('drop'); Editor.addPictures([...(e.dataTransfer ? e.dataTransfer.files : [])]); });
  // stop the browser opening a file that is dropped outside a drop zone
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => e.preventDefault());
  // hub
  $('#hub-back').onclick = () => Hub.set && Hub.set.temp ? Lesson.show() : Library.show();
  $('#hub-settings').onclick = () => Hub.openSettings();
  $('#hub-hw').onclick = () => Hub.set && HW.open(Hub.set);
  $('#hub-edit').onclick = () => Hub.set.temp ? Lesson.save(Hub.set) : Editor.open(Hub.set, 'hub');
  $('#btn-eiken').onclick = e => { e.preventDefault(); EikenSection.show(); };
  // today's lesson
  $('#btn-lesson').onclick = () => Lesson.show();
  // picture icons on the main buttons
  artLabel($('#btn-lesson'), 'lesson', "Today's lesson"); artLabel($('#btn-import'), 'import', 'Import');
  artLabel($('#btn-export-all'), 'export', 'Export all'); artLabel($('#hub-settings'), 'settings', 'Settings');
  artLabel($('#scr-lesson h1'), 'lesson', "Today's lesson");
  artLabel($('#btn-new'), 'new', 'New set'); artLabel($('#btn-eiken'), 'gameshow', 'Eiken'); artLabel($('#ed-add'), 'new', 'Add a word'); artLabel($('#ls-save'), 'save', 'Save as set');
  artLabel($('#ed-paste'), 'lesson', 'Paste word list'); artLabel($('#ed-pics'), 'folder', 'Add pictures');
  $('#g-full').replaceChildren(art('full', 'gb-i', '⛶'));
  $('#theme-sel').before(h('span', { id: 'theme-pic' })); themeArt();
  { const t = [...document.querySelectorAll('h1')].find(e => e.textContent.includes('Word Games')); if (t) { t.replaceChildren(art('balloon', 'bi logo'), 'Word Games'); } }
  $('#ls-back').onclick = () => Library.show();
  $('#ls-clear').onclick = () => { Lesson.picked.clear(); Lesson.keep(); Lesson.render(); };
  $('#ls-search').oninput = () => Lesson.render();
  $('#ls-play').onclick = () => Lesson.play();
  $('#ls-save').onclick = () => Lesson.save();
  // game bar
  $('#g-exit').onclick = () => { if (HW.active) return HW.render(); const s = Runner.set || Hub.set; Runner.stop(); if (s) Hub.show(s); else Library.show(); };
  $('#g-sound').onclick = e => { O.sound = !O.sound; saveOpts(); e.currentTarget.replaceChildren(art(O.sound ? 'sound' : 'mute', 'gb-i')); };
  const de = document.documentElement, fsOn = () => document.fullscreenElement || document.webkitFullscreenElement;
  if ((de.requestFullscreen || de.webkitRequestFullscreen) && !navigator.standalone) {
    $('#g-full').onclick = () => {
      try { if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else (de.requestFullscreen || de.webkitRequestFullscreen).call(de); } catch (e) { /* ignore */ }
    };
  } else $('#g-full').hidden = true;
  // iPad: unlock audio on first touch; no pinch-zoom, double-tap zoom or page bounce during games
  ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, () => Sfx.unlock(), { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Sfx.ac && Sfx.ac.state !== 'running') Sfx.ac.resume().catch(() => {}); });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if ($('#scr-game').classList.contains('active')) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', e => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault(); });
  if (Speech.ok) { try { speechSynthesis.getVoices(); } catch (e) { /* ignore */ } }
  // Home Screen icon, drawn at run time so the file stays self-contained
  try {
    const cv = document.createElement('canvas'); cv.width = cv.height = 180; const x = cv.getContext('2d');
    x.fillStyle = '#2563eb'; x.fillRect(0, 0, 180, 180); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(90, 82, 58, 0, 7); x.fill();
    x.fillStyle = '#1b2a4e'; x.font = 'bold 60px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Aa', 90, 86);
    const l = document.createElement('link'); l.rel = 'apple-touch-icon'; l.href = cv.toDataURL('image/png'); document.head.append(l);
  } catch (e) { /* ignore */ }
})();

(async function boot() {
  applyTheme();
  { const q = new URLSearchParams(location.search); if (q.get('hw')) { HW.boot(q); return; } }
  await DB.open();
  try { APP.sets = (await DB.all()).map(cleanSet).filter(Boolean); } catch (e) { APP.sets = []; }
  if (!APP.sets.length && !LS.get('wg.seeded', false)) {
    const s = newSet('Animals (sample)');
    s.items = SAMPLE.map(([word, emoji, clue]) => (GAME_ART['a-' + word] ? newItem(word, { clue, image: GAME_ART['a-' + word] }) : newItem(word, { emoji, clue })));
    await saveSet(s); LS.set('wg.seeded', true);
  }
  // give the old emoji sample set the new pictures
  for (const s of APP.sets) if (s.title === 'Animals (sample)' && s.items.some(it => !it.image && GAME_ART['a-' + it.word])) {
    s.items.forEach(it => { if (!it.image && GAME_ART['a-' + it.word]) { it.image = GAME_ART['a-' + it.word]; it.emoji = ''; } }); try { await saveSet(s); } catch (e) { /* ignore */ }
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
  Library.show();
  if (location.hash === '#eiken') { EikenSection.show(); history.replaceState(null, '', location.pathname + location.search); }   // back from the Eiken Quiz page
  ClassSets.sync();
})();

function themeArt() { const p = $('#theme-pic'); if (!p) return; if (O.theme === 'christmas' && typeof TH_SNOW !== 'undefined') p.replaceChildren(h('img', { class: 'gi theme-i', src: TH_SNOW.present, alt: '', draggable: 'false' })); else p.replaceChildren(art(O.theme || 'classroom', 'theme-i')); }

/* ===================== LONG LABELS (sentences) =====================
   Card labels and balloons were made for single words. When a set has sentences (a grammar
   set), the text could be cut off. Any label of 3+ words may wrap onto 2 lines, and every
   label shrinks its text until it fits. Runs whenever labels are added and when the screen
   size changes, so no game needs to call it. */
const FitLabels = {
  SEL: '.wc-lab',
  fit(el) {
    if (!el.isConnected) return;
    const txt = (el.textContent || '').trim();
    el.classList.toggle('long', txt.split(/\s+/).length >= 3);
    el.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(el).fontSize), n = 0;
    const r = document.createRange(); r.selectNodeContents(el);
    const over = () => { const t = r.getBoundingClientRect(), b = el.getBoundingClientRect(); return t.width > b.width + 1 || t.height > b.height + 1; };
    while (over() && fs > 9 && n++ < 40) {
      fs *= 0.92; el.style.fontSize = fs + 'px';
    }
  },
  all() { document.querySelectorAll(this.SEL).forEach(e => this.fit(e)); },
  init() {
    let queued = null;
    const later = () => { if (queued) return; queued = requestAnimationFrame(() => { queued = null; this.all(); }); };
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches(this.SEL) || n.querySelector(this.SEL))) return later(); })
      .observe(document.body, { childList: true, subtree: true });
    addEventListener('resize', () => setTimeout(() => this.all(), 60));
  }
};
FitLabels.init();

/* ===================== UPDATE CHECK =====================
   A Home Screen shortcut on the iPad has no refresh button. When the site is opened (or you
   come back to it), it asks version.json for the newest build. If it is newer than this page,
   a bar offers "Update now", which loads the new version.
   WHEN PUBLISHING A CHANGE: run python3 tools/bump_build.py (see CODEMAP.md). */
/* BUILD is set in index.html (one line, before the scripts). tools/bump_build.py changes it,
   every ?v= in index.html and version.json together. */
const Updater = {
  shown: false,
  check() {
    if (Updater.shown) return;
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(v => { if (v && v.build && v.build !== BUILD) Updater.bar(v.build); })
      .catch(() => { /* offline: ignore */ });
  },
  bar(build) {
    Updater.shown = true;
    const bar = h('div', { class: 'upd-bar', role: 'status' },
      h('span', null, 'A new version of Word Games is ready.'),
      h('button', { class: 'upd-go', onclick: () => location.replace(location.pathname + '?v=' + encodeURIComponent(build)) }, 'Update now'),
      h('button', { class: 'upd-x', 'aria-label': 'Later', onclick: () => bar.remove() }, '✕'));
    document.body.append(bar);
  }
};
setTimeout(Updater.check, 2500);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') Updater.check(); });

/* ===================== PRELOAD PICTURES =====================
   The menu and game pictures (GAME_ART, the treasure maps, scenes…) are files in pics/.
   They used to be built into index.html, so everything was there as soon as the page opened.
   To keep it that way, every one of them is loaded quietly a moment after start-up. After that
   they show instantly for the rest of the lesson, even if the wifi drops. */
const PreloadPics = {
  run() {
    const seen = new Set(), list = [];
    const walk = v => {
      if (typeof v === 'string') { if (/^pics\//.test(v) && !seen.has(v)) { seen.add(v); list.push(v); } }
      else if (v && typeof v === 'object') Object.values(v).forEach(walk);
    };
    const tables = () => [
      typeof GAME_ART !== 'undefined' && GAME_ART, typeof TH_ART !== 'undefined' && TH_ART,
      typeof TH_SNOW !== 'undefined' && TH_SNOW, typeof PET_ART !== 'undefined' && PET_ART,
      typeof SCENES !== 'undefined' && SCENES, typeof SR_THEMES !== 'undefined' && SR_THEMES,
      typeof COLOUR_SCENES !== 'undefined' && COLOUR_SCENES,
      typeof MAGIC_PIC !== 'undefined' && MAGIC_PIC, typeof HC_ART !== 'undefined' && HC_ART,
      typeof PICKER_ART !== 'undefined' && PICKER_ART, typeof TH_GATE_PIC !== 'undefined' && TH_GATE_PIC, typeof OWL_ART !== 'undefined' && OWL_ART, typeof BH_ART !== 'undefined' && BH_ART, typeof RD_ART !== 'undefined' && RD_ART, typeof ME_ART !== 'undefined' && ME_ART, typeof PP_ART !== 'undefined' && PP_ART, typeof PK_ART !== 'undefined' && PK_ART, typeof BB_ART !== 'undefined' && BB_ART, typeof SD_ART !== 'undefined' && SD_ART, typeof SHOT_ART !== 'undefined' && SHOT_ART, typeof BX_ART !== 'undefined' && BX_ART, typeof PD_ART !== 'undefined' && PD_ART, typeof HAM_ART !== 'undefined' && HAM_ART, typeof MR_ART !== 'undefined' && MR_ART, typeof CW_ART !== 'undefined' && CW_ART, typeof LV_ART !== 'undefined' && LV_ART, typeof PY_ART !== 'undefined' && PY_ART, typeof TW_ART !== 'undefined' && TW_ART, typeof SC_ART !== 'undefined' && SC_ART, typeof SL_TOKENS !== 'undefined' && Object.assign({}, SL_TOKENS), typeof EK_ART !== 'undefined' && EK_ART, typeof TH_BREAK_ART !== 'undefined' && TH_BREAK_ART, typeof EKL_ART !== 'undefined' && EKL_ART, typeof BOSS_ART !== 'undefined' && BOSS_ART, typeof TUG_ART !== 'undefined' && TUG_ART, typeof BAL_ART !== 'undefined' && BAL_ART, typeof QUIZ_ART !== 'undefined' && QUIZ_ART];
    try { tables().forEach(walk); } catch (e) { /* ignore */ }
    let i = 0;
    const next = () => { if (i >= list.length) return; const im = new Image(); im.onload = im.onerror = next; im.src = list[i++]; };
    for (let k = 0; k < 4; k++) next();   // four at a time
  }
};
setTimeout(() => PreloadPics.run(), 1200);
