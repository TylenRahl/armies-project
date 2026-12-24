// Dogs of War and Grand Cathay: the Special Characters' own items (WAP Dogs of War, sources/text/dogs-of-war.txt; WAP
// Grand Cathay, sources/text/grand-cathay.txt; the page is the character's).
import { rule, weapon, ranged, ward, armour, stat, combo, manual, mr, reroll, hitPenalty, POLEARM, GREAT, use, aura, flag, bound } from './effectHelpers.js'

export const DOW_FIXED_EFFECTS = {
  'fixed:dogs-of-war:borgio-the-besieger:mace-of-might': combo(weapon(), { kind: 'flag', flag: 'strengthOn6', value: 10 } /* combat.js strike */), // p.46
  'fixed:dogs-of-war:borgio-the-besieger:armour-of-brazen-bronze': combo(armour('heavy'), ward(5)), // p.46
  'fixed:dogs-of-war:borgio-the-besieger:monstrous-mask-helm': combo(armour('light'), rule('Fear')), // p.46 (a 6+ armour save)
  'fixed:dogs-of-war:lucrezzia-belladonna:potion-of-pavona': { kind: 'flag', flag: 'pavona', value: true } /* actions.js preBattleItems */, // p.47
  'fixed:dogs-of-war:lorenzo-lupo:sword-of-lucan': weapon({ rules: ['Ignores Armour Saves'] }), // p.48
  'fixed:dogs-of-war:lorenzo-lupo:shield-of-myrmidia': combo(armour('shield'), { kind: 'flag', flag: 'contactAttacksMinus' } /* combat.js */), // p.48
  'fixed:dogs-of-war:lorenzo-lupo:ring-of-luccina': bound('item-ring-of-luccina', 3), // p.48
  'fixed:dogs-of-war:marco-colombo:gem-of-lustria': ward(4), // p.49
  'fixed:dogs-of-war:marco-colombo:gourd-of-lustrian-wine': use({ when: 'combat', stats: { S: 'D3' } }), // p.49
  'fixed:dogs-of-war:marco-colombo:scroll-of-araby': use({ when: 'any-turn', rules: ['Magic Resistance (3)'], unit: true, last: 'next' }), // p.49
  'fixed:dogs-of-war:lietpold-the-black:gore-prow': weapon({ ...GREAT, rules: [...GREAT.rules, 'Multiple Wounds (D3)', 'Always Strikes First'] }), // p.50
  'fixed:dogs-of-war:ghazak-khan:the-red-scimitar': weapon({ rules: ['Armour Piercing (3)', 'Multiple Wounds (D3)'] }), // p.51
  'fixed:dogs-of-war:ghazak-khan:daemonhead-helmet': combo(armour('light'), ward(4, { when: 'wounded' }), { kind: 'flag', flag: 'afterWoundRules', value: ['Magic Resistance (1)'] }, { kind: 'flag', flag: 'doubleSvsWounder', value: true } /* damage.js, combat.js */), // p.51
  'fixed:dogs-of-war:mydas-the-mean:the-crest-of-mydas': rule('Magical Attacks', 'with-unit'), // p.52
  'fixed:dogs-of-war:mydas-the-mean:treasure-map': { kind: 'flag', flag: 'itemTable', value: 'treasureMap' } /* rules/itemTables.js */, // p.52
  'fixed:dogs-of-war:simius-gantt:mantle-of-crows': { kind: 'flag', flag: 'contactHitsStart', value: 2 } /* combat.js itemsAtRoundStart: every enemy model in base contact */, // p.55
  'fixed:dogs-of-war:aenur:ienh-khain': combo(weapon({ S: 'S+1', rules: ['Killing Blow'] }), rule('Parry (6+)')), // p.56
  'fixed:dogs-of-war:marianna-chevaux:the-noctu': hitPenalty(-1, 'shooting') // p.56 (Marianna and her unit: the bearer here)
}
export const GC_FIXED_EFFECTS = {
  'fixed:grand-cathay:miao-ying:storm-wind-coronal': combo(armour('light'), { kind: 'extra-power-dice', delta: 1 }, ward(5)), // p.42 (a 6+ armour save)
  'fixed:grand-cathay:miao-ying:vambraces-of-yin': { kind: 'flag', flag: 'enemyStrengthMinus', value: 'all' } /* combat.js, shooting.js */, // p.42
  'fixed:grand-cathay:zhao-ming:horns-of-shang-yang': combo(armour('light'), mr(2)), // p.43
  'fixed:grand-cathay:zhao-ming:the-burning-vambraces': stat('T', 1), // p.43
  'fixed:grand-cathay:yuan-bo:the-dragons-fang': weapon({ S: 'S+1', rules: ['Armour Piercing (2)'] }), // p.44
  'fixed:grand-cathay:yuan-bo:armour-of-the-dragons-gaze': combo(armour('light'), ward(6), aura(6, 'friend', { rules: ['Immunity (Psychology)'] })), // p.44
  'fixed:grand-cathay:lui-yun:fierce-dragon': combo(weapon({ base: 'cavalry spear', S: 'S+1' }), flag('dragonStrike')), // p.45
  'fixed:grand-cathay:lui-yun:dragon-scale-armour': combo(armour('heavy'), stat('T', 1), reroll('successfulWoundsAgainst')), // p.45
  'fixed:grand-cathay:hua-gongzhu:blade-of-the-two-moons': combo(weapon(), rule('Parry (6+)'), { kind: 'flag', flag: 'attackBackOnParry', value: true } /* combat.js runAttacksBack */), // p.45
  'fixed:grand-cathay:hua-gongzhu:amulet-of-the-emperors-favour': { kind: 'flag', flag: 'doubleUS' } /* troops.js unitStrength */, // p.45
  'fixed:grand-cathay:taoyan-the-merciless:tyrants-talon': weapon({ ...POLEARM, rules: [...POLEARM.rules, 'Armour Piercing (1)', 'Multiple Wounds (D6)'] }), // p.46
  'fixed:grand-cathay:guan-fei:green-dragon-glaive': combo(weapon({ ...POLEARM, rules: [...POLEARM.rules, 'Armour Piercing (1)'] }), rule('Parry (5+)'), { kind: 'flag', flag: 'hitMultiplyD', value: 3 }), // p.46
  'fixed:grand-cathay:tian-shi:staff-of-overwhelming-thunder': flag('rerollSpellHits', { match: 'Thunderbolt|Chain Lightning' }), // p.47
  'fixed:grand-cathay:tian-shi:celestial-robe': combo(flag('powerPoolD3'), use({ when: 'magic', do: 'autoCast' })), // p.47
  'fixed:grand-cathay:zhuge-yi:lotus-needle': ranged(16, 3, ['Multiple Shots (3)', 'Poisoned Attacks', 'Rapid Fire']), // p.48 (16/24": the first figure)
  'fixed:grand-cathay:zhuge-yi:phoenix-feather-fan': combo({ kind: 'flag', flag: 'oneLosesAttacks', value: 1 }, { kind: 'flag', flag: 'fanSlow', value: true }) /* combat.js itemsAtRoundStart */, // p.48
  'fixed:grand-cathay:zhuge-yi:guqin-of-everlasting-repose': { kind: 'activate', when: 'turn', target: 'enemyUnengaged', range: 12, banTest: true, reusable: true } /* commandItems.js */, // p.48
  'fixed:grand-cathay:saytang-the-watcher:wind-bow': combo(ranged(32, 6, ['Cumbersome', 'Ignores Armour Saves', 'Multiple Wounds (D3)']), flag('shot', { kind: 'bolt' })), // p.49 (32/48": the first figure)
  'fixed:grand-cathay:the-monkey-king:ideal-golden-bound-cudgel': combo(weapon({ S: 'S+2' }), hitPenalty(-1, 'combat')) // p.50
}
