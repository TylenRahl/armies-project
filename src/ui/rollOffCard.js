// THE ROLL-OFF CARD IN THE MIDDLE OF THE TABLE, as Void Wars has it (archive/void-wars src/ui/battle/rollOffModal.js;
// TylenRahl, 2026-12-06: "for the roll off want it to be more like voidwars with it in the center choosing who goes first").
// A blue die and a red die tumble at the same moment (a roll-off is simultaneous, WAP Rulebook p.2), land on the scores the
// engine already rolled (rules/game.js rollOff and firstTurnWinner record them), a tie rolls again, then the result along
// the bottom and the winner's choice as buttons on the card: who deploys first, who takes the first turn.
//
// THIS DECIDES NOTHING: every score is already rolled and the winner named before show() is called. The tumble cycles the
// faces in a fixed order (no random source here: a replay can never be changed by it). A click while the dice tumble lands
// them at once. The choice's buttons call the same handlers as the side panel's question, which stays as it was.
import { PIPS, face } from '../shared/dieFace.js'

const TUMBLE = [1, 6, 2, 5, 3, 4]
function paint (die, value) {
  const on = new Set(PIPS[value] ?? [])
  const cells = die.children
  for (let i = 0; i < cells.length; i++) cells[i].className = on.has(i) ? 'pip' : ''
  die.dataset.value = String(value)
}
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n }

export function createRollOffCard (host) {
  const box = el('div', { id: 'roll-off', hidden: true })
  const card = el('div', { className: 'ro-card plate' })
  const title = el('h2')
  const dice = el('div', { className: 'ro-dice' })
  const winner = el('p', { className: 'ro-winner' }) // ("RED WINS", in the winner's colour)
  const verdict = el('p', { className: 'ro-verdict' })
  const choice = el('div', { className: 'ro-choice' })
  card.append(title, dice, winner, verdict, choice)
  box.append(card)
  host.append(box)
  let timers = []
  let skip = null
  const at = (ms, fn) => timers.push(setTimeout(fn, ms))
  const clear = () => { timers.forEach(clearTimeout); timers = [] }
  card.addEventListener('click', e => { if (skip && !e.target.closest('button')) skip() })

  // WHO WON, PLAINLY (TylenRahl, 2026-12-12: "more clear who won the roll off ... more red writing and the cursor is red or
  // blue"): the card, its writing and the mouse pointer take the winner's colour (ui/ow.css ro-win-*)
  const paintWinner = side => {
    for (const [s, name] of ['blue', 'red'].entries()) host.classList.toggle(`ro-win-${name}`, side === s)
    winner.textContent = side == null ? '' : `${side ? 'RED' : 'BLUE'} WINS THE ROLL-OFF`
  }
  function hide () { clear(); skip = null; box.hidden = true; paintWinner(null) }

  // `names`: [blue side's name, red side's name]; `rounds`: [{ 0: die, 1: die, t0?, t1? }] (t: the total with any bonus);
  // `verdict`: the result line; `options`: [[label, onPress]] for the winner, shown when `canChoose`, else `waiting`.
  function show ({ heading, names, rounds, verdict: text, options = [], canChoose = true, waiting = '', instant = false }) {
    clear()
    title.textContent = heading
    paintWinner(null)
    verdict.textContent = ''
    choice.replaceChildren()
    dice.innerHTML = [0, 1].map(s => `<div class="ro-cell side-${s ? 'red' : 'blue'}"><span class="ro-who">${names[s]}</span>${face(1, 'big')}<span class="ro-total"></span></div>`).join('')
    const dieOf = s => dice.children[s].querySelector('.die')
    const totalOf = s => dice.children[s].querySelector('.ro-total')
    box.hidden = false
    const land = r => {
      const t = [r.t0 ?? r[0], r.t1 ?? r[1]]
      for (const s of [0, 1]) {
        const d = dieOf(s)
        paint(d, r[s]); d.classList.remove('rolling', 'passed', 'failed')
        d.classList.add('landed', t[s] === Math.max(...t) && t[0] !== t[1] ? 'passed' : 'failed')
        totalOf(s).textContent = t[s] !== r[s] ? `= ${t[s]}` : ''
      }
    }
    const finish = () => {
      clear(); skip = null
      land(rounds[rounds.length - 1])
      verdict.textContent = text
      const last = rounds[rounds.length - 1]
      const t0 = last.t0 ?? last[0]; const t1 = last.t1 ?? last[1]
      paintWinner(t0 === t1 ? null : t1 > t0 ? 1 : 0)
      if (canChoose) choice.replaceChildren(...options.map(([label, fn]) => el('button', { className: 'primary', textContent: label, onclick: () => { hide(); fn() } })))
      else choice.replaceChildren(el('span', { className: 'ro-wait', textContent: waiting }))
    }
    if (instant) { finish(); return }
    const tumbleMs = 1100; const settleMs = 450; const stepMs = 120
    let clock = 0
    rounds.forEach((r, i) => {
      const start = clock
      at(start, () => { for (const s of [0, 1]) { const d = dieOf(s); d.classList.remove('landed', 'passed', 'failed'); d.style.setProperty('--roll', `${tumbleMs}ms`); d.classList.remove('rolling'); void d.offsetWidth; d.classList.add('rolling') } totalOf(0).textContent = totalOf(1).textContent = '' })
      const steps = Math.round(tumbleMs / stepMs)
      for (let k = 0; k < steps; k++) at(start + k * stepMs, () => { for (const s of [0, 1]) paint(dieOf(s), TUMBLE[(k + s * 2) % TUMBLE.length]) })
      at(start + tumbleMs, () => {
        land(r)
        const t = [r.t0 ?? r[0], r.t1 ?? r[1]]
        if (t[0] === t[1] && i < rounds.length - 1) verdict.textContent = `Both scored ${t[0]}: a tie, so both roll again.`
      })
      clock = start + tumbleMs + settleMs + (i < rounds.length - 1 ? 500 : 0)
    })
    at(clock, finish)
    skip = finish
  }
  return { show, hide, get shown () { return !box.hidden } }
}
