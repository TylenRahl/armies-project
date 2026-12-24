// Daemons of Chaos: the four god lores (WAP Daemons of Chaos p.5-8), same spell text as Beastmen: chaosLoreEffects.js.
// Still manual: Titillating Delusions, Song of Seduction, Cloying Quagmire. Attributes p.5-8: a D6 per unsaved Wound, 5+ regrows a friendly unit of that god.
import { chaosLoreEffects } from './chaosLoreEffects.js'
export const DC_SPELL_EFFECTS = chaosLoreEffects('daemons-of-chaos-')
const regrow = tag => ({ kind: 'on-resolve-regrow', on: 5, tag })
export const DC_ATTRIBUTES = {
  'daemons-of-chaos-chaos': regrow(null),
  'daemons-of-chaos-nurgle': regrow('Nurgle'),
  'daemons-of-chaos-slaanesh': regrow('Slaanesh'),
  'daemons-of-chaos-tzeentch': regrow('Tzeentch')
}
