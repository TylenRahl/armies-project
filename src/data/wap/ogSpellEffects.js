// Structured effects for the Orcs & Goblins lore spells that the generic book parser (loreParse.js) left 'manual' or got
// wrong. Keyed by spell id; each entry replaces the parsed effect. Page numbers are WAP Orcs & Goblins (sources/text/orcs-goblins.txt).
// Kinds are interpreted by src/rules/spellEffects.js and src/rules/spellEffectsExtra.js. 'manual' entries left in the lores
// (Raise Great Idol, Breath of Cunning, Scuttling Terrors, Cave Beast Lure, Mesmerise, Web of Fear, Deadly Webbing, Call da Moon, Spore
// Maws, Night Shroud's charge test, the Orc/Goblin vortex touch tests) need a model summoned, a move the player steers, or a
// restriction on enemy choices the engine does not check; they are logged for the players.
const NMP = 'next-magic-phase'
const RIP = 'remains-in-play'
const P = 'orcs-goblins-'
export const OG_SPELL_EFFECTS = {
  // ---- Lore of da Big War Cry! (p.5-6) ----
  [P + 'big-war-cry-wrath-of-brawn']: { kind: 'hits', count: 'D3+1', S: 4, target: 'unit', perUnitNear: { within: 6, minModels: 10 } }, // p.5: D3+1 S4 hits per friendly unit of 10+ Orc models within 6"
  [P + 'big-war-cry-ard-as-nails']: { kind: 'augment', stat: 'reroll', what: 'toWoundAgainst', which: 'successful', delta: 0, duration: NMP }, // p.5: successful To Wound rolls against the target are re-rolled
  [P + 'big-war-cry-ere-we-go']: { kind: 'flag', flag: 'ere-we-go', target: 'all-friendly-within-12', duration: NMP }, // p.5: Orc units add +D6" to charge distance (read by the O&G chargeRange hook)
  [P + 'big-war-cry-war-cry']: { kind: 'advance', within: 12, dice: '2D6' }, // p.6
  // ---- Lore of da Savage War Cry! (p.7-8) ----
  [P + 'savage-war-cry-kunnin-beast-spirits']: { kind: 'augment', stat: 'reroll', what: 'toHitAgainst', rerolls: { toHitAgainst: [6] }, delta: 0, duration: NMP }, // p.7: the foe re-rolls 6s to hit the unit (shooting: shooting.js does not read it)
  [P + 'savage-war-cry-fallin-fists']: { kind: 'attacks', count: '3D6', WS: 3, S: 4 }, // p.8
  [P + 'savage-war-cry-squiggly-curse']: { kind: 'wound-table', table: [0, 1, 1, 'D3', 'D3', 'D6'], ignoresArmour: true }, // p.8 (the +2 to later casts per model slain is not tracked)
  [P + 'savage-war-cry-brawns-war-cry']: { kind: 'multi', effects: [
    { kind: 'hits', count: 'D6', S: 5, target: 'unit', ignoresArmour: true },
    { kind: 'hex', stat: 'M', multiply: true, delta: 0.5, duration: NMP },
    { kind: 'grant-rule', rule: 'Always Strikes Last', duration: NMP }] }, // p.8
  // ---- Lore of da Little War Cry! (p.9-10) ----
  [P + 'little-war-cry-oi-gerroff']: { kind: 'shove', distance: '2D3', collide: { count: 'D6', S: 3 } }, // p.9
  [P + 'little-war-cry-gorkll-fix-it']: { kind: 'hex', stat: 'reroll', rerolls: { toHit: [6], toWound: [6], armourSave: [6] }, delta: 0, duration: NMP }, // p.9
  [P + 'little-war-cry-the-hand-of-brawn']: { kind: 'teleport', distance: '4D6' }, // p.10
  [P + 'little-war-cry-itchy-nuisance']: { kind: 'stat-drain', stats: ['M', 'I'], roll: 'D6', duration: NMP }, // p.10
  [P + 'little-war-cry-the-great-green-spite']: { kind: 'hits', count: 'D6', S: 4, target: 'unit', rules: ['Armour Piercing (1)'], perUS: { per: 10, max: 4 } }, // p.10
  [P + 'little-war-cry-cunning-wants-ya']: { kind: 'hits', count: 'D3', S: 10, target: 'unit' }, // p.10 (single model of the unit)
  // ---- Lore of da Bad Moon (p.11) ----
  [P + 'bad-moon-nik-magic']: { kind: 'nik-magic' },
  [P + 'bad-moon-bad-moon-rizin']: { kind: 'grant-rule', rule: 'Always Strikes Last', duration: NMP },
  // ---- Lore of da Spider God (p.12) ----
  [P + 'spider-god-curse-of-da-spider-god']: { kind: 'multi', effects: [{ kind: 'hex', stat: 'reroll', what: 'toHit', which: 'successful', delta: 0, duration: NMP }, { kind: 'hex', stat: 'reroll', what: 'armourSave', which: 'successful', delta: 0, duration: NMP }] }, // p.12: successful To Hit and armour saves are re-rolled
  // ---- Lore of Troll Magic (p.12) ----
  [P + 'troll-magic-big-smartz']: { kind: 'flag', flag: 'big-smartz', target: 'all-friendly-within-12', duration: RIP } // p.12: Troll units may re-roll Stupidity tests (read by the O&G rerollStupidity helper)
}
// Lore attributes (p.5, 7, 9...). 'Power of da War Cry!' is applied by the O&G castModifier hook; the other three lores steal a dispel die.
export const OG_ATTRIBUTES = {
  [P + 'big-war-cry']: { kind: 'army-hook', hook: 'castModifier' },
  [P + 'savage-war-cry']: { kind: 'army-hook', hook: 'castModifier' },
  [P + 'little-war-cry']: { kind: 'steal-dispel', on: 6 },
  [P + 'bad-moon']: { kind: 'steal-dispel', on: 6 },
  [P + 'spider-god']: { kind: 'steal-dispel', on: 6 }
}
