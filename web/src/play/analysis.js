import { Chess } from '../engine/chess.js'

export function winp(cp) {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1)
}

export function gameAcc(a, h) {
  const n = h.length,
    W = []

  for (let i = 0; i <= n; i++) {
    const e = a[i] || { cp: 0 }

    W.push(
      e.mate !== undefined
        ? e.cp > 0
          ? 100
          : 0
        : 50 +
            50 *
              (2 /
                (1 +
                  Math.exp(
                    -0.00368208 * Math.max(-1000, Math.min(1000, e.cp)),
                  )) -
                1),
    )
  }

  const ws = Math.max(2, Math.min(8, Math.floor(n / 10))),
    wins = []

  for (let k = 0; k < ws - 2; k++) wins.push(W.slice(0, ws))
  for (let k = 0; k + ws <= W.length; k++) wins.push(W.slice(k, k + ws))
  if (!wins.length) wins.push(W)

  const sd = (x) => {
    const m = x.reduce((s, v) => s + v, 0) / x.length
    return Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / x.length)
  }

  const out = {}

  const colors = ['w', 'b']

  colors.forEach((c) => {
    let sw = 0,
      swa = 0,
      inv = 0,
      k = 0

    for (let i = 0; i < n; i++) {
      if (h[i].color !== c) continue

      const b = c === 'w' ? W[i] : 100 - W[i],
        af = c === 'w' ? W[i + 1] : 100 - W[i + 1]

      const acc = Math.max(
          0,
          Math.min(
            100,
            103.1668100711649 *
              Math.exp(-0.04354415386753951 * Math.max(0, b - af)) -
              3.166924740191411 +
              1,
          ),
        ),
        wt = Math.max(0.5, Math.min(12, sd(wins[Math.min(i, wins.length - 1)])))

      sw += wt
      swa += wt * acc
      inv += acc > 0 ? 1 / acc : Infinity
      k++
    }
    out[c] = k ? (swa / sw + (inv === Infinity ? 0 : k / inv)) / 2 : null
  })

  return out
}

export const maxStat = (g) => {
  const ev = g.ev || (g.anal && g.anal.ev)
  if (!ev) return null

  const h = g.moves.map((m, i) => ({ color: i % 2 ? 'b' : 'w' })),
    n = h.length

  const my = (e) => (!e ? 0 : (g.user === 'w' ? 1 : -1) * e.cp)
  let k = n
  while (k >= 0 && my(ev[k]) < -100) k--
  let ply = 0
  if (k < n)
    for (let i = k + 1; i >= 1; i--)
      if (h[i - 1].color === g.user) {
        ply = i
        break
      }
  return { ply, acc: gameAcc(ev, h)[g.user] }
}

export function seeGain(g, sq, VAL) {
  const KV = { ...VAL, k: 100 },
    caps = g.moves({ verbose: true }).filter((m) => m.to === sq && m.captured)

  if (!caps.length) return 0
  caps.sort((a, b) => KV[a.piece] - KV[b.piece])
  const m = caps[0]
  g.move({ from: m.from, to: m.to, promotion: m.promotion })
  const gain = VAL[m.captured] - seeGain(g, sq, VAL)
  g.undo()
  return Math.max(0, gain)
}

export function hasSoundMaterialSacrifice(fenB, fenA, pv, played) {
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
  try {
    const mv = new Chess(fenB).move({
      from: played.slice(0, 2),
      to: played.slice(2, 4),
      promotion: played[4],
    })

    if (!mv || mv.piece === 'p' || mv.piece === 'k' || mv.promotion)
      return false
    if (VAL[mv.piece] - (mv.captured ? VAL[mv.captured] : 0) < 2) return false

    const caps = new Chess(fenA)
      .moves({ verbose: true })
      .filter((m) => m.to === mv.to && m.captured)

    if (!caps.length) return false
    if (
      seeGain(new Chess(fenA), mv.to, VAL) -
        (mv.captured ? VAL[mv.captured] : 0) <
      2
    )
      return false
    const first = (pv || [])[0]
    return !caps.some((m) => m.from + m.to + (m.promotion || '') === first)
  } catch (e) {
    return false
  }
}

export function classifyMove(o) {
  const cl = (v) => Math.max(-1e5, Math.min(1e5, v)),
    wpm = (ev, c) => {
      const w = winp(cl(ev.cp))
      return c === 'w' ? w : 100 - w
    }

  const before = wpm(o.eB, o.mover),
    after = wpm(o.eA, o.mover),
    drop = before - after,
    isBest = o.best === o.played

  if (isBest || drop < 2) {
    const sacrifice = hasSoundMaterialSacrifice(o.fenB, o.fenA, o.pvA, o.played)

    const easy = !!(
      o.l2 &&
      o.l2.mate === undefined &&
      wpm(o.l2, o.mover) >= winp(500)
    )

    const brilliant = !easy && after >= winp(100) && sacrifice
    if (brilliant) return 'bril'
    if (isBest && o.l2 && before - wpm(o.l2, o.mover) >= 20) return 'great'
  }
  if (isBest) return 'best'
  return drop >= 20 ? 'blun' : drop >= 10 ? 'inacc' : 'good'
}
