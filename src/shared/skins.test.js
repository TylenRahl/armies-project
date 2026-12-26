import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SKINS, skin, setSkin, skinClasses } from './skins.js'

const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }

test('skins: defaults are the plain earlier-edition, choices are kept, nonsense is refused', () => {
  assert.equal(skin('style'), 'oldworld')
  assert.ok(!skinClasses().includes('tinted'))
  for (const name of Object.keys(SKINS)) {
    for (const c of SKINS[name].choices) { setSkin(name, c.id); assert.equal(skin(name), c.id) }
  }
  setSkin('style', 'phages'); assert.ok(skinClasses().includes('army') && skinClasses().includes('sk-phages'))
  setSkin('style', 'throne'); assert.ok(!skinClasses().includes('army'))
  setSkin('style', 'nonsense')
  assert.equal(skin('style'), 'throne')
  assert.ok(skinClasses().includes('sk-throne') && skinClasses().includes('tinted'))
})

test('skins: every WAP army has a colour of its own, with a class in skins.css; the Void Wars army styles keep their colour blocks', async () => {
  const { readdirSync, readFileSync } = await import('node:fs')
  const armies = readdirSync(new URL('../data/wap/', import.meta.url)).filter(f => f.endsWith('.json') && f !== 'commonItems.json').map(f => f.replace('.json', ''))
  const skinsCss = readFileSync(new URL('../ui/skins.css', import.meta.url), 'utf8')
  const armyCss = readFileSync(new URL('../ui/armySkins.css', import.meta.url), 'utf8')
  for (const a of armies) {
    assert.ok(SKINS.colour.choices.some(c => c.id === a), `no colour for ${a}`)
    assert.ok(new RegExp(`html\\.acc-${a}\\s+\\{`).test(skinsCss), `no acc-${a} in skins.css`)
  }
  for (const c of SKINS.style.choices.filter(c => c.army)) assert.ok(armyCss.includes(`html.sk-${c.id} {`), `no colours for ${c.id}`)
  assert.equal(SKINS.style.choices.filter(c => c.army).length, 11)
})
