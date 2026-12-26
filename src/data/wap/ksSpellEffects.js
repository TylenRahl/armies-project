// Frostland lore spells the generic parser left manual or partial (WAP Frostland: Ice p.4, Tempest p.5, Hags p.6).
// Still manual: Midwinter's Kiss/Witchbrew (breath), Frostbeam/Biting Wind (line), Bridge of Ice, Death Frost, Glacial Barrier, Heart of Winter,
// Invocation of the Ice Storm, Forbidden Fens, Cursed Cauldron, Cursed Pledge, Vengeance of Spirits.
const NMP = 'next-magic-phase'; const RIP = 'remains-in-play'
const st = (stat, delta, duration = NMP) => ({ kind: 'augment', stat, delta, duration })
export const KS_SPELL_EFFECTS = {
  'frostland-ice-chill-voice': { kind: 'multi', effects: [st('Ld', 1, RIP), { kind: 'grant-rule', rule: 'Inspiring Presence (12)', duration: RIP }] }, // p.4
  'frostland-ice-form-of-the-frostfiend': { kind: 'multi', partial: true, unparsed: 'Magic items other than talismans are ignored while it lasts; only on foot.', effects: [{ kind: 'grant-rule', rule: 'Fly (9)', duration: RIP }, { kind: 'grant-rule', rule: 'Terror', duration: RIP }, st('S', 2, RIP), st('T', 2, RIP), st('A', 3, RIP)] }, // p.4
  'frostland-ice-ice-sheet': { kind: 'hex', stat: 'M', multiply: true, delta: 0.5, duration: NMP, partial: true, unparsed: 'Models that move must take a Dangerous Terrain test.' }, // p.4
  'frostland-ice-crystal-sanctuary': { kind: 'grant-rule', rule: 'Magical Ward (4+)', duration: RIP, partial: true, unparsed: 'The Ward is lost if the unit moves.' }, // p.4
  'frostland-tempest-wind-blast': { kind: 'shove', distance: '2D3', collide: { count: 'D6', S: 3 } }, // p.5
  'frostland-tempest-curse-of-the-midnight-wind': { kind: 'multi', partial: true, unparsed: 'Non-BS shooting must roll 4+ before firing.', effects: [{ kind: 'hex', stat: 'WS', delta: -1, duration: NMP }, { kind: 'hex', stat: 'BS', delta: -1, duration: NMP }, { kind: 'hex', stat: 'Ld', delta: -1, duration: NMP }] }, // p.5
  'frostland-tempest-gift-of-the-winter-wind': { kind: 'ld-wounds', dice: 3 }, // p.5 (Ignores Regeneration too)
  'frostland-tempest-iceshard-blizzard': { kind: 'vortex', template: 'small', firstMove: { artillery: 3 }, later: 'artillery-random', onTouch: { kind: 'hits', S: 3 }, partial: true, unparsed: 'Halved movement and -1 To Hit for missiles until the caster\'s next turn.' }, // p.5
  'frostland-hags-summon-spirits': { kind: 'hits', count: '2D6', S: 2, target: 'unit', rules: ['Armour Piercing (1)'] }, // p.6
  'frostland-hags-form-of-the-ancient-widow': { kind: 'multi', partial: true, unparsed: 'Magic items other than talismans are ignored while it lasts; only on foot.', effects: [{ kind: 'grant-rule', rule: 'Terror', duration: RIP }, { kind: 'grant-rule', rule: 'Armour Piercing (1)', duration: RIP }, st('S', 3, RIP), st('T', 2, RIP), st('A', 3, RIP)] }, // p.6
  'frostland-hags-haunting-horror': { kind: 'flag', flag: 'all-units-cause-terror', duration: NMP }, // p.6
  'frostland-hags-fortune-told': { kind: 'multi', effects: [{ kind: 'grant-rule', rule: 'Magical Ward (6+)', duration: NMP }, { kind: 'augment', stat: 'reroll', what: 'toHit', which: 'failed', delta: 0, duration: NMP }] }, // p.6 (caster's unit)
  'frostland-hags-curse-of-the-ancient-witch': { kind: 'hex', stat: 'reroll', what: 'armourSave', which: 'successful', delta: 0, duration: NMP, partial: true, unparsed: 'The leap to further enemy units within 6" on a D6 of 3+ is not done.' }, // p.6
  'frostland-hags-hags-curse': { kind: 'multi', partial: true, unparsed: 'A further -1 at the end of each Magic phase is not applied.', effects: ['WS', 'BS', 'S', 'T', 'I', 'A', 'Ld'].map(s => ({ kind: 'hex', stat: s, delta: -1, duration: RIP })) }, // p.6
  'frostland-hags-curse-of-sickness': { kind: 'test', stat: 'T', perModel: true, target: 'unit', onFail: { kind: 'wound', ignoresArmour: true } } // p.6
}
// Attributes: Ice p.4 (Natural Armour (6+)), Tempest p.5 (enemies within 12" -1 M), Hags p.6 (hexed enemy re-rolls 6s to hit)
export const KS_ATTRIBUTES = {
  'frostland-ice': { kind: 'on-cast-self-rule', rule: 'Natural Armour (6+)' },
  'frostland-tempest': { kind: 'on-cast-foe-hex', within: 12, effect: { kind: 'hex', stat: 'M', delta: -1, duration: NMP } },
  'frostland-hags': { kind: 'on-cast-foe-hex', onlyHex: true, effect: { kind: 'hex', stat: 'reroll', rerolls: { toHit: [6] }, delta: 0, duration: NMP } }
}
