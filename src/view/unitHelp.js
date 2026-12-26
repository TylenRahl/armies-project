// WHAT A UNIT'S WEAPONS, RULES AND UPGRADES DO, for the unit card on the battle screen (ui/battle.js renderCard):
// each name on the card shows its explanation when the mouse rests on it, in the panel the terrain and spell help use
// (TylenRahl, 2026-12-05: "weapons need a helper and added to special rules like corruptor for rat daemon").
//   weapons   the profile the game fights with (u.kit, rules/damage.js equip): range, Strength, Armour Piercing, rules
//   rules     each special rule, with the army book's own text where the book gives it (the entry's specialRules)
//   upgrades  a chosen upgrade the book describes (a Rat Daemon's Corruptor, Deceiver ...) and the unit's fixed magic
//             items (the Doom Glaive), with the book's text, from the army's WAP data (data/wap/*.json)
// It explains; it decides nothing. Each item is { name, help: { title, lines } }.

import { findEntry } from '../rules/roster.js'
import { WAP_ARMIES } from '../data/wap/index.js'
import { ruleHelp } from '../data/wap/ruleHelp.js'

// the army book's own record of the unit (data/wap/<army>.json), matched by its page and name
function rawUnitOf (u, entry) {
  const book = WAP_ARMIES[u.army]
  if (!book || !entry) return null
  return book.units.find(r => r.page === entry.page && (r.name === entry.name || r.profiles?.some(p => p.name === entry.name))) ||
    book.units.find(r => r.name === entry.name) || null
}

const weaponLines = w => [
  `${w.range === 'Combat' ? 'Close combat' : `Range ${w.range}`}, Strength ${w.S}, Armour Piercing ${w.AP && w.AP !== '-' ? w.AP : 'none'}.`,
  ...(w.rules?.length ? [`Rules: ${w.rules.join(', ')}.`] : []),
  ...(w.notes ? [w.notes] : [])
]

export function unitHelp (u) {
  let entry = null
  try { entry = findEntry(u.army, u.entryId) } catch { entry = null }
  const raw = rawUnitOf(u, entry)
  const weapons = []
  for (const w of [...(u.kit?.melee || []), ...(u.kit?.ranged || [])]) {
    if (!w?.name || weapons.some(x => x.name === w.name)) continue
    weapons.push({ name: w.name, help: { title: w.name, lines: weaponLines(w) } })
  }
  if (!weapons.length) weapons.push({ name: 'Hand weapon', help: { title: 'Hand weapon', lines: ['Close combat, the model\'s own Strength, no Armour Piercing. A hand weapon and a shield also give +1 armour in close combat.'] } })
  const rules = [...(u.special || [])].map(name => ({
    name,
    help: { title: name, lines: ruleHelp(u.army, entry, name) || ['No explanation of this rule is in the books we have.'] }
  }))
  const upgrades = []
  const chosen = [...(u.options || []), u.mountChoice, u.equipment].filter(Boolean).join(' | ').toLowerCase()
  for (const up of raw?.upgrades || []) {
    if (up.text && chosen.includes(up.name.toLowerCase())) upgrades.push({ name: up.name, help: { title: up.name, lines: up.text.split('\n').filter(Boolean) } })
  }
  for (const it of raw?.magicItems?.fixed || []) {
    if (it.text) upgrades.push({ name: it.name, help: { title: it.name, lines: [it.text] } })
  }
  return { weapons, rules, upgrades }
}
