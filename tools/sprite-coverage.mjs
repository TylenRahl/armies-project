// Sprite coverage report: for every entry of every WAP army, which picture a minimum-size unit
// would show (fieldUnit + spriteKey, exactly as the table does), then writes docs/sprite-coverage.md
// listing per army the entries with a fitting picture, a BORROWED stand-in, or NO picture.
// The NO list is the to-draw list for new art. Run: node tools/sprite-coverage.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { ARMIES } from '../src/data/wap/adapter.js'
import { fieldUnit } from '../src/rules/units.js'
import { unitByNames } from '../src/rules/roster.js'
import { spriteKey, pictureOf } from '../src/view/spriteMap.js'

const manifest = JSON.parse(readFileSync(new URL('../public/images/manifest.json', import.meta.url)))
const out = ['# Sprite coverage', '',
  'Written by `node tools/sprite-coverage.mjs`. Picture chosen for a minimum-size unit of each entry.',
  '"Fitting" = the picture shows that unit. "Borrowed" = another unit or army\'s art standing in, acceptable but should be replaced.',
  '"None" = plain lettered base: this is the to-draw list.', '']
const totals = []
for (const [army, book] of Object.entries(ARMIES)) {
  const fit = []; const borrowed = []; const none = []
  for (const e of book.units) {
    let key = null; let b = false
    try {
      const u = fieldUnit(army, unitByNames(army, e.id, Math.max(1, e.minimum || 1)), 0)
      key = spriteKey(u, u.models[0], manifest)
      b = !!pictureOf(u)?.borrowed
    } catch (err) { none.push(`${e.id} (could not be fielded: ${err.message})`); continue }
    if (!key) none.push(e.id)
    else if (b) borrowed.push(`${e.id} -> ${key.replace(/^tow-/, '')}`)
    else fit.push(`${e.id} -> ${key.replace(/^tow-/, '')}`)
  }
  totals.push(`${army}: ${fit.length} fitting / ${borrowed.length} borrowed / ${none.length} none (of ${book.units.length})`)
  out.push(`## ${book.name} (${army}): ${fit.length} fitting, ${borrowed.length} borrowed, ${none.length} none`, '')
  out.push('### Fitting picture', fit.length ? fit.map(x => `- ${x}`).join('\n') : '(none)', '')
  out.push('### Borrowed stand-in', borrowed.length ? borrowed.map(x => `- ${x}`).join('\n') : '(none)', '')
  out.push('### No picture (to draw)', none.length ? none.map(x => `- ${x}`).join('\n') : '(none)', '')
}
mkdirSync(new URL('../docs/', import.meta.url), { recursive: true })
writeFileSync(new URL('../docs/sprite-coverage.md', import.meta.url), out.join('\n'))
console.log(totals.join('\n'))
