// The Desert Dead of Sand City's magic items and named characters' items (magic-item__*.md), in the terms of items.js
// EFFECTS. No imports.
const MONARCH = /^(Tomb King|Tomb Prince)$/
const PRIEST = /^(High Priest|Mortuary Priest)$/
export const TK_EFFECTS = {
  // magic-item__destroyer-of-eternities.md (its D6 'Scything' hits instead of attacking are not in the game yet)
  'destroyer-of-eternities': { weapon: true },
  'crook-and-flail-of-radiance': { weapon: true, only: { names: MONARCH } }, // Monarchs of Old Desert only
  // magic-item__flail-of-skulls.md: its Strength bonus only against an enemy it charged this turn
  'flail-of-skulls': { weapon: true, flags: { chargeOnlyS: true } },
  'serpent-staff': { weapon: true, only: { names: PRIEST } }, // Lich Priests only
  // magic-item__the-conquerors-blade.md (its Killing Blow on a 5 in a challenge and 100 VP are not in yet)
  'the-conquerors-blade': { weapon: true },
  // magic-item__falcons-blades-of-justice.md: infantry (its +1 Attack per enemy rank is not in yet)
  'falcons-blades-of-justice': { weapon: true, only: { troop: /Infantry/ } },
  // magic-item__armour-of-the-ages.md: infantry, cavalry or chariot; light armour; successful rolls To Wound against
  // its wearer re-rolled (combat.js)
  'armour-of-the-ages': { armour: { base: 6 }, flags: { ages: true }, only: { troop: /Infantry|Cavalry|Chariot/ } },
  // magic-item__warding-splint.md: heavy armour a Lich Priest may wear without penalty; a 5+ Ward
  'warding-splint': { armour: { base: 5 }, ward: { value: 5 }, flags: { wizardArmour: true } },
  // magic-item__shield-of-sunlord.md: a shield; enemies attacking its bearer in combat -1 Weapon Skill (combat.js)
  'shield-of-sunlord': { armour: { shield: true }, flags: { sunlord: true } },
  // magic-item__amulet-of-the-serpent.md: the bearer and its unit Poisoned Attacks (units.js rulesOf)
  'amulet-of-the-serpent': { rules: ['Poisoned Attacks'], flags: { serpentAmulet: true } },
  // magic-item__relic-of-the-desert-sun.md: not subject to Dry as Dust or Flammable (damage.js, tombkings.js)
  'relic-of-the-desert-sun': { flags: { desertSun: true } },
  'icon-of-the-sacred-eye': { flags: { wsBonus: true } }, // +1 Weapon Skill (combat.js, as the Big Red Raggedy Flag)
  'mirage-banner': { flags: { splendour: true } }, // -1 to shoot at it (shooting.js)
  // magic-item__tapestry-of-conquered-lands.md: a standard it captures is worth 100 (damage.js trophies)
  'tapestry-of-conquered-lands': { flags: { tapestry: true } },
  // magic-item__banner-of-the-desert-winds.md: infantry; Vanguard and Reserve Move
  'banner-of-the-desert-winds': { bannerRules: ['Vanguard', 'Reserve Move'], only: { troop: /Infantry/ } },
  'death-mask-of-kharnutt': { rules: ['Terror'] }, // magic-item__death-mask-of-kharnutt.md
  'orb-of-sunlord': { flags: { splendour: true } }, // -1 to shoot at the bearer or its unit (shooting.js)
  // ---- named characters' own items ----
  'the-blessed-blade-of-sunlord': { weapon: true }, // (its lasting -1 To Hit on the wounded is not in yet)
  'the-scarab-brooch-of-soulweigher': { ward: { value: 5 } }, // magic-item__the-scarab-brooch-of-soulweigher.md
  'the-flail-of-conquered-kings': { weapon: true, flags: { chargeOnlyS: true } }
}
