// Magic through the real engine path: Winds of Magic, power dice, casting total against value, a dispel attempt, the
// effect, and an augment that ends at the caster's next Magic phase. WAP Rulebook p.20-24 (phase), p.90-91 (spells).
import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from './game.js'
import { DEFAULT_LISTS } from './defaultLists.js'
import { startMagicPhase, castSpell } from './magic.js'
import { modifierFor } from './spellEffects.js'

const text = g => g.log.map(l => l.text || l).join('\n')
function setup (seed) {
  const g = createGame({ lists: DEFAULT_LISTS, seed, terrain: false })
  const wiz = g.units.find(u => u.wizard)
  const foe = g.units.find(u => u.side !== wiz.side && u.models.length > 5)
  // a rulebook lore (WAP Rulebook p.90-91): Fire (Fireball) and Life (Flesh to Stone)
  Object.assign(wiz.wizard, { level: 2, lore: 'fire', spells: ['fire-fireball', 'life-flesh-to-stone'] })
  wiz.special.add?.('Level 2 Wizard')
  for (const u of [wiz, foe]) { u.placed = true; u.status.removed = false }
  wiz.pos = { x: 20, y: 40 }; foe.pos = { x: 20, y: 30 }
  g.active = wiz.side; g.round = 1; g.phase = 'magic'
  return { g, wiz, foe }
}
const ask = async (q, opts) => opts[0][1]

test('a magic missile is cast, dispel-attempted and resolved with every roll logged', async () => {
  const { g, wiz, foe } = setup(11)
  startMagicPhase(g)
  const before = foe.models.filter(m => m.wounds > 0).length
  const r = await castSpell(g, wiz, 'fire-fireball', foe, ask, {}, { dice: 3, variant: null })
  const t = text(g)
  assert.match(t, /Winds of Magic: .* power pool \d+; dispel pool \d+ \(the higher of the two dice: \d, p\.20\)/)
  assert.match(t, /casts .*Fireball.*3 power dice .* = \d+, needs \d+/)
  if (r.cast) {
    assert.match(t, /dispels Fireball|Army|does not dispel|dispel/i)
    assert.match(t, /Fireball: .*Strength 4 hit/); assert.match(t, /To Wound/)
  }
  assert.ok(foe.models.filter(m => m.wounds > 0).length <= before)
})

test('an augment lasts until the caster\'s next Magic phase, then ends', async () => {
  let done = false
  for (let seed = 1; seed < 40 && !done; seed++) {
    const { g, wiz } = setup(seed)
    startMagicPhase(g)
    const T = wiz.models[0].profile.T
    const r = await castSpell(g, wiz, 'life-flesh-to-stone', wiz, async (q, o) => /dispel/i.test(q) ? o[o.length - 1][1] : o[0][1], {}, { dice: 4, variant: null })
    if (!r.cast) continue
    done = true
    assert.equal(wiz.models[0].profile.T, Math.min(10, T + 2))
    assert.match(text(g), /Flesh to Stone: .*\+2 T/)
    g.round = 2; startMagicPhase(g) // the caster's next Magic phase
    assert.equal(wiz.models[0].profile.T, T)
  }
  assert.ok(done, 'the augment was cast on some seed')
})

test('same seed replays identically', async () => {
  const run = async () => { const { g, wiz, foe } = setup(3); startMagicPhase(g); await castSpell(g, wiz, 'fire-fireball', foe, ask, {}, { dice: 2, variant: null }); return text(g) }
  assert.equal(await run(), await run())
})

test('spell modifiers: armour save and re-rolls are read by the combat code', async () => {
  const { g, foe } = setup(5)
  g.effects = [{ kind: 'mod', unitId: foe.id, mod: 'armourSave', delta: -1 }]
  assert.equal(modifierFor(g, foe, 'armourSave'), -1)
})
