// SPELLS THAT ONLY AN ITEM CASTS: the special characters' own bound spells, whose spell is printed in the item and is in
// no lore (WAP army books; each cites its page). Registered in data/wap/lores.js (spellById finds them) and cast through
// the item's bound record (itemEffects.js 'bound-spell'; data/wap/effectHelpers.js bound(id, power), power = the "cast on"
// value, WAP Rulebook p.24). Effects use the kinds rules/spellEffects.js runEffect reads.
const S = (id, name, level, castingValue, range, spellType, effect, text, source) =>
  ({ id: `item-${id}`, slug: `item-${id}`, name, lore: 'item', loreName: 'item bound spell', signature: false, number: level, level, castingValue, range, spellType, remainsInPlay: false, variants: [], effect, text, source, category: { 'magic missile': 'Magic Missile', augment: 'Enchantment', hex: 'Hex', 'direct damage': 'Direct Damage' }[spellType] })

export const ITEM_SPELLS = [
  // WAP Amazons (the Gyroscope of Eternal Radiance)
  S('gyroscope', 'Gyroscope of Eternal Radiance', 3, 9, '12"', 'augment', { kind: 'gear', gear: 'fly' }, 'A friendly unit within 12" makes a Fly move of up to 10".', 'WAP Amazons (Hornback)'),
  // WAP Araby (Qamar Sandglass, the Well of Endless Dunes)
  S('mirage', 'Mirage', 2, 8, '24"', 'hex', { kind: 'gear', gear: 'mirage' }, 'The target walks 2D6" towards a mirage each Movement phase until it reaches it or fights.', 'WAP Araby (Qamar Sandglass)'),
  S('sandstorm', 'Sandstorm', 2, 8, 'Self', 'augment', { kind: 'gear', gear: 'sandstorm' }, 'Every unit within 12" cannot shoot, fly or be shot at; enemies there cannot march.', 'WAP Araby (Qamar Sandglass)'),
  S('shifting-sands', 'Shifting Sands', 2, 8, '24"', 'hex', { kind: 'gear', gear: 'shiftingSands' }, 'The target moves half as far and takes a Dangerous Terrain test when it moves.', 'WAP Araby (Qamar Sandglass)'),
  // WAP Dogs of War (Wolf Condottiero, Ring of Luccina)
  S('ring-of-luccina', 'Ring of Luccina', 1, 3, 'Self', 'augment', { kind: 'gear', gear: 'rally' }, 'All fleeing friends within 12" rally.', 'WAP Dogs of War (Wolf Condottiero)'),
  // WAP Daemons (Rain Father, Gnarlrod of Plague)
  S('gnarlrod-of-plague', 'Gnarlrod of Plague', 3, 9, 'Self', 'augment', { kind: 'gear', gear: 'gnarlrod' }, 'D6 enemy units within 24" each suffer D6 Strength 3 hits with no armour save.', 'WAP Daemons (Rain Father)'),
  // WAP O&G (Great Shaman, Bonewood Staff)
  S('great-shamans-revenge', 'Great Shaman\'s Revenge', 3, 9, 'Self', 'augment', { kind: 'gear', gear: 'great-shaman' }, 'Every enemy Wizard within 12": on a 6 it is removed.', 'WAP Orcs & Goblins (Great Shaman)'),
  // WAP Nippon (Sarutori Hanzo, Kage Mask)
  S('kage-mask', 'Kage Mask', 1, 3, 'Self', 'augment', { kind: 'gear', gear: 'fly' }, 'He makes a Fly move of up to 10", even out of combat.', 'WAP Nippon (Sarutori Hanzo)'),
  // WAP Daemons (Daemon Scribes, Scrolls of Sorcery)
  S('scrolls-of-sorcery', 'Scrolls of Sorcery', 1, 3, 'Self', 'augment', { kind: 'gear', gear: 'scrolls' }, 'Choose one of the eight lores; a D6 gives the spell they may cast this phase.', 'WAP Daemons (Daemon Scribes)'),
  // WAP Amazons p.27 (Lwaxana, Staff of Retribution): "a magic missile with a range of 24" that causes D6 Strength 5 hits"
  S('staff-of-retribution', 'Staff of Retribution', 2, 7, '24"', 'magic missile', { kind: 'hits', count: 'D6', S: 5, target: 'unit' }, 'A magic missile, range 24": D6 Strength 5 hits. After each use a D6: on a 1 the staff can no longer be used.', 'WAP Amazons p.27 (Lwaxana)'),
  // WAP Knightland p.35 (Seafaring Duke, Trident of Seafather): "a magic missile with a range of 24" that causes 2D6 Strength 3 hits"
  S('trident-of-seafather', 'Trident of Seafather', 1, 5, '24"', 'magic missile', { kind: 'hits', count: '2D6', S: 3, target: 'unit' }, 'A magic missile, range 24": 2D6 Strength 3 hits.', 'WAP Knightland p.35 (Seafaring Duke)'),
  // WAP Desert Dead p.32 (Asp Queen, Venom Staff): "a magic missile with a range of 24" ... 2D6 Strength 3 hits with the Poisoned Attacks special rule"
  S('venom-staff', 'Venom Staff', 2, 7, '24"', 'magic missile', { kind: 'hits', count: '2D6', S: 3, poisoned: true, target: 'unit' }, 'A magic missile, range 24": 2D6 Strength 3 hits with Poisoned Attacks.', 'WAP Desert Dead p.32 (High Queen Asp Queen)'),
  // WAP Ratmen p.52 (Master Night Assassin, Bands of Power): "an augment spell that can be cast on Master Night Assassin himself ... double his Strength until the start of his next Magic phase"
  // WAP Daemons p.62 (Voice of Excess, Staff of Excess): "a direct damage spell with a range of 18". The target unit suffers 2D6
  // Wounds. Saves are taken as normal."
  S('staff-of-excess', 'Staff of Excess', 3, 10, '18"', 'direct damage', { kind: 'item-wounds', count: '2D6' }, 'Direct damage, range 18": the target suffers 2D6 Wounds, saves as normal.', 'WAP Daemons p.62 (Voice of Excess)'),
  // WAP Ratmen p.54 (Plague Lord, Bubonic Sceptre): "a direct damage spell with a range of 18". Roll a D6 for every model in the
  // unit. For every roll of a 6, that unit suffers a wound with the Ignores Armour Saves special rule."
  S('bubonic-sceptre', 'Bubonic Sceptre', 2, 8, '18"', 'direct damage', { kind: 'per-model-ias', need: 6 }, 'Direct damage, range 18": a D6 for every model in the unit, each 6 a wound with Ignores Armour Saves.', 'WAP Ratmen p.54 (Plague Lord)'),
  // WAP Ratmen p.55 (Plague Prophet, the Liber Bubonicus): "a direct damage spell with a range of 24" ... 1 no effect; 2-4 each
  // model in the unit suffers a Strength 1 hit with Ignores Armour Saves; 5-6 each model a Strength 2 hit"
  S('liber-bubonicus', 'Liber Bubonicus', 3, 9, '24"', 'direct damage', { kind: 'liber-table' }, 'Direct damage, range 24": a D6 — 1 no effect; 2-4 each model a Strength 1 hit, 5-6 each model a Strength 2 hit, Ignores Armour Saves.', 'WAP Ratmen p.55 (Plague Prophet)'),
  // WAP O&G p.74 (Cave King, the Prodder): "a magic missile with a range of 24" that causes D3 Strength 6 hits with the Ignores
  // Armour saves special rule. The number of hits is increased to D6 if Cave King is within a Night Goblin unit with at least 5 models."
  S('cave-kings-prodder', 'Cave King\'s Prodder', 1, 5, '24"', 'magic missile', { kind: 'hits', count: 'D3', S: 6, ignoresArmour: true, target: 'unit', countInHost: { re: 'Night Goblin', minModels: 5, count: 'D6' } }, 'A magic missile, range 24": D3 Strength 6 hits, Ignores Armour Saves (D6 within a Night Goblin unit of 5 or more models).', 'WAP Orcs & Goblins p.74 (Cave King)'),
  S('storm-daemon', 'Storm Daemon', 4, 12, '24"', 'magic missile', { kind: 'storm-daemon' }, 'A magic missile, range 24": an artillery dice of Strength 5 hits with Lightning Attacks; a misfire rolls on the Storm Daemon Misfire Chart.', 'WAP Ratmen p.56 (Chief Warlock)'),
  // WAP High Elves p.17 (Dragon Mages, Sunstaff): an augment on the Wizard himself, until the start of his next
  // Magic phase: +1 Attack, +3 Strength, Flaming Attacks and always Hits on a 2+ in close combat
  S('sunstaff', 'Sunstaff', 1, 4, 'Self', 'augment', { kind: 'multi', effects: [{ kind: 'augment', stat: 'A', delta: 1, self: true, duration: 'next-magic-phase' }, { kind: 'augment', stat: 'S', delta: 3, self: true, duration: 'next-magic-phase' }, { kind: 'grant-rule', rule: 'Flaming Attacks', self: true, duration: 'next-magic-phase' }, { kind: 'attack-flags', flags: { hitsOn: 2 }, self: true, duration: 'next-magic-phase', text: 'always Hits on a 2+ in close combat' }] }, 'An augment on the Wizard: +1 Attack, +3 Strength, Flaming Attacks and Hits on a 2+ in close combat until his next Magic phase.', 'WAP High Elves p.17 (Dragon Mages)'),
  // (cast as on the caster himself, as the Bands of Power: its hits fall on the enemy models touching him)
  // WAP High Elves p.37 (Seafaring King, the Royal Sceptre of Elvenholm): "all enemy models in base contact suffer a Strength 5 Hit with
  // the Flaming Attacks and Multiple Wounds (D3) special rules"
  S('royal-sceptre-of-elvenholm', 'Royal Sceptre of Elvenholm', 1, 3, 'Self', 'augment', { kind: 'contact-hits', S: 5, flaming: true, multipleWounds: 'D3' }, 'Every enemy model in base contact suffers a Strength 5 hit with Flaming Attacks and Multiple Wounds (D3).', 'WAP High Elves p.37 (Seafaring King)'),
  // the army items that hold a spell of their own (data/wap/boundItemEffects.js)
  S('harp-of-dagda', 'Harp of Dagda', 1, 5, 'Self', 'augment', { kind: 'gear', gear: 'rally' }, 'All fleeing friends within 12" rally.', 'WAP Albion (Harp of Dagda)'),
  S('gauntlets-of-punishment', 'Gauntlets of Punishment', 2, 6, '12"', 'magic missile', { kind: 'hits', count: 'D6', S: 5, ignoresArmour: true, target: 'unit' }, 'A magic missile, range 12": D6 Strength 5 hits, Ignores Armour Saves.', 'WAP Chaos Dwarfs (Gauntlets of Punishment)'),
  S('banner-of-infernal-fire', 'Banner of Infernal Fire', 2, 8, 'Self', 'augment', { kind: 'hits', count: 'D6', S: 5, flaming: true, target: 'all-enemy-within-6' }, 'Every enemy unit within 6" suffers D6 Strength 5 hits with Flaming Attacks.', 'WAP Daemons (Banner of Infernal Fire)'),
  S('banner-of-change', 'Banner of Change', 2, 7, 'Self', 'augment', { kind: 'hits', count: '2D6', S: 3, target: 'all-enemy-within-1' }, 'Every enemy unit in base contact suffers 2D6 Strength 3 hits.', 'WAP Daemons (Banner of Change)'),
  S('the-silver-horn', 'The Silver Horn', 2, 7, 'Self', 'augment', { kind: 'grant-rule', rule: 'Immunity (Psychology)', target: 'all-friendly-within-12', duration: 'next-magic-phase' }, 'Friends within 12" gain Immunity (Psychology) until the next Magic phase.', 'WAP Empire (The Silver Horn)'),
  S('staff-of-brahambhu', 'Staff of Brahambhu', 3, 11, '24"', 'magic missile', { kind: 'hits', count: '2D6', S: 5, flaming: true, target: 'unit' }, 'A magic missile, range 24": 2D6 Strength 5 hits with Flaming Attacks.', 'WAP Kingdoms of Ind (Staff of Brahambhu)'),
  S('bangstick', 'Bangstick', 3, 8, '24"', 'magic missile', { kind: 'hits', count: '2D6', S: 4, flaming: true, target: 'unit' }, 'A magic missile, range 24": 2D6 Strength 4 hits with Flaming Attacks.', 'WAP Ogre Clans (Bangstick)'),
  S('hexscroll', 'Hexscroll', 3, 9, '24"', 'direct damage', { kind: 'hits', count: '1', perModel: true, S: 3, target: 'unit' }, 'Direct damage, range 24": every model in the target unit suffers a Strength 3 hit.', 'WAP Ratmen (Hexscroll)'),
  S('staff-of-ravening', 'Staff of Ravening', 1, 5, '18"', 'magic missile', { kind: 'hits', count: '3D6', S: 2, target: 'unit' }, 'A magic missile, range 18": 3D6 Strength 2 hits.', 'WAP Desert Dead (Staff of Ravening)'),
  S('befuddlement-of-mischiefs', 'A Befuddlement of Mischiefs', 2, 7, '18"', 'hex', { kind: 'grant-rule', rule: 'Stupidity', duration: 'next-magic-phase' }, 'A hex, range 18": the target is subject to Stupidity until the next Magic phase.', 'WAP Wood Elves (A Befuddlement of Mischiefs)'),
  S('bands-of-power', 'Bands of Power', 1, 6, 'Self', 'augment', { kind: 'augment', stat: 'S', multiply: true, delta: 2, self: true, duration: 'next-magic-phase' }, 'An augment on Master Night Assassin himself: his Strength is doubled until the start of his next Magic phase.', 'WAP Ratmen p.52 (Master Night Assassin)')
]
