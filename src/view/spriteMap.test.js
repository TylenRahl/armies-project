// Which picture a model wears when its unit has chosen a combat weapon (rulebook p.213, Step 1.1) - view/spriteMap.js
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { fieldUnit } from '../rules/units.js'
import { unitByNames } from '../rules/roster.js'
import { equip } from '../rules/damage.js'
import { chooseCombatWeapon } from '../rules/weaponChoice.js'
import { kitsOf, spriteKey, chosenWeaponId, pictureOf } from './spriteMap.js'
import { ARMIES } from '../data/wap/adapter.js'
import { fightingWith } from '../ui/fightingWith.js'

const O = 'orcs-goblins'
const game = { round: 1, active: 0 }
const now = () => `${game.round}:${game.active}`
const mob = (equipment = 'Great weapons') => { const u = fieldUnit(O, unitByNames(O, 'black-orcs', 10, { equipment }), 0); equip(u); return u }
const manifest = Object.fromEntries(['tow-og-black-orc', 'tow-og-black-orc-great', 'tow-og-black-orc-paired'].map(k => [k, {}]))

test('kitsOf: with no choice (or no turn given) it is what the unit was bought with', () => {
  const g = mob('Great weapons')
  const p = mob('Additional hand weapons')
  assert.equal(kitsOf(g, g.models[0])[0], 'great')
  assert.equal(kitsOf(p, p.models[0])[0], 'paired')
  chooseCombatWeapon(game, g, 'hand weapon')
  assert.equal(kitsOf(g, g.models[0])[0], 'great') // no turn passed: the choice is not current
})

test('kitsOf: a current choice wins; a choice the engine refuses changes nothing', () => {
  const g = mob('Great weapons')
  assert.equal(chooseCombatWeapon(game, g, 'hand weapon'), false)   // WAP black orcs with great weapons carry no hand weapon
  assert.equal(chosenWeaponId(g, g.models[0], now()), null)
  assert.equal(chooseCombatWeapon(game, g, 'great weapon'), true)
  assert.deepEqual(kitsOf(g, g.models[0], now()).slice(0, 1), ['great'])
  assert.equal(chosenWeaponId(g, g.models[0], now()), 'great weapon')
  const p = mob('Additional hand weapons')
  chooseCombatWeapon(game, p, 'additional hand weapon')
  assert.equal(kitsOf(p, p.models[0], now())[0], 'paired')
})

test('kitsOf: the choice expires with the turn', () => {
  const g = mob('Great weapons')
  chooseCombatWeapon(game, g, 'great weapon')
  assert.equal(chosenWeaponId(g, g.models[0], now()), 'great weapon')
  game.round = 2
  assert.equal(chosenWeaponId(g, g.models[0], now()), null)
  assert.equal(kitsOf(g, g.models[0], now())[0], 'great')   // back to what it was bought with
  game.round = 1
})

test('spriteKey: wears the bought weapon picture', () => {
  const u = mob('Great weapons')
  assert.match(spriteKey(u, u.models[0], manifest, now()), /^tow-og-black-orc-great/)
  chooseCombatWeapon(game, u, 'great weapon')
  assert.match(spriteKey(u, u.models[0], manifest, now()), /^tow-og-black-orc-great/)
  const p = mob('Additional hand weapons')
  assert.match(spriteKey(p, p.models[0], manifest, now()), /^tow-og-black-orc-paired/)
})

test('fightingWith: names the chosen weapon only while the choice is current', () => {
  const u = mob('Great weapons')
  assert.equal(fightingWith(game, u), '')
  chooseCombatWeapon(game, u, 'great weapon')
  assert.equal(fightingWith(game, u), 'Great Weapon')
  game.round = 2
  assert.equal(fightingWith(game, u), '')
  game.round = 1
  const gs = fieldUnit('empire', unitByNames('empire', 'greatswords', 10), 0)
  equip(gs)
  // WAP Rulebook p.56: a model with another close combat weapon besides its hand weapon "must use this at all times",
  // so Greatswords cannot switch to their hand weapon, and their great weapon is what they fight with.
  assert.equal(chooseCombatWeapon(game, gs, 'hand weapon'), false)
  chooseCombatWeapon(game, gs, 'great weapon')
  assert.match(fightingWith(game, gs), /great weapon/i)
})

// ---- the WAP army slugs and unit ids reach the right picture family ----
const fam = (army, id, opts = {}) => {
  const e = ARMIES[army].units.find(u => u.id === id)
  const u = fieldUnit(army, unitByNames(army, id, Math.max(1, e.minimum || 1), opts), 0)
  return { u, p: pictureOf(u), key: spriteKey(u, u.models[0], bigManifest) }
}
const bigManifest = JSON.parse(readFileSync(new URL('../../public/images/manifest.json', import.meta.url)))

test('pictureOf: a unit of each mapped army gets its own army\'s family', () => {
  assert.equal(fam('empire', 'halberdiers').p.family, 'emp-halberdier')
  assert.equal(fam('orcs-goblins', 'orc-warriors').p.family, 'og-orc-boy')
  assert.equal(fam('dwarfs', 'longbeards').p.family, 'dw-longbeard')
  assert.equal(fam('ratmen', 'rat-warriors').p.family, 'sk-rat-warrior')
  assert.equal(fam('chaos-daemons', 'wrath-daemons').p.family, 'dc-wrath')
  assert.equal(fam('cathay', 'jade-warriors').p.family, 'gc-jade')
  assert.equal(fam('northland', 'marauders').p.family, 'nor-marauders')
})

test('pictureOf: stand-ins are marked borrowed, own art is not', () => {
  assert.equal(fam('hobgoblins', 'wolf-raiders').p.borrowed, false)
  assert.equal(fam('hobgoblins', 'kheshig-wolf-riders').p.family, 'hob-kheshig-wolf-riders')
  assert.equal(fam('hobgoblins', 'kheshig-wolf-riders').p.borrowed, false)
  assert.equal(fam('dogs-of-war', 'ogres').p.family, 'ok-bull')
  assert.equal(fam('chaos-daemons', 'first-daemon-prince').p.family, 'dae-first-daemon-prince')
  assert.equal(fam('chaos-daemons', 'first-daemon-prince').p.borrowed, false)
  assert.equal(fam('empire', 'halberdiers').p.borrowed, false)
})

test('pictureOf: a unit with no art gets no picture (a plain lettered base)', () => {
  // a unit built here, whose entry id no table row matches, so the test never depends on an undrawn real unit
  assert.equal(pictureOf({ army: 'ogre-clans', entryId: 'no-such-unit-in-any-table', troopType: ['Infantry'] }), null)
  assert.equal(fam('nippon', 'samurai-warriors').key, 'tow-nip-samurai')   // (Nippon is drawn now)
})

test('spriteKey: the command models of a unit keep their role suffix', () => {
  const m = { 'tow-emp-halberdier': {}, 'tow-emp-halberdier-champion': {}, 'tow-emp-halberdier-standard': {} }
  const u = fieldUnit('empire', unitByNames('empire', 'halberdiers', 10), 0)
  assert.equal(spriteKey(u, { role: 'champion' }, m), 'tow-emp-halberdier-champion')
  assert.equal(spriteKey(u, { role: 'standard' }, m), 'tow-emp-halberdier-standard')
  assert.equal(spriteKey(u, { role: 'musician' }, m), 'tow-emp-halberdier')   // no musician picture: the plain one
})

test('pictureOf: a mounted character wears its mount\'s or its army\'s rider picture', () => {
  const r = fam('empire', 'commanders-general', { mount: 'Imperial Griffon' })
  assert.equal(r.p.family, 'mnt-emp-commanders-general-imperial-griffon')   // his own picture on it (tow_redraw_mnt.py)
  const k = fam('empire', 'commanders-general', { mount: 'Warhorse' })
  assert.equal(k.p.family, 'emp-knight-champion')
})

// (2026-12-11: the Pistoliers' musician was the foot Halberdiers' musician)
test('a mounted unit\'s musician and standard bearer are on horses', () => {
  const m = JSON.parse(readFileSync(new URL('../../public/images/manifest.json', import.meta.url), 'utf8'))
  for (const entryId of ['pistoliers', 'outriders', 'roadwardens']) {
    for (const role of ['musician', 'standard']) {
      const k = spriteKey({ army: 'empire', entryId, options: [] }, { role }, m)
      assert.deepEqual(m[k]?.baseMm, [30, 60], `${entryId} ${role}: ${k}`)
    }
  }
})
