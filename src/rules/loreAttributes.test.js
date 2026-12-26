// The lore attributes worked out in rules/loreAttributes.js.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, hasRule } from './units.js'
import { equip } from './damage.js'
import { unitByNames } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { onCastAttribute } from './spellEffects.js'
import { LORES } from '../data/wap/lores.js'
import { volatileBonus, takeBloodgruel } from './loreAttributes.js'
import { castSpell } from './magic.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const field = (army, id, count, side) => { const u = fieldUnit(army, unitByNames(army, id, count, {}), side); u.placed = true; u.side = side; equip(u); return u }
function world (seed = 1) {
  const caster = field('high-elves', 'loremage-prince', 1, 0)
  const friend = field('empire', 'halberdiers', 20, 0)
  const foe = field('empire', 'halberdiers', 30, 1)
  caster.pos = { x: 30, y: 10 }; caster.facing = Math.PI / 2
  friend.pos = { x: 25, y: 10 }; friend.facing = Math.PI / 2
  foe.pos = { x: 30, y: 15 }; foe.facing = -Math.PI / 2
  const g = { units: [caster, friend, foe], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub: 'magic', phase: 'magic', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [], magic: { power: 5, dispel: 3 } }
  setCurrentGame(g)
  return { g, caster, friend, foe }
}
const cast = (w, lore, ctx = {}, spell = { id: 's', name: 'S', spellType: 'hex' }) => onCastAttribute(w.g, w.caster, LORES[lore], spell, { target: w.foe, dice: [3, 3], ...ctx })
const said = g => g.log.map(l => l.text || l.msg || JSON.stringify(l)).join('\n')

test('no lore but Elder Forest is left to apply by hand', () => {
  for (const [id, lore] of Object.entries(LORES)) {
    if (!lore.attribute?.effect || lore.attribute.effect.kind !== 'manual') continue
    const w = world()
    cast(w, id)
    assert.equal(/apply by hand/.test(said(w.g)), id === 'wood-elves-elder-forest', id)
  }
})
test('Dark Magic: a double does hits, no double does none', () => {
  const w = world()
  cast(w, 'dark-elves-dark-magic', { dice: [1, 4] })
  assert.equal(w.g.log.length, 0)
  cast(w, 'dark-elves-dark-magic', { dice: [4, 4] })
  assert.match(said(w.g), /a double/)
})
test('Volatile Wizardry stacks within the phase and is gone the next', () => {
  const w = world()
  cast(w, 'dogs-of-war-battle-magic'); cast(w, 'dogs-of-war-battle-magic')
  assert.equal(volatileBonus(w.g, w.caster), 2)
  w.g.active = 1
  assert.equal(volatileBonus(w.g, w.caster), 0)
})
test('Strength of Yang gives nearby friends Armour Piercing', () => {
  const w = world()
  cast(w, 'cathay-yang')
  assert.ok(hasRule(w.friend, 'Armour Piercing'))
  assert.ok(!hasRule(w.foe, 'Armour Piercing'))
})
test('Earth Tremors takes 1 off the target\'s Movement', () => {
  const w = world()
  const M = w.foe.models[0].profile.M
  cast(w, 'lizardmen-geomancy')
  assert.equal(w.foe.models[0].profile.M, M - 1)
})
test('Bloodgruel\'s +1 is spent once', () => {
  let w
  for (let seed = 1; seed < 40; seed++) { w = world(seed); cast(w, 'ogre-clans-great-maw'); if (w.caster.status.bloodgruel) break }
  assert.equal(takeBloodgruel(w.caster), 1)
  assert.equal(takeBloodgruel(w.caster), 0)
})
test('Dark Magic fires from a real casting: the casting dice reach it', async () => {
  const spell = Object.values(LORES['dark-elves-dark-magic'].spells).find(s => ['hex', 'magic missile', 'direct damage'].includes(s.spellType) && !s.remainsInPlay)
  let seen = false
  for (let seed = 1; seed < 80 && !seen; seed++) {
    const w = world(seed)
    w.caster.wizard = { level: 4, spells: [spell.id], rangeBonus: 0, castThisTurn: [], attempts: 0 }
    w.g.magic = { round: 1, active: 0, power: 12, dispel: 0 }
    const effects = { resolve: async () => {}, hitModel: () => {} }
    await castSpell(w.g, w.caster, spell.id, w.foe, async (q, c) => c.at(-1)[1], effects, { dice: 4, variant: null })
    seen = /Spiteful Conjuration: a (double|treble)/.test(said(w.g))
  }
  assert.ok(seen)
})
