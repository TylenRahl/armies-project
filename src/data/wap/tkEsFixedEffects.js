// Tomb Kings and Estalia: the Special Characters' own items (WAP Tomb Kings, sources/text/tomb-kings.txt; WAP Estalia,
// sources/text/estalia.txt; the page is the character's).
import { rule, weapon, ward, armour, combo, manual, reroll, flag, bound, castBonus, dispelBonus, hitPenalty, POLEARM, GREAT, FLAIL, TWO, use } from './effectHelpers.js'

export const TK_FIXED_EFFECTS = {
  'fixed:tomb-kings:hierotitan:icon-of-ptra': bound('light-shems-burning-gaze', 5), // p.29 (power level = casting value, WAP Rulebook p.24)
  'fixed:tomb-kings:hierotitan:scales-of-usirian': bound('death-spirit-leech', 7), // p.29
  'fixed:tomb-kings:settra-the-imperishable:blessed-blade-of-ptra': combo(weapon({ ...POLEARM, rules: [...POLEARM.rules, 'Always Strikes First', 'Armour Piercing (1)', 'Flaming Attacks'] }), { kind: 'flag', flag: 'cursesLoneHit', value: true } /* combat.js, shooting.js: -1 To Hit for the game */), // p.31
  'fixed:tomb-kings:settra-the-imperishable:armour-of-golden-magnificence': combo(armour('heavy'), flag('apImmune'), { kind: 'flag', flag: 'armourAlways', value: true } /* combat.js, shooting.js: against mundane attacks */), // p.31: never modified (damage.js armourNeed)
  'fixed:tomb-kings:settra-the-imperishable:scarab-brooch-of-usirian': combo(ward(4), { kind: 'magic-resistance', value: 1 }), // p.31
  'fixed:tomb-kings:settra-the-imperishable:crown-of-nehekhara': { kind: 'flag', flag: 'willAura6', value: true } /* armies/tomb-kings.js willBeDoneWS */, // p.31
  'fixed:tomb-kings:high-queen-khalida-neferher:venom-staff': { kind: 'bound-spell', spell: 'item-venom-staff', power: 7 }, // p.32
  'fixed:tomb-kings:grand-hierophant-khatep:liche-staff': { kind: 'flag', flag: 'rerollCastOnce', value: true } /* magic.js: asked after the casting roll */, // p.34
  'fixed:tomb-kings:grand-hierophant-khatep:scroll-of-the-cursing-word': flag('cursingScroll'), // p.34
  'fixed:tomb-kings:arkhan-the-black:tomb-blade-of-arkhan': combo(weapon(), flag('healUnitOnWound')), // p.35
  'fixed:tomb-kings:arkhan-the-black:liber-mortis': combo(castBonus(1), dispelBonus(1), { kind: 'extra-spell', n: 1 }, manual('If it is destroyed he loses ... (see the book).')), // p.35
  'fixed:tomb-kings:arkhan-the-black:staff-of-nagash': { kind: 'flag', flag: 'storeDice', value: 'dispel3' } /* magic.js storeMagicDice */, // p.35
  'fixed:tomb-kings:the-herald-nekaph:the-flail-of-skulls': weapon({ ...FLAIL, rules: [...FLAIL.rules, 'Multiple Wounds (2)'] }), // p.36
  'fixed:tomb-kings:sehenesmet:the-sacred-crook-of-shapesh': combo(weapon(GREAT), flag('storesWounds'), flag('spellRange', 6), use({ when: 'shoot', do: 'crook', reusable: true })) // p.37
}
export const ES_FIXED_EFFECTS = {
  'fixed:estalia:isabella-giovanna-luccelli:sacred-sword-of-vengeance': combo(weapon({ rules: ['Ignores Armour Saves'] }), hitPenalty(-1, 'combat')), // p.30
  // p.30: heavy armour and Fly (10); its re-rollable Magical Ward (4+) is given by armies/estalia.js wards
  'fixed:estalia:isabella-giovanna-luccelli:blessed-cuirass': combo(armour('heavy'), rule('Fly (10)')),
  'fixed:estalia:isabella-giovanna-luccelli:light-of-myrmidia': { kind: 'flag', flag: 'enemyRerollShotHits' }, // p.30
  'fixed:estalia:juan-federico:sword-of-retribution': weapon({ S: 'S+1', rules: ['Flaming Attacks', 'Multiple Wounds (D3)'] }), // p.31
  'fixed:estalia:juan-federico:armour-of-virtue': armour('heavy'), // p.31 (Cold-Blooded for Break tests: armies/estalia.js)
  'fixed:estalia:juan-federico:eagle-of-myrmidia': combo(rule('Immunity (Multiple Wounds)'), rule('Immunity (Killing Blow)')), // p.31
  'fixed:estalia:santiago-de-vivar:tizona-colada': combo(weapon({ rules: TWO }), reroll('toHit'), reroll('toWound'), { kind: 'flag', flag: 'fearVsLowerLd', value: true } /* combat.js fearBonus */), // p.32
  'fixed:estalia:santiago-de-vivar:armour-of-the-champion': combo(armour('heavy'), reroll('successfulWoundsAgainst')), // p.32
  'fixed:estalia:francisco-cortez:rapier-of-quietude': combo(weapon({ rules: ['Armour Piercing (3)'] }), rule('Parry (6+)')), // p.33
  'fixed:estalia:francisco-cortez:amulet-of-pahuax': rule('Regeneration (4+)'), // p.33
  'fixed:estalia:diego-montoya:blades-of-the-duellist': combo(weapon({ rules: TWO }), { kind: 'flag', flag: 'attackBackOnMiss', value: true } /* combat.js runAttacksBack */), // p.33
  'fixed:estalia:maria-de-salvo:the-eradicators': weapon({ rules: [...TWO, 'Always Strikes First', 'Poisoned Attacks', 'Armour Piercing (1)'] }), // p.34
  'fixed:estalia:maria-de-salvo:seal-of-myrmidia': ward(2, { vs: 'magical' }) // p.34
}
