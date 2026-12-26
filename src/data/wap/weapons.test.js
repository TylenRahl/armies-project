// Tests for the WAP weapon table (WAP Rulebook p.56-58 and the army books' own weapons) and its wiring into equip().
import test from 'node:test'
import assert from 'node:assert/strict'
import { RULEBOOK_WEAPONS, ARMY_WEAPONS, lookupWapWeapon, parseProfile, splitRules } from './weapons.js'
import { ARMIES, PLAYABLE } from './adapter.js'
import { newUnit } from '../../rules/roster.js'
import { fieldUnit } from '../../rules/units.js'
import { equip, rangedWeaponsOf, meleeWeaponOf } from '../../rules/damage.js'

const W = RULEBOOK_WEAPONS

test('missile weapons match WAP Rulebook p.57-58', () => {
  const row = (k, range, S, ap, rules) => { assert.equal(W[k].range, range, k + ' range'); assert.equal(W[k].S, S, k + ' S'); assert.equal(W[k].AP, ap, k + ' AP'); for (const r of rules) assert.ok(W[k].rules.includes(r), `${k} has ${r}`) }
  row('shortbow', '18"', '3', '-', ['Multiple Shots (2)', 'Volley Fire'])
  row('bow', '24"', '3', '-', ['Multiple Shots (2)', 'Volley Fire'])
  row('longbow', '30"', '3', '-', ['Multiple Shots (2)', 'Volley Fire'])
  row('crossbow', '30"', '4', '-', ['Move or Fire'])
  row('blowpipe', '12"', '1', '-', ['Multiple Shots (2)', 'Quick to Fire', 'Poisoned Attacks'])
  row('handgun', '24"', '4', '-1', ['Move or Fire'])
  row('pistol', '12"', '4', '-1', ['Quick to Fire'])
  row('brace of pistols', '12"', '4', '-1', ['Multiple Shots (2)', 'Quick to Fire', 'Requires Two Hands'])
  row('javelin', '12"', 'S', '-1', ['Quick to Fire', 'Volley Fire'])
  row('throwing weapon', '8"', 'S', '-', ['Multiple Shots (2)', 'Quick to Fire'])
  row('throwing axe', '6"', 'S+1', '-', ['Quick to Fire'])
  row('sling', '18"', '3', '-1', ['Multiple Shots (2)'])
})

test('close combat weapons match WAP Rulebook p.56-57', () => {
  assert.equal(W['hand weapon'].S, 'S')
  assert.equal(W.polearm.S, 'S+1'); assert.ok(W.polearm.rules.includes('Requires Two Hands'))
  assert.equal(W['great weapon'].S, 'S+1'); assert.equal(W['great weapon'].initiative, -2); assert.equal(W['great weapon'].strengthBonus, 1)
  assert.equal(W.flail.S, 'S'); assert.equal(W.flail.strengthBonus, 2)
  assert.equal(W.spear.initiative, 1); assert.equal(W.spear.extraRanks, 1)
  assert.equal(W.pike.initiative, 3); assert.equal(W.pike.extraRanks, 3); assert.ok(W.pike.rules.includes('Requires Two Hands'))
  assert.equal(W['cavalry spear'].initiative, 1); assert.equal(W['cavalry spear'].strengthBonus, 1)
  assert.equal(W.lance.initiative, 2); assert.equal(W.lance.strengthBonus, 2)
  assert.equal(W['additional hand weapon'].attacks, 1); assert.ok(W['additional hand weapon'].rules.includes('Parry (6+)'))
  for (const k of Object.keys(W)) assert.match(W[k].page, /^WAP Rulebook p\.5[678]$/, k + ' cites a page')
})

test('names are matched case- and plural-insensitively; halberd is the polearm', () => {
  assert.equal(lookupWapWeapon('Crossbows').key, 'crossbow')
  assert.equal(lookupWapWeapon('HANDGUNS').key, 'handgun')
  assert.equal(lookupWapWeapon('Halberd').key, 'polearm') // p.56 note
  assert.equal(lookupWapWeapon('two hand weapons').key, 'additional hand weapon')
  assert.equal(lookupWapWeapon('Brace of pistols').key, 'brace of pistols')
  assert.equal(lookupWapWeapon('Longbows').range, '30"')
  assert.equal(lookupWapWeapon('moon sling of nothing'), null)
})

test('army book weapons: profile parsing and the numbers printed in the books', () => {
  const rh = ARMY_WEAPONS['repeater handgun'] // WAP The Empire p.3
  assert.deepEqual([rh.range, rh.short, rh.S], ['24"', 12, '5']); assert.ok(rh.rules.includes('Multiple Shots (3)'))
  const dc = ARMY_WEAPONS['dwarfen crossbow']; assert.deepEqual([dc.range, dc.S], ['36"', '4']) // WAP Dwarfs p.3
  assert.deepEqual([ARMY_WEAPONS['dwarfen handgun (dwarfs)'].range, ARMY_WEAPONS['dwarfen handgun (dwarfs)'].S], ['24"', '5'])
  const hr = ARMY_WEAPONS['highland long rifle']; assert.deepEqual([hr.range, hr.S], ['36"', '5']); assert.ok(hr.rules.includes('Sniper'))
  assert.equal(ARMY_WEAPONS['repeater handbow'].S, '2') // second profile of one armyRules entry (WAP Dark Elves p.3)
  assert.equal(ARMY_WEAPONS['elven longbow (wood-elves)'].AP, '-1')
  assert.equal(ARMY_WEAPONS['fireglaive'].range, 'Combat'); assert.equal(ARMY_WEAPONS['fireglaive (shooting)'].range, '18"')
  const p = parseProfile('Range:   Strength:   Special Rules: 12/24"   5   Quick Shot\nIn close combat, x')
  assert.deepEqual([p.range, p.short, p.S, p.rules], ['24"', 12, '5', ['Quick Shot']])
  assert.deepEqual(splitRules('Multiple Shots (2)*, Volley Fire'), ['Multiple Shots (2)', 'Volley Fire'])
})

// Words that name a missile weapon in a unit's equipment line (the head of equipmentText, before any " • profile" notes).
const MISSILE = /\b(bows?|longbows?|shortbows?|crossbows?|handguns?|pistols?|slings?|javelins?|blowpipes?|throwing (weapons?|axes?|knives|stars)|muskets?|rifles?|long[ -]rifles?|handbows?)\b/i
const isMachine = e => /war machine/.test(e.category || '')
// Missile words that are not a weapon the unit shoots with (documented): none at present.
const SPECIAL = new Set([])

test('every unit whose equipment names a missile weapon gets a ranged weapon at fieldUnit', () => {
  const failures = []; let checked = 0
  for (const id of PLAYABLE) {
    for (const e of ARMIES[id].units) {
      if (isMachine(e)) continue
      const head = String(e.equipmentText || '').split(' • ')[0]
      const named = head.split(/,|\n| and /).map(x => x.trim()).filter(x => MISSILE.test(x) && !/\bonly\b|counts as/i.test(x))
      if (!named.length || SPECIAL.has(`${id}/${e.id}`)) continue
      const u = fieldUnit(id, newUnit(e), 0); equip(u); checked++
      const got = rangedWeaponsOf(u)
      if (!got.length) failures.push(`${id}/${e.id}: ${named.join('; ')}`)
    }
  }
  assert.ok(checked > 60, `checked ${checked} units`)
  assert.deepEqual(failures, [], 'units with a missile weapon in their equipment but none at fieldUnit')
})

test('fielded units read the WAP table: crossbowmen, handgunners, archers, spearmen, greatswords', () => {
  const field = (army, id) => { const u = fieldUnit(army, newUnit(ARMIES[army].units.find(e => e.id === id)), 0); equip(u); return u }
  const xb = rangedWeaponsOf(field('empire', 'crossbowmen'))[0]
  assert.deepEqual([xb.range, xb.S, xb.AP], [30, 4, 0]); assert.ok(xb.rules.includes('Move or Fire'))
  const hg = rangedWeaponsOf(field('empire', 'handgunners'))[0]
  assert.deepEqual([hg.range, hg.S, hg.AP], [24, 4, -1])
  const lb = rangedWeaponsOf(field('empire', 'archers'))[0]
  assert.deepEqual([lb.range, lb.S], [30, 3])
  const outr = rangedWeaponsOf(field('empire', 'outriders'))[0]
  assert.equal(outr.name, 'Repeater Handgun'); assert.equal(outr.range, 24) // the Empire's own book profile, not the rulebook handgun
  assert.equal(meleeWeaponOf(field('empire', 'greatswords')).key, 'great weapon')
  assert.equal(meleeWeaponOf(field('empire', 'halberdiers')).key, 'polearm')
  assert.equal(meleeWeaponOf(field('empire', 'spearmen')).key, 'spear')
})
