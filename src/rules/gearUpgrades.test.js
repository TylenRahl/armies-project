// Every hand-written upgrade, chosen the way the army list chooses it, reaches its unit and can fight and shoot with it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit, modelCount } from './units.js'
import { equip, rangedWeaponsOf } from './damage.js'
import { UPGRADE_EFFECTS } from '../data/wap/upgradeEffects.js'
import { findEntry, unitByNames } from './roster.js'
import { combatsToFight, fightCombat } from './combat.js'
import { shoot } from './shooting.js'
import { setCurrentGame } from './knightland.js'

const rngOf = seed => { let s = seed; return () => ((s = (s * 9301 + 49297) % 233280) / 233280) }
const world = (a, b, sub, seed) => ({ units: [a, b], sides: [{ name: 'Us' }, { name: 'Them' }], active: 0, first: 0, round: 1, sub, phase: sub === 'fight' ? 'combat' : 'shooting', rng: rngOf(seed), log: [], listeners: new Set(), effects: [], terrain: [] })
const field = (army, sel, side) => { const u = fieldUnit(army, sel, side); u.placed = true; u.side = side; equip(u); return u }
const foe = () => field('empire', unitByNames('empire', 'halberdiers', 20), 1)

// the list's own selection that takes the upgrade: among its equipment, armour, command or options (and their sub-choices)
function selectionFor (army, entry, name) {
  const ALIAS = { 'ogre slave': 'slave ogre', 'big stabbas': 'big stabba', 'nasty skulkers': 'nasty skulker', netters: 'netter', 'thwackwheezer puffshrooms': 'twackwheezer puffshrooms', "hunt king's equerries": 'hounds of hunt king' }
  const words = ALIAS[name.toLowerCase()] || name.toLowerCase()
  const is = o => String(o?.name || '').toLowerCase().includes(words)
  const sel = unitByNames(army, entry.id, Math.max(1, Number(entry.unitSize?.min || entry.minimum) || 1))
  const e = (entry.equipment || []).findIndex(is); if (e >= 0) { sel.equipment = e; return sel }
  const a = (entry.armor || []).findIndex(is); if (a >= 0) { sel.armor = a; return sel }
  const c = (entry.command || []).findIndex(is); if (c >= 0) { sel.command = [c]; return sel }
  const o = (entry.options || []).findIndex(is); if (o >= 0) { sel.options = [o]; return sel }
  for (const [i, x] of (entry.options || []).entries()) { const k = (x.options || []).findIndex(is); if (k >= 0) { sel.options = [i]; sel.optionSub = { [i]: k }; return sel } }
  return null
}

test('every hand-written upgrade reaches its unit when chosen, then fights and shoots without an error', async () => {
  const problems = []
  let tried = 0
  for (const key of Object.keys(UPGRADE_EFFECTS)) {
    const [, army, entryId, name] = key.split(':')
    const entry = findEntry(army, entryId)
    if (!entry) continue // (a mount's upgrade: applied with its rider)
    try {
      const sel = selectionFor(army, entry, name)
      if (!sel) { problems.push(`${key}: the army list offers no such choice`); continue }
      for (const seed of [2, 9]) {
        const a = field(army, sel, 0); const b = foe()
        assert.ok((a.upgradesApplied || []).some(x => x.name === name && x.applied !== false), `not applied`)
        a.pos = { x: 30, y: 20 }; a.facing = Math.PI / 2; b.pos = { x: 30, y: 20 + a.base.d + 0.1 }; b.facing = -Math.PI / 2
        a.engagedWith = { [b.id]: 'front' }; b.engagedWith = { [a.id]: 'front' }; a.status.engaged = b.status.engaged = true; a.status.charged = true
        const g = world(a, b, 'fight', seed); setCurrentGame(g)
        await fightCombat(g, combatsToFight(g)[0], async (q, c) => c[c.length > 1 ? 1 : 0][1])
        const s = field(army, sel, 0); const t = foe()
        s.pos = { x: 30, y: 10 }; s.facing = Math.PI / 2; t.pos = { x: 30, y: 22 }; t.facing = -Math.PI / 2
        const g2 = world(s, t, 'shoot', seed); setCurrentGame(g2)
        for (const w of rangedWeaponsOf(s)) { s.status.shot = false; if (modelCount(t)) await shoot(g2, s, t, async (q, c) => c[c.length > 1 ? 1 : 0][1], { weapon: 'ranged:' + w.key }) }
      }
      tried++
    } catch (e) { if (!/no stat line/.test(e.message)) problems.push(`${key}: ${e.message}`) }
  }
  assert.deepEqual(problems, [])
  assert.ok(tried > 50, `only ${tried} upgrades exercised`)
})
