// Which mounts a character may ride in the game so far, and finding a mount's data.
//
// tow: characters__mounted-characters.md: a character may ride a steed (cavalry), a ridden monster
//   or a chariot. In the game: cavalry mounts (numeric Movement, or a rolled one with Random
//   Movement: the Giant Cave Squig), and ridden monsters (behemoths and monstrous creatures:
//   characters__characters-and-ridden-monsters.md, split-profile-ridden-monster.md), and chariots
//   (CHARIOT_MOUNTS below).

import { MOUNTS, MOUNTS_BY_ARMY, ARMIES } from '../data/wap/adapter.js'

// the army lists name some mounts more briefly than their own pages
// (a Bretonnian Damsel's or Sergeant's 'Warhorse' is the Bretonnian warhorse: unit__warhorse-realms-of-men.md)
const ALIASES = { griffon: 'imperial griffon', warhorse: 'bretonnian warhorse', 'altar of myrmidia': 'war altar of myrmidia', 'war altar of ulric': 'war altar of sigmar', 'the war altar of ulric': 'war altar of sigmar' }
// Army-scoped: the army's own book first (its 'Warhorse' is not another army's), then any book's (callers that do not know the army).
export const mountFor = (name, armyId) => {
  const k = (name || '').replace(/\s*\{[^}]*\}/, '').toLowerCase().trim()
  const own = armyId && MOUNTS_BY_ARMY[armyId]
  const pick = t => t && (t[k] || t[ALIASES[k]] || t[k.replace(/^the /, '')])
  return pick(own) || pick(MOUNTS) || null
}
const tt = m => (m?.troopType || []).join(' ')
const numericM = m => /^\d+$/.test(String(m?.profile?.[0]?.M))
const rolledM = m => /^(\d*D6|\*)$/i.test(String(m?.profile?.[0]?.M)) && (m.specialRules || []).some(r => /^Random Movement/.test(r.name || r))
// The WAP army books give a steed the troop type War Beast, Cavalry or Monstrous Beast (it carries its rider
// along the ground) or Monster / Monstrous Creature (a ridden monster).
export const isCavalryMount = m => !!m && /Cavalry|War Beast|Monstrous Beast/.test(tt(m)) && (numericM(m) || rolledM(m))
export const isRiddenMonster = m => !!m && /Behemoth|Monstrous Creature|Monster/.test(tt(m)) && numericM(m) && m.profile.length === 1
// tow: characters__split-profile-chariot-mount.md: a character may ride a chariot of its army list;
// it is fielded from that chariot's own unit entry (units.js chariotMountUp). The War Altar of
// Sigmar and the War Wagon have rules of their own not yet in the game.
// unit__arachnarok-spider.md: "because it has the Howdah special rule (and its own crew, which the character
// joins), an Arachnarok Spider is considered to be a chariot mount, rather than a ridden monster"
// (the Old World's name -> entry id table is empty: the WAP chariot mounts are found by troop type, below)
export const CHARIOT_MOUNTS = {}
// (WAP Rulebook p.54-55: a Shrine is a chariot-like troop type — Skaven Plague Furnace / Screaming Bell, Estalian War Altar of Myrmidia, Dogs of War Paycart — fielded the same way.)
// (WAP: any mount whose book troop type is Chariot — the War Altar of Sigmar — is a chariot mount, found by its slug)
// WAP Rulebook p.55 (Shrines) / p.67-68 (War Machines): a shrine or a war machine the character rides (Paycart, Altar of Hashut,
// Anvil of Doom, Great Mawpot) is fielded from the mount's own page, the character joining its crew (units.js chariotMountUp).
// House rule (docs/rules/house-rules.md): a ridden Monstrous Creature with its own Crew row (the Royal Elephant) is fielded the same way.
// (WAP Rulebook p.53, p.62: a monster with crew or riders of its own — Stegadon's Skink Crew, Ramhorn's Bestigor Crew, Thundertusk's
// Beast Rider, a Troglodon's Oracle — more than one profile row — is fielded as the monster with the character joining them)
const isCrewedMonster = m => /Monstrous Creature|Monster/.test(tt(m)) && (m.profile || []).length > 1
export const chariotMountEntry = (name, armyId) => {
  const k = (name || '').replace(/\s*\{[^}]*\}/, '').toLowerCase().trim()
  if (CHARIOT_MOUNTS[k]) return CHARIOT_MOUNTS[k]
  const m = mountFor(k, armyId)
  if (!m || !(/Chariot|Shrine|War Machine/.test(tt(m)) || isCrewedMonster(m))) return null
  // a mount that is a unit of the army's own book is fielded from that list entry (WAP Rulebook p.54-55, p.62)
  const entry = armyId && ARMIES[armyId]?.units.find(e => !/character/i.test(e.unitCategory?.[0] || '') && e.name.toLowerCase() === m.name.toLowerCase())
  return entry ? entry.id : m.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
}
// (special-rules__borne-aloft.md: a Dwarf lord's Shieldbearers — a split profile, otherwise heavy infantry)
export const isShieldbearers = m => !!m && /^shieldbearers$/i.test(m.name || '')
// WAP Dwarfs p.17 (Shieldbearers) and the like: bearers carry the character. Infantry or Monstrous Infantry with no Toughness or
// Wounds of their own (Thronebearers, Palanquins, War-litter, Palanquin of Nurgle, Temple Guard palanquin; WAP Kingdoms of Ind p.13,
// Chaos Dwarfs p.14, Skaven p.20, Daemons p.29), Araby's Flying Carpet (p.10: Infantry, Fly (10)), and the Halflings' Ogre Bodyguard (p.13).
export const isBearers = m => !!m && /Infantry/.test(tt(m)) && m.profile.length === 1 && (m.profile[0].T === '-' || /bodyguard/i.test(m.name || ''))
export const isPlayableMount = m => isCavalryMount(m) || isRiddenMonster(m) || isShieldbearers(m) || isBearers(m)
// (special-rules__oathstone.md: an Oathstone is a stone to stand on, not a mount — units.js)
export const isPlayableMountName = (name, armyId) => /on foot|^oathstone$|^flying mortar/i.test(name || '') || !!chariotMountEntry(name, armyId) || isPlayableMount(mountFor(name, armyId))
