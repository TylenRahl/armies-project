// Bretonnia: the Special Characters' own items (WAP Bretonnia, sources/text/bretonnia.txt; the page is the character's).
import { rule, weapon, ward, armour, combo, manual, reroll, mr, flag, castBonus, hitPenalty, vs, charging, GREAT, POLEARM, use } from './effectHelpers.js'

export const BR_ITEM_EFFECTS = {
  'fixed:bretonnia:louen-leoncoeur:sword-of-couronne': combo(weapon(), reroll('toHit'), { kind: 'flag', flag: 'initiativeLock', value: true } /* combat.js itemsAtRoundStart */), // p.32
  'fixed:bretonnia:louen-leoncoeur:the-lion-lance': combo(weapon({ base: 'lance' }), charging([{ kind: 'hit-multiply', factor: 2 }], 'each hit is two when charging'), { kind: 'flag', flag: 'chargeOnlyWeapon', value: true } /* damage.js meleeWeaponOf: otherwise the Sword of Couronne */), // p.32
  'fixed:bretonnia:louen-leoncoeur:armour-of-brilliance': combo(armour('heavy'), hitPenalty(-1, 'shooting'), hitPenalty(-1, 'combat')), // p.32
  'fixed:bretonnia:louen-leoncoeur:the-lions-shield': combo(armour('shield'), { kind: 'flag', flag: 'mrByCastDice', value: true } /* magic.js tryDispel */), // p.32
  'fixed:bretonnia:louen-leoncoeur:the-tabard-of-kings': { kind: 'flag', flag: 'castAtBacklash' } /* magic.js finishCast */, // p.32
  'fixed:bretonnia:louen-leoncoeur:the-crown-of-bretonnia': combo(rule('Inspiring Presence (6)'), { kind: 'flag', flag: 'ipPanicImmune', value: true } /* leadership.js */), // p.32
  'fixed:bretonnia:bohemund-the-beastslayer:the-beast-mace-of-bastonne': weapon({ S: 'S+2', rules: ['Multiple Wounds (2)'] }), // p.33
  'fixed:bretonnia:bohemund-the-beastslayer:bohemonds-shield': combo(armour('shield'), { kind: 'flag', flag: 'breakAttackerWeaponOnHit', value: 6 }), // p.33
  'fixed:bretonnia:tancred-ii:the-blade-of-banishment': combo(weapon(), vs(['undead'], [flag('autoWound'), weapon({ rules: ['Ignores Armour Saves'] })], 'against Undead it wounds automatically with Ignores Armour Saves'), { kind: 'flag', flag: 'undeadTerrorImmune', value: true } /* combat.js fearBonus */), // p.34
  'fixed:bretonnia:tancred-ii:the-grail-shield': combo(armour('shield'), { kind: 'flag', flag: 'hitPenaltyVsDestruction', value: true } /* combat.js */), // p.34
  'fixed:bretonnia:tancred-ii:blessed-draught': use({ when: 'any-turn', stats: { S: 'D6' } }), // p.34
  'fixed:bretonnia:alberic-of-bordeleaux:trident-of-manann': combo(weapon(POLEARM), { kind: 'bound-spell', spell: 'item-trident-of-manann', power: 5 }), // p.35
  'fixed:bretonnia:alberic-of-bordeleaux:braid-of-bordeleaux': rule('Aquatic', 'with-unit'), // p.35
  'fixed:bretonnia:cecil-gastonne:sorrows-end': weapon({ S: 'S+1', rules: ['Multiple Wounds (2)'] }), // p.36
  'fixed:bretonnia:cecil-gastonne:dragonhide-cloak': combo(rule('Immunity (Flaming Attacks)'), rule('Immunity (Killing Blow)'), rule('Immunity (Multiple Wounds)'), rule('Natural Armour (5+)')), // p.36
  'fixed:bretonnia:repanse-of-lyonesse:sword-of-lyonesse': combo(weapon(), flag('mundaneWeapons', true), flag('mundaneAll')), // p.37
  'fixed:bretonnia:repanse-of-lyonesse:the-fleur-de-lys-banner': { kind: 'flag', flag: 'stealPowerDie' } /* magic.js; the Battle Standard: units.js fieldUnit */, // p.37
  'fixed:bretonnia:odo-of-outremer:morning-star-of-fracasse': combo(weapon({ rules: ['Mighty Blow (2)'] }), { kind: 'flag', flag: 'breakWeaponOnHit', value: 4 }), // p.39
  'fixed:bretonnia:the-hermit-knight-of-malmont:sword-of-virtue': combo(weapon({ ...GREAT, rules: [...GREAT.rules, 'Multiple Wounds (D3)'] }), { kind: 'flag', flag: 'rerollHit1' }, { kind: 'flag', flag: 'rerollWound1' }), // p.39
  'fixed:bretonnia:the-hermit-knight-of-malmont:flask-of-sangdragon': use({ when: 'combat', stats: { S: 'D3' } }), // p.39
  'fixed:bretonnia:morgiana-the-fay:the-girdle-of-gold': ward(6), // p.40
  'fixed:bretonnia:morgiana-the-fay:the-chalice-of-potions': combo({ kind: 'flag', flag: 'itemTable', value: 'chalice' }, { kind: 'activate', when: 'magic', table: 'chalice', reusable: true } /* itemTables.js */), // p.40
  'fixed:bretonnia:morgiana-the-fay:morgianas-mirror': { kind: 'activate', when: 'enemy-magic', target: 'enemyWizard', vsWizardDispel: 2, reusable: true } /* commandItems.js, magic.js tryDispel */, // p.40
  'fixed:bretonnia:morgiana-the-fay:toad-familiar': castBonus(1), // p.40
  'fixed:bretonnia:lady-elise-duchard:the-staff-of-the-elements': flag('signatureChoice', ['life', 'heavens']), // p.41
  'fixed:bretonnia:lady-elise-duchard:chalice-of-brionne': flag('brionne'), // p.41
  'fixed:bretonnia:the-green-knight:the-dolorous-blade': combo(weapon(), use({ when: 'combat', reusable: true, options: [{ label: '+D6 Attacks', stats: { A: 'D6' } }, { label: '+2 Strength', stats: { S: 2 } }] }) /* one of the two each Close Combat phase: commandItems.js */), // p.42
  'fixed:bretonnia:bertrand-the-brigand:the-black-arrow': { kind: 'combo', parts: [{ kind: 'ranged-weapon', range: 24, S: 10, rules: ['Killing Blow'] }, { kind: 'flag', flag: 'oneShot' }] } /* 24/36": the first figure (WAP Rulebook p.26); spent once fired: shooting.js */ // p.43
}
