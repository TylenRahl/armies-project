// Nippon: the Special Characters' own items (WAP Nippon, sources/text/nippon.txt; the page is the character's).
import { rule, weapon, ward, armour, stat, combo, manual, mr, flag, reroll, hitBonus, hitPenalty, POLEARM, GREAT, TWO, use, bound } from './effectHelpers.js'

export const NIP_ITEM_EFFECTS = {
  // p.35: every hit wounds automatically with Multiple Wounds (D3) (combat.js autoWound)
  'fixed:nippon:tokudaira-ieyasu:blade-of-the-silver-moon': combo(weapon({ rules: ['Multiple Wounds (D3)'] }), flag('autoWound')),
  // p.35: heavy armour and +1 Toughness; its Magical Ward (5+) is given by armies/nippon.js wards
  'fixed:nippon:tokudaira-ieyasu:armour-of-iron-resolve': combo(armour('heavy'), stat('T', 1)),
  'fixed:nippon:odari-nobuhide:guard-breaker': combo(weapon({ rules: ['Ignores Armour Saves'] }), { kind: 'flag', flag: 'noParry' }), // p.36
  'fixed:nippon:odari-nobuhide:achalas-ward': combo(armour('heavy'), ward(4), rule('Immunity (Killing Blow)')), // p.36
  'fixed:nippon:takai-katsuyori:sunset-defender': combo(armour('heavy'), stat('T', 1), { kind: 'flag', flag: 'crPerSave', value: true } /* combat.js */), // p.37
  'fixed:nippon:takai-katsuyori:takai-war-fan': combo(rule('Inspiring Presence (6)'), { kind: 'armour', armourType: 'buckler' }, { kind: 'flag', flag: 'rerollLdUsers', value: true } /* leadership.js */), // p.37
  'fixed:nippon:dawate-tadamune:saddle-cutter': combo(weapon(GREAT), { kind: 'conditional', when: { vsTags: ['cavalry'] }, parts: [weapon({ rules: ['Killing Blow'] }), flag('killingBlow5')], text: 'Killing Blow on a 5+ against Cavalry and Monstrous Cavalry' }), // p.38
  'fixed:nippon:dawate-tadamune:armour-of-the-night-ocean': combo(armour('medium'), rule('Natural Armour (4+)'), hitPenalty(-1, 'combat')), // p.38
  'fixed:nippon:uesigo-norimasa:bishamontens-might': combo(weapon(POLEARM), hitBonus(1), flag('hitDrainsAttack')), // p.39
  'fixed:nippon:uesigo-norimasa:chalice-of-bishamonten': use({ when: 'combat', stats: { WS: 1, S: 1, T: 1, I: 1, A: 1 }, rules: ['Magical Ward (5+)'] }) /* 'for the remainder of the turn' */, // p.39
  'fixed:nippon:sanada-naomasa:divine-wind': combo(weapon({ S: 'S+1' }), rule('Devastating Charge'), weapon({ base: 'cavalry spear' }) /* light lance = the mounted spear */), // p.40
  'fixed:nippon:sanada-naomasa:red-daemon-armour': combo(armour('medium'), ward(5), rule('Fear'), flag('oneAttacker')), // p.40
  'fixed:nippon:hitomi-gozen:the-thundering-blade': weapon({ ...POLEARM, rules: [...POLEARM.rules, 'Lightning Attacks'] }), // p.40
  'fixed:nippon:empress-himiko:eight-span-mirror': flag('spellMirror'), // p.41
  'fixed:nippon:akashi-sho:oni-kanabo': weapon({ ...GREAT, rules: [...GREAT.rules, 'Multiple Wounds (D3)'] }), // p.42
  'fixed:nippon:akashi-sho:tsuna-belt': combo(ward(5), mr(1)), // p.42
  'fixed:nippon:akashi-sho:purifying-salt': flag('challengeRerollOnes'), // p.42
  'fixed:nippon:minamoto-kenshin:the-nameless-blades': combo(weapon({ rules: TWO }), reroll('toHit'), { kind: 'flag', flag: 'rerollEnemyParry', value: true } /* combat.js */), // p.43
  'fixed:nippon:minamoto-kenshin:headband-of-the-second-sun': flag('challengeRerollParry'), // p.43
  'fixed:nippon:sarutori-hanzo:biting-wind': combo(weapon(), { kind: 'flag', flag: 'contactHitsStart', value: 4 }, { kind: 'flag', flag: 'woundedNoAttacks', value: true } /* combat.js */), // p.44
  'fixed:nippon:sarutori-hanzo:kage-mask': combo(rule('Fear'), bound('item-kage-mask', 3)), // p.44
  'fixed:nippon:o-sayumi:karyukai-tea-set': use({ when: 'turn', rules: ['Unbreakable'], unit: true, last: 'next' }), // p.44
  'fixed:nippon:o-sayumi:samisen-of-oracular-vision': { kind: 'activate', when: 'turn', target: 'friend', range: 12, mods: { toHitCombat: 1 }, last: 'next', reusable: true } /* commandItems.js: "at the start of any of your turns" */, // p.44
}
