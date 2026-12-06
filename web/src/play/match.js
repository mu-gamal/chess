import { Chess } from '../engine/chess.js'
import RuleEngine from '../engine/rules.js'
import { makeEngine } from '../engine/stockfish.js'
import { rtR, packWhy, addRt } from './format.js'
import { SF_PATH, newRulesWorker } from './workers.js'

export default function makeMatch(C) {
  const {
    $,
    RES,
    STD,
    bump,
    closePromo,
    newGame,
    putB,
    render,
    resetVars,
    ruleCfg,
    putGame,
    sd,
    st,
  } = C

  // Moves arrive many times a second; the page redraws at most once a second.
  let bumpT = 0

  const slowBump = () => {
    if (bumpT) return

    bumpT = setTimeout(() => {
      bumpT = 0
      bump()
    }, 1000)
  }

  function startMatch() {
    stopMatch()
    st.watch = null
    const par = Math.max(1, Math.min(10, Math.round(+$('plPar').value) || 1))

    st.match = {
      id: Date.now(),
      n: Math.max(1, Math.min(1000, +$('plGames').value || 1)),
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
        slowBump()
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
        else if (!g.isDrawByFiftyMoves())
          msg =
            g.history().length >= 1000
              ? 'Draw, move limit reached'
              : 'Draw, engine returned no move'

        const id = (lastGid = Math.max(Date.now(), lastGid + 1))

        putGame({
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

  return { matchNext, showWatch, startMatch, stopMatch }
}
