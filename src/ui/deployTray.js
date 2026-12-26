// THE UNITS STILL TO PLACE, as a tray of cards down the left of the table, as Void Wars has it (archive/void-wars
// src/ui/battle/deployTray.js; TylenRahl, 2026-12-07: "for deployment I want something similar to void wars with the tray on
// the left in the options"). The Options screen's Deployment setting chooses it (shared/options.js deployLayout).
//
// THIS DECIDES NOTHING. The engine says whose turn it is and which units may go down now (rules/game.js whoDeploys,
// deployable: one unit at a time, all war machines as one turn, characters last); a card for a unit that may not go down
// yet is greyed and says why when the mouse rests on it. A card pressed is the same as the side panel's button for it.
//
// The cards are grouped Characters, Infantry, Cavalry, Chariots, Monsters, War machines (a reading order; the rules' order is
// in the gating). Each shows the unit's picture as the table draws it, its name, its models and its troop type. The other
// player's units still to place are counted under the tray. The head collapses the tray to its title (remembered).

const COLLAPSED_KEY = 'wap.deployTrayCollapsed'
const GROUPS = [
  ['Characters', u => (u.troopType || []).includes('Character')],
  ['War machines', u => u.category === 'war machine'],
  ['Chariots', u => u.category === 'chariot'],
  ['Monsters', u => u.category === 'monster'],
  ['Cavalry', u => u.category === 'cavalry'],
  ['Infantry', () => true]
]
const ORDER = ['Characters', 'Infantry', 'Cavalry', 'Chariots', 'Monsters', 'War machines']
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n }

export function createDeployTray (host) {
  const box = el('div', { id: 'deploy-tray', hidden: true })
  host.append(box)
  let collapsed = false
  try { collapsed = localStorage.getItem(COLLAPSED_KEY) === '1' } catch {}

  // { side, sideName, units: every unit of that side still to place, may: the ones that may go down now, inHand, waiting:
  //   [{ name, n }] the other side's count, pictureUrl, onPick(u), onReserve(u) | null for units that cannot, onPutBack,
  //   canReserve(u), why: text for a greyed card }
  function render (s) {
    box.hidden = false
    box.classList.toggle('collapsed', collapsed)
    const head = el('div', { className: 'dt-head', title: collapsed ? 'Show the units still to place' : 'Fold the tray away' },
      el('span', { className: 'dt-title', textContent: 'To deploy' }), el('span', { className: 'dt-chevron', textContent: collapsed ? '▸' : '◂' }))
    head.onclick = () => { collapsed = !collapsed; try { localStorage.setItem(COLLAPSED_KEY, collapsed ? '1' : '0') } catch {} render(s) }
    if (collapsed) { box.replaceChildren(head); return }
    const body = el('div', { className: 'dt-body' })
    body.append(el('div', { className: `dt-side ${s.side === 0 ? 'side-blue' : 'side-red'}`, textContent: `${s.sideName} places next` }))
    if (s.inHand) {
      body.append(el('div', { className: 'dt-bar' },
        el('div', { className: 'dt-bar-line' }, el('b', { textContent: s.inHand.name }), ' — click in your zone to put it down. Q / E turn it, [ and ] change its frontage, 1–6 its ranks, F its formation.'),
        el('button', { textContent: 'Put it back', onclick: s.onPutBack })))
    }
    const groups = new Map(ORDER.map(g => [g, []]))
    for (const u of s.units) groups.get(GROUPS.find(([, test]) => test(u))[0]).push(u)
    for (const [name, list] of groups) {
      if (!list.length) continue
      body.append(el('div', { className: 'dt-heading' }, el('span', { textContent: name }), el('span', { textContent: String(list.length) })))
      for (const u of list) {
        const ok = s.may.includes(u)
        const pic = s.pictureUrl(u)
        const card = el('button', { className: 'dt-card' + (s.inHand === u ? ' in-hand' : '') + (ok ? '' : ' off'), disabled: !ok, title: ok ? `Pick up ${u.name} to place it.` : s.why },
          pic ? el('img', { src: pic, alt: '' }) : el('span', { className: 'dt-nopic', textContent: u.name.slice(0, 1) }),
          el('span', { className: 'dt-text' }, el('b', { textContent: u.name }), el('span', { textContent: `${u.models.filter(m => m.wounds > 0).length} model${u.models.length === 1 ? '' : 's'} · ${(u.troopType || []).filter(t => t !== 'Character').join(', ') || u.category}` })))
        card.onclick = () => s.onPick(u)
        body.append(card)
        if (ok && s.canReserve(u)) body.append(el('button', { className: 'dt-reserve', textContent: `${u.name}: hold in reserve (Ambushers)`, onclick: () => s.onReserve(u) }))
      }
    }
    for (const w of s.waiting) body.append(el('div', { className: 'dt-waiting', textContent: `${w.name}: ${w.n} unit${w.n === 1 ? '' : 's'} still to place.` }))
    box.replaceChildren(head, body)
  }
  function hide () { box.hidden = true }
  function destroy () { box.remove() }
  return { render, hide, destroy }
}
