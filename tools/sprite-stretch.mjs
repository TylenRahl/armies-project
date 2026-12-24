// WAP: every picture the table shows (minimum units, every mount, command models), drawn for one base shape but fielded on
// another, so it is squashed or stretched. Ratio = (picture w/d) / (fielded w/d); off when outside 0.85-1.18.
import { readFileSync, writeFileSync } from 'node:fs'
const W = new URL('..', import.meta.url).pathname.replace(/\/$/, '')
const { ARMIES } = await import(W + '/src/data/wap/adapter.js')
const { newUnit, unitByNames } = await import(W + '/src/rules/roster.js')
const { fieldUnit } = await import(W + '/src/rules/units.js')
const { spriteKey } = await import(W + '/src/view/spriteMap.js')
const manifest = JSON.parse(readFileSync(W + '/public/images/manifest.json'))
const seen = new Map()
const check = (army, label, u) => {
  for (const m of u.models.slice(0, 6)) {
    const k = spriteKey(u, m, manifest); if (!k || !manifest[k]?.baseMm) continue
    const [pw, pd] = manifest[k].baseMm; const fw = u.base.w * 25.4, fd = u.base.d * 25.4
    const r = (pw / pd) / (fw / fd)
    if (r < 0.85 || r > 1.18) { const id = k + '@' + fw.toFixed(0) + 'x' + fd.toFixed(0); if (!seen.has(id)) seen.set(id, `${army} | ${label} -> ${k} drawn ${pw}x${pd}mm, fielded ${fw.toFixed(0)}x${fd.toFixed(0)}mm (x${r.toFixed(2)})`) }
  }
}
for (const [army, A] of Object.entries(ARMIES)) for (const e of A.units) {
  try { check(army, e.id, fieldUnit(army, unitByNames(army, e.id, Math.max(1, e.minimum || 1)), 0)) } catch {}
  ;(e.mounts || []).forEach((mt, i) => { if (/^(none|on foot)$/i.test(mt.name)) return; try { const s = newUnit(e); s.mount = i; check(army, `${e.id} on ${mt.name}`, fieldUnit(army, s, 0)) } catch {} })
}
const out = [...seen.values()].sort(); writeFileSync(process.argv[2], out.join('\n') + '\n'); console.log(out.length, 'stretched pictures')
