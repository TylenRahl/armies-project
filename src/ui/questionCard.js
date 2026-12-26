// A QUESTION IN THE MIDDLE OF THE TABLE, like the roll-off card (TylenRahl, 2026-12-12: "for hold and fire and other such
// boxes including magic there needs to be a box in the middle of the screen instead of relying on What now"): a charge
// reaction (Hold, Stand and Shoot, Flee), a dispel, a choice of what to do. The side panel keeps its copy; both call
// the same answers. It decides nothing.
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n }

export function createQuestionCard (host) {
  const box = el('div', { id: 'question-card', hidden: true })
  const card = el('div', { className: 'ro-card plate' })
  const who = el('h2')
  const text = el('p', { className: 'ro-verdict' })
  const choice = el('div', { className: 'ro-choice' })
  card.append(who, text, choice)
  box.append(card)
  host.append(box)
  // `answers`: [[label, press]]; `side`: 0 blue, 1 red, null
  function show ({ side, name, question, answers }) {
    who.textContent = name || 'A decision'
    who.className = side === 0 ? 'side-blue' : side === 1 ? 'side-red' : ''
    text.textContent = question
    choice.replaceChildren(...answers.map(([label, press]) => { const b = el('button', { textContent: label }); b.onclick = press; return b }))
    box.hidden = false
  }
  const hide = () => { box.hidden = true }
  return { show, hide, get shown () { return !box.hidden }, destroy: () => box.remove() }
}
