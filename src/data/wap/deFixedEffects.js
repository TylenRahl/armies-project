// Dark Elves: the Special Characters' own items (WAP Dark Elves, sources/text/dark-elves.txt; the page is the character's).
import { rule, weapon, ward, armour, stat, combo, manual, mr, reroll, heal, attacks, charging, POLEARM, GREAT, TWO, use, flag } from './effectHelpers.js'

export const DE_FIXED_EFFECTS = {
  'fixed:dark-elves:malekith:destroyer': combo(weapon(), { kind: 'flag', flag: 'destroyOneOnHit', value: 4 }, { kind: 'flag', flag: 'wizardLevelOnWound', value: true } /* combat.js (revealing items: every item is shown to both players here) */), // p.37
  'fixed:dark-elves:malekith:hand-of-khaine': { kind: 'flag', flag: 'extraAttack', value: { name: 'Hand of Khaine', s: 6, flags: { noArmour: true } } } /* combat.js withExtraAttack */, // p.37
  'fixed:dark-elves:malekith:armour-of-midnight': combo(armour('heavy'), rule('Immunity (Killing Blow)'), rule('Immunity (Multiple Wounds)'), ward(2, { vs: 'non-magical' })), // p.37
  'fixed:dark-elves:malekith:supreme-spellshield': combo(armour('shield'), mr(2), { kind: 'flag', flag: 'dispelBacklash' } /* magic.js finishCast */), // p.37
  'fixed:dark-elves:malekith:circlet-of-iron': { kind: 'flag', flag: 'bonusDieFailed', value: true } /* magic.js: asked on a failed cast or dispel */, // p.37
  'fixed:dark-elves:morathi:heartrender-and-the-darksword': combo(weapon({ base: 'cavalry spear' }), charging([weapon({ rules: ['Killing Blow'] })], 'Killing Blow in a turn she charges'), flag('hitDrainsStats')), // p.38
  'fixed:dark-elves:morathi:amber-amulet': heal(1, 'own-turn'), // p.38: a Wound back at the start of each of her turns (heal.js)
  'fixed:dark-elves:malus-darkblade:warpsword-of-khaine': combo(weapon({ rules: ['Ignores Armour Saves'] }), reroll('toWound')), // p.39
  'fixed:dark-elves:crone-hellebron:deathsword-and-the-cursed-blade': combo(weapon({ S: '10', rules: TWO }), { kind: 'flag', flag: 'hitBackOn1', value: 4 } /* combat.js */), // p.40
  'fixed:dark-elves:crone-hellebron:amulet-of-dark-fire': { kind: 'flag', flag: 'dispelBonusVsTarget', value: 5 } /* magic.js tryDispel */, // p.40
  'fixed:dark-elves:rakarth:whip-of-agony': combo(weapon({ S: 'S+1' }), { kind: 'flag', flag: 'extraAttack', value: { name: 'Whip of Agony', asf: true, flags: { woundedHitsOn6: true } } } /* combat.js */), // p.41
  'fixed:dark-elves:rakarth:beast-armour-of-clar-karond': combo(armour('heavy'), reroll('armour')), // p.41
  'fixed:dark-elves:kouran-darkhand:crimson-death': weapon({ S: 'S+2', rules: ['Requires Two Hands'] }), // p.43: a polearm (S+1) at a further +1 Strength
  'fixed:dark-elves:kouran-darkhand:the-armour-of-grief': combo(armour('heavy'), { kind: 'flag', flag: 'hitBackOnHit', value: 5 } /* combat.js */), // p.43
  'fixed:dark-elves:tullaris-dreadbringer:the-first-draich': combo(weapon(GREAT), { kind: 'flag', flag: 'killingBlow5' }), // p.43
  'fixed:dark-elves:lokhir-fellheart:the-red-blades': combo(weapon({ rules: TWO }), reroll('toWound')), // p.44
  'fixed:dark-elves:lokhir-fellheart:helm-of-the-kraken': combo(armour('light'), stat('T', 1), rule('Regeneration (6+)'), rule('Terror')), // p.44 (a 6+ armour save)
  'fixed:dark-elves:shadowblade:heart-of-woe': flag('deathBlast', 3), // p.45
  'fixed:dark-elves:shadowblade:potion-of-diabolic-strength': use({ when: 'combat', stats: { S: 3 } }) // p.45
}
