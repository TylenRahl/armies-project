// Is a lasting 'flag' spell effect (game.effects {kind:'flag', flag}) on this unit or a character joined to it?
export const spellFlagOn = (game, u, flag) => {
  const ids = new Set([u.id, ...(u.joined || []).map(c => c.id)])
  return (game?.effects || []).some(e => e.kind === 'flag' && e.flag === flag && ids.has(e.unitId))
}
