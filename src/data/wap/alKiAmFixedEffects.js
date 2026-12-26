// Albion, Frostland and the Amazons: the Special Characters' own items (WAP Albion, sources/text/albion.txt; WAP Frostland,
// sources/text/frostland.txt; WAP Amazons, sources/text/amazons.txt; the page is the character's).
import { rule, weapon, ranged, ward, armour, stat, combo, manual, reroll, attacks, bound, flag, castBonus, hitPenalty, charging, vs, GREAT, FLAIL, TWO, use } from './effectHelpers.js'

export const AL_FIXED_EFFECTS = {
  'fixed:albion:gwenlaen:blade-of-ogma': combo(weapon({ S: 'S+1', rules: ['Mighty Blow (1)'] }), rule('Devastating Charge')), // p.28
  'fixed:albion:gwenlaen:the-black-shield': combo(armour('shield'), { kind: 'flag', flag: 'enemyRerollHits' }, { kind: 'flag', flag: 'enemyRerollShotHits' }), // p.28
  'fixed:albion:gwenlaen:torc-of-protection': { kind: 'activate', when: 'phase', flags: { untouchable: true }, flagsText: 'no spell, missile or close combat attack can harm her this turn', last: 'turn' } /* combat.js, shooting.js, spells.js */, // p.28
  'fixed:albion:cormac-chath:caladbolg-claymore': combo(weapon(GREAT), { kind: 'flag', flag: 'hitMultiplyD', value: 3 } /* each hit D3 hits: combat.js */), // p.29
  'fixed:albion:cormac-chath:seal-of-chath': { kind: 'flag', flag: 'enemyWoundPenalty' }, // p.29
  'fixed:albion:conor-mac-feud:great-fury': combo(weapon(), reroll('toHit'), reroll('toWound')), // p.29
  'fixed:albion:roth-mac-lyr:brainbiter': weapon({ ...GREAT, rules: [...GREAT.rules, 'Ignores Armour Saves', 'Killing Blow'] }), // p.30
  'fixed:albion:roth-mac-lyr:pelt-of-chogor': combo(rule('Natural Armour (4+)'), { kind: 'flag', flag: 'enemyRerollPsych', value: true } /* leadership.js */), // p.30
  'fixed:albion:roth-mac-lyr:vambraces-of-danu': rule('Regeneration (6+)'), // p.30
  'fixed:albion:amanthas:bow-of-the-sidhe': ranged(20, 5, ['Killing Blow', 'Multiple Shots (2)']), // p.30 (20/30": the first figure)
  'fixed:albion:dural-durak:the-heartwood-staff': combo(castBonus(1), { kind: 'flag', flag: 'forestCastBonus', value: true } /* magic.js: +2 in all within 6" of a forest */), // p.31
  'fixed:albion:king-brood:obelisk-of-tor-crania': combo(weapon(GREAT), reroll('toWound'), flag('giantReroll')), // p.33
  'fixed:albion:ma-maegran:spear-of-krum-kalda': combo(weapon({ rules: ['Armour Piercing (1)', 'Multiple Wounds (D3)'] }), weapon({ base: 'spear' })) // p.33
}
export const KI_FIXED_EFFECTS = {
  'fixed:frostland:bear-tzar:shard-blade': combo(weapon({ S: 'S+2' }), { kind: 'flag', flag: 'woundTest', value: { stat: 'T', per: 'model', extra: 'D3' } } /* combat.js */), // p.31
  'fixed:frostland:bear-tzar:armour-of-bearfather': combo(armour('medium'), { kind: 'flag', flag: 'attackBackOnHit', value: true } /* combat.js runAttacksBack */), // p.31
  'fixed:frostland:ice-queen:fearfrost': weapon({ rules: ['Ignores Armour Saves', 'Killing Blow'] }), // p.32
  'fixed:frostland:ice-queen:the-crystal-cloak': combo(ward(4), hitPenalty(-1, 'combat'), { kind: 'flag', flag: 'enemyWoundPenalty', value: 'combat' }), // p.32
  'fixed:frostland:holy-patriarch:brazier-mace-of-bearfather': combo(weapon({ rules: ['Flaming Attacks'] }), { kind: 'flag', flag: 'perWoundLost', value: true } /* combat.js */), // p.33
  'fixed:frostland:yuri-barkhov:wolfbane': combo(weapon(), attacks(1), bound('heavens-urannons-thunderbolt', 11)), // p.34 (power level = casting value, WAP Rulebook p.24)
  'fixed:frostland:tzar-saltan:the-black-blade': combo(weapon({ S: 'S+1' }), hitPenalty(-1, 'combat')), // p.35
  'fixed:frostland:tzar-saltan:armour-of-cursed-city': combo(armour('medium'), stat('T', 1)), // p.35
  'fixed:frostland:forest-crone:cauldron-of-power': flag('spellRange', 6), // p.36: +6" to her spells' range (magic.js; auras too, not excluded here)
  'fixed:frostland:forest-crone:crown-of-claws': { kind: 'aura', radius: 6, who: 'friend', ward: 5, vs: 'missile' }, // p.36
  'fixed:frostland:igor-the-terrible:blood-edge': combo(weapon(), { kind: 'flag', flag: 'magicStartEachModel6', value: 6 } /* phaseItems.js */), // p.37
  'fixed:frostland:miska-the-slaughterer:fearfrost': weapon({ rules: ['Ignores Armour Saves', 'Killing Blow'] }), // p.38
  'fixed:frostland:miska-the-slaughterer:cloak-of-the-great-bear': combo(rule('Natural Armour (5+)'), { kind: 'flag', flag: 'extraAttackPerWound', value: true } /* combat.js strike: these attacks make no more */), // p.38
  'fixed:frostland:naryska-leysa:bearfathers-claw': weapon({ S: 'S+1', rules: ['Armour Piercing (2)', 'Ice Attacks'] }), // p.39
  'fixed:frostland:naryska-leysa:golden-wafers': combo(ward(6), { kind: 'magic-resistance', value: 2 }), // p.39
  'fixed:frostland:naryska-leysa:totem-of-ursus': { kind: 'flag', flag: 'mundaneWeapons' } /* combat.js */, // p.39
  'fixed:frostland:tordimir-lubovasyn:the-gryphon-lance': combo(weapon(), charging([weapon({ rules: ['Heroic Killing Blow', 'Armour Piercing (1)'] })], 'Heroic Killing Blow and Armour Piercing (1) when he charges'), weapon({ base: 'lance' }) /* heavy lance = the lance */), // p.40
  'fixed:frostland:tordimir-lubovasyn:gryphon-wing': combo(ward(5), manual('A unit he leads passes Leadership tests to disengage with the Glorious Charge.')), // p.40
  'fixed:frostland:stepan-rasin:the-silver-shard': combo(ranged(18, 3, ['Multiple Shots (2)', 'Volley Fire']), { kind: 'flag', flag: 'hitMultiplyD', value: 6 } /* shooting.js */), // p.41 (a shortbow, WAP Rulebook p.62)
  'fixed:frostland:ulrika-magdova-straghov:silver-dagger': combo(weapon({ rules: [...TWO, 'Ignores Armour Saves'] }), flag('noWard')), // p.42: no Magical Ward saves against it (combat.js)
  'fixed:frostland:ulrika-magdova-straghov:blood-shard': { kind: 'flag', flag: 'bloodShard', value: true } /* combat.js, magic.js */ // p.42
}
export const AM_FIXED_EFFECTS = {
  'fixed:amazons:thalestris:sword-of-rigg': combo(weapon({ rules: ['Ignores Armour Saves', 'Multiple Wounds (D3)'] }), { kind: 'flag', flag: 'breakWeaponOnHit', value: 4 } /* combat.js: each hit on a model with a magic weapon, 4+ it is destroyed */), // p.24
  'fixed:amazons:thalestris:crown-of-the-amazon-queen': ward(4), // p.24
  'fixed:amazons:thalestris:pendant-of-delmair': use({ when: 'lost-combat', do: 'jaguar', reusable: true }), // p.24
  'fixed:amazons:azura:azure-fire': combo(weapon(), ranged(24, 5, ['Armour Piercing (2)', 'Magical Attacks', 'Multiple Shots (D3)'])), // p.24
  'fixed:amazons:azura:the-talisman-of-rendar': combo(ward(5), rule('Immunity (Flaming Attacks)')), // p.24
  'fixed:amazons:penthesilea:throatcutter': weapon({ rules: [...TWO, 'Poisoned Attacks', 'Killing Blow'] }), // p.25
  'fixed:amazons:melandra-hawkeye:pendant-of-the-old-ones': use({ when: 'move', do: 'teleport', reusable: true }), // p.25
  'fixed:amazons:lysippe:lizard-bane': combo(weapon(), vs(['lizardmen'], [{ kind: 'wound-on', need: 3 }], 'against Lizardmen it wounds on 3+'), weapon({ base: 'cavalry spear' }) /* light lance = the mounted spear (data/wap/weapons.js ALIASES) */, { kind: 'flag', flag: 'hitsOn', value: 2 }), // p.26
  'fixed:amazons:lysippe:lysippes-horned-helmet': combo(armour('light'), rule('Frenzy')), // p.26 (a 6+ armour save)
  'fixed:amazons:lwaxana:blue-nightshade-dagger': combo(weapon({ rules: ['Poisoned Attacks'] }), { kind: 'flag', flag: 'autoWoundOnHit', value: 5 } /* combat.js */), // p.27
  'fixed:amazons:lwaxana:staff-of-retribution': { kind: 'bound-spell', spell: 'item-staff-of-retribution', power: 7, breaksOn1: true } /* data/wap/itemSpells.js */, // p.27
  'fixed:amazons:lwaxana:voodoo-dolls': flag('voodoo'), // p.27
  'fixed:amazons:lwaxana:amulet-of-the-great-toad': { kind: 'flag', flag: 'autoDispel', value: 4 } /* magic.js finishCast */ // p.27
}
