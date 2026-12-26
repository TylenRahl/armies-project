// ITEMS THAT STRIKE AT THE START OF A PHASE of their bearer's own turn (turn.js setSub calls itemsAtPhaseStart). Each reads
// one flag on the bearer's items:
//   magicStartEachModel6 r   at the start of your Magic phase every enemy model within r" rolls a D6; each natural 6 is one
//                            Wound with Ignores Armour Saves (Blood Edge, WAP Frostland p.37). A unit in range rolls for all of
//                            its models: the engine measures unit to bearer, not model by model.
//   magicStartUnitD6 r       at the start of your Magic phase a D6 for each enemy unit within r": 1-2 nothing, 3-5 D3 Wounds,
//                            6 D6 Wounds, Ignores Armour Saves and Magical Attacks (the Mask of the Executioner, WAP Chaos
//                            Dwarfs p.42)
//   shootStartContactHits S  at the start of your Shooting phase each enemy unit in base contact with the bearer or his unit
//                            suffers D6 hits at Strength S (the Standard of the Sacred Serpent, WAP Lizardmen p.35; at S5
//                            against Daemonic, Undead and Vampiric models with the Glyph of Potec, flag potecGlyph, p.35)
// Ward saves are taken as normal (Ignores Armour Saves, WAP Rulebook p.46).
import { say } from './game.js'
import { rollDice, d3, d6 } from './dice.js'
import { itemFlag, itemWith, itemName, bannersOf } from './items.js'
import { hostOf } from './joining.js'
import { isDead, alive, distanceBetween, hasRule } from './units.js'
import { spellHits } from './spells.js'

const live = u => u.placed && !u.status.removed && !isDead(u) && !u.status.offTable

export function itemsAtPhaseStart (game, phase) {
  if (phase !== 'magic' && phase !== 'shooting') return
  // (a magic standard is carried as the unit's banner, items.js bannersOf; each item fires once, from the unit it is with)
  const mine = game.units.filter(u => u.side === game.active && live(u) && ((u.items || []).length || bannersOf(u).length))
  const fired = new Set()
  for (const x of mine) {
    const at = hostOf(game, x) || x
    const foes = game.units.filter(o => o.side !== x.side && live(o) && !o.status.joinedTo)
    const by = f => itemName(itemWith(x, f))
    if (phase === 'magic') {
      const r1 = Number(itemFlag(x, 'magicStartEachModel6', { personal: true })) || 0
      for (const o of r1 ? foes.filter(o => distanceBetween(at, o) <= r1) : []) {
        const d = rollDice(game.rng, alive(o).length); const n = d.filter(v => v === 6).length
        say(game, 'roll', `${x.name}'s ${by('magicStartEachModel6')}: ${o.name} rolls a D6 for each of its ${d.length} models within ${r1}": [${d.join(' ')}] — ${n} Wound${n === 1 ? '' : 's'}, Ignores Armour Saves.`)
        if (n) spellHits(game, o, n, 0, 0, { autoWound: true, noArmour: true, label: `${by('magicStartEachModel6')}: ` }) // (a magic weapon's power: magical)
      }
      const r2 = Number(itemFlag(x, 'magicStartUnitD6', { personal: true })) || 0
      for (const o of r2 ? foes.filter(o => distanceBetween(at, o) <= r2) : []) {
        const r = d6(game.rng); const n = r <= 2 ? 0 : r <= 5 ? d3(game.rng) : d6(game.rng)
        say(game, 'roll', `${x.name}'s ${by('magicStartUnitD6')}: D6 for ${o.name} = ${r}${n ? ` — ${r === 6 ? 'D6' : 'D3'} = ${n} Wound${n === 1 ? '' : 's'}, Ignores Armour Saves, Magical Attacks` : ' — nothing happens'}.`)
        if (n) spellHits(game, o, n, 0, 0, { autoWound: true, noArmour: true, label: `${by('magicStartUnitD6')}: ` })
      }
    }
    if (phase === 'shooting') {
      const S = Number(itemFlag(x, 'shootStartContactHits')) || 0 // (a magic standard: not a personal item)
      const key = `${at.id}:${itemWith(x, 'shootStartContactHits')}`
      if (!S || fired.has(key)) continue
      fired.add(key)
      for (const o of foes.filter(o => at.engagedWith?.[o.id] || o.engagedWith?.[at.id])) {
        const n = d6(game.rng)
        const potec = itemFlag(x, 'potecGlyph', { personal: true }) && ['Daemonic', 'Undead', 'Vampiric'].some(r => hasRule(o, r))
        const s = potec ? 5 : S
        say(game, 'roll', `${x.name}'s ${by('shootStartContactHits')}: ${o.name}, in base contact, suffers D6 = ${n} Strength ${s} hit${n === 1 ? '' : 's'}${potec ? ` (${by('potecGlyph')}: Strength 5 against it)` : ''}.`)
        spellHits(game, o, n, s, 0, { label: `${by('shootStartContactHits')}: ` })
      }
    }
  }
}
