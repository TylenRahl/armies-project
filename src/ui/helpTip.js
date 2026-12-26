// A THING THAT EXPLAINS ITSELF: the cursor turns to a question mark over it and the explanation shows beside the mouse
// (or on a click, for a touch screen). Used by the army builder.
let tip = null
function theTip () {
  if (!tip?.isConnected) { tip = Object.assign(document.createElement('div'), { className: 'rule-tip', hidden: true }); document.body.append(tip) }
  return tip
}
export const hideTip = () => { if (tip) tip.hidden = true }
export function explain (node, title, lines) {
  if (!lines?.length) return node
  node.classList.add('has-help')
  const show = ev => {
    const t = theTip()
    t.replaceChildren(Object.assign(document.createElement('b'), { textContent: title }), `\n${lines.join('\n\n')}`)
    t.hidden = false
    t.style.left = `${Math.max(8, Math.min(ev.clientX + 14, window.innerWidth - t.offsetWidth - 8))}px`
    t.style.top = `${Math.max(8, Math.min(ev.clientY + 16, window.innerHeight - t.offsetHeight - 8))}px`
  }
  node.addEventListener('mousemove', show)
  node.addEventListener('click', show)
  node.addEventListener('mouseleave', hideTip)
  return node
}
