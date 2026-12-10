'use strict';
/* ===================== THE FOUR HAMSTERS (10 Dec 2026) =====================
   One racing hamster for each team colour (red, blue, green, purple). Used by Peg drop and Marble race.
   Gemini pictures in pics/hamster/<colour>-<pose>.webp. For inside the ball: run, joy, scared, dizzy, thumb. Full body: cheer, dance, cup, clap.
   hamBall(g, team, pose, x, y, r, roll, flip)  draws a hamster in a see-through ball on a canvas
   hamFit(card)  makes the words on the question card fit
   hamPodium(o)  the ending: podium, cup and confetti. o = { c, box, fx, audio, list: [{ team, name }] (1st, 2nd, 3rd), title, col, sky } */
const HAM_COLS = ['red', 'blue', 'green', 'purple'];
const HAM_ART = (() => { const o = { podium: 'pics/hamster/podium.webp' }; HAM_COLS.forEach(c => ['run', 'joy', 'scared', 'dizzy', 'thumb', 'cheer', 'dance', 'cup', 'clap'].forEach(p => { o[c + '-' + p] = 'pics/hamster/' + c + '-' + p + '.webp'; })); return o; })();
/** A small picture loader for canvas games: pics(table) → name => picture, or null while it is loading. */
function canvasPics(table) { const im = {}; return k => { if (!im[k]) { im[k] = new Image(); im[k].src = table[k]; } return im[k].complete && im[k].naturalWidth ? im[k] : null; }; }
const hamPic = canvasPics(HAM_ART);
const hamBall = (() => {
  const R0 = 92, S = 200, cache = {};
  function sprite(team, pose) {
    const k = HAM_COLS[team % 4] + '-' + pose; if (cache[k]) return cache[k]; const im = hamPic(k); if (!im) return null;
    const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cv.height = S; g.translate(S / 2, S / 2);
    g.beginPath(); g.arc(0, 0, R0, 0, 7); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill(); g.save(); g.clip();
    const s = Math.min(R0 * 1.86 / im.naturalHeight, R0 * 1.98 / im.naturalWidth), w = im.naturalWidth * s, hh = im.naturalHeight * s; g.drawImage(im, -w / 2, -hh / 2 + R0 * .02, w, hh); g.restore();
    return (cache[k] = cv);
  }
  return (g, team, pose, x, y, r, roll, flip) => {
    const sp = sprite(team, pose), col = TEAM_COLS[team % 4]; g.save(); g.translate(x, y);
    if (sp) { g.save(); g.rotate(Math.sin(roll || 0) * .3); if (flip) g.scale(-1, 1); const d = r * S / R0; g.drawImage(sp, -d / 2, -d / 2, d, d); g.restore(); } else { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); }
    g.lineWidth = r * .22; g.strokeStyle = '#16213f'; g.beginPath(); g.arc(0, 0, r * .97, 0, 7); g.stroke(); g.lineWidth = r * .13; g.strokeStyle = col; g.stroke();
    g.save(); g.rotate(roll || 0); g.lineWidth = r * .13; g.strokeStyle = '#fff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, r * .97, i * 2.094, i * 2.094 + .34); g.stroke(); } g.restore();   // three marks on the rim, so you can see it roll
    g.lineCap = 'round'; g.lineWidth = r * .1; g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(0, 0, r * .76, 3.6, 4.4); g.stroke(); g.restore();
  };
})();
/** The biggest lettering that fits the question card, without cutting a word in two. With a picture, the words keep to the bottom 40%. */
function hamFit(card) {
  const w = card.querySelector('.bc-word'); if (!w) return; const solo = w.classList.contains('solo'), cs = getComputedStyle(card), bw = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), bh = card.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom); if (bw < 20) return;
  w.style.cssText = 'overflow-wrap:normal;flex:none;display:inline-block;width:min-content;max-width:none'; let f = parseFloat(getComputedStyle(w).fontSize);
  const ok = () => { w.style.fontSize = f + 'px'; w.style.width = 'min-content'; if (w.offsetWidth > bw) return false; w.style.width = bw + 'px'; return w.offsetHeight <= bh * (solo ? 1 : .4); };
  while (!ok() && f > 14) f *= .93;
}
function hamPodium(o) {
  const { c, box, fx, audio, list } = o, W = box.clientWidth, H = box.clientHeight, spots = [[50, 64.5], [29, 71], [71, 75]];
  const iw = Math.max(W, H * 16 / 9), ih = iw * 9 / 16, low = Math.min(ih - H, ih * .09), px = p => (W - iw) / 2 + iw * p / 100, py = p => H - ih + low + ih * p / 100;   // the picture covers the stage; on a wide screen it moves down a little, so the winner has room
  const el = h('div', { class: 'ham-pod' }, h('img', { class: 'ham-pod-bg', src: HAM_ART.podium, alt: '', style: 'left:' + (W - iw) / 2 + 'px;top:' + (H - ih + low) + 'px;width:' + iw + 'px;height:' + ih + 'px' }));
  list.slice(0, 3).forEach((p, i) => {
    const k = HAM_COLS[p.team % 4] + '-' + ['cup', 'dance', 'clap'][i];
    el.append(h('div', { class: 'ham-pod-h p' + (i + 1), style: 'left:' + px(spots[i][0]) + 'px;bottom:' + (H - py(spots[i][1])) + 'px;height:' + Math.min(ih * [.41, .34, .31][i], py(spots[i][1]) - H * .19) + 'px;animation-delay:' + [1.5, .8, .15][i] + 's' }, h('img', { src: HAM_ART[k], alt: p.name })));
  });
  el.append(h('div', { class: 'ham-pod-t', style: '--tc:' + (o.col || '#1b2a4e') }, o.title), h('button', { class: 'g-btn pri ham-pod-n', onclick: () => c.finish() }, 'Scores'));
  box.append(el); const CONF = ['#ffd23f', '#ff8fab', '#7ae582', '#70d6ff', '#ffffff', '#c8b6ff'], SKY = [['#ffd23f', '#fff0a8'], ['#70d6ff', '#d3f3ff'], ['#ff8fab', '#ffd0de'], ['#7ae582', '#d6ffd9']];
  audio.music('podium'); audio.mix('full'); [.15, .8, 1.5].forEach((t, i) => c.later(() => audio.play('boing', .35, .9 + i * .15), t * 1000 + 200));
  let n = 0; const rain = () => { if (!el.isConnected) return; fx.burst({ x: W / 2, y: -10, n: 26, cols: CONF, sp: H * .12, size: H * .022, life: 3.4, g: H * .3, drag: .6, w: W }); if (++n % 2) { fx.firework(W * (.1 + Math.random() * .8), H * (.12 + Math.random() * .25), SKY[n % 4]); } c.later(rain, 700); };
  c.later(() => { audio.play('bigcrowd', .4); rain(); }, 1700); c.later(() => { if (el.isConnected) c.finish(); }, 15000);
  return el;
}
