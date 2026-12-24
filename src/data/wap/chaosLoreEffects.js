// Structured effects for the four Lores of Chaos gods that Beastmen (WAP Beastmen p.5-8) and Daemons of Chaos (WAP Daemons of Chaos p.5-8) print with
// identical spell text. chaosLoreEffects(prefix) -> { spellId: effect } with prefix 'beastmen-' or 'daemons-of-chaos-'.
// Kinds: spellEffects.js, spellEffectsExtra.js, spellEffectsMore.js. Left manual (marker, control, summon or per-model armour-save rules):
// The Summoning-type conveyances' placement choices are handled by the point the player gives; Titillating Delusions, Song of Seduction,
// Cloying Quagmire, Traitor-Kin, Savage Dominion.
const NMP = 'next-magic-phase'
export function chaosLoreEffects (P) {
  const c = `${P}chaos-`; const n = `${P}nurgle-`; const s = `${P}slaanesh-`; const t = `${P}tzeentch-`
  return {
    // ---- Chaos (p.5) ----
    [c + 'the-summoning']: { kind: 'hits', count: '2D6', S: 3, target: 'unit', rules: ['Armour Piercing (1)'] },
    [c + 'veil-of-gloom']: { kind: 'grant-rule', rule: 'Magical Ward (5+) against missile attacks', duration: NMP },
    [c + 'vision-of-torment']: { kind: 'gate', onFail: { kind: 'flag', flag: 'cannot-move-or-shoot', duration: NMP } }, // lasts to the start of the caster's next turn; NMP is the nearest expiry
    [c + 'mask-of-darkness']: { kind: 'teleport', distance: 12 },
    [c + 'vortex-of-chaos']: { kind: 'vortex', template: 'large', firstMove: { artillery: 3 }, later: 'artillery-random', onTouch: { kind: 'hits', S: 4 } },
    // ---- Nurgle (p.6) ----
    [n + 'miasma-of-pestilence']: { kind: 'contact-hex', effect: { kind: 'multi', effects: [{ kind: 'hex', stat: 'WS', delta: -1, duration: NMP }, { kind: 'hex', stat: 'I', delta: -1, duration: NMP }] } },
    [n + 'magnificent-buboues']: { kind: 'wound', count: 1 },
    [n + 'curse-of-the-leper']: { kind: 'by-side', friend: { kind: 'augment', stat: 'T', delta: 1, duration: NMP }, foe: { kind: 'hex', stat: 'T', delta: -1, duration: NMP } },
    [n + 'plague-squall']: { kind: 'hits', count: 1, S: 1, target: 'template-large', ignoresArmour: true, scatter: 'artillery' }, // a Misfire's Wound on the caster is not applied
    [n + 'rancid-visitations']: { kind: 'hits-until-pass', count: 'D6', S: 5, stat: 'T' },
    [n + 'rotbomb']: { kind: 'hex', stat: 'armourSave', delta: -2, stacks: true, duration: 'game' },
    [n + 'grandfather-nurgles-circle-of-life']: { kind: 'drain-heal', count: 'D6', toWound: 4, within: 6 },
    [n + 'plague-wind']: { kind: 'vortex', template: 'small', firstMove: { artillery: 3 }, later: 'artillery-random', onTouch: { kind: 'test', stat: 'T', onFail: { kind: 'wound', ignoresArmour: true } } },
    // ---- Slaanesh (p.7) ----
    [s + 'hysterical-frenzy']: { kind: 'multi', effects: [{ kind: 'grant-rule', rule: 'Frenzy', duration: 'remains-in-play' }, { kind: 'end-magic-hits', count: 'D6', S: 3 }] },
    [s + 'pavane-of-slaanesh']: { kind: 'ld-wounds' },
    [s + 'acquiescence']: { kind: 'multi', effects: [{ kind: 'grant-rule', rule: 'Always Strikes Last', duration: NMP }, { kind: 'grant-rule', rule: 'Random Movement (D6)', duration: NMP }] },
    [s + 'slicing-shards']: { kind: 'hits-until-pass', count: 'D6', S: 4, stat: 'Ld', rules: ['Armour Piercing (1)'] },
    [s + 'phantasmagoria']: { kind: 'flag', flag: 'extra-ld-die-discard-lowest', duration: NMP },
    [s + 'cacophonic-choir']: { kind: 'hits-then', count: '3D6', toWound: 4, ifWounded: { kind: 'multi', effects: [{ kind: 'grant-rule', rule: 'Always Strikes Last', duration: NMP }, { kind: 'grant-rule', rule: 'Random Movement (D6)', duration: NMP }] } },
    [s + 'ecstatic-seizures']: { kind: 'test', stat: 'S', perModel: true, target: 'unit', onFail: { kind: 'wound', ignoresArmour: true } },
    // ---- Tzeentch (p.8) ----
    [t + 'baleful-transmogrification']: { kind: 'hits-plus', count: 'D3', S: 'D6', ignoresArmour: true, bonusOn: { on: [3], extra: 'D3' } },
    [t + 'boon-of-tzeentch']: { kind: 'power-dice', count: 'D3+1' },
    [t + 'pandemonium']: { kind: 'multi', effects: [{ kind: 'hex', stat: 'Ld', delta: -1, duration: NMP }, { kind: 'flag', flag: 'no-inspiring-presence-or-hold-your-ground', duration: NMP }] },
    [t + 'shield-of-fate']: { kind: 'augment', stat: 'reroll', rerolls: { armourSave: [1], wardSave: [1] }, delta: 0, duration: NMP },
    [t + 'fold-reality']: { kind: 'wound-or-heal' },
    [t + 'glean-magic']: { kind: 'glean', partial: true, unparsed: 'The caster learning the stolen spell is applied by hand.' },
    [t + 'daemonfire-vortex']: { kind: 'vortex', template: 'small', firstMove: { artillery: 3 }, later: 'artillery-random', onTouch: { kind: 'hits', S: 'D6+1', flaming: true } },
    [t + 'treason-of-tzeentch']: { kind: 'self-attacks', partial: true, unparsed: 'The caster picks the weapon used; the model\'s own Strength is used.' },
    [t + 'infernal-gateway']: { kind: 'hits-plus', count: '2D6', S: '2D6', flaming: true, bigS: { on: [11, 12], S: 10, count: '3D6' } }
  }
}
