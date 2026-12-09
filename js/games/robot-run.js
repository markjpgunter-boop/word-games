'use strict';
/* ===================== ROBOT RUN (Dec 2026) =====================
   Idea from Kahoot's Robot Run (safe zones; mechanics only, own look and name), made into a
   classroom TPR game: no devices. Four pictures fill the corners of the screen; match them to
   the four corners of the room (or put the printed cards there). The iPad says one word:
   "Run to the …!" Children run to that corner. 3, 2, 1… the robot rolls out and catches a
   wrong corner. The right corner is safe! Nobody is out unless the teacher wants that.
   Picture: the robot from Magic cards (pics/magic/robot.webp). */
Games.register((() => {
  let c = null, st = null;
  const ROBOT = 'pics/magic/robot.webp';
  function layout() {
    if (!st) return;
    const a = st.area, w = Math.min(a.clientWidth, a.clientHeight * 16 / 9);
    st.room.style.width = w + 'px'; st.room.style.height = w * 9 / 16 + 'px';
  }
  function round() {
    if (!st) return;
    if (st.n >= st.total) return c.finish();
    st.n++; c.progress(st.n, st.total);
    if (!st.deck.length || st.deck.length < 4) st.deck = shuffle(st.pool.slice());
    st.four = st.deck.splice(0, 4);
    st.target = Math.floor(Math.random() * 4);
    st.zones.forEach((z, i) => {
      z.className = 'rr-zone z' + i;
      z.replaceChildren(...[hasPic(st.four[i]) ? pic(st.four[i], 'pfill') : h('span', null, c.word(st.four[i])),
        c.g.words === 'on' ? h('div', { class: 'rr-lab' }, c.word(st.four[i])) : null].filter(Boolean));
    });
    st.bot.className = 'rr-bot'; st.bot.style.left = '50%'; st.bot.style.top = '50%';
    st.count.textContent = '';
    st.msg.textContent = 'Ready?';
    st.set(gbtn('Go!', call, true));
  }
  function call() {
    st.set();
    const it = st.four[st.target];
    c.say(it);
    st.msg.textContent = c.g.show === 'off' ? 'Listen! Run!' : 'Run to the ' + c.word(it) + '!';
    let k = +c.g.time || 5;
    const tick = () => {
      if (!st) return;
      if (k <= 0) { st.count.textContent = ''; return go(); }
      st.count.textContent = String(k); st.count.classList.remove('pop'); void st.count.offsetWidth; st.count.classList.add('pop');
      c.sfx('tick'); k--; c.later(tick, 1000);
    };
    c.later(tick, 600);
  }
  function go() {
    const wrong = [0, 1, 2, 3].filter(i => i !== st.target);
    const caught = c.g.robot === 'all' ? wrong : [wrong[Math.floor(Math.random() * wrong.length)]];
    c.sfx('robot'); st.bot.classList.add('on');
    let t = 0;
    caught.forEach((z, j) => {
      c.later(() => {
        if (!st) return;
        const r = st.zones[z];
        st.bot.style.left = (z % 2 ? 78 : 22) + '%'; st.bot.style.top = (z < 2 ? 28 : 72) + '%';
        c.later(() => { if (st) { r.classList.add('caught'); c.sfx('boing'); } }, 650);
      }, t);
      t += 1100;
    });
    c.later(() => {
      if (!st) return;
      st.zones[st.target].classList.add('safe'); c.sfx('fanfare'); c.say(st.four[st.target]);
      st.msg.textContent = 'Safe: ' + c.word(st.four[st.target]) + '!';
      st.set(gbtn(st.n >= st.total ? 'Finish' : 'Next', round, true));
    }, t + 300);
  }
  return {
    id: 'robotrun', name: 'Robot run', icon: '🤖', minItems: 4, noScore: true, noTimer: true, usable: hasVisual,
    blurb: 'Put four pictures in the corners of the room. Listen and run to the right one before the robot comes!',
    options: [
      { key: 'rounds', label: 'Rounds', choices: [['5', '5'], ['8', '8'], ['12', '12']], def: '8' },
      { key: 'time', label: 'Countdown', choices: [['3', '3 seconds'], ['5', '5 seconds'], ['8', '8 seconds']], def: '5' },
      { key: 'show', label: 'Word on screen', choices: [['on', 'Show it'], ['off', 'Listen only']], def: 'on' },
      { key: 'words', label: 'Labels on the pictures', choices: [['off', 'Off'], ['on', 'On']], def: 'off' },
      { key: 'robot', label: 'The robot catches', choices: [['one', 'One wrong corner'], ['all', 'Every wrong corner']], def: 'one' }
    ],
    init(ctx) {
      c = ctx;
      st = { n: 0, pool: c.pool.filter(hasVisual), deck: [] };
      st.total = +c.g.rounds || 8;
      st.msg = h('div', { class: 'mm-msg' });
      st.zones = [0, 1, 2, 3].map(i => h('div', { class: 'rr-zone z' + i }));
      st.bot = h('img', { class: 'rr-bot', src: ROBOT, alt: '', draggable: 'false' });
      st.count = h('div', { class: 'rr-count' });
      st.room = h('div', { class: 'rr-room' }, ...st.zones, st.count, st.bot);
      st.area = h('div', { class: 'bc-area' }, st.room);
      st.btns = h('div', { class: 'wc-btns' });
      st.set = (...b) => { st.btns.innerHTML = ''; st.btns.append(...b.filter(Boolean)); };
      c.stage.append(h('div', { class: 'wc-wrap' }, st.msg, st.area, st.btns));
      c.onResize(layout);
      if (window.ResizeObserver) { st.ro = new ResizeObserver(() => layout()); st.ro.observe(st.area); }
    },
    start() { layout(); round(); },
    destroy() { if (st && st.ro) st.ro.disconnect(); c = null; st = null; }
  };
})());
