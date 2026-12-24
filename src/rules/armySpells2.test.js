// Tests for the part-2 army spell effects (src/data/wap/armySpellEffects2.js; WAP <Army> books, pages in that file).
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { executeSpell } from './spellEffects.js'
import { spellById } from '../data/wap/lores.js'
import { spellFlagOn } from './spellFlags.js'

const fresh = () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 11, terrain: false })
  const me = g.units.find(u => u.side === 0 && u.models.length > 5)
  const foe = g.units.find(u => u.side === 1 && u.models.length > 5)
  me.pos = { x: 20, y: 40 }; foe.pos = { x: 20, y: 10 }
  return { g, me, foe }
}
const logs = g => g.log.map(l => l.text || l).join('\n')

test('Mankara (Tomb Kings p.5): 3D6 random move is rolled and logged', async () => {
  const { g, me } = fresh(); const y = me.pos.y
  const r = await executeSpell(g, me, spellById('tomb-kings-nehekhara-mankaras-incantation-of-urgency'), me)
  assert.ok(r)
  assert.match(logs(g), /3D6/); assert.notEqual(me.pos.y, y)
})
test('Neferre (Tomb Kings p.5): Leadership halved, rounded up', async () => {
  const { g, me, foe } = fresh(); const ld = foe.models[0].profile.Ld
  await executeSpell(g, me, spellById('tomb-kings-nehekhara-neferres-incantation-of-quaking-horror'), foe)
  assert.equal(foe.models[0].profile.Ld, Math.ceil(ld / 2))
})
test('Cloak of Jet (Grand Cathay p.4) and Hands of Karkora (Dogs of War p.5) leave flags the phase code reads', async () => {
  const { g, me, foe } = fresh()
  await executeSpell(g, me, spellById('grand-cathay-yin-cloak-of-jet'), me)
  assert.ok(spellFlagOn(g, me, 'no-enemy-spells'))
  await executeSpell(g, me, spellById('dogs-of-war-battle-magic-hands-of-karkora'), foe)
  assert.ok(spellFlagOn(g, foe, 'karkora'))
})
test('Death Spasm (Dark Elves p.4): Toughness tests are logged', async () => {
  const { g, me, foe } = fresh()
  await executeSpell(g, me, spellById('dark-elves-dark-magic-death-spasm'), foe)
  assert.match(logs(g), /T tests for/)
})
test('Madrigal of Greening (Wood Elves p.5): a forest 12" across is summoned', async () => {
  const { g, me } = fresh(); const n = (g.terrain || []).length
  await executeSpell(g, me, spellById('wood-elves-athel-loren-madrigal-of-greening'), me, { point: { x: 30, y: 24 } })
  assert.equal(g.terrain.length, n + 1); assert.equal(g.terrain.at(-1).kind, 'wood')
})
test('Gravitic Redirection (Lizardmen p.4): a D6 per model, 4+ wounds', async () => {
  const { g, me, foe } = fresh()
  await executeSpell(g, me, spellById('lizardmen-geomancy-gravitic-redirection'), foe)
  assert.match(logs(g), /need 4\+/)
})
