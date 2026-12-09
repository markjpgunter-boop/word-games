'use strict';
/* ===== MAGIC EYES (GrapeSEED READ W2 idea; any set with pictures) =====
   Redone 9 Dec 2026 after Mark's feedback: no sound, no character. 3–8 cards in a row.
   The class chants the cards. The teacher touches a card: it wobbles, spins away into sparkles
   and leaves an empty dotted outline. The class chants again, saying the missing word too.
   When every card has gone and the class has said them all, the teacher taps "All said!":
   a big celebration (confetti, stars, "Magic eyes!"), and the cards fly back in.
   Option "I see a …!" shows a sentence frame (text only). (Carol Read, 500 Activities, 3.2d.) */
const ME_EYE = '<svg viewBox="0 0 100 60" aria-hidden="true"><path d="M4 30 Q50 -14 96 30 Q50 74 4 30 Z" fill="#fff" stroke="#1b2a4e" stroke-width="6" stroke-linejoin="round"/><circle cx="50" cy="30" r="17" fill="#2b6fe8"/><circle cx="50" cy="30" r="8" fill="#1b2a4e"/><circle cx="56" cy="24" r="4" fill="#fff"/></svg>';

Games.register((() => {
  let c = null, st = null;
  const frame = () => c.g.say === 'frame';
  const label = it => frame() && gsKind(it) ? gsThing(it) : norm(it.word);
  const CONF = ['#e23d4f', '#2b6fe8', '#ffd23f', '#3fae49', '#9b5de5', '#ff8c42'];
  const quiet = n => { if (c.g.sound === 'on') c.sfx(n); };

  function deal() {
    let pool = shuffle(c.items.filter(it => it.image));
    const want = +c.g.cards || 4;
    if (frame()) { const fit = pool.filter(it => gsKind(it)); if (fit.length >= Math.min(want, 3)) pool = fit; }
    const n = Math.min(want, pool.length);
    st.items = pool.slice(0, n); st.left = n; st.over = false;
    st.party.replaceChildren(); st.party.classList.remove('on');
    st.row.replaceChildren(); st.row.style.setProperty('--n', n);
    st.cards = st.items.map((it, i) => {
      const el = h('button', { class: 'me-card', onclick: () => vanish(el) }, h('div', { class: 'me-pic' }, pic(it, 'pfill')), c.g.words !== 'off' ? h('b', { class: 'me-word' + (label(it).length > 11 ? ' xl' : label(it).length > 8 ? ' l' : '') }, label(it)) : null);
      el.animate([{ transform: 'translateY(40%) scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, delay: i * 110, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' });
      st.row.append(el); return el;
    });
    st.msg.textContent = 'Say them all! Touch a card to make it vanish.';
    st.set(gbtn('Finish', () => c.finish()), gbtn('New cards', deal));
  }
  /** The touched card wobbles, spins away into sparkles and leaves a dotted outline. */
  function vanish(el) {
    if (st.over || el.classList.contains('gone') || el.classList.contains('going')) return;
    el.classList.add('going'); quiet('magic');
    const box = el.getBoundingClientRect(), sc = st.area.getBoundingClientRect();
    const cx = box.left + box.width / 2 - sc.left, cy = box.top + box.height / 2 - sc.top;
    el.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(0)' }], { duration: 380, easing: 'ease-in-out' });
    setTimeout(() => {
      if (!st) return;
      const inner = [...el.children];
      inner.forEach(x => x.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(.1) rotate(540deg)', opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' }));
      sparkle(cx, cy, Math.max(box.width, box.height) * 0.75, 14);
      setTimeout(() => {
        if (!st) return;
        el.classList.remove('going'); el.classList.add('gone'); inner.forEach(x => x.getAnimations().forEach(a => a.cancel()));
        st.left--;
        if (!st.left) { st.msg.textContent = 'They\'re all gone! Can you still say them all?'; st.set(gbtn('Finish', () => c.finish()), gbtn('All said!', celebrate, true)); }
        else st.msg.textContent = 'Say them all, the missing ' + (st.items.length - st.left === 1 ? 'one' : 'ones') + ' too!';
      }, 540);
    }, 380);
  }
  /** Little stars and dots that burst out from a point. */
  function sparkle(x, y, r, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4, d = r * (0.6 + Math.random() * 0.6);
      const s = h('i', { class: 'me-spark' + (i % 3 ? '' : ' star'), style: 'left:' + x + 'px;top:' + y + 'px;background:' + CONF[i % CONF.length] });
      st.fx.append(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * d + 'px),calc(-50% + ' + Math.sin(a) * d + 'px)) scale(1) rotate(' + (Math.random() * 360) + 'deg)', opacity: 0 }],
        { duration: 650 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'forwards' }).onfinish = () => s.remove();
    }
  }
  /** All gone and all said: confetti, stars, a big "Magic eyes!", then the cards fly back. */
  function celebrate() {
    st.over = true; st.set(); quiet('fanfare'); c.addScore(1);
    const W = st.area.clientWidth, H = st.area.clientHeight;
    st.party.classList.add('on');
    const title = h('div', { class: 'me-title' }, h('i', { class: 'me-eye' }), h('b', null, 'Magic eyes!'), h('i', { class: 'me-eye' }));
    title.querySelectorAll('.me-eye').forEach(e => (e.innerHTML = ME_EYE));
    st.party.append(title);
    for (let i = 0; i < 90; i++) {
      const p = h('i', { class: 'me-conf' + (i % 4 === 0 ? ' round' : ''), style: 'left:' + (Math.random() * 100) + '%;background:' + CONF[i % CONF.length] });
      st.party.append(p);
      p.animate([{ transform: 'translateY(-10vh) rotate(0)' }, { transform: 'translateY(' + (H * 1.15) + 'px) rotate(' + (360 + Math.random() * 720) + 'deg)' }],
        { duration: 2200 + Math.random() * 1800, delay: Math.random() * 900, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'both' });
    }
    [0, 350, 700, 1050].forEach(t => setTimeout(() => st && sparkle(W * (0.2 + Math.random() * 0.6), H * (0.25 + Math.random() * 0.5), Math.min(W, H) * 0.35, 18), t));
    setTimeout(() => {
      if (!st) return;
      st.cards.forEach((el, i) => { el.classList.remove('gone'); el.animate([{ transform: 'translateY(-120%) rotate(-20deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i * 120, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' }); });
      st.msg.textContent = 'You\'ve got magic eyes!';
      st.set(gbtn('Finish', () => c.finish()), gbtn('New cards', deal, true));
      setTimeout(() => { if (st) { st.party.replaceChildren(); st.party.classList.remove('on'); } }, 2500);
    }, 3000);
  }

  return {
    id: 'magiceyes', name: 'Magic eyes', icon: '👀', minItems: 3, noTimer: true, noScore: true,
    blurb: 'Chant the cards. Touch one to make it vanish… can the class still say them all?',
    usable: hasPic,
    options: [
      { key: 'cards', label: 'Cards', choices: [['3', '3'], ['4', '4'], ['6', '6'], ['8', '8']], def: '4' },
      { key: 'words', label: 'Words', choices: [['on', 'Show'], ['off', 'Pictures only']], def: 'on' },
      { key: 'say', label: 'Chant', choices: [['word', 'The words'], ['frame', '“I see a …!”']], def: 'word' },
      { key: 'sound', label: 'Sound', choices: [['off', 'Off'], ['on', 'On']], def: 'off' }
    ],
    init(ctx) {
      c = ctx; st = {};
      st.msg = h('div', { class: 'mm-msg' });
      st.row = h('div', { class: 'me-row' });
      st.fx = h('div', { class: 'me-fx' });
      st.party = h('div', { class: 'me-party' });
      const fr = frame() ? h('div', { class: 'me-frame' }, h('i', { class: 'me-eye' }), h('b', null, 'I see …!')) : null;
      if (fr) fr.firstChild.innerHTML = ME_EYE;
      st.area = h('div', { class: 'bc-area me-area' }, st.row, fr, st.fx, st.party);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'wc-wrap' }, st.msg, st.area, st.btns));
    },
    start() { deal(); },
    destroy() { st = null; c = null; }
  };
})());
