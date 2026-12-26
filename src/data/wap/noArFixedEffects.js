// Northland and Araby: the Special Characters' own items (WAP Northland, sources/text/northland.txt; WAP Araby,
// sources/text/araby.txt; the page is the character's).
import { rule, weapon, ranged, ward, armour, combo, manual, mr, flag, hitBonus, hitPenalty, attacks, charging, reroll, GREAT, TWO, vs, aura } from './effectHelpers.js'

export const NO_FIXED_EFFECTS = {
  'fixed:northland:erik-redaxe:battle-troll': combo(weapon({ rules: ['Ignores Armour Saves'] }), ward(4)), // p.28
  'fixed:northland:keorl-thunderhand:dragonslayer': combo(weapon({ S: 'S+3', rules: ['Multiple Wounds (D3)'] }), flag('fearVsDragons'), vs(['Dragon'], [flag('woundOn', 2), flag('multiWoundsAre', 'D6')], 'against Dragons it wounds on 2+, Multiple Wounds (D6)')), // p.28
  'fixed:northland:keorl-thunderhand:torgrims-circlet': combo(rule('Immunity (Flaming Attacks)'), flag('reflectFlame')), // p.28
  'fixed:northland:floki-lostson:obsinite-axe': weapon({ ...GREAT, rules: [...GREAT.rules, 'Ignores Armour Saves'] }), // p.29
  'fixed:northland:floki-lostson:old-bloodied-cloak': combo(flag('furCloak'), { kind: 'flag', flag: 'extraAttackOn6' } /* combat.js */, { kind: 'flag', flag: 'hatedBy', value: { armies: ['lizardmen'] } } /* combat.js */), // p.29
  'fixed:northland:floki-lostson:gilded-trinket': combo(ward(5), rule('Forest Strider', 'with-unit')), // p.29
  'fixed:northland:drenok-johansen:ice-fang-axe': weapon({ ...GREAT, rules: [...GREAT.rules, 'Armour Piercing (1)', 'Multiple Wounds (D3)'] }), // p.30
  'fixed:northland:drenok-johansen:sabertusk-tiger-hide': combo(rule('Fear'), flag('furCloak')), // a fur cloak: damage.js saveFor // p.30
  'fixed:northland:sigrun-the-proud:eagles-talon': weapon({ rules: ['Flaming Attacks', 'Mighty Blow (2)'] }), // p.30
  'fixed:northland:sigrun-the-proud:valkmira-protectors-shield': combo(armour('shield'), { kind: 'flag', flag: 'enemyRerollHits' }, { kind: 'flag', flag: 'enemyRerollShotHits' }), // p.30
  'fixed:northland:njal-troelson:steelbane': ranged(30, 4, ['Multiple Shots (2)', 'Volley Fire', 'Killing Blow']), // p.31 (a longbow at Strength 4, WAP Rulebook p.62)
  'fixed:northland:njal-troelson:scrimshaw-talisman': combo(ward(5), hitPenalty(-1, 'shooting')), // p.31
  'fixed:northland:jora-and-bjorn:baernsonling-broadsword': combo(weapon(GREAT), { kind: 'hit-multiply', factor: 2 }), // p.31 (Jora only)
  'fixed:northland:sturmjarl:staff-of-storms': combo(flag('softCoverUnit', true) /* terrain.js terrainCover */, flag('rerollSpellHits', { missiles: true })), // p.32
  'fixed:northland:sturmjarl:gift-of-tchar': flag('giftDie'), // p.32
  'fixed:northland:sturmjarl:ejsgard-runes': { kind: 'flag', flag: 'rerollDispel', value: 'phase' }, // p.32
  'fixed:northland:bragi-sturluson:loreweavers-harp': ranged(18, 4, ['Ignores Armour Saves', 'Multiple Shots (D6)', 'Quick Shot']), // p.32
  'fixed:northland:the-ravenswyrd:gram-and-balmung': weapon({ rules: [...TWO, 'Always Strikes First', 'Armour Piercing (1)', 'Mighty Blow (1)'] }), // p.33
  'fixed:northland:the-ravenswyrd:helm-of-the-norns': combo(armour('light'), hitPenalty(-1, 'shooting')), // p.33 (a 6+ armour save)
  'fixed:northland:fenrir-wolfclaw:runic-shackles': combo(ward(6), mr(2)), // p.34
  'fixed:northland:styrmir-rimefrost:rixbrand': weapon({ ...GREAT, rules: [...GREAT.rules, 'Heroic Killing Blow', 'Ice Attacks'] }), // p.34
  'fixed:northland:styrmir-rimefrost:glacier-plates': combo(armour('heavy'), ward(4, { vs: 'missile' })) // p.34
}
export const AR_FIXED_EFFECTS = {
  'fixed:araby:qamar-sandglass:well-of-endless-dunes': flag('moreBounds', [{ spell: 'item-mirage', power: 8 }, { spell: 'item-sandstorm', power: 8 }, { spell: 'item-shifting-sands', power: 8 }]), // p.26
  'fixed:araby:khalil-al-zahir:jewel-of-mullah-akland': combo(ward(5), mr(2)), // p.27
  'fixed:araby:khalil-al-zahir:scriptures-of-the-prophet': rule('Battle Prayers of The One'), // p.27
  'fixed:araby:salah-ad-din:zulfiqar': weapon({ rules: ['Always Strikes First', 'Ignores Armour Saves'] }), // p.28
  'fixed:araby:salah-ad-din:armour-of-the-sun': combo(armour('medium'), { kind: 'flag', flag: 'enemyRerollHits' }), // p.28
  'fixed:araby:layla-bint-suraya:sword-of-light': combo(weapon(), attacks(1), charging([weapon({ rules: ['Mighty Blow (2)'] })], 'Mighty Blow (2) when charging')), // p.29
  'fixed:araby:layla-bint-suraya:anklet-of-the-one': ward(4), // p.29
  'fixed:araby:mehmed-agha:commanders-yatagan': combo(weapon(), hitBonus(1), rule('Parry (6+)')), // p.29
  'fixed:araby:mehmed-agha:blessed-ketche-of-the-crescent-moon': combo(ward(5), { kind: 'flag', flag: 'joinUnitRules', value: { rules: ['Stubborn'], only: 'janissar' } } /* units.js rulesOf */), // p.29
  'fixed:araby:sindabad:blades-of-the-great-seas': combo(weapon({ rules: TWO }), reroll('toHit1'), { kind: 'flag', flag: 'attacksPerContact', value: true } /* combat.js */), // p.30
  'fixed:araby:sindabad:the-ruby-eye': combo(ward(5), { kind: 'flag', flag: 'glamourweave', value: true } /* combat.js: the Leadership test before striking */), // p.30
  'fixed:araby:sultan-jaffar:serpent-staff': flag('serpent'), // p.31
  'fixed:araby:sultan-jaffar:black-book-of-ibn-naggazar': combo(flag('knowsLore'), rule('Loremaster'), flag('bloodPrice')), // p.31
  'fixed:araby:the-golden-magus:the-sword-of-fiery-curses': combo(weapon({ S: 'S+1', rules: ['Flaming Attacks'] }), { kind: 'flag', flag: 'slayFlammable', value: true } /* combat.js */), // p.32
  'fixed:araby:the-golden-magus:golden-robe-of-protection': combo(ward(5), hitPenalty(-1, 'combat')), // p.32
  'fixed:araby:abdul-alhazred:the-eye-pendant': combo(ward(4), { kind: 'flag', flag: 'undeadTestLd', value: true } /* combat.js */), // p.33
  'fixed:araby:abdul-alhazred:the-necronomicon': combo(flag('knowsLore'), flag('rerollCast1s'), flag('castingToll'), aura(0.1, 'friend', { ld: -1 })), // p.33
  'fixed:araby:malik-ibn-laahad:dimashquine-blade': combo(weapon({ S: 'S+1' }), { kind: 'flag', flag: 'breakWeaponOnHit', value: 5 }), // p.34
  'fixed:araby:kassim:dagger-of-truth': combo(weapon(), { kind: 'wound-on', need: 2 }, { kind: 'flag', flag: 'rerollSavedArmour' }) // p.34
}
