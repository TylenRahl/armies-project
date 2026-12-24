// Kingdoms of Ind, Hobgoblins, Halflings and Ogre Kingdoms: the Special Characters' own items (WAP army books in
// sources/text/<army>.txt; the page is the character's).
import { rule, weapon, ranged, ward, armour, stat, combo, manual, reroll, attacks, bound, mr, hitPenalty, when, GREAT, FLAIL, TWO, use, flag } from './effectHelpers.js'

export const IND_FIXED_EFFECTS = {
  'fixed:kingdoms-of-ind:darahma:kodandam': combo(ranged(24, 5, ['Flaming Attacks', 'Multiple Shots (4)']), flag('extraHitsOnWound', { need: 5, S: 4 })), // p.34 (24/36": the first figure)
  'fixed:kingdoms-of-ind:darahma:the-brahmastra-arrow': combo(ranged(24, 6, ['Magical Attacks', 'Multiple Wounds (D3)']), flag('oneShot'), flag('shot', { kind: 'blast', template: 5 })), // p.34
  'fixed:kingdoms-of-ind:karishna:sudarshana-chakram': combo(ranged(12, 3, ['Armour Piercing (1)', 'Quick Shot']), flag('wanderingTemplate')), // p.35
  'fixed:kingdoms-of-ind:urjana:gandvia': ranged(24, 4, ['Flaming Attacks', 'Killing Blow']), // p.35
  'fixed:kingdoms-of-ind:urjana:kaustubha': { kind: 'flag', flag: 'enemyHitsOn6' } /* combat.js */, // p.35
  'fixed:kingdoms-of-ind:parashuruma:parashu-of-shidra': combo(weapon({ S: 'S+2', rules: ['Killing Blow'] }), { kind: 'flag', flag: 'killingBlow5' }), // p.36
  'fixed:kingdoms-of-ind:parashuruma:pinaka': combo(ranged(30, 3, ['Multiple Shots (2)', 'Volley Fire']), { kind: 'flag', flag: 'autoHit' }, { kind: 'flag', flag: 'noDodge' } /* shooting.js */), // p.36 (a longbow)
  'fixed:kingdoms-of-ind:mhogli:beasts-bane': combo(weapon({ rules: ['Armour Piercing (1)', 'Multiple Wounds (D6)'] }), weapon({ base: 'cavalry spear' }) /* light lance = the mounted spear */), // p.36
  'fixed:kingdoms-of-ind:mhogli:helmet-of-the-dark-beast': combo(armour('light'), manual('Enemies re-roll successful Terror tests he causes.')) // p.36 (a 6+ armour save)
}
export const HOB_FIXED_EFFECTS = {
  'fixed:hobgoblins:hobgobla-khan:sabre-of-the-first-khan': combo(weapon(), rule('Random Attacks (D3)'), rule('Fear')), // p.26
  'fixed:hobgoblins:hobgobla-khan:bow-of-storms': ranged(18, 5, ['Multiple Shots (2)', 'Volley Fire', 'Lightning Attacks']), // p.26 (a shortbow at Strength 5)
  'fixed:hobgoblins:hobgobla-khan:mask-of-the-great-deceiver': combo(armour('light'), rule('Inspiring Presence (6)'), ward(5)), // p.26 (a 6+ armour save)
  'fixed:hobgoblins:hobgobla-khan:horn-of-the-steppe': use({ when: 'turn', radius: 12, onlyArmy: 'hobgoblins', flags: { combatResult: 1 }, flagsText: 'friendly Hobgoblin units within 12" +1 combat result' }), // p.26
  'fixed:hobgoblins:ghazak-khan:the-red-scimitar': weapon({ rules: ['Armour Piercing (3)', 'Multiple Wounds (D3)'] }), // p.27
  'fixed:hobgoblins:ghazak-khan:daemonhead-helmet': combo(armour('light'), ward(4, { when: 'wounded' }), { kind: 'flag', flag: 'afterWoundRules', value: ['Magic Resistance (1)'] }, { kind: 'flag', flag: 'doubleSvsWounder', value: true } /* damage.js, combat.js */), // p.27
  'fixed:hobgoblins:maglah-khan:tricksters-quiver': { kind: 'flag', flag: 'itemTable', value: 'quiver' } /* rules/itemTables.js */, // p.28
  'fixed:hobgoblins:sobutai:blades-of-begtsethulu': combo(weapon({ rules: [...TWO, 'Armour Piercing (1)'] }), reroll('toHit'), reroll('toWound')), // p.29
  'fixed:hobgoblins:sobutai:wurmplate': rule('Devastating Charge'), // p.29
  'fixed:hobgoblins:nergui:staff-of-wind-daemons': combo({ kind: 'extra-spell', n: 1 }, use({ when: 'magic', do: 'windDaemons', oncePerGame: true })), // p.30
  'fixed:hobgoblins:nergui:ongon': combo(ward(5), mr(2)) // p.30
}
export const HAL_FIXED_EFFECTS = {
  'fixed:halflings:hisme-stoutheart:goblin-slayer': combo(weapon(), when({ vsToughnessMax: 3 }, [weapon({ S: 'S+1' }), attacks(1)], '+1 Strength and +1 Attack in base contact with enemies of Toughness 3 or lower')), // p.25
  'fixed:halflings:hisme-stoutheart:buckler-of-the-red-rooster': combo({ kind: 'armour', armourType: 'buckler' }, { kind: 'flag', flag: 'ignoreFirstHit', value: true }) /* combat.js */, // p.25
  'fixed:halflings:hisme-stoutheart:brooch-of-stoutheart': combo(ward(5), { kind: 'flag', flag: 'rerollWardFailed' }), // p.25
  'fixed:halflings:hisme-stoutheart:hismes-book-of-sage-advice': { kind: 'flag', flag: 'itemTable', value: 'hismeBook' } /* rules/itemTables.js */, // p.25
  'fixed:halflings:nicholas-warfoot:glammyding': weapon({ S: 'S+1', rules: ['Multiple Wounds (2)', 'Armour Piercing (1)'] }), // p.26
  'fixed:halflings:nicholas-warfoot:the-warfoots-crest': combo(armour('shield'), mr(1)), // p.26
  'fixed:halflings:nicholas-warfoot:aladoras-necklace': combo(ward(5), { kind: 'activate', when: 'combat', oncePerGame: true, flags: { untouchableCombat: true }, flagsText: 'no attacks can be allocated against him until the end of the turn', last: 'turn' } /* combat.js */), // p.26
  'fixed:halflings:nicholas-warfoot:potion-of-war': use({ when: 'phase', stats: { S: 2, T: 1 } }), // p.26
  'fixed:halflings:clegg-the-indomitable:magic-swag-bag': use({ when: 'turn', do: 'swag', reusable: true }), // p.27
  'fixed:halflings:ogglethorpe-bulnhelm:champion-chefs-cleaver': combo(weapon({ rules: ['Armour Piercing (2)'] }), { kind: 'wound-on', need: 4 }), // p.28
  'fixed:halflings:ogglethorpe-bulnhelm:magic-drumstick': use({ when: 'any-turn', stats: { WS: 1, S: 1, A: 1 } }), // p.28
  'fixed:halflings:jolly-bolbottom:antique-handgun': combo(ranged(15, 5, ['Multiple Shots (D3)', 'Ponderous']), { kind: 'flag', flag: 'rerollHit', value: true } /* shooting.js */), // p.28 (15/30": the first figure)
  'fixed:halflings:jolly-bolbottom:dram-of-invigoration': use({ when: 'phase', heal: 1 }) // p.28
}
export const OK_FIXED_EFFECTS = {
  'fixed:ogre-kingdoms:greasus-goldtooth:sceptre-of-the-titans': combo(weapon({ S: '10', rules: ['Multiple Wounds (D3)'] }), { kind: 'aura', radius: 12, who: 'friend', autoRally: true, onlyArmy: 'ogre-kingdoms' }), // p.40
  'fixed:ogre-kingdoms:greasus-goldtooth:overtyrants-crown': combo(ward(4), rule('Immunity (Psychology)', 'with-unit')), // p.40
  'fixed:ogre-kingdoms:ghark-ironskin:ironskin-armor': combo(armour('medium'), ward(6)), // p.41
  'fixed:ogre-kingdoms:skrag-the-slaughterer:cauldron-of-the-great-maw': flag('greatMaw'), // p.42
  'fixed:ogre-kingdoms:morg-magmaborn:the-basalt-staff': combo(weapon({ rules: ['Armour Piercing (1)'] }), bound('fire-fireball', 5)), // p.44 (power level = casting value, WAP Rulebook p.24)
  'fixed:ogre-kingdoms:bragg-the-gutsman:great-gutgouger': combo(weapon(FLAIL), flag('challengeRules', ['Heroic Killing Blow']), flag('slayDisrupts')), // p.44
  'fixed:ogre-kingdoms:braugh-slavelord:soul-binder-chains': combo(weapon({ rules: TWO }), { kind: 'flag', flag: 'oneLosesAttacks', value: 'D3' } /* combat.js itemsAtRoundStart (a mount: its rider is chosen) */), // p.45
  'fixed:ogre-kingdoms:braugh-slavelord:the-great-bullplate': { kind: 'flag', flag: 'chargeSwiftstride' } // p.45
}
