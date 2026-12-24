// The one place per-army item effect files are listed. To wire a new file: import it and add a line.
// items.js applies every entry; keys are item slugs within the army (or full 'fixed:...' ids).
import { OG_ITEM_EFFECTS } from './ogItemEffects.js'
import { SK_ITEM_EFFECTS } from './skItemEffects.js'
import { HE_ITEM_EFFECTS } from './heItemEffects.js'
import { DW_ITEM_EFFECTS } from './dwItemEffects.js'
import { EMP_ITEM_EFFECTS } from './empItemEffects.js'
import { DC_ITEM_EFFECTS } from './dcItemEffects.js'
import { BR_ITEM_EFFECTS } from './brItemEffects.js'
import { LZ_ITEM_EFFECTS } from './lzItemEffects.js'
import { DC_FIXED_EFFECTS } from './dcFixedEffects.js'
import { NIP_ITEM_EFFECTS } from './nipItemEffects.js'
import { WE_FIXED_EFFECTS } from './weFixedEffects.js'
import { HE_FIXED2_EFFECTS } from './heFixed2Effects.js'
import { DE_FIXED_EFFECTS } from './deFixedEffects.js'
import { BM_FIXED_EFFECTS, CD_FIXED_EFFECTS } from './bmCdFixedEffects.js'
import { DOW_FIXED_EFFECTS, GC_FIXED_EFFECTS } from './dowGcFixedEffects.js'
import { NO_FIXED_EFFECTS, AR_FIXED_EFFECTS } from './noArFixedEffects.js'
import { TK_FIXED_EFFECTS, ES_FIXED_EFFECTS } from './tkEsFixedEffects.js'
import { AL_FIXED_EFFECTS, KI_FIXED_EFFECTS, AM_FIXED_EFFECTS } from './alKiAmFixedEffects.js'
import { IND_FIXED_EFFECTS, HOB_FIXED_EFFECTS, HAL_FIXED_EFFECTS, OK_FIXED_EFFECTS } from './lastFixedEffects.js'

import { BOUND_ITEM_EFFECTS } from './boundItemEffects.js'
import { USED_ITEM_EFFECTS } from './usedItemEffects.js'

export const ITEM_EFFECT_FILES = [
  ...[BOUND_ITEM_EFFECTS, USED_ITEM_EFFECTS].flatMap(f => Object.entries(f).map(([armyId, effects]) => ({ armyId, effects }))),
  { armyId: 'orcs-goblins', effects: OG_ITEM_EFFECTS },
  { armyId: 'skaven', effects: SK_ITEM_EFFECTS },
  { armyId: 'high-elves', effects: HE_ITEM_EFFECTS },
  { armyId: 'dwarfs', effects: DW_ITEM_EFFECTS },
  { armyId: 'empire', effects: EMP_ITEM_EFFECTS },
  { armyId: 'daemons-of-chaos', effects: DC_ITEM_EFFECTS },
  { armyId: 'bretonnia', effects: BR_ITEM_EFFECTS },
  { armyId: 'lizardmen', effects: LZ_ITEM_EFFECTS },
  { armyId: 'daemons-of-chaos', effects: DC_FIXED_EFFECTS },
  { armyId: 'nippon', effects: NIP_ITEM_EFFECTS },
  { armyId: 'wood-elves', effects: WE_FIXED_EFFECTS },
  { armyId: 'high-elves', effects: HE_FIXED2_EFFECTS },
  { armyId: 'dark-elves', effects: DE_FIXED_EFFECTS },
  { armyId: 'beastmen', effects: BM_FIXED_EFFECTS },
  { armyId: 'chaos-dwarfs', effects: CD_FIXED_EFFECTS },
  { armyId: 'dogs-of-war', effects: DOW_FIXED_EFFECTS },
  { armyId: 'grand-cathay', effects: GC_FIXED_EFFECTS },
  { armyId: 'norsca', effects: NO_FIXED_EFFECTS },
  { armyId: 'araby', effects: AR_FIXED_EFFECTS },
  { armyId: 'tomb-kings', effects: TK_FIXED_EFFECTS },
  { armyId: 'estalia', effects: ES_FIXED_EFFECTS },
  { armyId: 'albion', effects: AL_FIXED_EFFECTS },
  { armyId: 'kislev', effects: KI_FIXED_EFFECTS },
  { armyId: 'amazons', effects: AM_FIXED_EFFECTS },
  { armyId: 'kingdoms-of-ind', effects: IND_FIXED_EFFECTS },
  { armyId: 'hobgoblins', effects: HOB_FIXED_EFFECTS },
  { armyId: 'halflings', effects: HAL_FIXED_EFFECTS },
  { armyId: 'ogre-kingdoms', effects: OK_FIXED_EFFECTS }
]
