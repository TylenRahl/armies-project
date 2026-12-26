// THE CHARACTER CHECKLIST (TylenRahl, 2026-12-05: "make sure their equipment is shown and implemented in the game").
// Writes docs/rules/character-coverage.md and prints the totals. Three kinds of gap, per army:
//   items      a unit's own (fixed) magic items not yet checked by hand: done when a per-army ItemEffects file has a
//              hand-written 'fixed:' effect for it, or data/wap/characterStatus.js names where it is handled (an army
//              hook) or why it cannot be mechanical ('partly' = the text parser read some of it)
//   upgrades   option upgrades with rules text (units[].upgrades: a Rat Daemon's Corruptor ...) — done when
//              rules/upgrades.js reads every sentence (it applies them at fielding), or characterStatus.js names where
//   equipment  equipment words no weapon profile resolves (rules/damage.js wapWeaponKit `unknown`): they fall back to
//              a plain hand weapon
// `--json` prints the totals as JSON (the test in src/rules/characterCoverage.test.js keeps them from growing).
import { writeFileSync } from 'node:fs'
import { allItems } from '../src/data/wap/items.js'
import { ITEM_EFFECT_FILES } from '../src/data/wap/itemEffectsRegistry.js'
import { partsOf } from '../src/rules/itemEffects.js'
import { WAP_ARMIES } from '../src/data/wap/index.js'
import { CHARACTER_STATUS } from '../src/data/wap/characterStatus.js'
import { armyEntries } from '../src/rules/roster.js'
import { fieldUnit } from '../src/rules/units.js'
import { wapWeaponKit } from '../src/rules/damage.js'
import { readUpgrade } from '../src/rules/upgrades.js'
import { UPGRADE_EFFECTS } from '../src/data/wap/upgradeEffects.js'

export function coverage () {
  const armies = {}
  const of = a => (armies[a] = armies[a] || { items: [], itemsTotal: 0, upgrades: [], upgradesTotal: 0, equipment: [] })
  // ---- fixed items: done only when checked by hand against the book — a hand-written effect in a per-army
  // ItemEffects file (data/wap/itemEffectsRegistry.js, key 'fixed:...'), or a line in characterStatus.js. What the
  // text parser reads alone is never counted: it keeps the parts it understands and drops the rest silently.
  const handWritten = new Set(ITEM_EFFECT_FILES.flatMap(f => Object.keys(f.effects).filter(k => k.startsWith('fixed:'))))
  for (const it of allItems()) {
    if (it.army !== 'fixed') continue
    const army = it.id.split(':')[1]
    const r = of(army); r.itemsTotal++
    if (CHARACTER_STATUS[it.id]) continue
    const parts = partsOf(it.effect)
    // (a hand-written effect still holding a manual part is not done: that part has no mechanic yet)
    if (handWritten.has(it.id) && !parts.some(p => p.kind === 'manual')) continue
    const real = parts.filter(p => p.kind !== 'manual' && !(p.kind === 'weapon' && !p.S && !(p.rules || []).length))
    r.items.push({ id: it.id, name: it.name, unit: it.fixedFor, partial: real.length > 0, text: it.text })
  }
  // ---- upgrades
  for (const [army, book] of Object.entries(WAP_ARMIES)) {
    for (const u of book.units || []) {
      for (const up of u.upgrades || []) {
        if (!up.text) continue
        const r = of(army); r.upgradesTotal++
        const key = `upgrade:${army}:${u.id}:${up.name}`
        // (done when rules/upgrades.js reads every sentence of it, so it is applied when fielded, or characterStatus names it)
        // (or when it is written by hand in data/wap/upgradeEffects.js, applied from that entry)
        if (!CHARACTER_STATUS[key] && !UPGRADE_EFFECTS[key] && readUpgrade(up.text).unread.length) r.upgrades.push({ key, unit: u.name, name: up.name })
      }
    }
  }
  // ---- equipment words with no profile (each entry fielded with its default choices)
  for (const army of Object.keys(WAP_ARMIES)) {
    const seen = new Set()
    let entries = []
    try { entries = armyEntries(army) } catch { entries = [] }
    for (const e of entries) {
      let u = null
      try { u = fieldUnit(army, { entryId: e.id, count: e.minimum || 1, options: [], command: [], items: [] }, 0) } catch { continue }
      const kit = wapWeaponKit(u)
      for (const w of kit?.unknown || []) {
        const word = String(w).toLowerCase().trim()
        // (armour, shields, bucklers and barding are worn, not wielded: rules/damage.js equip reads them from the same line)
        if (/\b(armour|shields?|bucklers?|barding|plate|mail)\b/.test(word) && !/\b(weapon|blade|gun|cannon|profile)\b/.test(word)) continue
        if (!word || seen.has(word) || CHARACTER_STATUS[`equip:${army}:${word}`]) continue
        seen.add(word)
        of(army).equipment.push({ word, unit: e.name })
      }
    }
  }
  const totals = { items: 0, itemsTotal: 0, upgrades: 0, upgradesTotal: 0, equipment: 0 }
  for (const r of Object.values(armies)) { totals.items += r.items.length; totals.itemsTotal += r.itemsTotal; totals.upgrades += r.upgrades.length; totals.upgradesTotal += r.upgradesTotal; totals.equipment += r.equipment.length }
  return { armies, totals }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { armies, totals } = coverage()
  if (process.argv.includes('--json')) { console.log(JSON.stringify(totals)); process.exit(0) }
  const order = Object.entries(armies).sort((a, b) => (b[1].items.length + b[1].upgrades.length + b[1].equipment.length) - (a[1].items.length + a[1].upgrades.length + a[1].equipment.length))
  let md = '# Characters\' gear: what is still to make work\n\nGenerated by `node tools/character-coverage.mjs`. Done when every list is empty: an item, upgrade or word is done when it works in the rules, or when `src/data/wap/characterStatus.js` says where it is handled or why it cannot be mechanical.\n\n'
  md += `**Still to do:** ${totals.items} of ${totals.itemsTotal} special characters' own items, ${totals.upgrades} of ${totals.upgradesTotal} upgrades, ${totals.equipment} equipment words with no profile.\n\n`
  md += '| Army | Items to do | Upgrades to do | Equipment words |\n|---|---|---|---|\n'
  for (const [a, r] of order) md += `| ${a} | ${r.items.length} / ${r.itemsTotal} | ${r.upgrades.length} / ${r.upgradesTotal} | ${r.equipment.length} |\n`
  for (const [a, r] of order) {
    if (!r.items.length && !r.upgrades.length && !r.equipment.length) continue
    md += `\n## ${a}\n\n`
    for (const it of r.items) md += `- item: **${it.name}** (${it.unit})${it.partial ? ' — partly' : ''}\n`
    for (const up of r.upgrades) md += `- upgrade: **${up.name}** (${up.unit})\n`
    for (const eq of r.equipment) md += `- equipment: **${eq.word}** (${eq.unit})\n`
  }
  writeFileSync(new URL('../docs/rules/character-coverage.md', import.meta.url), md)
  console.log(JSON.stringify(totals))
  for (const [a, r] of order) console.log(a, r.items.length + '/' + r.itemsTotal, r.upgrades.length + '/' + r.upgradesTotal, r.equipment.length)
}
