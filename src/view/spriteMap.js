import { combatWeaponChoices } from '../rules/weaponChoice.js'
import { UNIT_TABLE, MOUNT_TABLE, CHARIOT_TABLE, CHARACTER_MOUNT_TABLE, RIDER_FALLBACK, CHARACTER_FALLBACK, COMMAND_FALLBACK } from './spriteTables.js'
// Which picture each model wears. The pictures are drawn by tools/art/tow_sprites.py into
// public/images/ (still pictures, no animation), listed in its
// manifest.json. Anything without a picture is drawn as a plain base with a letter.
// WHICH family a unit gets is decided by the per-army tables in spriteTables.js (keyed by the
// Warhammer Armies Project army slug and unit id); this file only walks them and picks the file.

const ROLE_SUFFIX = { champion: '-champion', standard: '-standard', musician: '-musician', rank: '' }

// The picture family of a unit and whether it is only a borrowed stand-in: { family, borrowed } or null.
export function pictureOf (unit) {
  const army = unit.army
  const e = unit.entryId
  const isChar = (unit.troopType || []).includes('Character')
  // a character with its own picture on the mount it bought (CHARACTER_MOUNT_TABLE); a Dwarf's Oathstone is only a mountChoice
  if (isChar && (unit.mount || unit.chariotMount || unit.mountChoice)) {
    const m = [unit.mountChoice, unit.mount?.name, unit.chariotMount].filter(Boolean).join(' | ').toLowerCase()
    const hit = CHARACTER_MOUNT_TABLE.find(([only, re, mre]) => only === army && re.test(e) && mre.test(m))
    if (hit) return { family: hit[3], borrowed: false }
  }
  // a character in a chariot (or on a war altar) rides that chariot's own picture
  if (unit.chariotMount) {
    const hit = CHARIOT_TABLE.find(([re, , , only]) => re.test(unit.chariotMount.toLowerCase()) && (!only || only === army))
    if (hit) return { family: hit[1], borrowed: hit[2] === 'b' }
  }
  // a mounted character wears its mount's picture, else its army's mounted fighter
  if (unit.mount && isChar) {
    const name = unit.mount.name.toLowerCase()
    if (e === 'the-green-knight') return { family: 'brt-green-knight', borrowed: false }
    if (e === 'sanada-naomasa') return { family: 'nip-sanada-mounted', borrowed: false }
    if (e === 'layla-bint-suraya') return { family: 'ara-layla-bint-suraya', borrowed: false }
    if (e === 'borgio-the-besieger') return { family: 'dow-borgio-the-besieger', borrowed: false }
    if (e === 'lucrezzia-belladonna') return { family: 'dow-lucrezzia-belladonna', borrowed: false }
    if (e === 'lietpold-the-black') return { family: 'dow-lietpold-the-black', borrowed: false }
    if (e === 'juan-federico') return { family: 'est-juan-federico', borrowed: false }
    if (e === 'mhogli') return { family: 'ind-mhogli', borrowed: false }
    if (e === 'nurglitch') return { family: 'skv-nurglitch', borrowed: false }
    if (e === 'uzhul-the-skulltaker' && /khul|juggernaut/.test(name)) return { family: 'rda-dc-uzhul-the-skulltaker-juggernaut', borrowed: false }
    const hit = MOUNT_TABLE.find(([re, , , only]) => re.test(name) && (!only || only === army))
    if (hit) {
      const two = /griffon/.test(hit[1]) && army === 'empire' && /two heads/i.test((unit.options || []).join(', '))
      return { family: two ? 'emp-griffon-rider-two-heads' : hit[1], borrowed: hit[2] === 'b' }
    }
    const rider = RIDER_FALLBACK[army]
    if (rider) return { family: rider[0], borrowed: rider[1] === 'b' }
  }
  const row = (UNIT_TABLE[army] || []).find(([re]) => re.test(e))
  if (row) return { family: row[1], borrowed: row[2] === 'b' }
  // a named character nobody drew: its army's general, always a stand-in
  if (isChar && CHARACTER_FALLBACK[army]) return { family: CHARACTER_FALLBACK[army], borrowed: true }
  return null
}

function family (unit) {
  const p = pictureOf(unit)
  if (!p) return null
  // (Bretonnian paladins carrying the Battle Standard)
  if (p.family === 'brt-lord' && unit.isBSB) return 'brt-lord-bsb'
  return p.family
}

// (2026-10-14: the token armies' own machines, with crews of their own army)
const CREW2 = { 'emp-rocket-battery': 'emp-artillery-crew', 'ren-mortar': 'emp-artillery-crew', 'ren-bombard': 'emp-artillery-crew', 'he-bolt-thrower': 'he-crew', 'gc-grand-cannon': 'gc-levy', 'gc-fire-rain': 'gc-levy', 'cd-bolt-thrower': 'cd-hobgoblin', 'hob-bolt-throwa': 'hob-crew', 'hob-rokkit-launcha': 'hob-crew', 'hob-giant-scorpions': 'hob-packmaster', 'cat-stormhurler-crossbow': 'cat-crew', 'cat-dragon-cannon': 'cat-crew', 'cd-deathshrieker': 'cd-hobgoblin', 'cd-dreadquake-mortar': 'cd-hobgoblin', 'cd-magma-cannon': 'cd-hobgoblin', 'de-reaper': 'de-warrior', 'sk-plagueclaw': 'sk-slave', 'sk-warp-lightning-cannon': 'sk-slave', 'skv-ratling-warpblaster': 'sk-clanrat', 'tk-catapult': 'tk-skeleton', 'tmb-bone-thrower': 'tk-skeleton' }
export const CREW = { ...CREW2, 'dow-ballista': 'dow-crew', 'dow-scorpion': 'dow-crew', 'dow-serpentine': 'dow-crew', 'dow-onager': 'dow-crew', 'dow-ribault': 'dow-crew', 'est-falconet': 'est-crew', 'est-culverin': 'est-crew', 'est-lombard': 'est-crew', 'ksl-cannon': 'ksl-crew', 'ksl-urugan-cannon': 'ksl-crew', 'alb-stone-thrower': 'alb-crew', 'ama-bolt-thrower': 'ama-crew', 'brt-trebuchet': 'brt-peasant-crew', 'bre-bombard': 'brt-peasant-crew', 'emp-helblaster': 'emp-artillery-crew', 'emp-great-cannon': 'emp-artillery-crew', 'emp-mortar': 'emp-artillery-crew', 'og-rock-lobber': 'og-goblin-crew', 'og-bolt-throwa': 'og-goblin-crew', 'ren-organ-gun': 'emp-artillery-crew', 'dw-flame-cannon': 'dw-crew', 'dw-goblin-hewer': 'dw-slayer', 'dw-anvil': 'dw-hammerer', 'og-doom-diver': 'og-goblin-crew', 'hal-hot-pot': 'hal-crew', 'hal-fireworks-cart': 'hal-crew', 'nip-cannon': 'nip-crew', 'nip-mangonel': 'nip-crew', 'nip-flaming-arrow': 'nip-crew', 'nip-taiko-drum': 'nip-drummer', 'ind-great-cannon': 'ind-crew', 'ind-war-rocket': 'ind-crew', 'rda-alb-stone-thrower': 'alb-crew', 'rda-cd-bolt-thrower': 'cd-hobgoblin', 'rda-cd-magma-cannon': 'cd-hobgoblin', 'rdb-brt-trebuchet': 'brt-peasant-crew', 'rdb-hob-giant-scorpions': 'hob-packmaster', 'rdb-sk-plagueclaw': 'sk-slave', 'rdb-sk-warp-lightning-cannon': 'sk-slave' }

// The manifest key for one model of a unit, falling back from the role's own picture to the
// rank and file's, and from a missing standard/musician to the unit's plain picture.
export function spriteKey (unit, model, manifest, turn = null) {
  const fam = family(unit)
  if (!fam || !manifest) return null
  // (the Battle Pilgrims' Grail Reliquae and a Grail Monk have pictures of their own)
  if (model.role === 'reliquae' && manifest['tow-brt-reliquae']) return 'tow-brt-reliquae'
  if (model.role === 'monk' && manifest['tow-brt-grail-monk']) return 'tow-brt-grail-monk'
  // a Squig Herder among the Cave Squigs (units.js: the model's own profile row)
  if (/squig herder/i.test(model.name || '') && manifest['tow-og-squig-herder']) return 'tow-og-squig-herder'
  const tries = [`tow-${fam}${ROLE_SUFFIX[model.role] || ''}`, `tow-${fam}`]
  // missile troops have no standard or musician picture; borrow the halberdiers'. Never for a rider: a base longer
  // than it is wide is a horse or other mount, and a footman's picture there stands the musician on foot.
  const own = manifest[`tow-${fam}`]?.baseMm
  const mounted = !!own && own[1] > own[0]
  if (!mounted && (model.role === 'standard' || model.role === 'musician')) tries.splice(1, 0, `tow-${COMMAND_FALLBACK[unit.army] || 'emp-halberdier'}${ROLE_SUFFIX[model.role]}`)
  for (const k of tries) {
    const plain = k.replace(/^tow-/, '')
    if (manifest[k]) return mixed(k, unit, model, manifest, turn)
    if (manifest[plain]) return plain
  }
  return null
}

// THE MIX (first used for the dwarfs' helmets: a mix of all of them in one unit). A rank-and-file picture
// may come with extra looks, manifest keys '<key>-v1', '<key>-v2' ... (tools/art/tow_redraw.py VARIANTS).
// Each model keeps the same look all game: it is picked by the model's place in its unit's list, which
// casualties do not reorder. Command models and characters always use their own picture.
function mixed (key, unit, model, manifest, turn = null) {
  if (model.role && model.role !== 'rank') return key
  // THE KIT (hand weapon, hand weapon and shield, great weapon): a
  // rank-and-file picture may come as '<key>-hand', '-shield', '-great', '-paired'; the one matching
  // what the unit was bought with is used, and its own mix after it.
  // Savage Orcs are an Orc Mob bought with Warpaint:
  // '<key>-savage', and its own kits after it ('<key>-savage-shield'...)
  if (/warpaint/i.test((unit.options || []).join(', ')) && manifest[`${key}-savage`]) key = `${key}-savage`
  // a picture for the unit's own named weapon ('tow-sk-team-ratling-gun' for a Ratling Gun team)
  for (const w of String(unit.equipment || '').split(',')) {
    const slug = w.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    if (slug && manifest[`${key}-${slug}`]) { key = `${key}-${slug}`; break }
  }
  const kit = kitsOf(unit, model, turn).find(k => manifest[`${key}-${k}`])
  if (kit) key = `${key}-${kit}`
  let n = 0
  while (manifest[`${key}-v${n + 1}`]) n++
  if (!n) return key
  const i = Math.max(0, (unit.models || []).indexOf(model)) % (n + 1)
  return i === 0 ? key : `${key}-v${i}`
}

export function crewKey (unit, manifest) {
  const fam = family(unit)
  // (a Dwarf war machine borrowing another army's picture keeps Dwarf crew)
  const c = fam && (unit.army === 'dwarfs' && !/^dw-goblin-hewer|^dw-anvil/.test(fam) ? 'dw-crew' : CREW[fam])
  if (!c || !manifest) return null
  return manifest[`tow-${c}`] ? `tow-${c}` : (manifest[c] ? c : null)
}

// THE KITS, by weapon and shield: hand weapon, spear, halberd, two-handed weapon and ranged weapon, each
// also with a shield (slung on the back with a two-handed weapon). The pictures are
// '<key>-<weapon>' and '<key>-<weapon>-shield' (the shield held with a hand weapon or spear, slung on the
// back otherwise; drawn by tools/art/tow_redraw_<army>.py), the hand weapon + shield staying plain '-shield'.
// Candidates best first, ending with the older four-kit answer (kitOf) so armies drawn before keep theirs.
// A missile weapon only names the kit when the unit has no special combat weapon (javelins, throwing axes
// and bows drawn ready to loose).
// A weapon bought for SOME models (a per-model count: Trolls' great weapons, a Motley Crew's mix) is on the
// model as model.kit (units.js); shields bought that way go to the first unit.shieldCount models.
// WHICH PICTURE WORD a weapon name or id stands for: 'great', 'halberd', 'flail', 'spear', 'paired', 'ranged', else 'hand'.
function weaponWord (gear) {
  if (/great (weapon|axe|hammer)|two-handed/.test(gear)) return 'great'
  if (/halberd|polearm/.test(gear)) return 'halberd'
  if (/flail/.test(gear)) return 'flail'
  if (/spear|lance|pike/.test(gear)) return 'spear'   // (a lance is the cavalry's spear picture)
  if (/additional hand weapon/.test(gear)) return 'paired'
  if (/bow|crossbow|handgun|javelin|throwing|sling|pistol|blunderbuss|repeater/.test(gear)) return 'ranged'
  return 'hand'
}

// THE CHOSEN WEAPON (rulebook p.213, More Than One Combat Weapon, Step 1.1): the weapon id the engine recorded for
// this model in unit.status.weaponChoice, or null when there is none or it is from an earlier turn. `turn` is the
// engine's key for now, `${game.round}:${game.active}` (rules/weaponChoice.js turnKey); with no `turn` nothing is current.
// A model bought with its own kit (Motley Crew) uses the choice recorded for that kit, else the unit's.
export function chosenWeaponId (unit, model = null, turn = null) {
  const wc = unit.status?.weaponChoice
  if (!wc || turn == null || wc.turn !== turn) return null
  return (model?.kit && wc.kits?.[model.kit]) || wc.unit || null
}

// Does the chosen weapon let the model keep its shield? Asked of the engine (p.176, p.221), never decided here.
function keepsShieldWith (unit, model, id) {
  try {
    const charged = !!unit.status?.charged && !unit.status?.hesitated
    const o = combatWeaponChoices(unit, { charged, kit: model?.kit && unit.motley ? model.kit : null }).find(c => c.id === id)
    return o ? o.keepsShield : true
  } catch { return true }
}

export function kitsOf (unit, model = null, turn = null) {
  const chosen = chosenWeaponId(unit, model, turn)
  const bought = [unit.equipment, ...(unit.options || []), model?.kit].filter(Boolean).join(', ').toLowerCase()
  const gear = chosen ? chosen.toLowerCase() : bought
  const counted = unit.shieldCount && model && (unit.models || []).indexOf(model) < unit.shieldCount
  let shield = counted || /shield/.test([bought, unit.armour].filter(Boolean).join(', ').toLowerCase())
  if (chosen && shield && !keepsShieldWith(unit, model, chosen)) shield = false
  const w = weaponWord(gear)
  const out = w === 'hand' ? (shield ? ['shield'] : ['hand']) : (shield ? [`${w}-shield`, w] : [w])
  if (chosen) return out   // (the older four-kit answer describes what the unit was bought with, not what it fights with)
  const old = kitOf(unit)
  return out.includes(old) ? out : [...out, old]
}

// What a unit fights with, from what it was bought with (its equipment line and the options taken):
// 'great' a great weapon of any kind, 'paired' an additional hand weapon, 'shield' a hand weapon and a
// shield, otherwise 'hand'. Drawing only; the rules read the same words elsewhere.
export function kitOf (unit) {
  const words = [unit.equipment, unit.armour, ...(unit.options || [])].filter(Boolean).join(', ').toLowerCase()
  if (/great (weapon|axe|hammer)/.test(words)) return 'great'
  if (/additional hand weapon/.test(words)) return 'paired'
  if (/shield/.test(words)) return 'shield'
  return 'hand'
}
