// build-army.test.js -- checks the army-book parser against the text of the books.
// Run: node --test tools/build-army.test.js
// Spot-check numbers were read by hand from sources/text/<army>.txt.

import test from 'node:test';
import assert from 'node:assert/strict';
import { ARMY_SLUGS, parseArmy } from './build-army.mjs';

const armies = Object.fromEntries(ARMY_SLUGS.map((s) => [s, parseArmy(s)]));
const unit = (army, id) => {
  const u = armies[army].units.find((x) => x.id === id);
  assert.ok(u, `${army}/${id} not found`);
  return u;
};

test('every army has at least 10 units', () => {
  for (const [slug, a] of Object.entries(armies)) assert.ok(a.units.length >= 10, `${slug}: ${a.units.length}`);
});

test('every unit has a profile row; points are numeric unless it is a mount entry', () => {
  for (const [slug, a] of Object.entries(armies)) {
    for (const u of a.units) {
      assert.ok(u.profiles.length >= 1, `${slug}/${u.id} has no profile`);
      const priced = u.profiles.some((p) => typeof p.points === 'number');
      assert.ok(priced || u.category === 'CHARACTER MOUNTS', `${slug}/${u.id} has no points`);
    }
  }
});

test('unit ids are unique within an army', () => {
  for (const a of Object.values(armies)) assert.equal(new Set(a.units.map((u) => u.id)).size, a.units.length);
});

test('halflings: Vale Ogres and Chuck Wagon', () => {
  const o = unit('halflings', 'vale-ogres');
  assert.equal(o.profiles[0].points, 25);
  assert.deepEqual(o.unitSize, { min: 3, max: 9 });
  assert.equal(o.troopType, 'Monstrous Infantry');
  assert.equal(o.category, 'SPECIAL UNITS');
  const c = unit('halflings', 'chuck-wagon');
  assert.equal(c.profiles[0].points, 60);
  assert.equal(c.armourSave, '6+');
  assert.equal(c.profiles[1].points, null); // crew rows carry no points
  assert.equal(c.profiles[1].BS, 4);
});

test('halflings: Reaper option and Moot Ogre magic standard allowance', () => {
  assert.equal(unit('halflings', 'reaper').options[0].points, 4);
  assert.equal(unit('halflings', 'vale-ogres').magicItems.allowances[0].points, 25);
});

test('empire: Commanders profiles and options', () => {
  const c = unit('empire', 'commanders');
  assert.equal(c.profiles[0].points, 95);
  assert.equal(c.profiles[1].points, 55);
  assert.equal(c.profiles[1].WS, 5);
  assert.ok(c.magicItems.allowances.some((m) => m.points === 100));
  assert.ok(c.magicItems.allowances.some((m) => m.points === 50));
});

test('orcs-goblins: Orc Warriors (decimal points) and Black Orcs', () => {
  const b = unit('orcs-goblins', 'orc-warriors');
  assert.equal(b.profiles[0].points, 6.5);
  assert.deepEqual(b.unitSize, { min: 15, max: 45 });
  const k = unit('orcs-goblins', 'black-orcs');
  assert.equal(k.profiles[0].points, 13);
  assert.equal(k.profiles[0].Ld, 8);
});

test('dwarfs: Longbeards', () => {
  const u = unit('dwarfs', 'longbeards');
  assert.equal(u.profiles[0].points, 14);
  assert.equal(u.profiles[0].WS, 5);
  assert.deepEqual(u.equipment, ['Hand weapon', 'heavy armour']);
});

test('ratmen: Rat Warriors; Lore of Plague has Plague at level 4, cast on 15+', () => {
  assert.equal(unit('ratmen', 'rat-warriors').profiles[0].points, 4);
  const sp = armies.ratmen.spells.find((s) => s.name === 'PLAGUE');
  assert.equal(sp.level, 4);
  assert.equal(sp.castingValue, '15+');
  assert.equal(sp.range, '18"');
});

test('high-elves: Sword Masters', () => {
  const u = unit('high-elves', 'sword-masters');
  assert.equal(u.profiles[0].points, 16);
  assert.equal(u.profiles[0].I, 6);
});

test('lizardmen and desert-dead infantry', () => {
  assert.equal(unit('lizardmen', 'lizard-warriors').profiles[0].points, 13);
  assert.equal(unit('desert-dead', 'tomb-guard').profiles[0].points, 10);
});

test('halflings magic items carry points and type', () => {
  const it = armies.halflings.magicItems.find((i) => i.name === 'THE REAPER SCYTHE');
  assert.equal(it.points, 60);
  assert.equal(it.type, 'MAGIC WEAPONS');
});

test('halflings army rules include Duck & Weave', () => {
  assert.ok(armies.halflings.armyRules.some((r) => r.name === 'DUCK & WEAVE'));
});
