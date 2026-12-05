import { Chess } from '../engine/chess.js'

export const gKey = () => {
  try {
    return localStorage.getItem('cc_gemini_key') || ''
  } catch (e) {
    return ''
  }
}

export const evTxt = (e) =>
  !e
    ? 'unknown'
    : e.mate !== undefined
      ? e.mate === 0
        ? 'checkmate'
        : (e.mate > 0 ? 'White' : 'Black') + ' mates in ' + Math.abs(e.mate)
      : (e.cp >= 0 ? '+' : '') +
        (e.cp / 100).toFixed(2) +
        " (from White's view)"

export async function gemini(prompt) {
  const call = async (model) => {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': gKey(),
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 200 },
        }),
      },
    )

    return r
  }

  let r = await call('gemini-3.5-flash-lite')
  if (r.status === 400 || r.status === 401 || r.status === 403)
    throw new Error('Invalid API key')
  if (r.status === 429)
    throw new Error('Free limit reached, try again in a minute')
  if (!r.ok) throw new Error('Gemini error ' + r.status)

  const j = await r.json(),
    t = (((j.candidates || [])[0] || {}).content || {}).parts

  const txt = (t || [])
    .map((x) => x.text || '')
    .join('')
    .trim()

  if (!txt) throw new Error('Empty answer, try again')
  return txt
}

export const XV = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 },
  XA = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 },
  XN = {
    p: 'pawn',
    n: 'knight',
    b: 'bishop',
    r: 'rook',
    q: 'queen',
    k: 'king',
  },
  XC = (c) => (c === 'w' ? 'White' : 'Black'),
  XO = (c) => (c === 'w' ? 'b' : 'w')

export const xPcs = (g, c) =>
  g
    .board()
    .flat()
    .filter((q) => q && q.color === c)

export const xMat = (g, c) =>
  xPcs(g, c).reduce((s, q) => s + XV[q.type], 0) -
  xPcs(g, XO(c)).reduce((s, q) => s + XV[q.type], 0)

export const xNm = (q) => `${XN[q.type]} on ${q.square}`

export const xLoose = (g, c) =>
  xPcs(g, c).filter((q) => {
    if (q.type === 'k') return false
    const at = g.attackers(q.square, XO(c))
    if (!at.length) return false
    return (
      !g.attackers(q.square, c).length ||
      Math.min(...at.map((x) => XA[g.get(x).type])) < XV[q.type]
    )
  })

export const xNew = (gA, gB, c) => {
  const b = xLoose(gB, c).map((q) => q.square)
  return xLoose(gA, c).filter((q) => !b.includes(q.square))
}

export const xMob = (g, c) => {
  let t = g
  if (g.turn() !== c) {
    const f = g.fen().split(' ')
    f[1] = c
    f[3] = '-'
    try {
      t = new Chess(f.join(' '))
    } catch (e) {
      return 0
    }
  }
  return t.moves().length
}

export const xShield = (g, c) => {
  const k = xPcs(g, c).find((q) => q.type === 'k')
  if (!k) return 0

  const f = k.square.charCodeAt(0) - 97,
    r = +k.square[1],
    d = c === 'w' ? 1 : -1

  let n = 0
  for (let df = -1; df <= 1; df++)
    for (let dr = 1; dr <= 2; dr++) {
      const ff = f + df,
        rr = r + d * dr

      if (ff < 0 || ff > 7 || rr < 1 || rr > 8) continue
      const q = g.get(String.fromCharCode(97 + ff) + rr)
      if (q && q.type === 'p' && q.color === c) n++
    }
  return n
}

export const XD = {
  b: [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  r: [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
}

export function xMotifs(g, mv) {
  const c = mv.color,
    o = XO(c),
    me = g.get(mv.to),
    out = []

  if (!me) return out
  if (mv.san.includes('#')) return ['it is checkmate']
  if (mv.captured) out.push(`it captures the ${XN[mv.captured]} on ${mv.to}`)

  const hits = xPcs(g, o).filter((q) =>
      g.attackers(q.square, c).includes(mv.to),
    ),
    good = hits.filter(
      (q) =>
        q.type === 'k' ||
        XV[q.type] > XV[me.type] ||
        !g.attackers(q.square, o).length,
    )

  if (good.length >= 2)
    out.push(
      `the ${XN[me.type]} forks the ${good.map((q) => XN[q.type]).join(' and the ')}`,
    )
  else if (mv.san.includes('+')) out.push('it gives check')
  else if (good.length === 1) out.push(`it attacks the ${xNm(good[0])}`)
  if (XD[me.type]) {
    const f0 = mv.to.charCodeAt(0) - 97,
      r0 = +mv.to[1]

    for (const [df, dr] of XD[me.type]) {
      let f = f0 + df,
        r = r0 + dr,
        first = null

      while (f >= 0 && f < 8 && r >= 1 && r <= 8) {
        const q = g.get(String.fromCharCode(97 + f) + r)
        if (q) {
          if (first) {
            if (
              q.color === o &&
              (q.type === 'k' || XV[q.type] > XV[first.type])
            )
              out.push(`it pins the ${XN[first.type]} to the ${XN[q.type]}`)
            else if (
              q.color === o &&
              (first.type === 'k' || XV[first.type] > XV[q.type]) &&
              XV[q.type] >= 3
            )
              out.push(
                `it skewers the ${XN[first.type]}, winning the ${XN[q.type]} behind it`,
              )
            break
          }
          if (q.color !== o) break
          first = q
        }
        f += df
        r += dr
      }
    }
  }
  return out
}

export function xLine(fen, pv, c) {
  const t = new Chess(fen),
    m0 = xMat(t, c),
    won = { w: [], b: [] },
    mvs = []

  for (const u of (pv || []).slice(0, 10)) {
    let mv
    try {
      mv = t.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
    } catch (e) {
      break
    }
    mvs.push({ mv, g: new Chess(t.fen()) })
    if (mv.captured) won[mv.color].push(XN[mv.captured])
    if (mv.promotion) won[mv.color].push('a new ' + XN[mv.promotion])
    if (mvs.length >= 6 && !mv.captured) break
  }
  return { d: xMat(t, c) - m0, won, mvs, mate: t.isCheckmate() }
}

export const xSum = (L, c) => {
  const w =
    [c, XO(c)]
      .map((x) =>
        L.won[x].length ? `${XC(x)} wins ${L.won[x].join(', ')}` : '',
      )
      .filter(Boolean)
      .join('; ') || 'no captures'

  return `${w}, net ${L.d === 0 ? 'material stays even' : L.d > 0 ? `${XC(c)} gains ${L.d}` : `${XC(c)} loses ${-L.d}`}${L.mate ? ', ending in checkmate' : ''}`
}
