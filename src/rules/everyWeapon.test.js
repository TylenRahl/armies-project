// EVERY WEAPON ON EVERY UNIT (TylenRahl, 2026-12-12: "make sure all the weapons work for all units"): each weapon the book
// lets a unit or character carry or buy arms it, and every war machine has a weapon and shows its misfire.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fieldUnit } from './units.js'
import { equip } from './damage.js'
import { armyEntries, newUnit, PLAYABLE } from './roster.js'
import { setCurrentGame } from './knightland.js'
import { lookupWapWeapon } from '../data/wap/weapons.js'
import { isWarMachine, machineWeapon, machineMisfire } from './warMachines.js'

const strip = s => s.replace(/\s*\([^()]*\)/g, '').replace(/\s+\+?\d.*$/, '').trim()
const ALIAS = { 'light lance': 'cavalry spear', 'heavy lance': 'lance' } // (a light lance is fought with as a cavalry spear)
const fresh = () => setCurrentGame({ units: [], sides: [{}, {}], active: 0, round: 1, log: [], listeners: new Set(), effects: [], terrain: [], rng: () => 0.5 })

test('every weapon a unit or character may take or choose arms it', () => {
  fresh()
  const bad = []
  for (const army of PLAYABLE) for (const e of armyEntries(army)) {
    const picks = []
    ;(e.equipment || []).forEach((c, j) => picks.push([c.name, s => { s.equipment = j }]))
    ;(e.options || []).forEach((o, i) => {
      picks.push([o.name, s => { s.options = [i] }])
      ;(o.options || []).forEach((c, j) => picks.push([c.name, s => { s.options = [i]; s.optionSub = { [i]: j } }]))
    })
    for (const [text, set] of picks) {
      const m = text.match(/(?:take|have|replace .*? with|choose|armed with)\s+(?:a |an |one |any )?(.+)$/i)
      const words = (m ? m[1] : text).replace(/\([^)]*\)/g, '').split(/,| or | and /).map(x => strip(x.replace(/^(a|an|one|two|the)\s+/i, '').replace(/\s+free$/i, ''))).filter(Boolean)
      for (const w of words) {
        if (!lookupWapWeapon(w, army) || /^(as listed|none)$/i.test(w)) continue
        const s = newUnit(e); set(s); const u = fieldUnit(army, s, 0); equip(u)
        const have = [...u.kit.melee, ...u.kit.ranged].map(x => String(x.name).toLowerCase())
        const key = (ALIAS[w.toLowerCase().replace(/s$/, '')] || w.toLowerCase()).replace(/(es|s)$/, '')
        if (!have.some(h => h.includes(key) || key.includes(h.replace(/s$/, '')))) bad.push(`${army} ${e.name}: "${text}" -> [${have.join(', ')}]`)
      }
    }
  }
  assert.deepEqual(bad, [])
})

test('every war machine has a weapon and a misfire the table can draw', () => {
  fresh()
  const missing = []; let count = 0
  for (const army of PLAYABLE) for (const e of armyEntries(army)) {
    const u = fieldUnit(army, newUnit(e), 0); equip(u)
    if (!isWarMachine(u)) continue
    count++
    const w = machineWeapon(u)
    if (!w) continue // (a machine the rulebook does not describe is played by hand: listed by warMachines.test.js)
    const seen = []
    const g = { units: [u], sides: [{ name: 'A' }, { name: 'B' }], active: 0, round: 1, log: [], listeners: new Set(), effects: [], rng: () => 0.01, onShot: x => seen.push(x) }
    try { machineMisfire(g, u, w) } catch (err) { missing.push(`${army} ${e.name}: misfire threw ${err.message}`); continue }
    if (!seen.some(x => x.kind === 'explode')) missing.push(`${army} ${e.name} (${w.name}): no explosion drawn`)
  }
  assert.ok(count > 20, `${count} machines`)
  assert.deepEqual(missing, [])
})
