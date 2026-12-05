import { Chess } from '../engine/chess.js'
import RuleEngine from '../engine/rules.js'
import OPENINGS from '../data/openings.js'
import { classifyMove } from './analysis.js'
import { MAXE, sfN, rtR, f2 } from './format.js'

export default function makeGames(C) {
  const {
    E,
    STD,
    TCS,
    bump,
    closePromo,
    gk,
    hist,
    newG,
    plyNo,
    render,
    resetVars,
    st,
  } = C

  const RES = () =>
    /you win/i.test(st.over)
      ? st.user === 'w'
        ? '1-0'
        : '0-1'
      : /engine wins|you resigned/i.test(st.over)
        ? st.user === 'w'
          ? '0-1'
          : '1-0'
        : /draw/i.test(st.over)
          ? '1/2-1/2'
          : '*'

  function buildPgn() {
    const h = hist(),
      d = new Date(),
      dt = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`

    const hd =
      st.mode === 'play'
        ? {
            Event: 'Chess Crack vs Stockfish',
            Date: dt,
            White: st.user === 'w' ? 'You' : `Stockfish (${sfN(st.gameElo)})`,
            Black: st.user === 'b' ? 'You' : `Stockfish (${sfN(st.gameElo)})`,
            Result: RES(),
            TimeControl: st.tc === 'none' ? '-' : TCS[st.tc].join('+'),
          }
        : Object.assign(
            { Event: st.title || 'Analysis', Date: dt },
            st.hd || {},
          )

    hd.Result = hd.Result || '*'
    if (st.startFen !== STD) {
      hd.SetUp = '1'
      hd.FEN = st.startFen
    }

    let s =
      Object.entries(hd)
        .map(([k, v]) => `[${k} "${v}"]`)
        .join('\n') + '\n\n'

    h.forEach((m, i) => {
      const n = plyNo(i + 1)
      if (m.color === 'w') s += `${n}. `
      else if (i === 0) s += `${n}... `
      s += m.san + ' '
    })

    return s + hd.Result
  }

  const loadGames = () => {
    try {
      return JSON.parse(localStorage.getItem(gk) || '[]')
    } catch (e) {
      return []
    }
  }

  const saveGames = (a) => {
    a = a.slice()
    while (a.length) {
      try {
        localStorage.setItem(gk, JSON.stringify(a))
        return
      } catch (e) {
        a.pop()
      }
    }
    try {
      localStorage.setItem(gk, '[]')
    } catch (e) {}
  }

  function packAnal(a) {
    const ev = []
    for (let i = 0; i <= hist().length; i++) ev.push(a[i])
    return {
      ev,
      l2: a.l2,
      pv: a.pv,
      bestUci: a.bestUci || [],
      alts: a.alts || [],
      at: a.at || Date.now(),
    }
  }

  function buildCls(a, h) {
    const n = h.length,
      g = newG(),
      fens = [g.fen()]

    h.forEach((m) => {
      g.move(m.san)
      fens.push(g.fen())
    })

    a.cls = []
    a.bestSan = []
    for (let i = 1; i <= n; i++) {
      const u = a.bestUci && a.bestUci[i]
      if (u) {
        try {
          a.bestSan[i] = new Chess(fens[i - 1]).move({
            from: u.slice(0, 2),
            to: u.slice(2, 4),
            promotion: u[4],
          }).san
        } catch (e) {}
      }
    }
    const BK = OPENINGS
    let inBook = true
    for (let i = 1; i <= n; i++) {
      if (inBook && fens[i].split(' ').slice(0, 4).join(' ') in BK) {
        a.cls[i] = 'book'
        a.bestSan[i] = null
        continue
      }
      inBook = false
      const played = h[i - 1].from + h[i - 1].to + (h[i - 1].promotion || '')

      a.cls[i] = classifyMove({
        eB: a[i - 1],
        eA: a[i],
        best: a.bestUci && a.bestUci[i],
        l2: a.l2[i - 1],
        pvA: a.pv[i],
        played,
        mover: h[i - 1].color,
        fenB: fens[i - 1],
        fenA: fens[i],
      })

      if (/^(bril|great|best)$/.test(a.cls[i])) a.bestSan[i] = null
    }
  }

  function unpackAnal(r, h) {
    if (!r || !r.ev || !r.l2 || !r.pv) return null

    const a = {
      done: true,
      l2: r.l2,
      pv: r.pv,
      bestUci: r.bestUci || [],
      alts: r.alts || [],
      at: r.at,
    }

    r.ev.forEach((e, i) => (a[i] = e))
    buildCls(a, h)
    return a
  }

  function storeGame() {
    const a = loadGames(),
      id = Date.now()

    a.unshift({
      id,
      date: id,
      user: st.user,
      elo: st.gameElo,
      tc: st.tc,
      res: RES(),
      msg: st.over,
      moves: hist().map((m) => m.san),
      times: st.times.slice(),
      think: +((st.thk || 0) / 1000).toFixed(1),
      why: st.why,
      wo: st.wo,
      rt: rtR(st.rt),
    })

    saveGames(a)
    st.gid = id
    bump()
  }

  function storeImport() {
    const a = loadGames(),
      mv = hist().map((m) => m.san),
      W = st.hd.White || 'White',
      Bk = st.hd.Black || 'Black',
      res = st.hd.Result || '*'

    const ex = a.find(
      (g) =>
        g.kind === 'pgn' &&
        g.white === W &&
        g.black === Bk &&
        g.startFen === st.startFen &&
        g.moves.join(' ') === mv.join(' '),
    )

    if (ex) {
      st.gid = ex.id
      if (!(ex.times && ex.times.length) && st.times.length) {
        ex.times = st.times.slice()
        saveGames(a)
      }
      return ex
    }

    const m = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(st.hd.Date || ''),
      id = Date.now()

    a.unshift({
      id,
      kind: 'pgn',
      date: m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : id,
      white: W,
      black: Bk,
      res,
      startFen: st.startFen,
      moves: mv,
      times: st.times.slice(),
    })

    saveGames(a)
    st.gid = id
    return null
  }

  function setLastWin() {
    if (E) {
      try {
        const v = +localStorage.getItem('cc_eng_elo')
        if (v >= 1000 && v <= 3100) st.elo = v
      } catch (e) {}
      return
    }

    const g = loadGames()
      .filter(
        (g) => !g.kind && g.elo && g.res === (g.user === 'w' ? '1-0' : '0-1'),
      )
      .sort((a, b) => b.elo - a.elo)[0]

    st.elo = g ? Math.min(MAXE, g.elo + 100) : 1000
    st.bestWin = g ? g.elo : 0
  }

  const loadB = () => {
      try {
        return JSON.parse(localStorage.getItem(gk + '_b') || '[]')
      } catch (e) {
        return []
      }
    },
    saveB = (a) => {
      try {
        localStorage.setItem(gk + '_b', JSON.stringify(a))
      } catch (e) {}
    }

  const whyText = (w, wo) => {
    const a = String(w).split(',').map(Number),
      R = RuleEngine.rules,
      nm = (id) => (R.find((r) => r.id === id) || {}).name || id

    let t =
      a[0] === 1
        ? 'Forced mate by checks'
        : a[0] === 2
          ? 'Promote when the new piece is safe'
          : 'Evaluation' + (a[1] ? ` (${a[1]} moves excluded)` : '')

    if (a[0] === 0 && wo)
      wo.forEach((id, i) => {
        if (a[i + 2] !== undefined && a[i + 2] !== 0)
          t += `\n${nm(id)}  ${f2(a[i + 2])}`
      })
    return t
  }

  const putB = (M) => {
    const a = loadB(),
      o = {
        id: M.id,
        date: M.id,
        elo: M.elo,
        depth: M.depth,
        n: M.n,
        played: M.played,
        w: M.w,
        d: M.d,
        l: M.l,
        rules: M.rules,
        games: M.games,
        last: M.last,
      },
      k = a.findIndex((b) => b.id === M.id)

    if (k < 0) a.unshift(o)
    else a[k] = o
    saveB(a)
  }

  function openSaved(id) {
    st.watch = null
    const r = loadGames().find((g) => g.id === id)
    if (!r) return
    const g = new Chess(r.startFen || STD)
    try {
      r.moves.forEach((m) => g.move(m))
    } catch (e) {
      return
    }
    closePromo()
    resetVars()
    st.gen++
    st.analGen = (st.analGen || 0) + 1
    st.mode = 'pgn'
    st.startFen = STD
    st.arrows = []
    st.marks = {}
    st.game = g
    st.user = r.user
    st.flip = r.user === 'b'
    st.gameElo = r.elo
    st.running = false
    st.thinking = false
    st.sel = null
    st.analyzing = false
    st.times = (r.times || []).slice()
    st.phase = 'game'
    st.gid = r.id
    st.why = r.why || []
    st.wo = r.wo || null
    if (r.kind === 'pgn') {
      st.startFen = r.startFen || STD
      st.user = 'w'
      st.flip = false
      st.title = `${r.white} vs ${r.black}`
      st.vs = { w: r.white, b: r.black }
      st.hd = { White: r.white, Black: r.black, Result: r.res }
      st.over = r.res !== '*' ? r.res : 'Imported game'
    } else {
      st.title = `You vs Stockfish (${sfN(r.elo)})`

      st.vs =
        r.user === 'w'
          ? { w: 'You', b: `Stockfish (${sfN(r.elo)})` }
          : { w: `Stockfish (${sfN(r.elo)})`, b: 'You' }

      st.hd = {
        White: r.user === 'w' ? 'You' : `Stockfish (${sfN(r.elo)})`,
        Black: r.user === 'b' ? 'You' : `Stockfish (${sfN(r.elo)})`,
        Result: r.res,
      }

      st.over = r.msg || r.res
    }
    st.view = hist().length
    const a = unpackAnal(r.anal, hist())
    if (a) {
      st.anal = a
      render()
    } else {
      st.anal = null
      render()
    }
  }

  function importGame(raw) {
    const hd = {}

    raw.replace(/\[(\w+)\s+"([^"]*)"\]/g, (_, k, v) => {
      hd[k] = v
    })

    let sv = raw.replace(/^\s*\[\w+\s+"[^"]*"\]\s*$/gm, ' ').trim()
    let g, mode
    if (!sv) sv = hd.FEN || STD
    try {
      if (/^[1-8pnbrqkPNBRQK]+(\/[1-8pnbrqkPNBRQK]+){7}\s/.test(sv + ' ')) {
        try {
          g = new Chess(sv)
        } catch (e) {
          throw new Error('Invalid FEN', { cause: e })
        }
        st.startFen = g.fen()
        mode = 'fen'
      } else {
        try {
          g = new Chess(hd.FEN || STD)
        } catch (e) {
          throw new Error('Invalid FEN header', { cause: e })
        }
        st.startFen = g.fen()
        mode = 'pgn'
        let s2 = sv
        while (/\([^()]*\)/.test(s2)) s2 = s2.replace(/\([^()]*\)/g, ' ')
        const clk = []
        for (const t of s2
          .replace(/\$\d+/g, ' ')
          .match(/\{[^}]*\}|[^\s{}]+/g) || []) {
          if (t[0] === '{') {
            const c = /%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(t)
            if (c && g.history().length)
              clk[g.history().length - 1] =
                (+c[1] * 3600 + +c[2] * 60 + +c[3]) * 1000
            continue
          }
          const mt = t.replace(/^\d+\.(\.\.)?/, '')
          if (!mt || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(mt)) continue
          try {
            g.move(mt)
          } catch (e) {
            throw new Error('Illegal move: ' + mt, { cause: e })
          }
        }
        var pgnTimes = []

        const tcm = /^(\d+)(?:\+(\d+))?/.exec(hd.TimeControl || ''),
          base = tcm ? +tcm[1] * 1000 : null,
          inc = tcm && tcm[2] ? +tcm[2] * 1000 : 0,
          prev = {}

        g.history({ verbose: true }).forEach((m, i) => {
          const c = clk[i]
          if (c === undefined) return
          const pv = prev[m.color] !== undefined ? prev[m.color] : base
          if (pv !== null && pv !== undefined)
            pgnTimes[i] = Math.max(0, pv - c + inc)
          prev[m.color] = c
        })

        if (!g.history().length) throw new Error('No moves found')
      }
    } catch (e) {
      return e.message
    }
    closePromo()
    st.gen++
    st.analGen = (st.analGen || 0) + 1
    try {
      C.playEng && C.playEng.send('stop')
    } catch (e) {}
    resetVars()
    st.mode = mode
    st.arrows = []
    st.marks = {}
    st.game = g
    st.user = 'w'
    st.flip = false
    st.running = false
    st.thinking = false
    st.sel = null
    st.anal = null
    st.analyzing = false
    st.times = mode === 'pgn' && typeof pgnTimes !== 'undefined' ? pgnTimes : []
    st.phase = 'game'

    st.title =
      hd.White && hd.Black ? `${hd.White} vs ${hd.Black}` : 'Imported game'

    st.vs = hd.White && hd.Black ? { w: hd.White, b: hd.Black } : null
    st.gid = null

    st.hd = {}

    const headers = ['White', 'Black', 'Result', 'Date', 'Event']

    headers.forEach((k) => {
      if (hd[k]) st.hd[k] = hd[k]
    })

    if (mode === 'pgn') {
      st.over = hd.Result && hd.Result !== '*' ? hd.Result : 'Imported game'
      st.view = 0
      const ex = storeImport()
      const a = ex && unpackAnal(ex.anal, hist())
      if (a) {
        st.anal = a
        render()
      } else {
        render()
      }
    } else {
      st.over = null
      st.view = hist().length
      render()
    }
  }

  const dropIds = (ids) => {
    const s = new Set(ids)
    saveGames(loadGames().filter((g) => !s.has(g.id)))
    try {
      const dl = JSON.parse(localStorage.getItem(gk + '_del') || '[]')
      ids.forEach((x) => dl.push(x))
      localStorage.setItem(gk + '_del', JSON.stringify(dl))
    } catch (er) {}
  }

  return {
    RES,
    buildCls,
    buildPgn,
    dropIds,
    importGame,
    loadB,
    loadGames,
    openSaved,
    packAnal,
    putB,
    saveB,
    saveGames,
    setLastWin,
    storeGame,
    whyText,
  }
}
