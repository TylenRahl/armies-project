// The army rules connected in rules/armyWiring.js are reached from play.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { equip, applyWounds, saveFor } from './damage.js'
import { unitByNames, findEntry } from './roster.js'
import { createGame } from './game.js'
import { armyHooks } from './armies/index.js'
import { WAP_ARMIES } from '../data/wap/index.js'
import { combatsToFight, fightCombat } from './combat.js'
import { setCurrentGame } from './knightland.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const ARMIES = ['northland', 'dogs-of-war', 'estalia', 'ogre-clans', 'frostland', 'lizardmen', 'desert-dead', 'kingdoms-of-ind', 'cathay', 'chaos-daemons', 'nippon', 'beastmen', 'chaos-dwarfs']

test('every unit of the wired armies fights a round without an error', async () => {
  const problems = []
  for (const army of ARMIES) for (const raw of WAP_ARMIES[army].units) {
    const e = findEntry(army, raw.id)
    if (!e) continue
    try {
      const a = fieldUnit(army, unitByNames(army, raw.id, Math.max(1, Number(String(e.unitSize || '1').match(/\d+/)?.[0]) || 1)), 0)
      const b = fieldUnit('empire', unitByNames('empire', 'halberdiers', 15), 1)
      for (const u of [a, b]) { u.placed = true; equip(u) }
      a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2; b.pos = { x: 30, y: 20.3 + a.base.d }; b.facing = -Math.PI / 2
      a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }; a.status.engaged = b.status.engaged = true; a.status.charged = true
      const g = { units: [a, b], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub: 'fight', phase: 'combat', rng: rngOf(11), log: [], listeners: new Set(), effects: [], terrain: [] }
      setCurrentGame(g)
      const c = combatsToFight(g)[0]
      if (c) await fightCombat(g, c, async (q, ch) => ch[0][1])
    } catch (err) { if (!/no stat line/.test(err.message)) problems.push(`${army}/${raw.id}: ${err.message}`) }
  }
  assert.deepEqual(problems, [])
})

test('Shieldwall adds to the armour save against missiles from the front', () => {
  const u = fieldUnit('northland', unitByNames('northland', 'huscarls', 10), 0); u.placed = true; equip(u)
  assert.ok(saveFor(u, { missile: true, arc: 'front' }).armour < saveFor(u, {}).armour)
})
