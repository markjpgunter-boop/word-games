'use strict';
/* ===================== SHOT CHOICE (Dec 2026) =====================
   A "game part" any game can use after a right answer (idea from Baamboozle's B-Ball;
   own look and numbers). A basketball court appears; the team chooses a shot:
     1 point (8 in 10 go in), 2 points (5 in 10), 3 points (3 in 10).
   The ball flies to the hoop and goes in or bounces out.
   Use:  const court = ShotChoice.court(box, { sfx });   // box = a positioned element
         const r = await court.choose('#e23d4f');        // r = { pts: 0–3, pick: 1–3, made }
         court.destroy();
   Hoops (js/games/hoops.js) is a whole game made from it; the GrapeSEED grammar games can
   add it as their "game part" (Batches 3–5 of claude/grammar-games-build-plan.md).
   Pictures: Gemini (pics/hoops/). */
const SHOT_ART = { court: 'pics/hoops/court.webp', hoop: 'pics/hoops/hoop.webp', ball: 'pics/hoops/ball.webp' };
const ShotChoice = (() => {
  const SHOTS = [{ pts: 1, odds: 0.8, x: 60 }, { pts: 2, odds: 0.5, x: 40 }, { pts: 3, odds: 0.3, x: 18 }];
  const RIM = { x: 79.2, y: 42.5 }, FLOOR = 80;
  function court(box, o) {
    o = o || {};
    const sfx = o.sfx || (n => Sfx.play(n));
    let alive = true, busy = false;
    const later = (fn, ms) => setTimeout(() => { if (alive) fn(); }, ms);
    const spots = SHOTS.map(s => h('div', { class: 'sh-spot', style: 'left:' + s.x + '%' }, String(s.pts)));
    const ball = h('img', { class: 'sh-ball', src: SHOT_ART.ball, alt: '', draggable: 'false' });
    const pop = h('div', { class: 'sh-pop' });
    const picks = h('div', { class: 'sh-picks' });
    const el = h('div', { class: 'sh-court', style: 'background-image:url(' + SHOT_ART.court + ')' },
      ...spots, h('img', { class: 'sh-hoop', src: SHOT_ART.hoop, alt: '', draggable: 'false' }), ball, pop, picks);
    box.append(el);
    const place = (x, y) => { ball.style.left = x + '%'; ball.style.top = y + '%'; };
    place(50, FLOOR - 4); ball.style.opacity = '0';
    /** The ball's flight: a curve from (x0, y0) to (x1, y1) peaking `top` above the higher end. */
    function arc(x0, y0, x1, y1, top, ms) {
      const peak = Math.min(y0, y1) - top, frames = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, x = x0 + (x1 - x0) * t;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (2 * peak - (y0 + y1) / 2) + t * t * y1;
        frames.push({ left: x + '%', top: y + '%', transform: 'translate(-50%,-50%) rotate(' + (t * 540) + 'deg)' });
      }
      const a = ball.animate(frames, { duration: ms, easing: 'linear', fill: 'forwards' });
      return new Promise(r => { a.onfinish = () => { place(x1, y1); a.cancel(); ball.style.transform = 'translate(-50%,-50%)'; r(); }; });
    }
    function choose(colour) {
      if (busy || !alive) return Promise.resolve({ pts: 0, pick: 0, made: false });
      busy = true;
      el.style.setProperty('--tc', colour || '#f08a24');
      pop.className = 'sh-pop'; ball.style.opacity = '0';
      return new Promise(done => {
        picks.replaceChildren(...SHOTS.map((s, i) => h('button', { class: 'sh-pick', onclick: () => shoot(i) },
          h('b', null, s.pts + (s.pts === 1 ? ' point' : ' points')),
          o.odds === false ? null : h('span', { class: 'sh-dots' }, Array.from({ length: 10 }, (_, k) => h('i', { class: k < s.odds * 10 ? 'on' : '' }))))));
        picks.classList.add('on');
        spots.forEach(s => s.classList.add('on'));
        function shoot(i) {
          const s = SHOTS[i], made = Math.random() < s.odds;
          picks.classList.remove('on'); spots.forEach((sp, k) => sp.classList.toggle('on', k === i));
          sfx('select'); place(s.x, FLOOR - 6); ball.style.opacity = '1';
          later(() => {
            sfx('swish');
            const tx = made ? RIM.x : RIM.x - 5.5, ms = 900 + i * 150;
            arc(s.x, FLOOR - 6, tx, RIM.y - 2, 22 + i * 6, ms).then(() => {
              if (!alive) return;
              if (made) {
                arc(RIM.x, RIM.y - 2, RIM.x, RIM.y + 14, 0.1, 380).then(() => alive && arc(RIM.x, RIM.y + 14, RIM.x - 6, FLOOR - 4, 4, 500));
                sfx(s.pts > 1 ? 'jackpot' : 'ding');
                pop.textContent = '+' + s.pts; pop.className = 'sh-pop in';
              } else {
                sfx('boing');
                arc(RIM.x - 5.5, RIM.y - 2, RIM.x - 20, FLOOR - 4, 10, 700);
                pop.textContent = 'Miss!'; pop.className = 'sh-pop miss';
              }
              later(() => { busy = false; spots.forEach(sp => sp.classList.remove('on')); done({ pts: made ? s.pts : 0, pick: s.pts, made }); }, 1500);
            });
          }, 350);
        }
      });
    }
    return { el, choose, destroy() { alive = false; el.remove(); } };
  }
  return { court, SHOTS };
})();
