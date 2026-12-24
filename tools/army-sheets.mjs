// Review sheets data: every entry's picture (minimum unit) and every mounted variant, per army, as JSON.
// Run: node tools/army-sheets.mjs /tmp/keys.json && python3 tools/army-sheets.py /tmp/keys.json  (writes army-pictures/<army>.png)
import { readFileSync, writeFileSync } from 'node:fs'
const W = new URL('..', import.meta.url).pathname
const { ARMIES, ARMY_NAMES } = await import(W + 'src/data/wap/adapter.js')
const { newUnit, unitByNames } = await import(W + 'src/rules/roster.js')
const { fieldUnit } = await import(W + 'src/rules/units.js')
const { spriteKey } = await import(W + 'src/view/spriteMap.js')
const manifest = JSON.parse(readFileSync(W + 'public/images/manifest.json'))
const out = {}
for (const [army, A] of Object.entries(ARMIES)) {
  const rows = []
  for (const e of A.units) {
    try { const u = fieldUnit(army, unitByNames(army, e.id, Math.max(1, e.minimum || 1)), 0); rows.push({ label: e.name || e.id, key: spriteKey(u, u.models[0], manifest) }) } catch {}
    ;(e.mounts || []).forEach((m, i) => {
      if (/^(none|on foot)$/i.test(m.name)) return
      try { const sel = newUnit(e); sel.mount = i; const u = fieldUnit(army, sel, 0); rows.push({ label: `${e.name || e.id} on ${m.name}`, key: spriteKey(u, u.models[0], manifest) }) } catch {}
    })
  }
  out[army] = { name: ARMY_NAMES?.[army] || army, rows: rows.map(r => ({ ...r, file: r.key && manifest[r.key]?.file })) }
}
writeFileSync(process.argv[2], JSON.stringify(out))
console.log(Object.entries(out).map(([a, v]) => `${a}:${v.rows.length}`).join(' '))
