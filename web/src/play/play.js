import { Chess } from '../engine/chess.js'
import RuleEngine from '../engine/rules.js'
import PIECES from '../data/pieces.js'
import { makeEngine, playSearch } from '../engine/stockfish.js'
import { gKey } from './explain.js'
import { createSound } from './sound.js'
import { lineF, MAXE, packWhy, addRt } from './format.js'
import { SF_PATH, newRulesWorker } from './workers.js'
import makeGames from './games.js'
import makeAnalyze from './analyze.js'
import makeInput from './input.js'
import makeMatch from './match.js'
import makeLayout from './layout.js'

// Adds a part's names to the shared context, getters kept.
const share = (C, o) => (
  Object.defineProperties(C, Object.getOwnPropertyDescriptors(o)),
  o
)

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
      // Pieces are drawn again only when the shown position or the side changes.
      pk: g.fen() + (st.flip ? ' f' : ''),
      arrows: st.hov ? [st.hov] : [...(au ? [au] : []), ...st.arrows],
      pv: st.arPv,
    }
  }

  function render() {
    renderEval()
    bump()
    requestAnimationFrame(() => fit())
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

  // Shared with the split-out parts below.
  const C = {
    $,
    B,
    E,
    SET,
    STD,
    TCS,
    act,
    bump,
    canEx,
    closePromo,
    exOf,
    fenAt,
    getAnal,
    gk,
    go,
    hist,
    live,
    mine,
    newG,
    newGame,
    get playEng() {
      return playEng
    },
    set playEng(v) {
      playEng = v
    },
    plyNo,
    preOn,
    render,
    resetVars,
    root,
    rootId,
    get ruleCfg() {
      return ruleCfg
    },
    get sd() {
      return sd
    },
    st,
    step,
    tryMove,
    userTurn,
  }

  const {
    buildPgn,
    dropIds,
    importGame,
    loadB,
    loadGames,
    openSaved,
    putGame,
    saveB,
    setLastWin,
    storeGame,
    whyText,
  } = share(C, makeGames(C))

  const subs = new Set()

  let ver = 0

  function bump() {
    ver++
    subs.forEach((f) => f())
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

  // On time out the opponent wins only if it can still mate: not with a lone king, and not with one knight or bishop against a lone king.
  const canMate = (w) => {
    const n = { w: [], b: [] }

    st.game.board().forEach((r) =>
      r.forEach((p) => {
        if (p && p.type !== 'k') n[p.color].push(p.type)
      }),
    )

    const me = n[w],
      op = n[w === 'w' ? 'b' : 'w']

    if (!me.length) return false
    return !(me.length === 1 && 'nb'.includes(me[0]) && !op.length)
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

      finish(
        canMate(c === 'w' ? 'b' : 'w')
          ? c === st.user
            ? 'Time out, engine wins'
            : 'Time out, you win'
          : 'Draw, time out with insufficient material',
      )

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

  const { EXC, analyze, exCtx, explain, liveClassify } = share(
    C,
    makeAnalyze(C),
  )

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

  share(C, makeInput(C))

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

  const { matchNext, showWatch, startMatch, stopMatch } = share(C, makeMatch(C))

  const { fit } = share(C, makeLayout(C))

  const [base] = TCS[st.tc]
  st.clock = { w: base * 1000, b: base * 1000 }
  render()
  if (E) {
    const gp = new URLSearchParams(location.search).get('game')
    if (gp) openSaved(+gp)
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
        form: C.exForm && !gKey(),
        open: c && C.exOpen === c.key,
      }
    },
    exGo: () => {
      const c = exCtx()
      if (!c) return
      const r = EXC[c.key]
      if (r && r.text && C.exOpen !== c.key) {
        C.exOpen = c.key
        bump()
        return
      }
      delete EXC[c.key]
      C.exOpen = c.key
      explain()
    },
    exSave: (v) => {
      if (!v) return
      try {
        localStorage.setItem('cc_gemini_key', v)
      } catch (er) {}
      C.exForm = false
      const c = exCtx()
      if (c) C.exOpen = c.key
      explain()
    },
    exForget: () => {
      try {
        localStorage.removeItem('cc_gemini_key')
      } catch (er) {}
      const c = exCtx()
      if (c) delete EXC[c.key]
      C.exForm = true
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
    analyzingId: () => (st.analyzing ? st.gid : null),
    open: (id, ply) => openSaved(id, ply),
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
      // A running match stops first, so it does not bring its group back.
      if (st.match && st.match.on) st.match.par ? stopMatch() : again()
      dropIds(loadGames().map((g) => g.id))
      saveB([])
      bump()
    },
    setMistake: (id, v) => {
      const g = loadGames().find((x) => x.id === id)

      if (!g) return
      if (v) g.mistake = v
      else delete g.mistake
      putGame(g)
      bump()
    },
  }
}

export default mountPlay
