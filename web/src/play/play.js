import { Chess } from '../engine/chess.js'
import RuleEngine from '../engine/rules.js'
import PIECES from '../data/pieces.js'
import OPENINGS from '../data/openings.js'
import { makeEngine, playSearch, evalPos } from '../engine/stockfish.js'
import { classifyMove } from './analysis.js'
import {
  gKey,
  evTxt,
  gemini,
  XC,
  XO,
  xNm,
  xNew,
  xMob,
  xShield,
  XD,
  xMotifs,
  xLine,
  xSum,
} from './explain.js'
import { createSound } from './sound.js'
import { lineF, MAXE, sfN, tier, rtR, packWhy, addRt, f2 } from './format.js'
import { MARK } from './badges.js'

const BASE = import.meta.env.BASE_URL,
  SF_PATH = BASE + 'stockfish/stockfish-19-lite-single.js'

const newRulesWorker = () =>
  new Worker(new URL('../engine/rules.worker.js', import.meta.url), {
    type: 'module',
  })

const mountPlay = (rootId, gk, E) => {
  const root = document.getElementById(rootId)
  if (!root) return
  const TCS = { '10+5': [600, 5], '15+10': [900, 10], none: [0, 0] }

  const DEF = {
    sound: true,
    legal: true,
    evalbar: false,
    wood: false,
    badges: true,
    lines: 3,
    icons: 'pieces',
  }

  const SET = (() => {
    try {
      return Object.assign(
        {},
        DEF,
        JSON.parse(localStorage.getItem('cc_play') || '{}'),
      )
    } catch (e) {
      return { ...DEF }
    }
  })()

  const saveSet = () => {
    try {
      localStorage.setItem('cc_play', JSON.stringify(SET))
    } catch (e) {}
  }

  const { sfx, mvSnd, chime } = createSound(SET)

  const FILES = 'abcdefgh'
  const STD = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

  const st = {
    game: new Chess(),
    user: 'w',
    colorPick: 'r',
    tc: 'none',
    elo: 1000,
    flip: false,
    sel: null,
    view: 0,
    over: null,
    thinking: false,
    clock: { w: 0, b: 0 },
    running: false,
    anal: null,
    analyzing: false,
    drag: null,
    promo: null,
    gen: 0,
    phase: 'setup',
    times: [],
    turnStart: 0,
    startFen: STD,
    mode: 'play',
    fcls: {},
    fTok: 0,
    vars: [],
    cv: -1,
    ck: 0,
    arrows: [],
    marks: {},
    arDown: null,
    rcAt: 0,
  }

  const $ = (id) => root.querySelector('#' + id)

  const exOf = (L) =>
    E && st.phase === 'setup' ? 72 : L.offsetWidth - $('plB').offsetWidth

  st.match = null
  st.rx = null
  const B = $('plB')

  let playEng = null,
    analEng = null

  const getPlay = () => playEng || (playEng = makeEngine(SF_PATH))
  const getAnal = () => analEng || (analEng = makeEngine(SF_PATH))
  let liveEng = null
  const getLive = () => liveEng || (liveEng = makeEngine(SF_PATH))

  const newG = () => new Chess(st.startFen)

  const sOff = () => (st.startFen.split(' ')[1] === 'b' ? 1 : 0),
    sNum = () => +st.startFen.split(' ')[5] || 1

  const plyNo = (i) => sNum() + Math.floor((i - 1 + sOff()) / 2)

  const fenAt = (i) => {
    const g = newG()
    const h = st.game.history({ verbose: true })
    for (let k = 0; k < i; k++) g.move(h[k].san)
    return g
  }

  const hist = () => st.game.history({ verbose: true })
  const live = () => st.view === hist().length

  const canEx = () =>
    st.phase === 'game' &&
    !st.analyzing &&
    (st.mode === 'fen' || st.mode === 'pgn' || !!(st.anal && st.anal.done))

  function curState() {
    if (st.hov && st.cv < 0 && st.view > 0)
      return {
        g: fenAt(st.view - 1),
        last: st.view > 1 ? hist()[st.view - 2] : null,
      }
    if (st.cv < 0)
      return {
        g: live() ? st.game : fenAt(st.view),
        last: st.view > 0 ? hist()[st.view - 1] : null,
      }

    const v = st.vars[st.cv],
      g = fenAt(v.base)

    let last = null
    for (let k = 0; k < st.ck; k++) last = g.move(v.moves[k])
    return { g, last }
  }

  const act = () => (canEx() ? curState().g : live() ? st.game : null)

  const resetVars = () => {
    st.why = []
    st.wo = null
    st.rt = {}
    st.vars = []
    st.cv = -1
    st.ck = 0
    st.fcls = {}
    st.fTok = (st.fTok || 0) + 1
  }

  const userTurn = () =>
    st.phase === 'game' &&
    !st.over &&
    (st.mode === 'fen' || st.game.turn() === st.user) &&
    !st.thinking

  const preOn = () =>
    !E &&
    st.mode === 'play' &&
    st.phase === 'game' &&
    !st.over &&
    live() &&
    st.game.turn() !== st.user

  const preG = () => {
    const f = st.game.fen().split(' ')
    f[1] = st.user
    f[3] = '-'
    try {
      return new Chess(f.join(' '))
    } catch (e) {
      return null
    }
  }

  const mine = (p) =>
    !!p && (canEx() ? p.color === act().turn() : p.color === st.user)

  function sqName(dr, df) {
    const r = st.flip ? 7 - dr : dr,
      f = st.flip ? 7 - df : df

    return FILES[f] + (8 - r)
  }

  function boardView() {
    const EX = canEx(),
      CS = curState(),
      A = EX ? CS.g : live() ? st.game : null

    const g = CS.g
    const lm = CS.last

    const PG = st.sel && SET.legal && preOn() ? preG() : null,
      legal =
        st.sel && SET.legal
          ? PG
            ? PG.moves({ square: st.sel, verbose: true })
            : A
              ? A.moves({ square: st.sel, verbose: true })
              : []
          : []

    const dests = new Map(legal.map((m) => [m.to, m]))
    let chk = null
    if (g.inCheck()) {
      const bd = g.board()

      bd.forEach((row) =>
        row.forEach((p) => {
          if (p && p.type === 'k' && p.color === g.turn()) chk = p.square
        }),
      )
    }
    const sqs = []
    for (let dr = 0; dr < 8; dr++)
      for (let df = 0; df < 8; df++) {
        const s = sqName(dr, df),
          p = g.get(s),
          f = FILES.indexOf(s[0]),
          r = 8 - +s[1]

        const cls = ['sq', (r + f) % 2 ? 'd' : 'l']
        if (lm && (lm.from === s || lm.to === s)) cls.push('last')
        if (st.sel === s && A) cls.push('sel')
        if (st.pre && (st.pre.from === s || st.pre.to === s)) cls.push('pre')
        if (chk === s) cls.push('chk')
        if (st.marks[s]) cls.push('mkd')
        if (
          p &&
          A &&
          (EX
            ? p.color === A.turn()
            : (userTurn() || preOn()) && p.color === st.user)
        )
          cls.push('mv')
        const d = dests.get(s)

        const bc =
          SET.badges && st.cv < 0 && !st.hov && lm && lm.to === s
            ? st.mode === 'fen'
              ? st.fcls[st.view] || null
              : st.anal && st.anal.cls
                ? st.anal.cls[st.view]
                : null
            : null

        sqs.push({
          s,
          cls: cls.join(' '),
          pc: p
            ? PIECES[p.color === 'w' ? p.type.toUpperCase() : p.type]
            : null,
          ghost: !!(st.drag && st.drag.from === s),
          mark: st.marks[s],
          dest: d ? (p ? 'cap' : 'dot') : null,
          bc,
          mate: chk === s && g.isCheckmate(),
          rk: df === 0 ? s[1] : null,
          fl: dr === 7 ? s[0] : null,
        })
      }

    const lv = (st.mode === 'fen' || st.cv >= 0) && LIVE[g.fen()],
      au =
        st.mode === 'fen' || st.cv >= 0
          ? lv && lv.u
          : st.anal &&
              st.anal.done &&
              st.view > 0 &&
              st.anal.bestSan[st.view] &&
              st.anal.bestUci
            ? st.anal.bestUci[st.view]
            : null

    return {
      sqs,
      arrows: st.hov ? [st.hov] : [...(au ? [au] : []), ...st.arrows],
      pv: st.arPv,
    }
  }

  function render() {
    renderEval()
  }

  function caps(side) {
    if (st.phase === 'setup') return null
    const g = curState().g

    const V = { p: 1, n: 3, b: 3, r: 5, q: 9 },
      cnt = (gg) => {
        const c = {
          w: { p: 0, n: 0, b: 0, r: 0, q: 0 },
          b: { p: 0, n: 0, b: 0, r: 0, q: 0 },
        }

        gg.board().forEach((r) =>
          r.forEach((q) => {
            if (q && q.type !== 'k') c[q.color][q.type]++
          }),
        )

        return c
      }

    const s0 = cnt(new Chess(st.startFen)),
      s1 = cnt(g),
      mat = { w: 0, b: 0 }

    const sides = ['w', 'b']

    sides.forEach((c) =>
      Object.keys(V).forEach((t) => (mat[c] += s1[c][t] * V[t])),
    )

    const lost = (c) =>
      ['q', 'r', 'b', 'n', 'p'].flatMap((t) =>
        Array(Math.max(0, s0[c][t] - s1[c][t])).fill(t),
      )

    const box = (by) => {
      const victim = by === 'w' ? 'b' : 'w',
        d = mat[by] - mat[victim]

      const other = lost(by),
        used = {}

      const imgs = lost(victim).map((t) => {
        const k = (used[t] = (used[t] || 0) + 1),
          hi = k > other.filter((x) => x === t).length

        return {
          cls: `${victim === 'b' ? 'bk' : ''}${hi ? ' up' : ''}`,
          src: PIECES[victim === 'w' ? t.toUpperCase() : t],
        }
      })

      return { imgs, d }
    }

    const top = st.flip ? 'w' : 'b',
      bot = st.flip ? 'b' : 'w'

    return box(side === 'top' ? top : bot)
  }

  function evalOf(i) {
    return st.anal && st.anal[i]
  }

  const LIVE = {}

  let liveBusy = false,
    liveWant = null

  let liveCur = null

  const scOf = (m, sgn) =>
    m[1] === 'mate'
      ? { mate: +m[2] * sgn, cp: (+m[2] > 0 ? 1 : -1) * sgn * 100000 }
      : { cp: +m[2] * sgn }

  async function liveEval(fen) {
    liveWant = fen
    if (liveBusy) {
      if (E && liveCur && liveCur !== fen)
        try {
          getLive().send('stop')
        } catch (e) {}
      return
    }
    liveBusy = true
    const eng = getLive()
    await eng.ready
    while (liveWant && !(liveWant in LIVE)) {
      const f = liveWant
      const pos = new Chess(f)
      const sgn = pos.turn() === 'w' ? 1 : -1
      if (pos.isCheckmate()) {
        LIVE[f] = { mate: 0, cp: pos.turn() === 'w' ? -100000 : 100000 }
        continue
      }
      if (pos.isDraw()) {
        LIVE[f] = { cp: 0 }
        continue
      }
      liveCur = f
      eng.send('position fen ' + f)
      eng.send('go depth 22 movetime 1500')
      let last = null

      const off = eng.on((l) => {
        if (
          l.startsWith('info') &&
          l.includes(' score ') &&
          !l.includes('bound')
        ) {
          last = l
          if (E && liveWant === f) {
            const mm = l.match(/score (cp|mate) (-?\d+)/)
            if (mm && curState().g.fen() === f) drawBar(scOf(mm, sgn))
          }
        }
      })

      const bl = await eng.wait((l) => l.startsWith('bestmove'))
      off()
      liveCur = null
      if (E && liveWant !== f) continue
      const m = last && last.match(/score (cp|mate) (-?\d+)/)
      LIVE[f] = m ? scOf(m, sgn) : { cp: 0 }
      const bu = bl.split(' ')[1]
      if (bu && bu !== '(none)') LIVE[f].u = bu
    }
    liveBusy = false
    st.mode === 'fen' || st.cv >= 0 ? render() : renderEval()
  }

  function renderEval() {
    if (!(st.anal || SET.evalbar || st.mode === 'fen')) return
    let e
    if (st.anal && st.cv < 0) e = evalOf(st.view)
    else {
      const f = curState().g.fen()
      e = LIVE[f]
      if (!e) liveEval(f)
    }
    drawBar(e)
  }

  function drawBar(e) {
    if (!e) return
    st.bar = e
    bump()
  }

  function cands(a, i) {
    const al = a.alts && a.alts[i - 1]
    if (!al || !al.length) return []

    const fen = fenAt(i - 1).fen(),
      o = []

    for (const x of al.slice(0, SET.lines)) {
      try {
        const m = new Chess(fen).move({
          from: x.u.slice(0, 2),
          to: x.u.slice(2, 4),
          promotion: x.u[4],
        })

        const isFig = m.piece !== 'p' && !m.san.startsWith('O-')

        o.push({
          u: x.u,
          e: x.e,
          fig: isFig ? m.piece : null,
          san: isFig ? m.san.slice(1) : m.san,
        })
      } catch (e) {}
    }
    return o
  }

  function playCand(u) {
    const i = st.view
    if (i < 1 || st.phase !== 'game') return
    st.cv = -1
    st.ck = 0
    st.view = i - 1
    st.arrows = []
    st.marks = {}
    st.sel = null
    closePromo()
    exMove(fenAt(i - 1), u.slice(0, 2), u.slice(2, 4), u[4])
  }

  function tppBase() {
    try {
      return +localStorage.getItem('cc_tpp') || 2000
    } catch (e) {
      return 2000
    }
  }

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

  const eAv = (e) => {
    const t = tier(e)
    return SET.icons === 'emoji'
      ? `<span class="eav emo" style="background:${t.c}${e >= MAXE ? ';box-shadow:0 0 0 1.5px #d4a843' : ''}" title="${t.n}">${t.e}</span>`
      : `<span class="eav" style="background:${t.c}${e >= MAXE ? ';box-shadow:0 0 0 1.5px #d4a843' : ''}" title="${t.n}"><img src="${PIECES[t.p]}" alt=""></span>`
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

  const subs = new Set()

  let ver = 0

  function bump() {
    ver++
    subs.forEach((f) => f())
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

  function finish(msg) {
    st.pre = null
    setTimeout(() => sfx('game-end', () => chime('end')), 250)
    st.over = msg
    st.running = false
    st.thinking = false
    st.gen++
    try {
      playEng && playEng.send('stop')
    } catch (e) {}
    if (st.mode === 'play' && hist().length) {
      storeGame()
      if (!E && st.gameElo >= MAXE) setTimeout(analyze, 0)
    }
    if (E && st.mode === 'play') matchNext()
    render()
  }

  function checkEnd() {
    const g = st.game
    if (!g.isGameOver()) return false
    const youWin = g.turn() !== st.user
    if (g.isCheckmate())
      finish(youWin ? 'Checkmate, you win' : 'Checkmate, engine wins')
    else if (g.isStalemate()) finish('Draw by stalemate')
    else if (g.isThreefoldRepetition()) finish('Draw by repetition')
    else if (g.isInsufficientMaterial()) finish('Draw, insufficient material')
    else finish('Draw by 50-move rule')
    return true
  }

  function applied(mv) {
    st.arrows = []
    st.marks = {}
    if (st.mode !== 'play') {
      if (!st.noAnim) st.anim = mv
      st.noAnim = false
      mvSnd(mv)
      st.view = hist().length
      st.sel = null
      if (st.mode === 'fen') {
        const ply = hist().length

        liveClassify(
          ply,
          mv.before || fenAt(ply - 1).fen(),
          mv.after || st.game.fen(),
          mv,
        )
      }
      render()
      return
    }
    if (!st.noAnim) st.anim = mv
    st.noAnim = false
    mvSnd(mv)
    const nowT = performance.now()
    st.times[hist().length - 1] = nowT - st.turnStart
    st.turnStart = nowT
    const c = mv.color
    st.clock[c] += TCS[st.tc][1] * 1000
    if (!st.running && hist().length >= 1) st.running = true
    st.view = hist().length
    st.sel = null
    if (!checkEnd()) {
      if (c !== st.user && st.pre) {
        const p = st.pre
        st.pre = null
        let m = null
        try {
          m = st.game.move(p)
        } catch (e) {}
        if (m) {
          render()
          applied(m)
          return
        }
      }
      render()
      maybeEngine()
    }
  }

  function tryMove(from, to, promotion, quiet) {
    if (E && st.mode === 'play' && st.phase === 'game' && !st.over) return false
    if (preOn()) {
      const P = preG(),
        l = P
          ? P.moves({ square: from, verbose: true }).filter((m) => m.to === to)
          : []

      if (!l.length) return false

      st.pre = {
        from,
        to,
        promotion: l.some((m) => m.promotion) ? 'q' : undefined,
      }

      st.sel = null
      render()
      return true
    }
    const G = act()
    if (!G) return false

    const legal = G.moves({ square: from, verbose: true }).filter(
      (m) => m.to === to,
    )

    if (!legal.length) {
      if (!quiet) sfx('illegal')
      return false
    }
    if (legal.some((m) => m.promotion) && !promotion) {
      showPromo(from, to)
      return true
    }
    if (canEx() && !(st.mode === 'fen' && st.cv < 0 && live())) {
      exMove(G, from, to, promotion)
      return true
    }
    const mv = st.game.move({ from, to, promotion: promotion || undefined })
    applied(mv)
    return true
  }

  function exMove(G, from, to, promotion) {
    const mv = G.move({ from, to, promotion: promotion || undefined }),
      san = mv.san,
      h = hist()

    if (st.cv < 0) {
      const i = st.view
      if (i < h.length && h[i].san === san) st.view = i + 1
      else {
        let x = st.vars.findIndex((v) => v.base === i && v.moves[0] === san)
        if (x < 0) {
          st.vars.push({ base: i, moves: [san] })
          x = st.vars.length - 1
        }
        st.cv = x
        st.ck = 1
      }
    } else {
      const v = st.vars[st.cv]
      if (st.ck < v.moves.length && v.moves[st.ck] === san) st.ck++
      else if (st.ck === v.moves.length) {
        v.moves.push(san)
        st.ck++
      } else {
        const pre = v.moves.slice(0, st.ck).concat(san)

        let x = st.vars.findIndex(
          (w) =>
            w.base === v.base &&
            w.moves.length >= pre.length &&
            pre.every((m, k) => w.moves[k] === m),
        )

        if (x < 0) {
          st.vars.push({ base: v.base, moves: pre })
          x = st.vars.length - 1
        }
        st.cv = x
        st.ck = pre.length
      }
    }
    st.arrows = []
    st.marks = {}
    st.sel = null
    st.noAnim ? (st.noAnim = false) : (st.anim = { from: mv.from, to: mv.to })
    mvSnd(mv)
    render()
  }

  function step(d) {
    if (st.cv < 0) {
      go(st.view + d)
      return
    }
    const v = st.vars[st.cv]
    st.arrows = []
    st.marks = {}
    closePromo()
    st.sel = null
    if (d > 0) {
      if (st.ck < v.moves.length) {
        st.ck++
        const l = curState().last
        st.anim = { from: l.from, to: l.to }
      }
    } else {
      const l = curState().last
      st.anim = { from: l.to, to: l.from }
      if (st.ck > 1) st.ck--
      else {
        st.cv = -1
        st.ck = 0
        st.view = v.base
      }
    }
    render()
  }

  function closePromo() {
    st.promo = null
    bump()
  }

  function showPromo(from, to) {
    const c = (act() || st.game).turn()

    const f = FILES.indexOf(to[0]),
      r = 8 - +to[1],
      col = st.flip ? 7 - f : f,
      row = st.flip ? 7 - r : r,
      dir = row === 0 ? 1 : -1,
      wb = $('plWrap').getBoundingClientRect(),
      bb = B.getBoundingClientRect(),
      sq = bb.width / 8

    st.promo = {
      from,
      to,
      btns: ['q', 'n', 'r', 'b'].map((p, k) => ({
        p,
        src: PIECES[c === 'w' ? p.toUpperCase() : p],
        left: bb.left - wb.left + col * sq,
        top: bb.top - wb.top + (row + dir * k) * sq,
        size: sq,
      })),
    }

    bump()
  }

  $('plPromo').addEventListener('click', (e) => {
    const P = st.promo
    if (!P) return
    const b = e.target.closest('button')
    closePromo()
    if (!b) {
      st.sel = null
      render()
      return
    }
    tryMove(P.from, P.to, b.dataset.p)
  })

  // One search at a time on the play engine: a new search starts only after the previous bestmove (e.g. from "stop") has arrived, so a stale bestmove can't be taken for the new one.

  let rw = null,
    rwBusy = false,
    rwId = 0

  const getRW = () => {
    if (rw && rwBusy) {
      rw.terminate()
      rw = null
    }
    if (!rw) rw = newRulesWorker()
    return rw
  }

  const sd = () => RuleEngine.rules.find((r) => r.id === 'search').depth

  const ruleCfg = () =>
    RuleEngine.rules
      .filter((r) => !r.fixed || r.depth != null)
      .map((r) => ({
        id: r.id,
        on: r.on,
        weight: r.weight,
        vals: r.vals,
        depth: r.depth,
        phase: r.phase,
      }))

  function ruleMove() {
    st.thinking = true
    bump()

    const gen = ++st.gen,
      w = getRW(),
      id = ++rwId,
      t0 = performance.now()

    rwBusy = true

    w.onmessage = (e) => {
      if (e.data.id !== id) return
      rwBusy = false
      if (gen !== st.gen || st.over) return
      st.thk = (st.thk || 0) + performance.now() - t0
      const r = e.data.r
      st.thinking = false
      if (!r) {
        render()
        return
      }

      st.rx = {
        san: r.san,
        score: r.score,
        mate: r.mate,
        parts: r.parts,
        nodes: r.nodes,
        excluded: r.excluded,
      }

      st.why[hist().length] = packWhy(r)
      if (!st.wo && r.parts && r.parts.length) st.wo = r.parts.map((p) => p.id)
      addRt(st.rt, r.times)
      applied(st.game.move(r.move))
    }

    w.postMessage({
      id,
      startFen: st.startFen,
      sans: hist().map((m) => m.san),
      depth: sd(),
      ph: RuleEngine.ph,
      cfg: ruleCfg(),
    })
  }

  async function maybeEngine() {
    if (st.mode !== 'play' || st.over) return
    if (st.game.turn() === st.user) {
      if (E) ruleMove()
      return
    }
    st.thinking = true
    bump()
    const gen = ++st.gen
    const eng = getPlay()
    await eng.ready
    if (gen !== st.gen) return

    const opts =
      st.elo >= MAXE
        ? [
            'setoption name UCI_LimitStrength value false',
            'setoption name Skill Level value 20',
          ]
        : st.elo >= 1320
          ? [
              'setoption name Skill Level value 20',
              'setoption name UCI_LimitStrength value true',
              'setoption name UCI_Elo value ' + st.elo,
            ]
          : [
              'setoption name UCI_LimitStrength value false',
              'setoption name Skill Level value ' +
                Math.round((st.elo - 1000) / 100),
            ]

    const [, inc] = TCS[st.tc]

    const go =
      st.elo < 1320
        ? 'go depth ' + (1 + Math.round((st.elo - 1000) / 100))
        : E
          ? 'go nodes 100000'
          : 'go movetime ' +
            (st.tc === 'none'
              ? st.elo >= MAXE
                ? 5000
                : 1000
              : Math.round(
                  Math.min(
                    2500,
                    Math.max(300, st.clock[st.game.turn()] / 40 + inc * 400),
                  ),
                ))

    const fen = st.game.fen(),
      minThinkMs = E ? 0 : 1000 + Math.random() * 2000,
      thinkStart = performance.now()

    const l = await playSearch(
      eng,
      [...opts, 'position fen ' + fen, go],
      () => gen === st.gen,
    )

    if (!l || gen !== st.gen) return
    st.thinking = false
    const u = l.split(' ')[1]
    if (!u || u === '(none)') {
      render()
      return
    }
    {
      const wt = minThinkMs - (performance.now() - thinkStart)
      if (wt > 0) {
        st.thinking = true
        await new Promise((r) => setTimeout(r, wt))
        if (gen !== st.gen) return
        st.thinking = false
      }
    }

    const mv = st.game.move({
      from: u.slice(0, 2),
      to: u.slice(2, 4),
      promotion: u[4],
    })

    applied(mv)
  }

  let tickT = performance.now()

  setInterval(() => {
    const now = performance.now(),
      dt = now - tickT

    tickT = now
    if (!st.running || st.over || st.tc === 'none') return

    const c = st.game.turn(),
      pc = st.clock[c]

    st.clock[c] -= dt
    if (c === st.user && pc >= 10000 && st.clock[c] < 10000) sfx('time')
    if (st.clock[c] <= 0) {
      st.clock[c] = 0
      finish(c === st.user ? 'Time out, engine wins' : 'Time out, you win')
      return
    }
    bump()
  }, 100)

  function newGame() {
    const g = new Chess()
    st.startFen = STD
    st.mode = 'play'
    st.pre = null
    closePromo()
    st.gen++
    try {
      playEng && playEng.send('stop')
      playEng && playEng.send('ucinewgame')
    } catch (e) {}
    resetVars()
    st.gid = null
    st.hd = null
    st.vs = null
    st.arrows = []
    st.marks = {}
    st.gameElo = st.elo
    st.game = g

    st.user =
      st.colorPick === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : st.colorPick

    if (E && st.match && st.match.first !== 'r')
      st.user =
        st.match.played % 2
          ? st.match.first === 'w'
            ? 'b'
            : 'w'
          : st.match.first
    st.rx = null
    st.flip = st.user === 'b'
    const [base] = TCS[st.tc]
    st.clock = { w: base * 1000, b: base * 1000 }
    st.running = false
    st.over = null
    st.thinking = false
    st.sel = null
    st.view = g.history().length
    st.anal = null
    st.analyzing = false
    st.analGen = (st.analGen || 0) + 1
    st.times = []
    st.thk = 0
    st.turnStart = performance.now()
    st.phase = 'game'
    sfx('game-start', () => chime('start'))
    render()
    maybeEngine()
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
      playEng && playEng.send('stop')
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

  // Best net material the side to move can win by capturing on `sq` (recaptures included, least valuable attacker first); >=0 since it may decline.

  let fq = Promise.resolve()

  function liveClassify(ply, fenB, fenA, mv) {
    const BK = OPENINGS
    if (fenA.split(' ').slice(0, 4).join(' ') in BK) {
      st.fcls[ply] = 'book'
      return
    }
    const tok = st.fTok

    fq = fq
      .then(async () => {
        if (tok !== st.fTok) return
        const eng = getAnal()
        await eng.ready

        const b = await evalPos(eng, fenB, 18, 2),
          a = await evalPos(eng, fenA, 18, 1)

        if (tok !== st.fTok) return

        st.fcls[ply] = classifyMove({
          eB: b.e,
          eA: a.e,
          best: b.u,
          l2: b.lines[1] ? b.lines[1].e : null,
          pvA: a.lines[0] ? a.lines[0].pv : [],
          played: mv.from + mv.to + (mv.promotion || ''),
          mover: mv.color,
          fenB,
          fenA,
        })

        render()
      })
      .catch(() => {})
  }

  const EXC = {}

  let exForm = false,
    exOpen = null

  function exCtx() {
    const a = st.anal,
      i = st.view

    if (!a || !a.done || st.cv >= 0 || i < 1) return null

    const h = hist(),
      m = h[i - 1],
      fb = fenAt(i - 1).fen()

    return { a, i, m, fb, key: fb + '|' + m.san }
  }

  // Explain facts: the code finds the reasons (material, loose pieces, forks, pins, mate, activity), the model only phrases them.

  XD.q = [...XD.b, ...XD.r]

  async function explain() {
    const c = exCtx()
    if (!c) return
    if (!gKey()) {
      exForm = true
      bump()
      return
    }

    const { a, i, m, fb, key } = c,
      cls = a.cls[i],
      best = a.bestUci && a.bestUci[i]

    const played = m.from + m.to + (m.promotion || ''),
      playedIsBest = best === played,
      fa = fenAt(i).fen()

    EXC[key] = { loading: true }
    bump()
    try {
      const eng = getAnal()
      await eng.ready

      const rb = await evalPos(eng, fb, 20, 1, 1500),
        ra = await evalPos(eng, fa, 20, 1, 1500)

      const pvB = (rb.lines[0] && rb.lines[0].pv) || [],
        pvA = (ra.lines[0] && ra.lines[0].pv) || []

      const c = m.color,
        o = XO(c),
        gB = new Chess(fb),
        gA = new Chess(fa),
        F = [],
        label = MARK[cls] ? MARK[cls][1] : 'Move'

      const bm =
        best && !playedIsBest
          ? (() => {
              try {
                return new Chess(fb).move({
                  from: best.slice(0, 2),
                  to: best.slice(2, 4),
                  promotion: best[4],
                })
              } catch (e) {
                return null
              }
            })()
          : null

      F.push(
        `${XC(c)} played ${m.san}, rated "${label}".${bm ? ` The engine's best move was ${bm.san}.` : ''}`,
      )

      const mp = xMotifs(gA, m)
      if (mp.length) F.push(`What ${m.san} does: ${mp.join('; ')}.`)
      const ln = xNew(gA, gB, c)
      if (ln.length)
        F.push(
          `After ${m.san}, ${XC(c)}'s ${ln.map(xNm).join(', ')} ${ln.length > 1 ? 'are' : 'is'} undefended or attacked by a cheaper piece.`,
        )

      const LA = xLine(fb, [m.from + m.to + (m.promotion || ''), ...pvA], c),
        rp = LA.mvs[1]

      if (rp) {
        const mr = xMotifs(rp.g, rp.mv)
        if (mr.length)
          F.push(
            `${XC(o)}'s strongest reply is ${rp.mv.san}: ${mr.join('; ')}.`,
          )
      }
      F.push(`Material after ${m.san} with best play: ${xSum(LA, c)}.`)
      // The best line must start with the analysis' best move: the quick search above can pick a different first move.
      if (bm) {
        const pvBm =
          pvB[0] === best
            ? pvB
            : [
                best,
                ...((
                  (
                    await evalPos(
                      eng,
                      (() => {
                        const t = new Chess(fb)
                        t.move(bm.san)
                        return t.fen()
                      })(),
                      20,
                      1,
                      1500,
                    )
                  ).lines[0] || {}
                ).pv || []),
              ]

        const LB = xLine(fb, pvBm, c),
          b0 = LB.mvs[0]

        if (b0) {
          const mb = xMotifs(b0.g, b0.mv)
          if (mb.length) F.push(`What ${bm.san} would do: ${mb.join('; ')}.`)
          const ob = xNew(b0.g, gB, o)
          if (ob.length)
            F.push(
              `After ${bm.san}, ${XC(o)}'s ${ob.map(xNm).join(', ')} would be undefended or attacked by a cheaper piece.`,
            )
        }
        F.push(`Material after ${bm.san} with best play: ${xSum(LB, c)}.`)
      }

      const em = (e) =>
        e && e.mate !== undefined && e.mate !== 0
          ? e.mate > 0
            ? 'w'
            : 'b'
          : null

      if (em(ra.e))
        F.push(`After ${m.san}, ${XC(em(ra.e))} has a forced checkmate.`)
      if (em(rb.e) === c && em(ra.e) !== c)
        F.push(
          `Before ${m.san}, ${XC(c)} had a forced checkmate and missed it.`,
        )

      F.push(
        `Activity: ${XC(c)} has ${xMob(gA, c)} moves (was ${xMob(gB, c)}), ${XC(o)} has ${xMob(gA, o)} (was ${xMob(gB, o)}). ${XC(c)}'s king pawn shield: ${xShield(gA, c)} pawns (was ${xShield(gB, c)}).`,
      )

      F.push(`Evaluation before: ${evTxt(rb.e)}, after: ${evTxt(ra.e)}.`)

      const prompt = `Chess coach. In at most 2 short sentences of plain English, explain ${bm ? `why ${m.san} is rated "${label}" and why ${bm.san} is better` : `why ${m.san} is a strong move`}.
Rules:
- Give the reason in words: what is won or lost in material, king safety or piece activity.
- No move sequences. Besides ${m.san}${bm ? ' and ' + bm.san : ''}, mention at most one move, and only if it is the key tactic itself.
- Use only the facts below, never invent threats. No evaluation numbers, no filler, never comment on missing information.

Facts:
${F.join('\n')}`

      EXC[key] = { text: await gemini(prompt) }
    } catch (e) {
      EXC[key] = { err: e.message || 'Failed' }
    }
    bump()
  }

  addEventListener('pointerdown', (e) => {
    if (exOpen && !e.target.closest('#plExBody,#plExW')) {
      exOpen = null
      bump()
    }
  })

  async function analyze() {
    let fin
    const done = new Promise((r) => (fin = r))
    try {
      navigator.locks &&
        navigator.locks.request('cc-analysis', () => done).catch(() => {})
    } catch (e) {}
    try {
      return await analyze0()
    } finally {
      fin()
    }
  }

  async function analyze0() {
    const h = hist()
    if (!h.length) return
    resetVars()
    const ag = (st.analGen = (st.analGen || 0) + 1)
    const eng = getAnal()
    await eng.ready
    const a = { bestUci: [], alts: [] }

    const n = h.length,
      L = Math.max(2, SET.lines),
      t0 = performance.now()

    const g = newG()
    const fens = [g.fen()]

    h.forEach((m) => {
      g.move(m.san)
      fens.push(g.fen())
    })

    for (let i = 0; i <= n; i++) {
      if (ag !== st.analGen) return
      st.analyzing = `Analyzing ${i}/${n}`
      bump()
      const r = await evalPos(eng, fens[i], 18, L)
      a[i] = r.e

      a.alts[i] = r.lines
        .map((x) => ({ u: x.pv[0], e: x.e }))
        .filter((x) => x.u)

      const u = r.u
      a.l2 = a.l2 || []
      a.pv = a.pv || []
      a.l2[i] = r.lines[1] ? r.lines[1].e : null
      a.pv[i] = r.lines[0] ? r.lines[0].pv.slice(0, 1) : []
      if (u && i < n) a.bestUci[i + 1] = u
    }
    buildCls(a, h)
    try {
      localStorage.setItem(
        'cc_tpp',
        String((performance.now() - t0) / (n + 1) / lineF(L)),
      )
    } catch (e) {}
    a.done = true
    a.at = Date.now()
    st.anal = a
    st.analyzing = false
    if (st.gid) {
      const L = loadGames(),
        r = L.find((g) => g.id === st.gid)

      if (r) {
        r.anal = packAnal(a)
        saveGames(L)
        bump()
      }
    }
    render()
  }

  function go(n) {
    st.arrows = []
    st.marks = {}
    closePromo()
    if (st.cv >= 0) {
      const b = st.vars[st.cv].base
      st.cv = -1
      st.ck = 0
      st.view = b
    }

    const h = hist(),
      L = h.length,
      v = Math.max(0, Math.min(L, n))

    if (v === st.view + 1) st.anim = { from: h[v - 1].from, to: h[v - 1].to }
    else if (v === st.view - 1) st.anim = { from: h[v].to, to: h[v].from }
    st.view = v
    st.sel = null
    render()
  }

  B.addEventListener('contextmenu', (e) => e.preventDefault())

  const rcCancel = (e) => {
    if (st.promo) {
      st.rcAt = performance.now()
      e.preventDefault()
      closePromo()
      st.sel = null
      render()
      return
    }
    if (!(st.drag || st.sel)) return
    st.rcAt = performance.now()
    e.preventDefault()
    if (st.drag) {
      st.drag.cancel = true
      st.drag.ghost.remove()
      const d = st.drag
      st.drag = null
      st.sel = null
      d.cleanup && d.cleanup()
      render()
    } else {
      st.sel = null
      render()
    }
  }

  addEventListener(
    'mousedown',
    (e) => {
      if (e.button === 2) rcCancel(e)
    },
    true,
  )

  addEventListener(
    'contextmenu',
    (e) => {
      if (st.drag || st.sel || st.promo) rcCancel(e)
    },
    true,
  )

  let spDown = false

  const spOk = () =>
    root.closest('.tabpane').classList.contains('on') &&
    !/INPUT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)

  addEventListener('keydown', (e) => {
    if (e.code === 'Space' && spOk()) {
      e.preventDefault()
      spDown = true
    }
  })

  addEventListener('keyup', (e) => {
    if (e.code === 'Space') spDown = false
    if (e.key === 'Escape' && st.pre) {
      st.pre = null
      render()
    }
  })

  addEventListener('blur', () => {
    spDown = false
  })

  B.addEventListener('mousedown', (e) => {
    if (e.button === 2 && st.pre) {
      st.pre = null
      st.rcAt = performance.now()
      render()
      return
    }
    if (
      e.button !== 2 ||
      performance.now() - st.rcAt < 60 ||
      st.phase !== 'game' ||
      (st.over && !(st.anal && st.anal.done))
    )
      return
    const q = e.target.closest('.sq')
    st.arDown = q ? q.dataset.sq : null
  })

  addEventListener('mousemove', (e) => {
    if (!st.arDown) return

    const t = document.elementFromPoint(e.clientX, e.clientY),
      q = t && t.closest && t.closest('#plB .sq'),
      pv = q && q.dataset.sq !== st.arDown ? st.arDown + q.dataset.sq : null

    if (pv !== (st.arPv || null)) {
      st.arPv = pv
      bump()
    }
  })

  addEventListener('mouseup', (e) => {
    if (e.button !== 2 || !st.arDown) return
    if (st.arPv) {
      st.arPv = null
      bump()
    }

    const t = document.elementFromPoint(e.clientX, e.clientY),
      q = t && t.closest && t.closest('#plB .sq'),
      a = st.arDown

    st.arDown = null
    if (!q) return
    if (q.dataset.sq === a) {
      const c = e.shiftKey || spDown ? 'b' : 'r'
      if (st.marks[a] === c) delete st.marks[a]
      else st.marks[a] = c
      render()
      return
    }

    const k = a + q.dataset.sq,
      i = st.arrows.indexOf(k)

    if (i < 0) st.arrows.push(k)
    else st.arrows.splice(i, 1)
    render()
  })

  B.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    const s0 = (e.target.closest('.sq') || {}).dataset
    if (st.arrows.length || Object.keys(st.marks).length) {
      st.arrows = []
      st.marks = {}
      render()
    }
    const sq = s0 && s0.sq ? B.querySelector(`.sq[data-sq="${s0.sq}"]`) : null
    if (!sq) return
    if (!canEx() && !(live() && (userTurn() || preOn()))) return

    const s = sq.dataset.sq,
      p = act().get(s)

    if (st.sel && st.sel !== s && !mine(p)) {
      if (tryMove(st.sel, s, undefined, true)) return
    }
    if (mine(p)) {
      st.sel = s
      e.preventDefault()
      const img = sq.querySelector('.pc')
      const ghost = img.cloneNode()
      ghost.className = 'pl-ghost'
      const w = sq.getBoundingClientRect().width
      ghost.style.width = ghost.style.height = w + 'px'
      document.body.appendChild(ghost)

      const mvG = (ev) => {
        ghost.style.left = ev.clientX - w / 2 + 'px'
        ghost.style.top = ev.clientY - w / 2 + 'px'
      }

      mvG(e)
      st.drag = { from: s, ghost, moved: false }
      document.documentElement.classList.add('pl-grabbing')
      render()

      const hov = (q) => {
        B.querySelectorAll('.sq.hov').forEach((x) => {
          if (x !== q) x.classList.remove('hov')
        })

        if (q) q.classList.add('hov')
      }

      const move = (ev) => {
        st.drag.moved = true
        mvG(ev)
        const t = document.elementFromPoint(ev.clientX, ev.clientY)
        hov(t && t.closest ? t.closest('#plB .sq') : null)
      }

      const up = (ev) => {
        if (!st.drag || ev.button === 2) return
        hov(null)
        document.documentElement.classList.remove('pl-grabbing')
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', up)
        ghost.remove()
        const d = st.drag
        st.drag = null
        const t = document.elementFromPoint(ev.clientX, ev.clientY)
        const tq = t && t.closest && t.closest('#plB .sq')
        if (tq && tq.dataset.sq !== d.from && d.moved) {
          st.noAnim = true
          if (tryMove(d.from, tq.dataset.sq)) return
          st.noAnim = false
        } else if (
          tq &&
          tq.dataset.sq !== d.from &&
          tryMove(d.from, tq.dataset.sq, undefined, true)
        )
          return
        render()
      }

      st.drag.cleanup = () => {
        hov(null)
        document.documentElement.classList.remove('pl-grabbing')
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', up)
      }

      addEventListener('pointermove', move)
      addEventListener('pointerup', up)
    } else {
      st.sel = null
      st.pre = null
      render()
    }
  })

  addEventListener('keydown', (e) => {
    if (
      !root.closest('.tabpane').classList.contains('on') ||
      (/INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
        document.activeElement.type !== 'range')
    )
      return

    const k = {
      ArrowLeft: () => step(-1),
      ArrowRight: () => step(1),
      Home: () => go(0),
      End: () => go(hist().length),
    }[e.key]

    if (k) {
      e.preventDefault()
      k()
    }
  })

  setLastWin()

  const again = () => {
    if (!(st.match && st.match.par)) stopMatch()
    st.watch = null
    closePromo()
    st.pre = null
    resetVars()
    bump()
    setLastWin()
    st.mode = 'play'
    st.startFen = STD
    st.gen++
    st.analGen = (st.analGen || 0) + 1
    st.phase = 'setup'
    st.game = new Chess()
    st.view = 0
    st.over = null
    st.anal = null
    st.analyzing = false
    st.running = false
    st.sel = null
    render()
  }

  function startMatch() {
    stopMatch()
    st.watch = null
    const par = Math.max(1, Math.min(10, Math.round(+$('plPar').value) || 1))

    st.match = {
      id: Date.now(),
      n: Math.max(1, Math.min(500, +$('plGames').value || 1)),
      played: 0,
      w: 0,
      d: 0,
      l: 0,
      elo: st.elo,
      depth: sd(),
      first: st.colorPick,
      on: true,
      games: [],
      rules: RuleEngine.rules
        .filter((r) => r.fixed || r.on)
        .map((r) =>
          r.depth != null
            ? { id: r.id, name: r.name, depth: r.depth }
            : r.kind
              ? { id: r.id, name: r.name }
              : {
                  id: r.id,
                  name: r.name,
                  weight: r.weight,
                  vals: r.vals,
                  phase: r.phase,
                },
        ),
    }

    putB(st.match)
    if (par > 1) runPar(st.match, par)
    else newGame()
  }

  function stopMatch() {
    const M = st.match
    if (M) {
      M.on = false
      if (M.live) M.live = {}
      if (M.kill) M.kill()
    }
  }

  function showWatch() {
    const M = st.match,
      L = M && M.live && M.live[st.watch]

    if (!L) return
    const g = new Chess()
    L.sans.forEach((m) => g.move(m))

    const follow =
      st.mode !== 'pgn' || st.wKey !== L.idx || st.view >= (st.wLen || 0)

    if (st.wKey !== L.idx) {
      closePromo()
      resetVars()
      st.wKey = L.idx
      st.arrows = []
      st.marks = {}
    }

    const nm = (c) => (c === L.user ? 'Rules engine' : `Stockfish (${M.elo})`),
      w = nm('w'),
      b = nm('b')

    st.mode = 'pgn'
    st.startFen = STD
    st.game = g
    st.user = L.user
    st.flip = L.user === 'b'
    st.gameElo = M.elo
    st.running = false
    st.thinking = false
    st.sel = null
    st.analyzing = false
    st.analGen = (st.analGen || 0) + 1
    st.times = (L.times || []).slice()
    st.phase = 'game'
    st.gid = null
    st.anal = null
    st.title = `Live game ${L.idx + 1}`
    st.vs = { w, b }
    st.hd = { White: w, Black: b, Result: '*' }
    st.over = 'Live game'
    st.wLen = g.history().length
    if (follow) st.view = st.wLen
    render()
  }

  let lastGid = 0

  function runPar(M, N) {
    M.par = true
    M.started = 0
    M.live = {}
    M.ws = []
    M.cfg = ruleCfg()
    M.ph = Object.assign({}, RuleEngine.ph)

    M.kill = () => {
      M.ws.forEach((f) => {
        try {
          f()
        } catch (e) {}
      })

      M.ws = []
    }

    st.phase = 'setup'
    st.mode = 'play'
    render()
    let alive = N

    const slot = async (k) => {
      const sf = makeEngine(SF_PATH),
        rw = newRulesWorker()

      M.ws.push(
        () => sf.kill(),
        () => rw.terminate(),
      )

      await sf.ready
      let rid = 0

      const tick = () => {
        bump()
        if (st.watch === k && st.match === M) showWatch()
      }

      const askRules = (sans) =>
        new Promise((res) => {
          const id = ++rid

          rw.onmessage = (e) => {
            if (e.data.id === id) res(e.data.r)
          }

          rw.postMessage({
            id,
            startFen: STD,
            sans,
            depth: M.depth,
            ph: M.ph,
            cfg: M.cfg,
          })
        })

      const opts =
        M.elo >= 1320
          ? [
              'setoption name Skill Level value 20',
              'setoption name UCI_LimitStrength value true',
              'setoption name UCI_Elo value ' + M.elo,
            ]
          : [
              'setoption name UCI_LimitStrength value false',
              'setoption name Skill Level value ' +
                Math.round((M.elo - 1000) / 100),
            ]

      const go =
        M.elo < 1320
          ? 'go depth ' + (1 + Math.round((M.elo - 1000) / 100))
          : 'go nodes 100000'

      while (M.on && M.started < M.n) {
        let thk = 0

        const why = [],
          rt = {}

        let wo = null

        const tm = [],
          idx = M.started++,
          pub = () => {
            M.live[k] = { idx, user, sans: g.history(), times: tm }
            tick()
          },
          user =
            M.first === 'r'
              ? Math.random() < 0.5
                ? 'w'
                : 'b'
              : idx % 2
                ? M.first === 'w'
                  ? 'b'
                  : 'w'
                : M.first,
          g = new Chess()

        sf.send('ucinewgame')
        while (M.on && !g.isGameOver() && g.history().length < 1000) {
          if (g.turn() === user) {
            const t0 = performance.now(),
              r = await askRules(g.history()),
              dt = performance.now() - t0

            thk += dt
            if (!M.on) return
            if (r) {
              why[g.history().length] = packWhy(r)
              if (!wo && r.parts && r.parts.length)
                wo = r.parts.map((p) => p.id)
              addRt(rt, r.times)
            }
            const mv = (r && r.move) || g.moves({ verbose: true })[0]
            g.move({ from: mv.from, to: mv.to, promotion: mv.promotion })
            tm[g.history().length - 1] = dt
            pub()
          } else {
            await new Promise((r) =>
              setTimeout(
                r,
                sf.seeded ? Math.random() * 30 : k * 20 + Math.random() * 10,
              ),
            )

            sf.seeded = true
            if (!M.on) return

            const t1 = performance.now()

            for (const c of [...opts, 'position fen ' + g.fen(), go]) sf.send(c)

            const l = await sf.wait((x) => x.startsWith('bestmove')),
              dt = performance.now() - t1

            if (!M.on) return
            const u = l.split(' ')[1]
            if (!u || u === '(none)') break
            g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
            tm[g.history().length - 1] = dt
            pub()
          }
        }
        if (!M.on) return
        delete M.live[k]

        let res = '1/2-1/2',
          msg = 'Draw by 50-move rule'

        if (g.isCheckmate()) {
          const youWin = g.turn() !== user
          res = (youWin ? user === 'w' : user !== 'w') ? '1-0' : '0-1'
          msg = youWin ? 'Checkmate, you win' : 'Checkmate, engine wins'
        } else if (g.isStalemate()) msg = 'Draw by stalemate'
        else if (g.isThreefoldRepetition()) msg = 'Draw by repetition'
        else if (g.isInsufficientMaterial()) msg = 'Draw, insufficient material'

        const id = (lastGid = Math.max(Date.now(), lastGid + 1)),
          a = loadGames()

        a.unshift({
          id,
          date: id,
          user,
          elo: M.elo,
          tc: 'none',
          res,
          msg,
          moves: g.history(),
          times: tm.slice(),
          n: idx + 1,
          think: +(thk / 1000).toFixed(1),
          why,
          wo,
          rt: rtR(rt),
        })

        saveGames(a)
        M.thk = (M.thk || 0) + thk / 1000
        M.played++
        if (res === (user === 'w' ? '1-0' : '0-1')) M.w++
        else if (res === '1/2-1/2') M.d++
        else M.l++
        M.games.push(id)
        M.last = id
        putB(M)
        bump()
        render()
      }
      if (--alive === 0) {
        M.on = false
        M.live = {}
        M.kill()
        st.watch = null
        render()
      }
    }

    for (let k = 0; k < N; k++) slot(k)
  }

  function matchNext() {
    const M = st.match
    if (!M || !M.on) return
    const R = RES()
    M.played++
    M.thk = (M.thk || 0) + (st.thk || 0) / 1000
    if (R === (st.user === 'w' ? '1-0' : '0-1')) M.w++
    else if (R === '1/2-1/2') M.d++
    else M.l++
    if (st.gid) {
      M.games.push(st.gid)
      M.last = st.gid
    }
    putB(M)
    bump()
    if (M.played < M.n)
      setTimeout(() => {
        if (M.on && st.match === M) newGame()
      }, 1500)
    else M.on = false
  }

  const BWK = 'cc_bw_' + rootId,
    bwGet = () => {
      try {
        return +localStorage.getItem(BWK) || 0
      } catch (e) {
        return 0
      }
    }

  {
    const sp = $('plSplit')

    sp.addEventListener('dblclick', () => {
      try {
        if (E) {
          const L = root.querySelector('.pl-left'),
            ex = exOf(L)

          localStorage.setItem(BWK, Math.max(240, 850 - ex))
        } else localStorage.removeItem(BWK)
      } catch (e) {}
      fit()
    })

    sp.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      sp.setPointerCapture(e.pointerId)
      sp.classList.add('on')

      const x0 = e.clientX,
        w0 =
          E && st.phase === 'setup'
            ? root.querySelector('.pl-left').offsetWidth - 72
            : B.offsetWidth

      const mv = (ev) => {
        const w = Math.max(240, Math.round(w0 + ev.clientX - x0))
        try {
          localStorage.setItem(BWK, w)
        } catch (er) {}
        fit()
      }

      const up = () => {
        sp.classList.remove('on')
        sp.removeEventListener('pointermove', mv)
        sp.removeEventListener('pointerup', up)
        sp.removeEventListener('pointercancel', up)
      }

      sp.addEventListener('pointermove', mv)
      sp.addEventListener('pointerup', up)
      sp.addEventListener('pointercancel', up)
    })
  }

  const fit = () => {
    const pane = root.closest('.tabpane')
    if (!pane.classList.contains('on')) return

    const L = root.querySelector('.pl-left'),
      side = $('plSide'),
      MV = $('plMoves'),
      mst = MV ? MV.scrollTop : 0

    L.style.width = ''
    side.style.height = ''
    const narrow = innerWidth <= 900

    const wrap = document.querySelector('.wrap'),
      pb = parseFloat(getComputedStyle(wrap).paddingBottom) || 0

    const top =
      L.getBoundingClientRect().top +
      (getComputedStyle(L).position === 'sticky' ? 0 : scrollY)

    const ex = exOf(L),
      avail = root.clientWidth - (narrow ? 0 : 300 + 8 + 13) - ex

    const pref = narrow ? 0 : bwGet()

    let w = Math.floor(
      pref
        ? Math.min(avail, pref)
        : Math.min(avail, narrow ? avail : innerHeight - top - pb),
    )

    w = Math.max(240, w)
    L.style.width = w + ex + 'px'

    requestAnimationFrame(() => {
      const bw = B.getBoundingClientRect().width
      B.style.setProperty('--bs', Math.round((bw / 8) * 0.42) + 'px')
    })

    if (!narrow && st.phase !== 'setup') {
      side.style.height = L.getBoundingClientRect().height + 'px'
      const o = document.documentElement.scrollHeight - innerHeight
      if (o > 0 && !pref) {
        L.style.width = Math.max(240, w - o) + ex + 'px'
        side.style.height = L.getBoundingClientRect().height + 'px'
      }
    }
    if (MV) MV.scrollTop = mst
  }

  addEventListener('resize', fit)
  addEventListener('load', fit)
  if (document.fonts) document.fonts.ready.then(fit)
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => requestAnimationFrame(fit))
    document.querySelectorAll('header,.tabs').forEach((x) => ro.observe(x))
  }

  document
    .querySelectorAll('.tabs button')
    .forEach((b) =>
      b.addEventListener('click', () => requestAnimationFrame(fit)),
    )

  const origRender = render

  // eslint-disable-next-line no-func-assign
  render = function () {
    origRender()
    bump()
    requestAnimationFrame(fit)
  }

  const [base] = TCS[st.tc]
  st.clock = { w: base * 1000, b: base * 1000 }
  render()
  if (E) {
    const gp = new URLSearchParams(location.search).get('game')
    if (gp) openSaved(+gp)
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
    E,
    st,
    SET,
    saveSet,
    bump,
    box: $,
    render: () => render(),
    buildPgn,
    analyze: () => analyze(),
    again,
    start: () => (E ? startMatch() : newGame()),
    nMoves: () => hist().length,
    boardView,
    caps,
    takeAnim: () => {
      const a = st.anim
      st.anim = null
      return a
    },
    hist,
    sOff,
    sNum,
    fenAt,
    plyNo,
    newG,
    whyText,
    go,
    fit: () => fit(),
    importGame,
    cands,
    playCand: (u) => {
      st.hov = null
      playCand(u)
    },
    hover: (u) => {
      if ((u || null) === (st.hov || null)) return
      st.hov = u
      st.anim = null
      render()
    },
    nav: (n) =>
      ({
        first: () => go(0),
        prev: () => step(-1),
        next: () => step(1),
        last: () => go(hist().length),
      })[n](),
    pickVar: (v, k) => {
      st.cv = v
      st.ck = k
      st.arrows = []
      st.marks = {}
      st.sel = null
      closePromo()
      render()
    },
    exState: () => {
      const c = exCtx()

      return {
        ctx: c,
        r: c && EXC[c.key],
        form: exForm && !gKey(),
        open: c && exOpen === c.key,
      }
    },
    exGo: () => {
      const c = exCtx()
      if (!c) return
      const r = EXC[c.key]
      if (r && r.text && exOpen !== c.key) {
        exOpen = c.key
        bump()
        return
      }
      delete EXC[c.key]
      exOpen = c.key
      explain()
    },
    exSave: (v) => {
      if (!v) return
      try {
        localStorage.setItem('cc_gemini_key', v)
      } catch (er) {}
      exForm = false
      const c = exCtx()
      if (c) exOpen = c.key
      explain()
    },
    exForget: () => {
      try {
        localStorage.removeItem('cc_gemini_key')
      } catch (er) {}
      const c = exCtx()
      if (c) delete EXC[c.key]
      exForm = true
      bump()
    },
    pick: (k, v) => {
      st[k] = v
      bump()
    },
    setOpt: (k, v, redraw) => {
      SET[k] = v
      saveSet()
      if (redraw) render()
      else bump()
    },
    flip: () => {
      st.flip = !st.flip
      render()
    },
    resign: () => {
      if (!st.over) finish('You resigned, engine wins')
    },
    setElo: (e) => {
      st.elo = e
      if (E)
        try {
          localStorage.setItem('cc_eng_elo', e)
        } catch (x) {}
      bump()
    },
    linesOpts: () => {
      const n = st.phase === 'game' && hist().length ? hist().length : 40
      if (SET.lines < 2) SET.lines = 2

      return [2, 3, 4, 5].map((k) => {
        const sec = Math.round(((n + 1) * tppBase() * lineF(k)) / 1000)

        const t =
          sec < 60
            ? sec + 's'
            : `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, '0')}s`

        return [k, `${k} (~${t})`]
      })
    },
    stopMatch: () => {
      stopMatch()
      render()
    },
    watch: (k) => {
      st.watch = k
      showWatch()
    },
    ver: () => ver,
    subscribe: (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    loadGames,
    loadB,
    eAv,
    analyzingId: () => (st.analyzing ? st.gid : null),
    open: (id, ply) => {
      openSaved(id)
      if (ply && st.anal) {
        st.view = ply
        render()
      }
    },
    delGame: (id) => {
      dropIds([id])
      bump()
    },
    delGroup: (id) => {
      const B = loadB(),
        b = B.find((x) => x.id === id)

      if (b) {
        if (st.match && st.match.id === id) stopMatch()
        dropIds(b.games || [])
        saveB(B.filter((x) => x.id !== id))
      }
      bump()
    },
    clearAll: () => {
      dropIds(loadGames().map((g) => g.id))
      saveB([])
      bump()
    },
    setMistake: (id, v) => {
      const L = loadGames(),
        g = L.find((x) => x.id === id)

      if (!g) return
      if (v) g.mistake = v
      else delete g.mistake
      saveGames(L)
      bump()
    },
  }
}

export default mountPlay
