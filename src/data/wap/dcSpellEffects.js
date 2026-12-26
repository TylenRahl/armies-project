// Chaos Daemons: the four god lores (WAP Chaos Daemons p.5-8), same spell text as Beastmen: chaosLoreEffects.js.
// Still manual: Titillating Delusions, Song of Seduction, Cloying Quagmire. Attributes p.5-8: a D6 per unsaved Wound, 5+ regrows a friendly unit of that god.
import { chaosLoreEffects } from './chaosLoreEffects.js'
export const DC_SPELL_EFFECTS = chaosLoreEffects('chaos-daemons-')
const regrow = tag => ({ kind: 'on-resolve-regrow', on: 5, tag })
export const DC_ATTRIBUTES = {
  'chaos-daemons-chaos': regrow(null),
  'chaos-daemons-plague': regrow('Plague'),
  'chaos-daemons-excess': regrow('Excess'),
  'chaos-daemons-change': regrow('Change')
}
