import { Fragment, useEffect, useLayoutEffect, useRef } from 'react'
import OPENINGS from '../data/openings.js'
import { fmtT } from '../play/format.js'
import { badge } from '../play/badges.js'
import { bindTip } from '../play/tip.js'
import { useVer } from './saved.jsx'

const GL = {
  w: { n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
  b: { n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' },
}

const SHOWN = new Set(['best', 'blun', 'bril', 'great'])

const NAV = [
  [
    'first',
    'First',
    'M18.4 6.4 17 5l-7 7 7 7 1.4-1.4L12.8 12zM11.4 6.4 10 5l-7 7 7 7 1.4-1.4L5.8 12z',
  ],
  ['prev', 'Previous', 'M15.4 6.4 14 5l-7 7 7 7 1.4-1.4L9.8 12z'],
  ['next', 'Next', 'M8.6 17.6 10 19l7-7-7-7-1.4 1.4 5.6 5.6z'],
  [
    'last',
    'Last',
    'M5.6 17.6 7 19l7-7-7-7-1.4 1.4 5.6 5.6zM12.6 17.6 14 19l7-7-7-7-1.4 1.4 5.6 5.6z',
  ],
]

function opening(api, h) {
  const g = api.newG()

  let nm = ''
  for (const m of h) {
    g.move(m.san)
    const k = g.fen().split(' ').slice(0, 4).join(' ')
    if (OPENINGS[k]) nm = OPENINGS[k]
  }
  return nm
}

function Cell({ api, h, j }) {
  const st = api.st

  if (j < 0 || j >= h.length) return <span className="mvc empty"></span>
  const m = h[j]

  const c =
    st.mode === 'fen'
      ? st.fcls[j + 1] || null
      : st.anal && st.anal.cls
        ? st.anal.cls[j + 1]
        : null

  const isFig = m.piece !== 'p' && !m.san.startsWith('O-'),
    wy = st.why && st.why[j]

  return (
    <span
      className={'mvc' + (c ? ' t-' + c : '')}
      data-ply={j + 1}
      data-tip={wy != null ? api.whyText(wy, st.wo) : undefined}
      onClick={() => api.go(j + 1)}
    >
      <span
        className="cbs"
        dangerouslySetInnerHTML={{ __html: SHOWN.has(c) ? badge(c) : '' }}
      ></span>
      <span className={'mvx' + (st.cv < 0 && st.view === j + 1 ? ' cur' : '')}>
        {isFig && <span className="fig">{GL[m.color][m.piece]}</span>}
        {isFig ? m.san.slice(1) : m.san}
      </span>
    </span>
  )
}

function Time({ api, h, j, mx }) {
  const t = api.st.times[j]
  if (j < 0 || j >= h.length || t === undefined)
    return <span className="tb"></span>

  return (
    <span className="tb">
      <span className="tbw">
        <span
          className={'tbar ' + h[j].color}
          style={{ width: Math.max(4, Math.round((t / mx) * 100)) + '%' }}
        ></span>
      </span>
      <span className="tv">{fmtT(t)}</span>
    </span>
  )
}

function Variation({ api, v, vi }) {
  const st = api.st,
    t0 = api.fenAt(v.base).turn()

  return (
    <div className="mvvar">
      {v.moves.map((m, t) => {
        const w = (t0 === 'w') === (t % 2 === 0),
          num = api.plyNo(v.base + 1 + t)

        return (
          <Fragment key={t}>
            {w ? (
              <span className="vn">{num}.</span>
            ) : t === 0 ? (
              <span className="vn">{num}...</span>
            ) : null}
            <span
              className={'vm' + (st.cv === vi && st.ck === t + 1 ? ' cur' : '')}
              data-v={vi}
              data-k={t + 1}
              onClick={() => api.pickVar(vi, t + 1)}
            >
              {m}
            </span>
          </Fragment>
        )
      })}
    </div>
  )
}

export default function MoveList({ api }) {
  useVer(api)

  const st = api.st,
    h = api.hist(),
    mv = useRef(null)

  useEffect(() => {
    if (api.E) return bindTip(mv.current)
  }, [api])

  // Keep the current move in view, or follow the last move.
  useLayoutEffect(() => {
    const el = mv.current,
      cur = el.querySelector('.cur')

    if (cur) {
      const r = (cur.closest('.mvr,.mvvar') || cur).getBoundingClientRect(),
        b = el.getBoundingClientRect()

      if (r.top < b.top) el.scrollTop -= b.top - r.top
      else if (r.bottom > b.bottom) el.scrollTop += r.bottom - b.bottom
    } else if (st.cv < 0 && st.view === h.length) el.scrollTop = el.scrollHeight
  })

  const mx = Math.max(1, ...st.times.filter((x) => x !== undefined)),
    o = api.sOff(),
    n0 = api.sNum(),
    nm = opening(api, h),
    rows = []

  const vars = (test) =>
    st.vars.map((v, vi) =>
      test(v) ? <Variation key={'v' + vi} api={api} v={v} vi={vi} /> : null,
    )

  for (let k = 0; k < h.length + o; k += 2) {
    const a = k - o,
      b = k + 1 - o

    rows.push(
      <div key={k} className={'mvr' + ((k / 2) % 2 ? ' alt' : '')}>
        <span className="mvn">{n0 + k / 2}.</span>
        <Cell api={api} h={h} j={a} />
        <Cell api={api} h={h} j={b} />
        <span className="mvts">
          <Time api={api} h={h} j={a} mx={mx} />
          <Time api={api} h={h} j={b} mx={mx} />
        </span>
      </div>,
      ...vars((v) => v.base === a || v.base === b),
    )
  }

  return (
    <>
      <div
        className="pl-open"
        id="plOpen"
        style={nm ? undefined : { display: 'none' }}
      >
        {nm}
      </div>
      <div className="pl-mv" id="plMoves" ref={mv}>
        {rows}
        {vars((v) => v.base >= h.length)}
      </div>
      <div className="pl-nav">
        {NAV.map(([n, t, d]) => (
          <button key={n} data-n={n} title={t} onClick={() => api.nav(n)}>
            <svg viewBox="0 0 24 24">
              <path d={d} />
            </svg>
          </button>
        ))}
      </div>
    </>
  )
}
