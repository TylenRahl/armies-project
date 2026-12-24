// The sentence-by-sentence item reader (data/wap/sentenceItems.js).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readItem } from './sentenceItems.js'
import { allItems } from './items.js'
import { effectOf } from '../../rules/itemEffects.js'

test('a sentence it knows becomes a rule; one it does not leaves the whole item alone', () => {
  assert.deepEqual(readItem('standard', 'A unit with this standard gains the Stubborn special rule.'), { kind: 'rule', rule: 'Stubborn', scope: 'with-unit' })
  assert.deepEqual(readItem('talisman', 'Wizard only. The wearer gains +1 to their Toughness.'), { kind: 'stat', stat: 'T', delta: 1 })
  assert.equal(readItem('weapon', 'Attacks made with this blade have the Killing Blow special rule. However, the wielder turns into a newt.'), null)
  assert.equal(readItem('talisman', 'The wearer gains the Splendid Hat special rule.'), null)
})

test('every army item still turns into an effect record', () => {
  for (const it of allItems()) assert.ok(effectOf(it.id), it.id)
})
