// ONE D6 FACE as HTML: nine cells, the lit ones carrying a pip. Its own file so
// The earlier-edition's dice strip (src/ui/diceStrip.js) can draw the same faces without
// pulling in the 40k roster that diceTray.js imports. diceTray.js re-exports both, unchanged.

// The pip layout of a d6 face, as the cells of a 3x3 grid that carry a pip. Exported since
// 2026-09-19 for the roll-off card (src/ui/rollOffModal.js), which repaints a die in place
// — swapping the whole element restarted its tumble animation every step, and a die that
// restarts its animation six times a second twitches instead of rolling.
export const PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
}

export function face (value, extra = '') {
  const on = new Set(PIPS[value] ?? [])
  return `<span class="die ${extra}" data-value="${value}" title="${value}">${
    Array.from({ length: 9 }, (unused, i) => `<i${on.has(i) ? ' class="pip"' : ''}></i>`).join('')
  }</span>`
}
