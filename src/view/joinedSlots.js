// WHERE A JOINED CHARACTER STANDS IN ITS UNIT, for drawing: when a character joins a
// unit, the unit is reorganised so he is in the front rank and the model he displaced goes to the back.
//
// WAP Rulebook p.99-100; where each one stands is decided in rules/joining.js.
//
// Which place each character takes is the engine's (rules/joining.js joinedPlaces), and combat counts it (rules/combat.js
// attackGroupsInner: the rank and file in the fighting rank are fewer by the characters' places). This file only lays the
// models out to draw them, the way rules/units.js modelSlots lays out a unit. Inches throughout.

import { modelSlots, alive, filesOf, width, gapOf } from '../rules/units.js'
import { joinedPlaces } from '../rules/joining.js'
import { add, mul, dirOf, rightOf } from '../rules/geometry.js'

// [{ model, unit, rank, at }]: every live model of `host` and of the characters with it. `host` may be a
// drawn copy (a gliding unit: pos and facing changed, `joined` kept).
export function slotsWithJoined (host) {
  const base = modelSlots(host).map(s => ({ ...s, unit: host }))
  // where each character stands is the engine's (rules/joining.js joinedPlaces): combat counts the same places
  const places = joinedPlaces(host)
  if (!places.front.length && !places.rear.length) return withFlank(host, base, places.flank)
  // the front rank as the engine has it (characters in their places), then everyone behind, then those displaced
  const behind = base.filter(s => s.rank > 0)
  // (a wide character is drawn once, across its places; its other places are held empty)
  const row = places.row.map(e => e.c ? (e.extra ? { skip: true } : { model: alive(e.c)[0], unit: e.c, wide: e.wide || 1, deep: e.deep || 1 }) : { model: e.model, unit: host })
  const displaced = places.front.filter(h => h.model).map(h => ({ model: h.model, unit: host }))
  const ordered = [...row, ...behind.map(s => ({ model: s.model, unit: host })), ...displaced, ...places.rear.map(c => ({ model: alive(c)[0], unit: c }))]

  // lay them out exactly as modelSlots lays out a unit: full ranks, the last one centred
  const files = filesOf(host)
  const f = dirOf(host.facing); const r = rightOf(host.facing)
  const g = gapOf(host)
  const W = width(host)
  const out = []
  const put = (e, rank, column) => {
    const across = column * (host.base.w + g) + host.base.w / 2 - W / 2 + ((e.wide || 1) - 1) * (host.base.w + g) / 2
    const back = rank * (host.base.d + g) + host.base.d / 2 + ((e.deep || 1) - 1) * (host.base.d + g) / 2
    out.push({ model: e.model, unit: e.unit, rank, file: column, at: add(add(host.pos, mul(r, across)), mul(f, -back)) })
  }
  if (row.some(e => e.skip || e.wide > 1 || e.deep > 1)) {
    // a wide or deep character: the front rank as it is, then the others on the full grid of files behind, leaving
    // empty the places its base covers
    const start = (files - Math.min(files, row.length)) / 2
    const covered = new Set()
    row.forEach((e, col) => {
      if (e.skip) return
      put(e, 0, start + col)
      for (let k = 1; k < (e.deep || 1); k++) for (let j = 0; j < (e.wide || 1); j++) covered.add(`${k},${Math.floor(start) + col + j}`)
    })
    let at = files
    for (const e of ordered.slice(row.length)) {
      while (covered.has(`${Math.floor(at / files)},${at % files}`)) at++
      put(e, Math.floor(at / files), at % files)
      at++
    }
  } else {
    for (let k = 0; k < ordered.length; k++) {
      const rank = Math.floor(k / files)
      const n = Math.min(files, ordered.length - rank * files)
      put(ordered[k], rank, (files - n) / 2 + k - rank * files)
    }
  }
  return withFlank(host, out, places.flank)
}

// characters whose base does not fit: on the right flank, against the front rank, then the left
function withFlank (host, slots, chars) {
  if (!chars.length) return slots
  const f = dirOf(host.facing); const r = rightOf(host.facing)
  const W = width(host)
  let right = W / 2; let left = -W / 2
  const out = [...slots]
  chars.forEach((c, k) => {
    const m = alive(c)[0]
    if (!m) return
    let across
    if (k % 2 === 0) { across = right + c.base.w / 2; right += c.base.w } else { across = left - c.base.w / 2; left -= c.base.w }
    out.push({ model: m, unit: c, rank: 0, flank: true, at: add(add(host.pos, mul(r, across)), mul(f, -c.base.d / 2)) })
  })
  return out
}
