import FastBoard from './board.js'
const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const MAT = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const sg = (c) => (c === 'w' ? 1 : -1)

const D_R = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  D_B = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  D_N = [
    [1, 2],
    [2, 1],
    [-1, 2],
    [-2, 1],
    [1, -2],
    [2, -1],
    [-1, -2],
    [-2, -1],
  ],
  D_Q = [...D_R, ...D_B]

const covers = (B, r, c, p) => {
  const o = [],
    ok = (a, b) => a >= 0 && a < 8 && b >= 0 && b < 8

  if (p.type === 'p') {
    const a = r + (p.color === 'w' ? -1 : 1)
    for (const dc of [-1, 1]) if (ok(a, c + dc)) o.push(a * 8 + c + dc)
    return o
  }
  if (p.type === 'n' || p.type === 'k') {
    for (const [dr, dc] of p.type === 'n' ? D_N : D_Q)
      if (ok(r + dr, c + dc)) o.push((r + dr) * 8 + c + dc)
    return o
  }
  for (const [dr, dc] of p.type === 'r' ? D_R : p.type === 'b' ? D_B : D_Q) {
    let a = r + dr,
      b = c + dc

    while (ok(a, b)) {
      o.push(a * 8 + b)
      if (B[a][b]) break
      a += dr
      b += dc
    }
  }
  return o
}

const analysis = (g, ctx) => {
  if (ctx.an) return ctx.an

  const B = g.board(),
    P = []

  B.forEach((row, r) =>
    row.forEach((p, f) => {
      if (p)
        P.push({ color: p.color, type: p.type, r, f, cov: covers(B, r, f, p) })
    }),
  )

  return (ctx.an = { B, P })
}

// fn(g,ctx) returns (ctx.me = the rules engine color) a value from White's point of view; score = value * weight (centipawns).
const RULES = [
  {
    id: 'material',
    name: 'Material: value of each piece type',
    tier: 'Eval',
    star: true,
    weight: 100,
    on: true,
    always: true,
    vals: MAT,
    fn: (g) => {
      let s = 0

      g.board().forEach((row) =>
        row.forEach((p) => {
          if (p) s += (p.color === 'w' ? 1 : -1) * MAT[p.type]
        }),
      )

      return s
    },
  },
  {
    id: 'mobility',
    name: 'Piece activity: knights, bishops, rooks and queens',
    tier: 'Eval',
    star: true,
    weight: 10,
    on: true,
    always: true,
    // Squares each piece can go to or capture on (blocked by pieces, not by pins), minus squares held by its own pieces. Mine minus the opponent's.
    fn: (g, ctx) => {
      const { B, P } = analysis(g, ctx)
      let s = 0
      for (const p of P) {
        if (p.type === 'p' || p.type === 'k') continue
        let n = 0
        for (const q of p.cov) {
          const t = B[q >> 3][q & 7]
          if (!t || t.color !== p.color) n++
        }
        s += sg(p.color) * n
      }
      return s
    },
  },
  {
    id: 'hunt',
    name: "King hunt: close the enemy king's escape squares and find safe checks",
    info: 'Counts the squares next to the enemy king that are closed: off the board, held by its own pieces or watched by mine (a piece checking along a line also closes the squares behind the king). Adds the squares my knights, bishops, rooks and queens can give check from in one move that the opponent does not watch. Counts only when there is at least one such safe check',
    tier: 'Eval',
    weight: 10,
    on: true,
    fn: (g, ctx) => {
      const { B, P } = analysis(g, ctx)
      let s = 0
      const ok = (a, b) => a >= 0 && a < 8 && b >= 0 && b < 8
      for (const col of ['w', 'b']) {
        const EK = P.find((p) => p.type === 'k' && p.color !== col)
        if (!EK) continue
        // My covered squares with the enemy king lifted off the board, so lines go through it.
        const kp = B[EK.r][EK.f]
        B[EK.r][EK.f] = null
        const mc = new Set()
        for (const p of P)
          if (p.color === col)
            for (const q of p.type === 'b' || p.type === 'r' || p.type === 'q'
              ? covers(B, p.r, p.f, p)
              : p.cov)
              mc.add(q)
        B[EK.r][EK.f] = kp
        let closed = 0
        for (const [dr, dc] of D_Q) {
          const a = EK.r + dr,
            b = EK.f + dc

          if (!ok(a, b)) {
            closed++
            continue
          }
          const t = B[a][b]
          if ((t && t.color === EK.color) || mc.has(a * 8 + b)) closed++
        }
        const hc = new Set()
        for (const p of P) if (p.color !== col) for (const q of p.cov) hc.add(q)
        const chk = { n: new Set(), b: new Set(), r: new Set() }
        for (const [dr, dc] of D_N) {
          const a = EK.r + dr,
            b = EK.f + dc

          if (ok(a, b)) chk.n.add(a * 8 + b)
        }
        for (const [k, D] of [
          ['b', D_B],
          ['r', D_R],
        ])
          for (const [dr, dc] of D) {
            let a = EK.r + dr,
              b = EK.f + dc

            while (ok(a, b)) {
              const t = B[a][b]
              if (t && t.color === col) break
              chk[k].add(a * 8 + b)
              if (t) break
              a += dr
              b += dc
            }
          }
        const safe = new Set()
        for (const p of P) {
          if (p.color !== col || p.type === 'p' || p.type === 'k') continue
          for (const q of p.cov) {
            const t = B[q >> 3][q & 7]
            if ((t && t.color === col) || hc.has(q) || safe.has(q)) continue
            if (
              p.type === 'q' ? chk.b.has(q) || chk.r.has(q) : chk[p.type].has(q)
            )
              safe.add(q)
          }
        }
        if (safe.size) s += sg(col) * (closed + safe.size)
      }
      return s
    },
  },
  {
    id: 'search',
    name: 'Search: how many half-moves ahead to look',
    info: "Each half-move is one move by one side. Even depths end on the opponent's reply and are more accurate; odd depths end on my own move and are optimistic. Cost grows several times per extra half-move",
    tier: 'Search',
    fixed: true,
    depth: 3,
  },
  {
    id: 'order',
    name: 'Tie-break',
    info: 'Captures first (bigger victim, smaller attacker), then promotions, then the remaining moves in the order chess.js generates them (scanning the board from a8 to h1)',
    tier: 'Last',
    fixed: true,
  },
]

const KEY = 'cc_eng_rules'

RULES.forEach((r) => {
  r.phase = r.phase || 'all'
})

const PH = { end: 12 }

const DEF = JSON.parse(
    JSON.stringify(
      RULES.map((r) => ({
        id: r.id,
        on: r.on,
        weight: r.weight,
        vals: r.vals,
        depth: r.depth,
        phase: r.phase,
      })),
    ),
  ),
  DPH = { end: PH.end }

try {
  const c = JSON.parse(localStorage.getItem(KEY) || '{}')
  if (c._ph) {
    if (c._ph.end >= 2) PH.end = Math.round(c._ph.end)
  }
  const pv = c._ph && c._ph.v === 5

  RULES.forEach((r) => {
    if (pv && !r.fixed && c[r.id] && ['all', 'end'].includes(c[r.id].phase))
      r.phase = c[r.id].phase
    if ((!r.fixed || r.depth != null) && c[r.id]) {
      if (r.depth != null && isFinite(c[r.id].depth) && c[r.id].depth >= 1)
        r.depth = Math.round(c[r.id].depth)
      if (!r.always && typeof c[r.id].on === 'boolean') r.on = c[r.id].on
      if (isFinite(c[r.id].weight)) r.weight = +c[r.id].weight
      if (r.vals && c[r.id].vals)
        for (const k of 'pnbrq')
          if (isFinite(c[r.id].vals[k])) r.vals[k] = +c[r.id].vals[k]
    }
  })
} catch (e) {}

const save = () => {
  try {
    const c = {}

    RULES.forEach((r) => {
      if (!r.fixed || r.depth != null)
        c[r.id] = {
          on: r.on,
          weight: r.weight,
          vals: r.vals,
          depth: r.depth,
          phase: r.phase,
        }
    })

    c._ph = { end: PH.end, v: 5 }
    localStorage.setItem(KEY, JSON.stringify(c))
  } catch (e) {}
}

const MATE = 1e6,
  QD = 4,
  EXT_PLIES = 6,
  EXT_NODES = 5000

// Phase: endgame when the pieces on the board (kings and pawns included) are at most PH.end, else general only.
const phaseOf = (g) => {
  let n = 0
  for (const row of g.board()) for (const p of row) if (p) n++
  return n <= PH.end ? 'end' : 'all'
}

const act = (r, ctx) => r.on && (r.phase === 'all' || r.phase === ctx.ph)
let PROF = null // per-rule time (ms) of the move being searched

const evaluate = (g, ctx) => {
  ctx.an = null
  let s = 0
  const parts = []
  for (const r of RULES) {
    if (r.fixed || r.kind || !act(r, ctx)) continue
    const t0 = PROF ? performance.now() : 0
    const v = r.fn(g, ctx) * r.weight
    if (PROF) PROF[r.id] = (PROF[r.id] || 0) + performance.now() - t0
    s += v
    parts.push({ name: r.name, v, id: r.id })
  }
  for (const r of RULES)
    if (r.kind === 'scale' && act(r, ctx) && r.test(g)) {
      const v = s * (r.factor - 1)
      s += v
      parts.push({ name: r.name, v })
    }
  return { s, parts }
}

const pri = (m) =>
  (m.captured ? V[m.captured] * 10 - V[m.piece] : -100) + (m.promotion ? 90 : 0)

const ord = (ms) => ms.sort((a, b) => pri(b) - pri(a))
const mv = (m) => ({ from: m.from, to: m.to, promotion: m.promotion })
const chk = (g) => (g.inCheck ? g.inCheck() : g.isCheck())

function best(g0, depth) {
  // The search runs on the fast board (same rules and move order as chess.js); SAN comes from the real game.
  const g = FastBoard.from(g0),
    sanOf = (m) => {
      const x = g0
        .moves({ verbose: true })
        .find(
          (y) =>
            y.from === m.from &&
            y.to === m.to &&
            (y.promotion || '') === (m.promotion || ''),
        )

      return x ? x.san : m.san
    }

  PROF = {}

  const T0 = performance.now(),
    done = (o, stage) => {
      o.stage = stage
      PROF.total = performance.now() - T0
      o.times = PROF
      PROF = null
      return o
    }

  let nodes = 0
  const ctx = { me: g.turn(), ph: phaseOf(g), pro: { w: 0, b: 0 } }

  g.history({ verbose: true }).forEach((m) => {
    if (m.promotion) ctx.pro[m.color]++
  })

  const stat = (g) => (g.turn() === 'w' ? 1 : -1) * evaluate(g, ctx).s

  function q(g, a, b, d) {
    nodes++
    const sp = stat(g)
    if (sp >= b) return sp
    if (sp > a) a = sp
    if (d <= 0) return a
    for (const m of ord(
      g.moves({ verbose: true }).filter((m) => m.captured || m.promotion),
    )) {
      if (m.promotion) ctx.pro[m.color]++
      g.move(mv(m))
      const v = -q(g, -b, -a, d - 1)
      g.undo()
      if (m.promotion) ctx.pro[m.color]--
      if (v >= b) return v
      if (v > a) a = v
    }
    return a
  }

  const extOn = RULES.some((r) => r.id === 'ext' && r.on)

  function nm(g, d, a, b, ply, ext) {
    nodes++
    const ms = g.moves({ verbose: true })
    if (!ms.length) return chk(g) ? -MATE + ply : 0
    if (g.isDraw()) return 0

    // Extension: a check or a single legal reply does not consume depth (bounded by EXT_PLIES per line and EXT_NODES per move).
    const e =
      extOn &&
      ext < EXT_PLIES &&
      nodes < EXT_NODES &&
      (ms.length === 1 || chk(g))
        ? 1
        : 0

    if (d + e <= 0) return q(g, a, b, QD)
    let bv = -Infinity
    for (const m of ord(ms)) {
      if (m.promotion) ctx.pro[m.color]++
      g.move(mv(m))
      const v = -nm(g, d - 1 + e, -b, -a, ply + 1, ext + e)
      g.undo()
      if (m.promotion) ctx.pro[m.color]--
      if (v > bv) bv = v
      if (v > a) a = v
      if (a >= b) break
    }
    return bv
  }

  let root = ord(g.moves({ verbose: true })),
    excluded = 0

  // Exclusion stage (root only): drop moves an active exclude rule rejects; if every move is rejected, keep the ones with the least damage.
  const X = RULES.filter((r) => r.kind === 'exclude' && act(r, ctx))
  if (X.length) {
    const pres = X.map((r) => (r.pre ? r.pre(g, ctx.me) : null))

    const loss = root.map((m) => {
      g.move(mv(m))
      let v = 0

      X.forEach((r, i) => {
        const t0 = performance.now()
        v = Math.max(v, +r.test(g, ctx.me, pres[i]) || 0)
        PROF[r.id] = (PROF[r.id] || 0) + performance.now() - t0
      })

      g.undo()
      return v
    })

    const mn = Math.min(...loss),
      keep = root.filter((m, i) => loss[i] === mn)

    excluded += root.length - keep.length
    root = keep
  }

  let bm = null,
    a = -Infinity

  for (const m of root) {
    if (m.promotion) ctx.pro[m.color]++
    g.move(mv(m))
    const v = -nm(g, depth - 1, -Infinity, -a, 1, 0)
    g.undo()
    if (m.promotion) ctx.pro[m.color]--
    if (!bm || v > a) {
      a = v
      bm = m
    }
  }
  if (!bm) {
    PROF = null
    return null
  }
  const side = g.turn() === 'w' ? 1 : -1
  if (bm.promotion) ctx.pro[bm.color]++
  g.move(mv(bm))
  const ev = evaluate(g, ctx)
  g.undo()
  if (bm.promotion) ctx.pro[bm.color]--
  return done(
    {
      move: mv(bm),
      san: sanOf(bm),
      score: a,
      mate: Math.abs(a) > MATE / 2,
      parts: ev.parts.map((p) => ({ name: p.name, id: p.id, v: p.v * side })),
      nodes,
      excluded,
    },
    'eval',
  )
}

const reset = () => {
  DEF.forEach((d) => {
    const r = RULES.find((x) => x.id === d.id)
    if (!r) return
    if (d.on !== undefined) r.on = d.on
    if (d.weight !== undefined) r.weight = d.weight
    if (d.vals) Object.assign(r.vals, d.vals)
    if (d.depth !== undefined) r.depth = d.depth
    r.phase = d.phase
  })

  Object.assign(PH, DPH)
  save()
}

const RuleEngine = { rules: RULES, ph: PH, phaseOf, save, reset, best }
export default RuleEngine
