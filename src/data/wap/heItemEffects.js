import { flag, use, mr } from './effectHelpers.js'
// High Elves magic items the parser left manual, given structured effects (WAP High Elves, sources/text/high-elves.txt; the page is
// the item's own `page` in items.js). Keys without a colon are army items ('high-elves:<key>'); keys starting 'fixed:' are the
// Special Characters' own items. Applied at the end of items.js. Parts left as manual() have no engine mechanic yet and are logged:
// Null Stone and Talisman of Magehold (cancel enemy magic items in base contact), Phoenix Stone (heal on a 6 save), Signet of Athinol
// (-1 Strength to attacks against the bearer), Talisman of Blinding Light (-1 WS first round), Book of Wisdom / Annulian Crystal /
// Sigil of Sunfather / Trickster's Pendant / Staff of Solidity / Vortex Shard (dice-pool tricks), Gem of Sunfire and Gem of Courage and
// Talisman of Trickster (one-use triggers), Star Ruby, Skeinsliver, Cloak of Beards' item destruction, Banner of Resilience (+1 T to the
// whole unit), Banner of Horseplains, Standard of Balance, Banner of Confidence, Banner of Evergrove, the bound-spell rings (which spell
// slot and power level are not stated in the extracted text), the Book of the Phoenix verses, and the fixed items of the characters
// whose effects are once-per-game or choices.
const rule = (r, scope = 'bearer') => ({ kind: 'rule', rule: r, scope })
const ward = (save, o = {}) => ({ kind: 'ward', save, ...o })
const armour = (armourType, o = {}) => ({ kind: 'armour', armourType, ...o })
const manual = text => ({ kind: 'manual', text })
const combo = (...parts) => ({ kind: 'combo', parts })
const reroll = what => ({ kind: 'reroll', what })

export const HE_ITEM_EFFECTS = {
  // ---- armour ----
  'helm-of-fortune': combo(armour('light'), reroll('armour')), // 6+ armour save, re-roll failed armour saves
  'smithy-gauntlets': combo(armour('light'), manual('Magical Ward (5+) against attacks of Strength 4 or greater.')),
  'shadow-armour': combo(armour('light'), rule('Strider'), manual('Enemies cannot draw Line of Sight to the wearer unless within 6".')),
  'armour-of-stars': combo(armour('light'), manual('On an unsaved Wound (not slain) the wearer may teleport 3D6" in a random direction.')),
  // ---- talismans ----
  'pinion-of-the-phoenix': combo(ward(5), manual('When the bearer is slain the item is destroyed, restores the bearer to starting Wounds and hits all models in base contact at Strength 5 (Flaming Attacks).')),
  'vambraces-of-defence': combo(ward(4), reroll('armour')),
  'seer-robe': rule('Ethereal'),
  'guardian-phoenix': combo(rule('Immunity (Flaming Attacks)'), ward(5)),
  'loremasters-cloak': ward(3, { vs: 'missile' }),
  'sacred-incense': { kind: 'enemy-hit-penalty', delta: -1, phase: 'shooting' }, // missile attacks at the bearer or their unit: -1 To Hit
  'golden-crown-of-atrazar': combo(ward(4), rule('Stupidity'), manual('At the start of each of your turns the bearer suffers -1 Leadership, cumulative.')),
  'amulet-of-fire': combo(rule('Immunity (Flaming Attacks)'), { kind: 'magic-resistance', value: 1 }),
  // ---- arcane items ----
  'seerstaff-of-magehold': rule('Loremaster'),
  'starwood-staff': combo({ kind: 'cast-bonus', delta: 1 }, manual('May re-roll one failed channelling roll per turn.')),
  'jewel-of-the-dusk': { kind: 'extra-power-dice', delta: 1 },
  // ---- enchanted items ----
  'blessed-tome': rule('Inspiring Presence (6)'),
  'amulet-of-light': rule('Magical Attacks', 'with-unit'),
  'cloak-of-beards': combo(rule('Fear'), manual('Terror against Dwarfs; Dwarfs gain Hatred against the wearer; Dwarf magic items in base contact are destroyed on a 4+ each Close Combat phase.')),
  // ---- standards ----
  'battle-banner': { kind: 'combat-result', dice: 'D6' },
  'banner-of-the-world-dragon': combo(rule('Magic Resistance (5)', 'unit'), manual('All Draconids (friend or foe) within 12" have Stubborn.')),
  'banner-of-sorcery': { kind: 'extra-power-dice', delta: 1 },
  'banner-of-harbour': rule('Fight in Extra Ranks (1)', 'unit'),
  'lion-standard': rule('Immunity (Terror)', 'unit'),
  // ---- fixed items of Special Characters ----
  'fixed:high-elves:sun-prince:dragon-armour-of-firstking': combo(armour('heavy', { fixed: 2 }), rule('Immunity (Flaming Attacks)'), ward(6)),
  'fixed:high-elves:sun-prince:heart-of-evergrove': combo({ kind: 'magic-resistance', value: 2 }, { kind: 'flag', flag: 'deathSave', value: true } /* damage.js applyWounds */),
  'fixed:high-elves:grim-warden:helm-of-mistshore': combo(armour('light'), ward(5), reroll('leadership')),
  'fixed:high-elves:grim-warden:talisman-of-wisdom': combo(mr(1), flag('makesWizard', { level: 2, lore: 'wind' })),
  'fixed:high-elves:shadow-king:stone-of-midnight': combo(ward(4), { kind: 'enemy-hit-penalty', delta: -1, phase: 'shooting' }),
  'fixed:high-elves:shadow-king:the-shadow-crown': rule('Swiftstride', 'with-unit'),
  'fixed:high-elves:dragon-lord:armour-of-dragonpeaks': combo(armour('heavy'), rule('Immunity (Flaming Attacks)'), ward(5)),
  'fixed:high-elves:sea-lord:mask-of-the-merlord': combo(armour('light'), rule('River Strider', 'with-unit')),
  'fixed:high-elves:storm-rider:armour-of-protection': combo(armour('heavy'), ward(5)),
  'fixed:high-elves:radiant-queen:the-shieldstone-of-earthmother': ward(5, { scope: 'bearer-and-unit' }),
  'fixed:high-elves:elder-guardian:moonshade-armour': combo(armour('heavy'), ward(5)),
  'fixed:high-elves:wise-loremaster:cloak-of-stars': { kind: 'flag', flag: 'enemyStrengthMinus', value: 'all' } /* combat.js, shooting.js */,
  'fixed:high-elves:loremage-prince:moon-staff-of-moonmaiden': combo({ kind: 'extra-power-dice', delta: 1 }, { kind: 'extra-dice', delta: 1 }, flag('moonStaff'), use({ when: 'magic', do: 'moonStaff' })),
  'fixed:high-elves:seafaring-king:crown-of-the-phoenix-king': combo({ kind: 'enemy-hit-penalty', delta: -1, phase: 'shooting' }, { kind: 'rule', rule: 'Unbreakable', scope: 'bearer' }, { kind: 'flag', flag: 'joinUnitRules', value: { rules: ['Unbreakable'], only: 'white lion' } }, { kind: 'aura', radius: 6, who: 'friend', rules: ['Stubborn'] } /* units.js */)
}
