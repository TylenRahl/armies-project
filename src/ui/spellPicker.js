// A LORE'S SPELLS ON A PAGE OF THEIR OWN (the "i" beside a lore), and the ticks that choose a Wizard's spells
// (WAP Rulebook p.34), used by the army builder (ui/lists.js) and by the battle screen before the first turn.
import { LORES, maxSpellLevelFor } from '../data/wap/lores.js'

const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props)
  for (const k of kids) e.append(k)
  return e
}
const inOrder = spells => [...spells].sort((a, b) => !!b.signature - !!a.signature || (a.number ?? 9) - (b.number ?? 9))
const tag = s => (s.signature ? 'Signature' : `Spell ${s.number}`)
const facts = s => [s.castingValue != null ? `casts on ${s.castingValue}+` : null, s.range ? `range ${s.range}` : null, s.spellType || null, s.remainsInPlay ? 'remains in play' : null].filter(Boolean).join(' · ')

// a page over the screen with a Close button; Escape or a click outside closes it too
export function page (title, body) {
  const close = () => { back.remove(); window.removeEventListener('keydown', key, true) }
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
  const x = el('button', { className: 'spell-page-close', textContent: 'Close' })
  x.onclick = close
  const back = el('div', { className: 'spell-page-back' }, el('div', { className: 'spell-page' }, el('header', {}, el('h2', { textContent: title }), x), body))
  back.onclick = e => { if (e.target === back) close() }
  window.addEventListener('keydown', key, true)
  document.body.append(back)
  return close
}

export function spellBook (loreId) {
  const lore = LORES[loreId]
  if (!lore) return
  const body = el('div', { className: 'spell-list' })
  for (const s of inOrder(lore.spells)) {
    body.append(el('article', {}, el('h3', {}, el('span', { className: 'spell-no', textContent: tag(s) }), ` ${s.name}`),
      el('div', { className: 'spell-facts', textContent: facts(s) }), el('p', { textContent: String(s.text || '').replace(/\s+/g, ' ') })))
  }
  page(lore.name, body)
}
export function infoButton (loreId) {
  const b = el('button', { className: 'lore-info', textContent: 'i', title: `Read every spell of ${LORES[loreId]?.name || 'this lore'}`, type: 'button' })
  b.onclick = e => { e.preventDefault(); spellBook(loreId) }
  return b
}

// The ticks: pick `level` spells from the lores given. `chosen`: the ids ticked; `taken`: id -> who knows it already.
// `onChange(ids)` is called with the new list.
export function spellTicks ({ lores, level, chosen, taken = new Map(), onChange }) {
  const pool = lores.flatMap(id => (LORES[id]?.spells || []).filter(s => !s.signature && s.number <= maxSpellLevelFor(level)))
  const count = Math.min(level, pool.length)
  const mine = chosen.filter(id => pool.some(s => s.id === id)).slice(0, count)
  const box = el('div', { className: 'spell-ticks' })
  for (const id of lores) for (const s of (LORES[id]?.spells || []).filter(s => s.signature)) box.append(el('div', { className: 'spell-sig', title: s.text, textContent: `✓ ${s.name} (Signature spell, always known)` }))
  box.append(el('div', { className: 'spell-count', textContent: `Choose ${count} (Level ${level}: spells 1 to ${maxSpellLevelFor(level)}) — ${mine.length} of ${count}` }))
  for (const s of inOrder(pool)) {
    const on = mine.includes(s.id)
    const other = !on && taken.get(s.id)
    const c = el('input', { type: 'checkbox', checked: on, disabled: !on && (mine.length >= count || !!other) })
    c.onchange = () => onChange(c.checked ? [...mine, s.id] : mine.filter(x => x !== s.id))
    box.append(el('label', { className: 'tick', title: s.text }, c, ` ${s.number}. ${s.name}`, el('span', { className: 'pts', textContent: ` ${s.castingValue}+${other ? ` — ${other} has it` : ''}` })))
  }
  return box
}
