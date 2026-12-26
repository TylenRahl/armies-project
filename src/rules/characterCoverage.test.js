// THE CHARACTER CHECKLIST only goes down (tools/character-coverage.mjs: special characters' own items, upgrades and
// equipment words not yet made to work). When a round finishes an army, lower the numbers here to the new totals.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { coverage } from '../../tools/character-coverage.mjs'

const MOST = { items: 1, upgrades: 0, equipment: 0 }

test('the character checklist never grows', () => {
  const { totals } = coverage()
  for (const k of Object.keys(MOST)) assert.ok(totals[k] <= MOST[k], `${k}: ${totals[k]} still to do, more than the ${MOST[k]} recorded`)
})

// every line of characterStatus.js says where (an existing file) or why
test('each checklist status names an existing file or a reason', async () => {
  const { CHARACTER_STATUS } = await import('../data/wap/characterStatus.js')
  const { existsSync } = await import('node:fs')
  for (const [k, v] of Object.entries(CHARACTER_STATUS)) {
    const m = String(v).match(/^(hook|flavour|outside): (.+)$/)
    assert.ok(m, `${k}: "${v}" must start hook:, flavour: or outside:`)
    if (m[1] === 'hook') assert.ok(existsSync(new URL(`../../${m[2].split(' ')[0]}`, import.meta.url)), `${k}: no file ${m[2]}`)
  }
})
