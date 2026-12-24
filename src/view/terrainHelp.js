// WHAT A PIECE OF TERRAIN DOES, for the help that appears when the mouse rests over it on the battle screen
// (ui/battle.js). Naming the terrain alone would leave the real question unanswered: what it does to a move, a shot or
// a fight. So each line is the rule, in the WAP Rulebook's own terms (the terrain chapter, Main Rulebook p.73-78 as the
// WAP book cites it), built from the piece's kind (rules/terrain.js kindOf) so a named feature's change shows too.
//
// It explains; it decides nothing. The rules themselves are in rules/terrain.js and the movement and shooting code.

import { kindOf, TERRAIN_KINDS } from '../rules/terrain.js'
import { FEATURES } from '../rules/terrainFeatures.js'
import { pointInPoly } from '../rules/geometry.js'

const MOUNTED = 'Cavalry, monstrous cavalry, chariots and shrines treat it as dangerous terrain (a D6 per model when moving at speed: on a 1, a wound with no armour save).'

// The lines for a feature on the table: { title, lines }.
export function describeTerrain (f) {
  const k = kindOf(f)
  const feature = f.feature && FEATURES[f.feature]
  const title = feature ? `${feature.name} (${TERRAIN_KINDS[f.kind]?.name || k.name})` : (k.name || f.kind)
  const lines = []
  if (k.impassable) {
    lines.push('Impassable: no unit may deploy in, enter or cross it; go round. A fleeing unit may flee through it, taking Dangerous Terrain tests.')
    if (f.kind === 'building') lines.push('(Buildings cannot be garrisoned in this game yet.)')
  }
  if (k.cls === 'forest') {
    lines.push('Line of Sight 5: nothing is seen through more than 5" of forest.')
    lines.push('Soft cover (-1 to hit) for a unit mostly inside it, and for a target shot at through it.')
    lines.push('A unit fighting with most of its models inside gets no rank bonus.')
    lines.push(MOUNTED)
    lines.push('A flyer that starts or ends a flying move in it takes a Dangerous Terrain test.')
  }
  if (k.cls === 'hill') {
    lines.push('Open ground: it does not slow units or cause Dangerous Terrain tests.')
    lines.push('Line of Sight 2 per level: models on it add that to their own, so they see over units below.')
    lines.push('A unit that charges with most of its models uphill of the enemy gets +1 combat result.')
  }
  if (k.cls === 'obstacle') {
    lines.push(`${k.cover === 'hard' ? 'Hard cover (-2 to hit)' : 'Soft cover (-1 to hit)'} for a unit mostly behind it and touching it. Line of Sight 0.`)
    lines.push('It does not otherwise slow a unit crossing it.')
    lines.push('Charging a unit touching its far side: the obstacle is defended, a penalty to hit on the charge, and the chargers lose all charging bonuses (no +1 combat result, lances or Impact Hits).')
    lines.push('Cavalry, monstrous cavalry, chariots and shrines crossing it at speed, or charging over it, take a Dangerous Terrain test.')
  }
  if (k.cls === 'marsh') {
    lines.push('Open for line of sight.')
    lines.push('-1 Movement for a unit even partly in it.')
    lines.push('Dangerous terrain for every unit but skirmishers; cavalry, monstrous cavalry, chariots and shrines fail it on a 1 or 2.')
  }
  if (k.cls === 'river') {
    lines.push('Open for line of sight.')
    lines.push('No marching through it, and a unit even partly in it gets no rank bonus.')
    lines.push(MOUNTED)
  }
  if (f.kind === 'vortexGround') lines.push('Difficult ground while the spell lasts.')
  // what a named feature changes on top (rules/terrainFeatures.js)
  if (feature?.terrain?.dangerous === 'all') lines.push('Dangerous terrain for every model that charges, marches, flees, pursues or overruns in it.')
  if (feature?.terrain?.difficult) lines.push('-1 Movement for a unit moving in it.')
  if (feature?.near) lines.push(`Units within ${feature.near.range}" gain ${feature.near.rules.join(' and ')}.`)
  if (feature) lines.push(`Its own rule: WAP Rulebook p.${feature.p}.`)
  if (!lines.length) lines.push('Open ground.')
  return { title, lines }
}

// The feature under table point `p` (inches), or null: the last drawn, so the one on top.
export function terrainAt (game, p) {
  const all = game.terrain || []
  for (let i = all.length - 1; i >= 0; i--) if (all[i].poly && pointInPoly(p, all[i].poly)) return all[i]
  return null
}
