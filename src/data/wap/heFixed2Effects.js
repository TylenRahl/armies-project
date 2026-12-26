// High Elves: more of the Special Characters' own items (WAP High Elves, sources/text/high-elves.txt; the page is the
// character's). The first ones (Sun Prince's armour, Grim Warden's helm ...) are in heItemEffects.js.
import { rule, weapon, ranged, combo, manual, flag, hitPenalty, charging, POLEARM, GREAT, TWO, use } from './effectHelpers.js'

export const HE_FIXED2_EFFECTS = {
  'fixed:high-elves:dragon-mages:sunstaff': { kind: 'bound-spell', spell: 'item-sunstaff', power: 4 }, // p.17
  'fixed:high-elves:sun-prince:sun-sword': combo(weapon({ S: 'S+3', rules: ['Flaming Attacks'] }), { kind: 'flag', flag: 'oneUseBreath', value: { S: 3, rules: ['Flaming Attacks', 'Magical Attacks'] } } /* damage.js itemBreath */), // p.35
  'fixed:high-elves:loremage-prince:sword-of-loremage-prince': combo(weapon({ rules: ['Ignores Armour Saves'] }), { kind: 'wound-on', need: 2 }), // p.36
  'fixed:high-elves:loremage-prince:potion-of-inner-strength': use({ when: 'any-turn', set: { WS: 6, I: 6, S: 3, T: 3, A: 3 } }), // p.36
  'fixed:high-elves:loremage-prince:scroll-of-wisdom': flag('scrollDice', 6), // p.36
  'fixed:high-elves:loremage-prince:war-crown-of-magehold': flag('rerollSpellHits', {}), // p.36
  'fixed:high-elves:seafaring-king:royal-sceptre-of-elvenholm': combo(weapon({ S: 'S+1', rules: [...TWO, 'Flaming Attacks'] }), { kind: 'bound-spell', spell: 'item-royal-sceptre-of-elvenholm', power: 3 }), // p.37
  'fixed:high-elves:radiant-queen:stave-of-evergrove': use({ when: 'magic', do: 'recast' }), // p.38
  'fixed:high-elves:radiant-queen:star-of-evergrove': { kind: 'activate', when: 'turn', target: 'hurtCharacter', range: 12, heal: 1, reusable: true } /* commandItems.js: the Start of Turn begins the Movement phase */, // p.38
  'fixed:high-elves:grim-warden:fangsword-of-athel-tamarha': weapon({ S: 'S+2', rules: ['Ignores Armour Saves'] }), // p.39
  'fixed:high-elves:blind-swordmaster:the-white-sword': weapon({ ...GREAT, rules: [...GREAT.rules, 'Killing Blow'] }), // p.40
  'fixed:high-elves:shadow-king:the-moonbow': combo(ranged(24, 7, ['Armour Piercing (1)', 'Multiple Wounds (D3)']), flag('shot', { kind: 'bolt', panicArmy: 'dark-elves' })), // p.41 (24/36": the first figure)
  'fixed:high-elves:dragon-lord:star-lance': combo(weapon(), charging([weapon({ rules: ['Mighty Blow (1)', 'Ignores Armour Saves'] })], 'Mighty Blow (1) and Ignores Armour Saves when charging'), weapon({ base: 'lance' }) /* heavy lance = the lance */), // p.42
  'fixed:high-elves:dragon-lord:dragonhorn': use({ when: 'turn', radius: 999, onlyArmy: 'high-elves', flags: { rerollRally: true, rerollPanic: true }, flagsText: 'friendly High Elf units re-roll failed Rally and Psychology tests', last: 'next' }), // p.42
  'fixed:high-elves:storm-rider:the-stormriders-sword': weapon({ rules: ['Multiple Wounds (2)'] }), // p.44
  'fixed:high-elves:wise-loremaster:blade-of-bel-korhadris': combo(weapon(), { kind: 'flag', flag: 'noMundaneArmour', value: true } /* combat.js */, { kind: 'activate', when: 'combat', oncePerGame: true, stats: { A: 'D6' }, rules: ['Flaming Attacks'], last: 'turn' } /* commandItems.js: "once per battle, at the beginning of any close combat phase" */), // p.45
  'fixed:high-elves:wise-loremaster:staff-of-cyeos': { kind: 'flag', flag: 'freeCastDice', value: 1 } /* magic.js */, // p.45
  'fixed:high-elves:wise-loremaster:book-of-the-phoenix': flag('phoenixBook'), // p.45
  'fixed:high-elves:lion-captain:chayal': weapon({ S: 'S+2', rules: [...TWO, 'Killing Blow'] }), // p.46
  'fixed:high-elves:lion-captain:pelt-of-charandis': combo(rule('Immunity (Poisoned Attacks)'), rule('Natural Armour (6+)'), { kind: 'flag', flag: 'missileArmourPlus', value: 1 } /* +1 always, +2 against missiles (damage.js) */), // p.46
  'fixed:high-elves:flame-captain:the-phoenix-blade': weapon({ ...POLEARM, rules: [...POLEARM.rules, 'Flaming Attacks', 'Multiple Wounds (D3)'] }), // p.47
  'fixed:high-elves:sea-captain:tidelords-ire': combo(weapon({ S: 'S+1', rules: ['Armour Piercing (1)'] }), flag('enemyRerollHits'), weapon({ base: 'spear' })), // p.48
  'fixed:high-elves:elder-guardian:sword-of-retaliation': combo(weapon(), { kind: 'flag', flag: 'hitPenaltyVsDestruction', value: true } /* combat.js */), // p.48
  'fixed:high-elves:wanderer-old-companion:blade-of-galeth': weapon({ rules: ['Armour Piercing (1)'] }) // p.49
}
