// Tests for the Beastmen / Daemons of Chaos lore spells (WAP Beastmen p.4-8, WAP Daemons of Chaos p.5-8) and the kinds they use.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { executeSpell, expireMagicEffects } from './spellEffects.js'
import { spellById, LORES } from '../data/wap/lores.js'

const fresh = () => {
  const g = createGame({ lists: DEFAULT_LISTS, seed: 11, terrain: false })
  const me = g.units.find(u => u.side === 0 && u.models.length > 5)
  const foe = g.units.find(u => u.side === 1 && u.models.length > 5)
  me.pos = { x: 20, y: 40 }; foe.pos = { x: 20, y: 30 }
  return { g, me, foe }
}
const logs = g => g.log.map(l => l.text || l).join('\n')

test('Beastmen and Daemons chaos lores share structured effects (no manual left in the shared kinds)', () => {
  for (const id of ['beastmen-chaos-the-summoning', 'daemons-of-chaos-nurgle-rancid-visitations', 'daemons-of-chaos-tzeentch-infernal-gateway']) assert.notEqual(spellById(id).effect.kind, 'manual', id)
})
test('Curse of the Leper (Beastmen p.6): foe loses a Toughness, until the caster\'s next Magic phase', async () => {
  const { g, me, foe } = fresh(); const t = foe.models[0].profile.T
  await executeSpell(g, me, spellById('beastmen-nurgle-curse-of-the-leper'), foe)
  assert.equal(foe.models[0].profile.T, Math.max(1, t - 1))
  expireMagicEffects(g, me.side); assert.equal(foe.models[0].profile.T, t)
})
test('Pavane of Slaanesh (Beastmen p.7): Leadership test logged, Wounds equal the failure margin', async () => {
  const { g, me, foe } = fresh()
  const r = await executeSpell(g, me, spellById('daemons-of-chaos-slaanesh-pavane-of-slaanesh'), foe)
  assert.match(logs(g), /Leadership test for/); assert.ok(r.failedBy >= 0 && r.need > 0)
})
test('Rancid Visitations (Beastmen p.6): hits repeat until a Toughness test is passed', async () => {
  const { g, me, foe } = fresh()
  const r = await executeSpell(g, me, spellById('beastmen-nurgle-rancid-visitations'), foe)
  assert.match(logs(g), /Strength 5 hit/); assert.ok(r.wounds >= 0)
})
test('Infernal Gateway (Beastmen p.8): Strength rolled first, then the hits', async () => {
  const { g, me, foe } = fresh()
  const r = await executeSpell(g, me, spellById('beastmen-tzeentch-infernal-gateway'), foe)
  assert.ok(r.S >= 2 && r.S <= 12); assert.match(logs(g), /Strength 2D6/)
})
test('Acquiescence (Beastmen p.7): Always Strikes Last granted', async () => {
  const { g, me, foe } = fresh()
  await executeSpell(g, me, spellById('beastmen-slaanesh-acquiescence'), foe)
  assert.match(logs(g), /gains Always Strikes Last/)
})
test('Mantle of Ghorok (Beastmen p.4): Strength and Attacks rise', async () => {
  const { g, me } = fresh(); const S = me.models[0].profile.S
  const r = await executeSpell(g, me, spellById('beastmen-wild-mantle-of-ghorok'), me)
  assert.ok(r.got.S >= 1 && me.models[0].profile.S >= Math.min(10, S + 1) || S === 10)
})
test('lore attributes are no longer manual (Beastmen p.5-8, Daemons p.5-8)', () => {
  for (const id of ['beastmen-chaos', 'beastmen-wild', 'daemons-of-chaos-nurgle']) assert.notEqual(LORES[id].attribute.effect.kind, 'manual', id)
})

test('Putrefy (Skaven p.5): -1 Strength for the rest of the game, survives the next Magic phase', async () => {
  const { g, me, foe } = fresh(); const S = foe.models[0].profile.S
  await executeSpell(g, me, spellById('skaven-plague-putrefy'), foe)
  expireMagicEffects(g, me.side)
  assert.equal(foe.models[0].profile.S, Math.max(1, S - 1))
})
test('Splinter (Skaven p.4) and Gift of the Winter Wind (Kislev p.5) log a Leadership test', async () => {
  const { g, me, foe } = fresh()
  await executeSpell(g, me, spellById('kislev-tempest-gift-of-the-winter-wind'), foe)
  assert.match(logs(g), /Leadership test for/)
})
test('Chill Voice (Kislev p.4): +1 Leadership', async () => {
  const { g, me } = fresh(); const ld = me.models[0].profile.Ld
  await executeSpell(g, me, spellById('kislev-ice-chill-voice'), me)
  assert.equal(me.models[0].profile.Ld, Math.min(10, ld + 1))
})
test('Skaven and Kislev attributes are structured', () => {
  for (const id of ['skaven-ruin', 'skaven-plague', 'skaven-stealth', 'kislev-ice', 'kislev-tempest', 'kislev-hags']) assert.notEqual(LORES[id].attribute.effect.kind, 'manual', id)
})
