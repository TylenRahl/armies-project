// Daemons of Chaos Daemonic Attributes, Gifts and items the parser left manual (WAP Daemons of Chaos pp.9-18; page is the item's own `page`).
const rule = (r, scope = 'bearer') => ({ kind: 'rule', rule: r, scope })
const ward = (save, o = {}) => ({ kind: 'ward', save, ...o })
const stat = (s, delta) => ({ kind: 'stat', stat: s, delta })
export const DC_ITEM_EFFECTS = {
  'daemonic-arrogance': rule('Stubborn'), // p.9
  'ward-of-chaos': ward(3, { vs: 'missile' }), // p.9
  'cleaving-blow': rule('Multiple Wounds (2)'), // p.9
  'crushing-mass': rule('Impact Hits (D3)'), // p.9
  'impenetrable-hide': stat('T', 1), // p.9
  'awesome-strength': stat('S', 1), // p.9
  corpulence: stat('W', 1), // p.9
  'unbreakable-skin': rule('Natural Armour (5+)'), // p.9
  'unholy-flurry': stat('A', 1), // p.9
  'massive-might': { kind: 'reroll', what: 'toWound' }, // p.10
  'battlemaster': { kind: 'hit-bonus', delta: 1, phase: 'combat' }, // p.10
  'might-of-khorne': rule('Heroic Killing Blow'), // p.10
  'unrivalled-battle-lust': { kind: 'reroll', what: 'chargeDistance' }, // p.10
  'rage-unchained': rule('Frenzy'), // p.10
  'trappings-of-nurgle': rule('Natural Armour (5+)'), // p.11
  'the-endless-gift': rule('Regeneration (6+)'), // p.11
  'unnatural-swiftness': rule('Always Strikes First'), // p.12
  'twin-heads': { kind: 'cast-bonus', delta: 2 }, // p.13
  'wellspring-of-arcane-might': { kind: 'channel-bonus', delta: 1 }, // p.13
  'master-of-sorcery': rule('Loremaster'), // p.13
  'flames-of-tzeentch': rule('Flames of Tzeentch'), // p.13
  'aura-of-disruption': { kind: 'dispel-bonus', delta: 1 }, // p.9 (printed as an extra free dispel dice)
  'banner-of-ecstasy': rule('Stubborn', 'unit'), // p.17
  'standard-of-eternal-wrath': rule('Hatred', 'unit'), // p.15
  'standard-of-fecundity': rule('Regeneration (6+)', 'unit'), // p.16
  'standard-of-twisted-grace': rule('Vanguard', 'unit'), // p.17
  'icon-of-sorcery': { kind: 'cast-bonus', delta: 1 }, // p.18
  'staff-of-nurgle': { kind: 'bound-spell', spell: 'rancid-visitation', power: 1 } // p.16
}
