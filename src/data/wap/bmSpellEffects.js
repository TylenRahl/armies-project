// Beastmen: Lore of the Wild (WAP Beastmen p.4) plus the four Chaos god lores (p.5-8, shared with Daemons: chaosLoreEffects.js).
// Still manual: Traitor-Kin (mount/handler targeting), Titillating Delusions (marker), Song of Seduction (control), Cloying Quagmire (armour
// save of each failing model), Savage Dominion and (as with all summons) models that must be placed.
import { chaosLoreEffects } from './chaosLoreEffects.js'
const NMP = 'next-magic-phase'
export const BM_SPELL_EFFECTS = {
  ...chaosLoreEffects('beastmen-'),
  'beastmen-wild-bestial-surge': { kind: 'advance', within: 6, dice: 'D6+1', anyFriendly: true }, // p.4: random movement (D6+1) straight forward
  'beastmen-wild-primal-dominance': { kind: 'multi', effects: [{ kind: 'hex', stat: 'A', delta: '-D3', duration: NMP }, { kind: 'flag', flag: 'no-impact-hits-or-stomp', duration: NMP }] }, // p.4
  'beastmen-wild-vicious-stranglethorns': { kind: 'hex', stat: 'M', delta: '-D3', duration: NMP }, // p.4
  'beastmen-wild-wild-rampage': { kind: 'flag', flag: 'extra-attack-on-hit', duration: NMP }, // p.4
  'beastmen-wild-devolve': { kind: 'ld-wounds', target: 'all-enemy-within-12' }, // p.4
  'beastmen-wild-mantle-of-ghorok': { kind: 'boost-roll', stats: ['S', 'A'], roll: 'D6', sixHit: { S: 5 }, duration: NMP }, // p.4
  'beastmen-wild-bray-scream': { kind: 'hits', count: 1, S: 4, target: 'breath-weapon', partial: true, unparsed: 'Number of hits and template follow the Breath Weapon rules; place by hand.' }, // p.4
}
// Lore attributes: p.4 Wild, p.5 Chaos, p.6 Nurgle, p.7 Slaanesh, p.8 Tzeentch
export const BM_ATTRIBUTES = {
  'beastmen-wild': { kind: 'on-cast-flag', flag: 'primal-fury-ld' },
  'beastmen-chaos': { kind: 'on-cast-stats', stats: ['WS', 'T', 'Ld'], delta: 1 },
  'beastmen-nurgle': { kind: 'on-cast-roll-wound', on: 6 },
  'beastmen-slaanesh': { kind: 'on-cast-hits-foe', count: 'D6', S: 3 },
  'beastmen-tzeentch': { kind: 'on-cast-power-on-six' }
}
