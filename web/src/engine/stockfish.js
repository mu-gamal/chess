import { Chess } from './chess.js'

export function makeEngine(path) {
  const w = new Worker(path)
  let lis = []

  w.onmessage = (e) => {
    const l = typeof e.data === 'string' ? e.data : String(e.data)
    lis.slice().forEach((f) => f(l))
  }

  const send = (c) => w.postMessage(c)

  const wait = (test) =>
    new Promise((res) => {
      const f = (l) => {
        if (test(l)) {
          lis = lis.filter((x) => x !== f)
          res(l)
        }
      }

      lis.push(f)
    })

  const ready = (async () => {
    send('uci')
    await wait((l) => l === 'uciok')
    send('isready')
    await wait((l) => l === 'readyok')
  })()

  return {
    send,
    wait,
    ready,
    kill: () => w.terminate(),
    on: (f) => {
      lis.push(f)
      return () => {
        lis = lis.filter((x) => x !== f)
      }
    },
  }
}

export function playSearch(eng, cmds, still) {
  const run = async () => {
      if (!still()) return null
      cmds.forEach((c) => eng.send(c))
      return eng.wait((x) => x.startsWith('bestmove'))
    },
    p = (eng.q || Promise.resolve()).then(run, run)

  eng.q = p.catch(() => {})
  return p
}

export function evalPos(eng, fen, depth, mpv, tm) {
  const run = () => evalPos0(eng, fen, depth, mpv, tm),
    p = (eng.q || Promise.resolve()).then(run, run)

  eng.q = p.catch(() => {})
  return p
}

export async function evalPos0(eng, fen, depth, mpv, tm) {
  const pos = new Chess(fen)

  const stm = pos.turn(),
    sgn = stm === 'w' ? 1 : -1

  if (pos.isCheckmate())
    return { e: { mate: 0, cp: stm === 'w' ? -100000 : 100000 }, lines: [] }
  if (pos.isDraw()) return { e: { cp: 0 }, lines: [] }
  mpv = Math.min(mpv || 1, pos.moves().length)
  eng.send('setoption name UCI_LimitStrength value false')
  eng.send('setoption name MultiPV value ' + mpv)
  eng.send('position fen ' + fen)
  eng.send('go depth ' + depth + (tm ? ' movetime ' + tm : ''))
  const L = []

  const off = eng.on((l) => {
    if (l.startsWith('info') && l.includes(' score ') && !l.includes('bound')) {
      const k = +(l.match(/ multipv (\d+)/) || [0, 1])[1]
      L[k - 1] = l
    }
  })

  const bl = await eng.wait((l) => l.startsWith('bestmove'))
  off()

  const pe = (l) => {
    const m = l && l.match(/score (cp|mate) (-?\d+)/)
    if (!m) return { cp: 0 }
    const v = +m[2]
    return m[1] === 'mate'
      ? { mate: v * sgn, cp: (v > 0 ? 1 : -1) * sgn * 100000 }
      : { cp: v * sgn }
  }

  const lines = L.filter(Boolean).map((l) => ({
    e: pe(l),
    pv: (l.match(/ pv (.*)$/) || [0, ''])[1].split(' ').filter(Boolean),
  }))

  const u = bl.split(' ')[1]
  return {
    e: lines[0] ? lines[0].e : { cp: 0 },
    u: u && u !== '(none)' ? u : null,
    lines,
  }
}
