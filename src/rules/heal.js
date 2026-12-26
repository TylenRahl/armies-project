// ITEMS THAT HEAL THEIR BEARER at the start of a turn (item effect kind 'heal', itemEffects.js rec.heal): the Jade Griffon
// (one Wound each turn, WAP Empire p.61), the Talisman of Wolffather (all lost Wounds every player turn, p.52), and the like.
// Called once at the start of every player turn (turn.js beginTurn). A bearer removed as a casualty never heals; the
// Wounds never go above the model's starting Wounds. Rolls (a heal on 5+ ...) use the game's dice and are logged.
import { EFFECTS, itemName } from './items.js'
import { rollDice } from './dice.js'
import { say } from './game.js'

export function healAtTurnStart (game) {
  for (const u of game.units || []) {
    // (a joined character is drawn by its unit but still on the table: not removed)
    if ((!u.placed && !u.status?.joinedTo) || u.status?.removed) continue
    for (const id of u.items || []) {
      const h = EFFECTS[id]?.heal
      if (!h || (h.each === 'own-turn' && u.side !== game.active)) continue
      // (the bearer: a character model, else the first model still standing that has lost Wounds)
      const m = (u.models || []).find(x => x.wounds > 0 && x.role === 'character') || (u.models || []).find(x => x.wounds > 0 && x.wounds < (x.startW || x.profile?.W || 1)) || (u.models || []).find(x => x.wounds > 0)
      const max = m ? (m.startW || m.profile?.W || 1) : 0
      if (!m || m.wounds >= max) continue
      let why = ''
      if (h.roll) {
        const d = rollDice(game.rng, 1)[0]
        why = `, rolled ${d} (needs ${h.roll}+)`
        if (d < h.roll) { say(game, 'roll', `${u.name}'s ${itemName(id)}: no Wound regained${why}.`); continue }
      }
      const before = m.wounds
      m.wounds = h.amount === 'all' ? max : Math.min(max, m.wounds + h.amount)
      say(game, 'roll', `${u.name}'s ${itemName(id)}: ${m.wounds - before} Wound${m.wounds - before === 1 ? '' : 's'} regained${why} (${m.wounds} of ${max}).`)
    }
  }
}
