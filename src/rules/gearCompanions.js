// A SECOND UNIT THAT COMES WITH A CHARACTER (an upgrade in the army book): it takes the field when the battle is set up.
//   hut     WAP Frostland p.36, Forest Crone's Chicken-Legged Hut: its own unit, deployed within 6" of her
//   hounds  WAP Wood Elves p.36, Hunt King's Equerries: two Hounds of Hunt King; Hunt King is with them from the start and cannot
//           leave them
import { fieldUnit } from './units.js'
import { newUnit, findEntry } from './roster.js'
import { equip } from './damage.js'
import { say } from './game.js'

const KINDS = {
  hut: { row: 'Chicken-Legged Hut', name: 'Chicken-Legged Hut', count: 1, troopType: ['Monster'], unitCategory: ['Monster'], base: { model: [60, 100] }, rules: ['Animated Construct'] },
  hounds: { row: 'Hound of Hunt King', name: 'Hounds of Hunt King', count: 2, troopType: ['War Beast'], unitCategory: ['War Beast'], base: { model: [25, 50] }, rules: ['Frenzy', 'Forest Spirit', 'Unbreakable'] }
}

export function addCompanions (game) {
  for (const owner of game.units.filter(u => u.companionWanted)) {
    const k = KINDS[owner.companionWanted]
    const raw = findEntry(owner.army, owner.entryId)
    const row = raw?.profile?.find(r => r.Name === k.row)
    if (!row) continue
    const entry = { id: `companion-${owner.companionWanted}`, name: k.name, category: 'rare', points: 0, minimum: k.count, maximum: k.count, unitSize: String(k.count), armyComposition: [], command: [], equipment: [], armor: [], options: [], mounts: [], magic: null, lores: [], builderSpecialRules: [], profile: [row], troopType: k.troopType, unitCategory: k.unitCategory, base: k.base, equipmentText: '', specialRules: k.rules.map(name => ({ name })) }
    const sel = newUnit(entry)
    sel.count = k.count
    const c = fieldUnit(owner.army, sel, owner.side, entry, game)
    c.name = k.name
    equip(c)
    c.cost = 0 // (its points are in its owner's upgrade)
    game.units.push(c)
    if (owner.companionWanted === 'hounds') {
      owner.status.joinedTo = c.id
      owner.joinedHost = c
      owner.status.cannotLeave = true
      c.joined = [owner]
      say(game, '', `${owner.name} takes the field with his two Hounds and stays with them.`)
    } else {
      c.stayNear = { id: owner.id, within: 6 }
      say(game, '', `${k.name} comes with ${owner.name}: it is deployed within 6" of her.`)
    }
  }
}
