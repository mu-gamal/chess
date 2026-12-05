import { Chess } from '../engine/chess.js'
import OPENINGS from '../data/openings.js'
import { evalPos } from '../engine/stockfish.js'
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
import { lineF } from './format.js'
import { MARK } from './badges.js'

export default function makeAnalyze(C) {
  const {
    SET,
    buildCls,
    bump,
    fenAt,
    getAnal,
    hist,
    loadGames,
    newG,
    packAnal,
    render,
    resetVars,
    saveGames,
    st,
  } = C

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

  return {
    EXC,
    analyze,
    exCtx,
    get exForm() {
      return exForm
    },
    set exForm(v) {
      exForm = v
    },
    get exOpen() {
      return exOpen
    },
    set exOpen(v) {
      exOpen = v
    },
    explain,
    liveClassify,
  }
}
