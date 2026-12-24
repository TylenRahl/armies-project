// The one place per-army spell effect files are listed (same idea as itemEffectsRegistry.js). To wire a new file: import
// it and add a line. lores.js applies every entry after the generic parser (loreParse.js): `spells` is keyed by spell id and
// replaces the parsed effect; `attributes` is keyed by lore id and replaces the lore attribute's effect.
import { OG_SPELL_EFFECTS, OG_ATTRIBUTES } from './ogSpellEffects.js'
import { SK_SPELL_EFFECTS, SK_ATTRIBUTES } from './skSpellEffects.js'
import { HE_SPELL_EFFECTS, HE_ATTRIBUTES } from './heSpellEffects.js'
import { BM_SPELL_EFFECTS, BM_ATTRIBUTES } from './bmSpellEffects.js'
import { DC_SPELL_EFFECTS, DC_ATTRIBUTES } from './dcSpellEffects.js'
import { KS_SPELL_EFFECTS, KS_ATTRIBUTES } from './ksSpellEffects.js'
import * as A2 from './armySpellEffects2.js'
import { SPECIAL_SPELLS } from './specialSpells.js'

export const SPELL_EFFECT_FILES = [
  { armyId: 'orcs-goblins', spells: OG_SPELL_EFFECTS, attributes: OG_ATTRIBUTES },
  { armyId: 'skaven', spells: SK_SPELL_EFFECTS, attributes: SK_ATTRIBUTES },
  { armyId: 'high-elves', spells: HE_SPELL_EFFECTS, attributes: HE_ATTRIBUTES },
  { armyId: 'beastmen', spells: BM_SPELL_EFFECTS, attributes: BM_ATTRIBUTES },
  { armyId: 'daemons-of-chaos', spells: DC_SPELL_EFFECTS, attributes: DC_ATTRIBUTES },
  { armyId: 'kislev', spells: KS_SPELL_EFFECTS, attributes: KS_ATTRIBUTES },
  { armyId: 'tomb-kings', spells: A2.TK_SPELLS }, { armyId: 'dogs-of-war', spells: A2.DW_SPELLS }, { armyId: 'lizardmen', spells: A2.LM_SPELLS },
  { armyId: 'grand-cathay', spells: A2.GC_SPELLS }, { armyId: 'wood-elves', spells: A2.WE_SPELLS }, { armyId: 'bretonnia', spells: A2.BT_SPELLS },
  { armyId: 'dark-elves', spells: A2.DE_SPELLS }, { armyId: 'high-elves', spells: A2.HE_SPELLS2 }, { armyId: 'chaos-dwarfs', spells: A2.CD_SPELLS },
  { armyId: 'ogre-kingdoms', spells: A2.OK_SPELLS }, { armyId: 'hobgoblins', spells: A2.HG_SPELLS }, { armyId: 'orcs-goblins', spells: A2.OG3_SPELLS },
  { armyId: 'every', spells: SPECIAL_SPELLS } // (the spells with their own mechanics, last: rules/armySpells.js)
]
