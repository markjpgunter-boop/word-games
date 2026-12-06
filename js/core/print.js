'use strict';
/* ===================== 11. PRINT ===================== */
/* Each game returns its own worksheet nodes; this builds the page and prints. */
const Print = {
  async open(game, set) {
    const items = validItems(set).filter(i => !game.usable || game.usable(i));
    const key = h('input', { type: 'checkbox' }), name = h('input', { type: 'checkbox', checked: true });
    const ok = await modal({
      title: '🖨 ' + game.name + ' worksheet',
      body: h('div', null, h('p', null, 'An A4 worksheet made from “' + set.title + '” (' + plural(items.length, 'word') + ').'),
        h('label', { class: 'chk' }, name, 'Name and date line'), h('label', { class: 'chk' }, key, 'Add an answer key page')),
      buttons: [{ label: 'Cancel', value: null }, { label: 'Print', value: 1, kind: 'primary' }]
    });
    if (!ok) return;
    const out = game.print({ set, items, pool: validItems(set), word: i => caseWord(norm(i.word)), g: gopt(game) });
    const root = $('#print-root'); root.innerHTML = '';
    root.append(h('div', { class: 'pr-head' },
      h('div', null, h('div', { class: 'pr-title' }, set.title), h('div', { class: 'pr-ins' }, out.instruction)),
      name.checked && h('div', { class: 'pr-name' }, 'Name: ____________________  Date: ____________')), out.sheet);
    if (key.checked) root.append(h('div', { class: 'pr-break' }, h('div', { class: 'pr-title' }, set.title + ': answer key'), out.key));
    setTimeout(() => { try { window.print(); } catch (e) { toast('Printing is not available in this browser.'); } }, 300);
  }
};
