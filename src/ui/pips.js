// THE ACTION PIPS ON THE EARLIER EDITION TABLE: the pip interface from the 40k game, brought over to this one.
//
// The 40k game's pips (src/ui/actionPips.js, shared, unchanged in behaviour) drawn over this
// table. Each pip is a button the side panel already has — same label, same handler — moved to
// the thing it acts on. This file decides nothing and checks nothing: phases.js built the
// buttons and the modes, and a pip only presses one.
//
//   Deployment, a character in hand: a gold Join pip over each unit it may be put with (battle.js deployMode).
//   Every other unit of yours with something left to do: a small quiet pip naming what (ready-pip).
//   Selected unit, your turn: Charge, Move, March, Reform, Fly, Join, Shoot over the unit.
//                             Greyed (and saying so on hover) when the side panel's is greyed.
//   Choosing a charge target: a Charge pip over every unit it may charge.
//   Choosing a shooting target: a Shoot pip, with what it needs to hit and the distance, over every target.
//   Shooting phase, a unit selected that shoots one way: those Shoot pips at once (phases.js quickShootPips).
//   Moving, once a left-click has held the ghost: Forward, Wheel, Back, Sideways, Done over it, and
//   a grey row of Turn left / right, About face, Redress, Undo, Cancel above (phases.js moveMode).
//   Reforming, facing held: Confirm, Narrower, Wider, Formation; Turn again and Cancel (reformMode).
//   Combat phase: a Fight pip over each combat still to fight.
// The side panel keeps every button: the pips are an addition, never the only way.
// Space hides and shows them, as in the 40k game.
import { createActionPips } from '../shared/actionPips.js'
import { corners, centre, width, depth } from '../rules/units.js'
import { extraOn } from '../shared/options.js'
import { combatsToFight } from '../rules/combat.js'
import { quickShootPips, actionsFor } from './phases.js'

// The side panel buttons that become pips over the unit: their label's start, and the pip's word.
const UNIT_PIPS = [
  [/^Charge…/, 'Charge'],
  [/^Move…/, 'Move'],
  [/^March…/, 'March'],
  [/^Reform…/, 'Reform'],
  [/^Fly…/, 'Fly'],
  [/^Fly, marching…/, 'Fly (march)'],
  [/^Join a unit…/, 'Join'],
  [/^Shoot…/, 'Shoot'],
  [/^Shoot: (.+)…/, m => `Shoot: ${m[1]}`],
  // the Compulsory Moves (TylenRahl, 2026-12-23: "compulsory move needs a pip"): a Random Movement unit rolls its distance, then bounds into
  // a foe, moves, or stays; a unit that has just rallied reforms free
  [/^Roll Random Movement/, 'Roll move'],
  [/^Bound into (.+?) \(/, m => `Bound into ${m[1]}`],
  [/^Stay where it is/, 'Stay'],
  [/^Free reform/, 'Free reform']
]

// where a pip stands: over the unit's middle, on its top edge as the table is seen
const over = u => ({ x: centre(u).x, y: Math.min(...corners(u).map(p => p.y)) })

export function createPips (ui, { host, canvas, toScreen, onShown = () => {} }) {
  const pips = createActionPips({
    host,
    canvas,
    onShown,
    toScreen: (x, y) => toScreen({ x, y }),
    screens: ['menu', 'lists', 'setup', 'help']
  })

  // (after destroy, the battle screen closed: nothing more is drawn)
  let destroyed = false
  function render () {
    if (destroyed || ui.dead) return
    const game = ui.game
    // nothing to press while the rules are busy (a charge being answered, a combat being fought)
    if (game.phase === 'over' || ui.busy || ui.fighting || ui.offline?.()) { pips.set([]); return }
    // deployment: only the Join pips of a character being placed (ui/battle.js deployMode)
    // (the Vanguard moves, after deployment: a Vanguard move and a Stay pip over each unit that may still make one, phases.js vanguardStage)
    if (game.phase === 'deploy') { pips.set((ui.mode ? (ui.mode.pips?.() || []) : (ui.vanguardPips || [])).map(p => ({ ...p, at: p.at ?? over(p.unit) }))); return }
    // a mode choosing a target offers its own pips (phases.js chargeMode, shootMode)
    if (ui.mode) {
      pips.set((ui.mode.pips?.() || []).map(p => ({ ...p, at: p.at ?? over(p.unit) })))
      return
    }
    const list = []
    // (the crosshair is also the pointer while the Shoot pips show at once, with no target-choosing mode: below)
    let aiming = false
    // THE MAGIC PHASE: a Cast pip over each Wizard of the side casting that can cast; pressing it spreads its spells as pips on
    // a wheel round it, and pressing one starts that cast (the same Cast buttons the What now? panel has, phases.js actionsFor;
    // TylenRahl, 2026-12-07: "wizards have a magic pip above them ... generate a wheel round the character and the spell you can choose")
    if (game.sub === 'magic' && extraOn('magicPips') && game.phase === 'magic') {
      for (const x of game.units) {
        if (!x.placed || x.status.removed || x.side !== game.active || x.status.joinedTo) continue
        const casts = actionsFor(ui, x).filter(([label]) => /(^|: )Cast /.test(label))
        if (!casts.length) continue
        const open = ui.spellWheel === x.id
        list.push({ key: `magic-${x.id}`, label: open ? 'Close' : `Cast · ${casts.filter(c => !c[2]).length}`, className: 'magic-pip', why: `${x.name}: ${casts.length} spell${casts.length === 1 ? '' : 's'} to cast. Press to ${open ? 'close the wheel' : 'choose one'}.`, at: over(x), onPress: () => { ui.spellWheel = open ? null : x.id; ui.renderPips?.() } })
        if (!open) continue
        const c0 = centre(x); const R = Math.max(4, (width(x) + depth(x)) / 4 + 2.5)
        casts.forEach(([label, fn, disabled], i) => {
          const a = -Math.PI / 2 + (2 * Math.PI * i) / casts.length
          list.push({ key: `spell-${x.id}-${i}`, label: label.replace(/^(.+: )?Cast /, '$1').replace(/ \(Bound.*?; /, ' (').trim(), className: 'spell-pip', state: disabled ? 'off' : undefined, why: label, at: { x: c0.x + Math.cos(a) * R, y: c0.y + Math.sin(a) * R }, onPress: disabled ? () => {} : () => { ui.spellWheel = null; fn() } })
        })
      }
    } else ui.spellWheel = null
    if (game.sub === 'fight') {
      for (const c of combatsToFight(game)) {
        const action = (ui.actions || []).find(([label]) => label === `Fight: ${c.label}`)
        const u = c.units.find(x => x.side === game.active) || c.units[0]
        if (action && u) list.push({ key: `fight-${u.id}`, label: 'Fight', why: c.label, at: over(u), onPress: action[1] })
      }
    }
    const u = ui.selected
    if (u && u.placed && !u.status.removed && u.side === game.active) {
      // shooting: a Shoot pip over each target at once, saying what it needs to hit (phases.js quickShootPips)
      const quick = quickShootPips(ui, u).map(p => ({ ...p, at: p.at ?? over(p.unit) }))
      list.push(...quick)
      aiming = quick.length > 0
      for (const [label, fn, disabled] of ui.actions || []) {
        for (const [re, word] of UNIT_PIPS) {
          const m = label.match(re)
          if (!m) continue
          if (quick.length && /^Shoot/.test(label)) break
          const text = typeof word === 'function' ? word(m) : word
          list.push({
            key: `unit-${u.id}-${text}`,
            label: text,
            why: disabled ? `${label.replace('…', '')}: not possible for this unit now.` : label,
            at: over(u),
            state: disabled ? 'off' : undefined,
            onPress: disabled ? () => {} : fn
          })
          break
        }
      }
    }
    // EVERY OTHER UNIT THAT STILL HAS SOMETHING TO DO (TylenRahl, 2026-12-05: "make clear if a unit has options without
    // clicking them"): a small quiet pip over it naming what it can do, e.g. "Move · March · Charge"; pressing it
    // selects the unit. Worked out from the same buttons the side panel would show (phases.js actionsFor).
    if (game.sub !== 'fight') {
      for (const x of game.units) {
        if (x === u || !x.placed || x.status.removed || x.side !== game.active || x.status.joinedTo) continue
        const words = []
        for (const [label, , disabled] of actionsFor(ui, x)) {
          if (disabled) continue
          const hit = UNIT_PIPS.find(([re]) => re.test(label))
          if (!hit) continue
          const w = typeof hit[1] === 'function' ? (/^Shoot/.test(label) ? 'Shoot' : hit[1](label.match(hit[0]))) : hit[1]
          if (!words.includes(w)) words.push(w)
        }
        if (words.length) list.push({ key: `ready-${x.id}`, label: words.join(' · '), className: 'ready-pip', why: `${x.name} can still: ${words.join(', ')}. Press to select it.`, at: over(x), onPress: () => ui.select(x) })
      }
    }
    document.getElementById('battle')?.classList.toggle('cur-cross', aiming)
    pips.set(list)
  }

  // (destroy: the battle screen closed, ui/battle.js close)
  return { render, place: () => { if (!destroyed) pips.place() }, destroy: () => { destroyed = true; pips.destroy() }, toggle: () => pips.toggleShown(), get shown () { return pips.shown } }
}
