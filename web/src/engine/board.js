// Fast board for the rules engine search: the same chess rules, the same move order and the same draw checks as chess.js
// (0x88 squares, generation from a8 to h1), only faster. The thinking (rules and search) does not change.
const OFF = {
  n: [-18, -33, -31, -14, 18, 33, 31, 14],
  b: [-17, -15, 17, 15],
  r: [-16, 1, 16, -1],
  q: [-17, -16, -15, 1, 17, 16, 15, -1],
  k: [-17, -16, -15, 1, 17, 16, 15, -1],
}

const PAWN = { w: [-16, -32, -17, -15], b: [16, 32, 17, 15] },
  START = { w: 6, b: 1 },
  PROMO = ['n', 'b', 'r', 'q']

const SQ = [],
  IDX = {}

for (let s = 0; s < 128; s++)
  if (!(s & 136)) {
    SQ[s] = 'abcdefgh'[s & 7] + (8 - (s >> 4))
    IDX[SQ[s]] = s
  }
const PC = { w: {}, b: {} }
for (const c of 'wb')
  for (const t of 'pnbrqk') PC[c][t] = Object.freeze({ type: t, color: c })

const KS = 1,
  QS = 2,
  CAP = 1,
  EP = 2,
  BIG = 4,
  KC = 8,
  QC = 16,
  NUL = 32

const ROOK = {
  w: [
    { sq: 112, f: QS },
    { sq: 119, f: KS },
  ],
  b: [
    { sq: 0, f: QS },
    { sq: 7, f: KS },
  ],
}

const other = (c) => (c === 'w' ? 'b' : 'w')
let seed = 0x9e3779b9

const rnd = () => {
  seed ^= seed << 13
  seed ^= seed >>> 17
  seed ^= seed << 5
  return seed >>> 0
}

const ZP = {},
  ZE = [],
  ZC = []

for (const c of 'wb')
  for (const t of 'pnbrqk') {
    ZP[c + t] = []
    for (let s = 0; s < 128; s++) ZP[c + t][s] = [rnd(), rnd() & 0x1fffff]
  }
for (let f = 0; f < 8; f++) ZE[f] = [rnd(), rnd() & 0x1fffff]
for (let i = 0; i < 16; i++) ZC[i] = [rnd(), rnd() & 0x1fffff]
const ZT = [rnd(), rnd() & 0x1fffff]

class FastBoard {
  constructor(fen) {
    this.b = new Array(128).fill(null)
    this.k = { w: -1, b: -1 }
    this.cs = { w: 0, b: 0 }
    this.ep = -1
    this.hm = 0
    this.fm = 1
    this.t = 'w'
    this.z1 = 0
    this.z2 = 0
    this.h = []
    this.pos = new Map()
    this.load(fen)
  }
  static from(g) {
    const h = g.history({ verbose: true }),
      fb = new FastBoard(h.length ? h[0].before : g.fen())

    for (const m of h)
      fb.move({ from: m.from, to: m.to, promotion: m.promotion })
    return fb
  }
  load(fen) {
    const f = fen.trim().split(/\s+/)
    let s = 0
    for (const ch of f[0]) {
      if (ch === '/') s += 8
      else if (ch >= '1' && ch <= '8') s += +ch
      else {
        const c = ch < 'a' ? 'w' : 'b',
          t = ch.toLowerCase()

        this.b[s] = PC[c][t]
        if (t === 'k') this.k[c] = s
        s++
      }
    }
    this.t = f[1] || 'w'
    const cr = f[2] || '-'
    if (cr.includes('K')) this.cs.w |= KS
    if (cr.includes('Q')) this.cs.w |= QS
    if (cr.includes('k')) this.cs.b |= KS
    if (cr.includes('q')) this.cs.b |= QS
    this.ep = f[3] && f[3] !== '-' ? IDX[f[3]] : -1
    this.hm = parseInt(f[4] || '0', 10)
    this.fm = parseInt(f[5] || '1', 10)
    for (let q = 0; q < 128; q++) if (this.b[q]) this.xp(q)
    this.xe()
    this.xc()
    if (this.t === 'b') this.xt()
    this.inc()
  }
  xp(s) {
    const p = this.b[s],
      z = ZP[p.color + p.type][s]

    this.z1 ^= z[0]
    this.z2 ^= z[1]
  }
  xe() {
    if (this.ep >= 0) {
      const z = ZE[this.ep & 7]
      this.z1 ^= z[0]
      this.z2 ^= z[1]
    }
  }
  xc() {
    const z = ZC[this.cs.w | (this.cs.b << 2)]
    this.z1 ^= z[0]
    this.z2 ^= z[1]
  }
  xt() {
    this.z1 ^= ZT[0]
    this.z2 ^= ZT[1]
  }
  key() {
    return (this.z1 >>> 0) * 2097152 + this.z2
  }
  inc() {
    const k = this.key()
    this.pos.set(k, (this.pos.get(k) || 0) + 1)
  }
  dec(k) {
    const n = this.pos.get(k) || 0
    if (n <= 1) this.pos.delete(k)
    else this.pos.set(k, n - 1)
  }
  // Is square s attacked by color c (pieces block lines; a piece on s itself does not count).
  attacked(c, s) {
    const B = this.b
    const pd = c === 'w' ? [17, 15] : [-17, -15]
    for (const d of pd) {
      const q = s + d
      if (!(q & 136)) {
        const p = B[q]
        if (p && p.color === c && p.type === 'p') return true
      }
    }
    for (const d of OFF.n) {
      const q = s + d
      if (!(q & 136)) {
        const p = B[q]
        if (p && p.color === c && p.type === 'n') return true
      }
    }
    for (const d of OFF.k) {
      const q = s + d
      if (!(q & 136)) {
        const p = B[q]
        if (p && p.color === c && p.type === 'k') return true
      }
    }
    for (const d of OFF.b) {
      let q = s + d
      while (!(q & 136)) {
        const p = B[q]
        if (p) {
          if (p.color === c && (p.type === 'b' || p.type === 'q')) return true
          break
        }
        q += d
      }
    }
    for (const d of OFF.r) {
      let q = s + d
      while (!(q & 136)) {
        const p = B[q]
        if (p) {
          if (p.color === c && (p.type === 'r' || p.type === 'q')) return true
          break
        }
        q += d
      }
    }
    return false
  }
  kingAttacked(c) {
    const k = this.k[c]
    return k < 0 ? false : this.attacked(other(c), k)
  }
  add(o, c, f, t, pc, cap, fl) {
    if (pc === 'p' && (t >> 4 === 0 || t >> 4 === 7)) {
      for (const pr of PROMO)
        o.push({
          color: c,
          from: SQ[f],
          to: SQ[t],
          piece: pc,
          captured: cap,
          promotion: pr,
          f,
          t,
          fl,
        })
    } else
      o.push({
        color: c,
        from: SQ[f],
        to: SQ[t],
        piece: pc,
        captured: cap,
        f,
        t,
        fl,
      })
  }
  // Moves in chess.js order: squares a8 to h1, then castling; then only the legal ones.
  _moves({ legal = true, piece } = {}) {
    const c = this.t,
      o = other(c),
      B = this.b,
      out = []

    for (let s = 0; s <= 119; s++) {
      if (s & 136) {
        s += 7
        continue
      }
      const p = B[s]
      if (!p || p.color === o) continue
      const ty = p.type
      if (piece && piece !== ty) continue
      if (ty === 'p') {
        const P = PAWN[c]
        let t = s + P[0]
        if (!B[t]) {
          this.add(out, c, s, t, 'p')
          t = s + P[1]
          if (START[c] === s >> 4 && !B[t])
            this.add(out, c, s, t, 'p', undefined, BIG)
        }
        for (let i = 2; i < 4; i++) {
          t = s + P[i]
          if (t & 136) continue
          const x = B[t]
          if (x && x.color === o) this.add(out, c, s, t, 'p', x.type, CAP)
          else if (t === this.ep) this.add(out, c, s, t, 'p', 'p', EP)
        }
      } else {
        const D = OFF[ty]
        for (let i = 0; i < D.length; i++) {
          const d = D[i]
          for (let t = s + d; !(t & 136); t += d) {
            const x = B[t]
            if (!x) this.add(out, c, s, t, ty)
            else {
              if (x.color !== c) this.add(out, c, s, t, ty, x.type, CAP)
              break
            }
            if (ty === 'n' || ty === 'k') break
          }
        }
      }
    }
    if (!piece || piece === 'k') {
      const k = this.k[c]
      if (this.cs[c] & KS) {
        if (
          !B[k + 1] &&
          !B[k + 2] &&
          !this.attacked(o, k) &&
          !this.attacked(o, k + 1) &&
          !this.attacked(o, k + 2)
        )
          this.add(out, c, k, k + 2, 'k', undefined, KC)
      }
      if (this.cs[c] & QS) {
        if (
          !B[k - 1] &&
          !B[k - 2] &&
          !B[k - 3] &&
          !this.attacked(o, k) &&
          !this.attacked(o, k - 1) &&
          !this.attacked(o, k - 2)
        )
          this.add(out, c, k, k - 2, 'k', undefined, QC)
      }
    }
    if (!legal || this.k[c] < 0) return out
    const r = []
    for (const m of out) {
      this.make(m)
      if (!this.kingAttacked(c)) r.push(m)
      this.unmake()
    }
    return r
  }
  moves(o) {
    return this._moves(o || {})
  }
  make(m) {
    const c = this.t,
      o = other(c),
      B = this.b

    this.h.push({
      m,
      cw: this.cs.w,
      cb: this.cs.b,
      ep: this.ep,
      hm: this.hm,
      fm: this.fm,
      kw: this.k.w,
      kb: this.k.b,
      z1: this.z1,
      z2: this.z2,
    })

    if (m.fl & NUL) {
      this.xe()
      this.xt()
      if (c === 'b') this.fm++
      this.hm++
      this.t = o
      this.ep = -1
      return
    }
    this.xe()
    this.xc()

    const f = m.f,
      t = m.t

    if (m.captured && !(m.fl & EP)) this.xp(t)
    this.xp(f)
    B[t] = B[f]
    B[f] = null
    this.xp(t)
    if (m.fl & EP) {
      const q = c === 'b' ? t - 16 : t + 16
      this.xp(q)
      B[q] = null
    }
    if (m.promotion) {
      this.xp(t)
      B[t] = PC[c][m.promotion]
      this.xp(t)
    }
    if (B[t].type === 'k') {
      this.k[c] = t
      if (m.fl & KC) {
        const a = t + 1,
          b = t - 1

        this.xp(a)
        B[b] = B[a]
        B[a] = null
        this.xp(b)
      } else if (m.fl & QC) {
        const a = t - 2,
          b = t + 1

        this.xp(a)
        B[b] = B[a]
        B[a] = null
        this.xp(b)
      }
      this.cs[c] = 0
    }
    if (this.cs[c])
      for (const r of ROOK[c])
        if (f === r.sq && this.cs[c] & r.f) {
          this.cs[c] ^= r.f
          break
        }
    if (this.cs[o])
      for (const r of ROOK[o])
        if (t === r.sq && this.cs[o] & r.f) {
          this.cs[o] ^= r.f
          break
        }
    this.xc()
    if (m.fl & BIG) {
      const e = c === 'b' ? t - 16 : t + 16,
        l = B[t - 1],
        rr = B[t + 1]

      if (
        (!((t - 1) & 136) && l && l.type === 'p' && l.color === o) ||
        (!((t + 1) & 136) && rr && rr.type === 'p' && rr.color === o)
      ) {
        this.ep = e
        this.xe()
      } else this.ep = -1
    } else this.ep = -1
    if (m.piece === 'p' || m.fl & (CAP | EP)) this.hm = 0
    else this.hm++
    if (c === 'b') this.fm++
    this.t = o
    this.xt()
  }
  unmake() {
    const r = this.h.pop()
    if (!r) return null

    const m = r.m,
      B = this.b

    this.cs.w = r.cw
    this.cs.b = r.cb
    this.ep = r.ep
    this.hm = r.hm
    this.fm = r.fm
    this.k.w = r.kw
    this.k.b = r.kb

    const c = m.color,
      o = other(c)

    this.t = c
    // chess.js keeps the null-move key after undoing a null move (its move object replays make/undo). Kept identical.
    if (m.fl & NUL) return m
    this.z1 = r.z1
    this.z2 = r.z2

    const f = m.f,
      t = m.t

    B[f] = PC[c][m.piece]
    B[t] = null
    if (m.captured) {
      if (m.fl & EP) B[c === 'b' ? t - 16 : t + 16] = PC[o].p
      else B[t] = PC[o][m.captured]
    }
    if (m.fl & KC) {
      B[t + 1] = B[t - 1]
      B[t - 1] = null
    } else if (m.fl & QC) {
      B[t - 2] = B[t + 1]
      B[t + 1] = null
    }
    return m
  }
  move(x) {
    let m
    const c = this.t
    if (x === null) {
      if (this.kingAttacked(c))
        throw new Error('Null move not allowed when in check')
      m = { color: c, piece: undefined, fl: NUL }
    } else {
      const f = IDX[x.from],
        t = IDX[x.to],
        p = this.b[f]

      if (!p || p.color !== c)
        throw new Error('Invalid move: ' + JSON.stringify(x))
      const cap = this.b[t]

      let fl = 0,
        captured

      if (cap) {
        fl |= CAP
        captured = cap.type
      }
      if (p.type === 'p') {
        if (!cap && (f & 7) !== (t & 7)) {
          fl |= EP
          captured = 'p'
        }
        if (Math.abs(t - f) === 32) fl |= BIG
      }
      if (p.type === 'k' && t - f === 2) fl |= KC
      else if (p.type === 'k' && f - t === 2) fl |= QC

      const pr =
        p.type === 'p' && (t >> 4 === 0 || t >> 4 === 7)
          ? x.promotion || 'q'
          : undefined

      m = {
        color: c,
        from: x.from,
        to: x.to,
        piece: p.type,
        captured,
        promotion: pr,
        f,
        t,
        fl,
      }
    }
    this.make(m)
    this.inc()
    return m
  }
  undo() {
    const k = this.key(),
      m = this.unmake()

    if (m) this.dec(k)
    return m
  }
  turn() {
    return this.t
  }
  board() {
    const o = []
    for (let r = 0; r < 8; r++) {
      const row = new Array(8)
      for (let f = 0; f < 8; f++) row[f] = this.b[r * 16 + f]
      o.push(row)
    }
    return o
  }
  history() {
    return this.h.map((r) => r.m)
  }
  isCheck() {
    return this.kingAttacked(this.t)
  }
  inCheck() {
    return this.isCheck()
  }
  isCheckmate() {
    return this.isCheck() && this._moves().length === 0
  }
  isStalemate() {
    return !this.isCheck() && this._moves().length === 0
  }
  isInsufficientMaterial() {
    const t = { b: 0, n: 0, r: 0, q: 0, k: 0, p: 0 },
      e = []

    let s = 0,
      r = 0

    for (let n = 0; n <= 119; n++) {
      r = (r + 1) % 2
      if (n & 136) {
        n += 7
        continue
      }
      const c = this.b[n]
      if (c) {
        t[c.type]++
        if (c.type === 'b') e.push(r)
        s++
      }
    }
    if (s === 2) return true
    if (s === 3 && (t.b === 1 || t.n === 1)) return true
    if (s === t.b + 2) {
      let n = 0
      for (const x of e) n += x
      if (n === 0 || n === e.length) return true
    }
    return false
  }
  isThreefoldRepetition() {
    return (this.pos.get(this.key()) || 0) >= 3
  }
  isDrawByFiftyMoves() {
    return this.hm >= 100
  }
  isDraw() {
    return (
      this.isDrawByFiftyMoves() ||
      this.isInsufficientMaterial() ||
      this.isThreefoldRepetition() ||
      this.isStalemate()
    )
  }
  fen() {
    let s = ''
    for (let r = 0; r < 8; r++) {
      let e = 0
      for (let f = 0; f < 8; f++) {
        const p = this.b[r * 16 + f]
        if (!p) {
          e++
          continue
        }
        if (e) {
          s += e
          e = 0
        }
        s += p.color === 'w' ? p.type.toUpperCase() : p.type
      }
      if (e) s += e
      if (r < 7) s += '/'
    }

    let cr =
      (this.cs.w & KS ? 'K' : '') +
      (this.cs.w & QS ? 'Q' : '') +
      (this.cs.b & KS ? 'k' : '') +
      (this.cs.b & QS ? 'q' : '')

    return `${s} ${this.t} ${cr || '-'} ${this.ep >= 0 ? SQ[this.ep] : '-'} ${this.hm} ${this.fm}`
  }
}
export default FastBoard
