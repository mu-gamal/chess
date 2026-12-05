// Training items per stage, their weights and the overall progress.
const TW = { rep: 5, ex: 3, ol: 2, gambit: 2, ul: 1, chips: 1 }

// Section items are arrays for some types; the name is the second field for gambits and repertoires.
export const itemName = (s, x) =>
  Array.isArray(x) ? x[s.type === 'gambit' || s.type === 'rep' ? 1 : 0] : x

export function makeTraining(L) {
  const MS = new Set(L.mastered || []),
    IP = new Set(L.inProgress || []),
    W = {}

  const M = (k) => MS.has(k)

  const SK = (nm) => {
    const k = (L.sections || [])
      .filter((s) => s.stage === nm)
      .flatMap((s) =>
        s.items.map((x) => {
          const y = itemName(s, x)
          W[y] = TW[s.type] || 1
          return y
        }),
      )

    if (nm === 'Middlegame')
      for (const r of [...(L.middlegame || []), ...(L.middlegameExtra || [])]) {
        W[r.tactic] = 1
        k.push(r.tactic)
      }
    if (nm === 'Endgame')
      for (const g of L.strategy || [])
        for (const r of g.items)
          if (r.status !== 'pending') {
            W[r.endgame] = 2
            k.push(r.endgame)
          }
    return k
  }

  const k = [
    ...new Set(
      ['Thinking Process', 'Opening', 'Middlegame', 'Endgame'].flatMap(SK),
    ),
  ]

  const ws = (a) => a.reduce((t, x) => t + (W[x] || 1), 0),
    wt = ws(k),
    dk = k.filter(M),
    ik = k.filter((x) => !M(x) && IP.has(x))

  const progress = {
    done: dk.length,
    total: k.length,
    inProgress: ik.length,
    pc: Math.round((ws(dk) / wt) * 1000) / 10,
    pq: Math.round(((ws(dk) + ws(ik)) / wt) * 1000) / 10,
  }

  return { M, IP, SK, progress }
}
