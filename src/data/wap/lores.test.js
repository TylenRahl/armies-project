// Tests for lores.js: the rulebook lores against the pages (WAP Rulebook p.90-94) and every Wizard entry's lores.
import test from 'node:test'
import assert from 'node:assert/strict'
import { LORES, RULEBOOK_LORE_IDS, spellById, pickSpells, loresFromText } from './lores.js'
import { ARMIES } from './adapter.js'

// [casting values of spells 1..6], signature value, from the pages
const PAGE = {
  fire: { sig: ['Fireball', 5], spells: [5, 8, 10, 10, 11, 13], names: ['Cascading Fire-Cloak', 'Flaming Sword of Rhuin', 'The Burning Head', 'Piercing Bolts of Burning', 'Fulminating Flame Cage', 'Flame Storm'] }, // p.90
  metal: { sig: ['Searing Doom', 10], spells: [7, 9, 9, 9, 12, 15] }, // p.90-91
  life: { sig: ['Earth Blood', 8], spells: [6, 8, 8, 9, 9, 18] }, // p.91
  beasts: { sig: ['Wyssan\'s Wildform', 10], spells: [6, 8, 9, 9, 10, 13] }, // p.91-92
  heavens: { sig: ['Iceshard Blizzard', 7], spells: [6, 7, 10, 11, 12, 16] }, // p.92
  light: { sig: ['Shem\'s Burning Gaze', 5], spells: [6, 8, 9, 10, 10, 14] }, // p.93
  shadow: { sig: ['Melkoth\'s Mystifying Miasma', 5], spells: [5, 10, 13, 13, 14, 18] }, // p.93
  death: { sig: ['Spirit Leech', 7], spells: [4, 6, 10, 10, 13, 15] } // p.94
}
test('the eight rulebook lores, each a signature spell and six numbered spells', () => {
  assert.deepEqual([...RULEBOOK_LORE_IDS].sort(), Object.keys(PAGE).sort())
  for (const [id, p] of Object.entries(PAGE)) {
    const l = LORES[id]
    assert.ok(l.attribute?.name, id + ' attribute')
    const sig = l.spells.find(s => s.signature)
    assert.equal(sig.name, p.sig[0]); assert.equal(sig.castingValue, p.sig[1])
    assert.deepEqual([1, 2, 3, 4, 5, 6].map(n => l.spells.find(s => s.number === n).castingValue), p.spells, id)
    for (const s of l.spells) { assert.ok(s.range && s.spellType && s.effect && s.source.startsWith('WAP Rulebook p.')) ; assert.notEqual(s.effect.kind, 'manual', s.id) }
  }
})
test('boosted versions from the page (Fireball 36"/13+, 48"/17+; Flame Storm large 26+)', () => {
  const f = spellById('fire-fireball'); assert.deepEqual(f.variants.map(v => [v.range, v.castingValue]), [['36"', 13], ['48"', 17]])
  assert.equal(spellById('fire-flame-storm').variants[0].castingValue, 26)
})
test('spell choice follows p.19-20: level 2 knows 2 spells of level 1-4 plus the signature; no duplicates in an army', () => {
  const taken = new Map()
  const a = pickSpells({ level: 2, lores: ['fire'], taken, rng: () => 0.5 })
  assert.equal(a.chosen.length, 2); assert.equal(a.signatures.length, 1); assert.ok(a.chosen.every(s => s.number <= 4))
  const b = pickSpells({ level: 4, lores: ['fire'], taken, rng: () => 0.1 })
  for (const s of b.chosen) assert.ok(!a.chosen.includes(s))
})
test('lore names are read from wizard text', () => {
  assert.deepEqual(loresFromText('empire', 'Thyrus Gormann is a Level 4 Wizard who uses the Lore of Fire.'), ['fire'])
  assert.ok(loresFromText('empire', 'They use one of the following Lores of Magic: Beasts, Death, Heavens, Fire, Light, Life, Metal, Shadow').length === 8)
})
test('every Wizard entry in every army has at least one lore that exists', () => {
  const bad = []
  let wizards = 0
  for (const a of Object.values(ARMIES)) for (const e of a.units) {
    if (!e.wizardLevel) continue
    wizards++
    if (!e.lores.length || !e.lores.every(id => LORES[id])) bad.push(`${a.id}/${e.name}`)
  }
  assert.ok(wizards > 100)
  assert.deepEqual(bad, [])
})
