import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { winp, gameAcc } from '../play/analysis.js'
import { sfN, fmtEv, FIG } from '../play/format.js'
import { MARK } from '../play/badges.js'
import Badge from './Badge.jsx'
import { useVer } from './saved.jsx'

const W = 300,
  H = 70

const METRICS = [
  ['bril', 'Brilliant'],
  ['great', 'Great'],
  ['best', 'Best'],
  ['good', 'Good'],
  ['inacc', 'Inaccuracies'],
  ['blun', 'Blunders'],
]

const TOP = new Set(['book', 'best', 'bril', 'great'])

const evs = (e) =>
  !e
    ? ''
    : e.mate !== undefined
      ? e.mate === 0
        ? '#'
        : (e.cp > 0 ? '+' : '-') + 'M' + Math.abs(e.mate)
      : (e.cp >= 0 ? '+' : '-') + (Math.abs(e.cp) / 100).toFixed(1)

function Graph({ api, a, n }) {
  const st = api.st,
    h = api.hist(),
    svg = useRef(null),
    tip = useRef(null),
    [hov, setHov] = useState(null)

  const pts = []
  for (let i = 0; i <= n; i++) {
    const e = a[i]

    const p = e
      ? e.mate !== undefined
        ? e.cp > 0
          ? 100
          : 0
        : winp(e.cp)
      : 50

    pts.push([n ? (i / n) * W : 0, H - (p / 100) * H])
  }

  const line = pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '),
    x = n ? (st.view / n) * W : 0,
    hx = hov != null && n ? (hov / n) * W : 0

  const at = (ev) => {
    const r = svg.current.getBoundingClientRect()
    return Math.max(
      0,
      Math.min(n, Math.round(((ev.clientX - r.left) / r.width) * n)),
    )
  }

  // Place the tooltip over the hovered point, inside the card.
  useLayoutEffect(() => {
    const T = tip.current
    if (hov == null || !n) return

    const r = svg.current.getBoundingClientRect()
    T.style.left = '0px'

    const pr = T.parentElement.getBoundingClientRect(),
      px = r.left - pr.left + (hov / n) * r.width,
      tw = Math.ceil(T.getBoundingClientRect().width)

    T.style.left =
      Math.floor(Math.max(0, Math.min(pr.width - tw - 2, px - tw / 2))) + 'px'

    T.style.top = r.top - pr.top - T.offsetHeight - 6 + 'px'
  })

  const c = hov != null ? a.cls[hov] : null,
    mv =
      hov == null
        ? ''
        : hov
          ? `${api.plyNo(hov)}${h[hov - 1].color === 'w' ? '.' : '...'} ${h[hov - 1].san}`
          : 'Start'

  return (
    <>
      <svg
        id="plGraph"
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        onMouseMove={(e) => n && setHov(at(e))}
        onMouseLeave={() => setHov(null)}
        onClick={(e) => api.go(at(e))}
      >
        <polygon className="g-area" points={`0,${H} ${line} ${W},${H}`} />
        <line className="g-mid" x1="0" y1={H / 2} x2={W} y2={H / 2} />
        <polyline className="g-line" points={line} />
        <line className="g-cur" x1={x} y1="0" x2={x} y2={H} />
        <line
          className="g-hov"
          id="gHov"
          x1={hx}
          y1="0"
          x2={hx}
          y2={H}
          style={hov == null ? { display: 'none' } : undefined}
        />
      </svg>
      <div
        className={'pl-tip' + (hov != null ? ' on' : '')}
        id="plTip"
        ref={tip}
      >
        {hov != null && (
          <>
            {hov > 0 && c && <Badge c={c} />}
            <b>{mv}</b>
            <span className="tpe">{evs(a[hov])}</span>
          </>
        )}
      </div>
    </>
  )
}

// The model's answer: **bold** parts and line breaks.
function ExText({ t }) {
  return t.split(/\n+/).map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line
        .split(/\*\*(.+?)\*\*/g)
        .map((p, j) => (j % 2 ? <b key={j}>{p}</b> : p))}
    </Fragment>
  ))
}

function Explain({ api }) {
  const x = api.exState(),
    key = useRef(null)

  if (!x.ctx)
    return [
      <div key="w" className="pl-exw" id="plExW"></div>,
      <div key="b" className="pl-explain-body" id="plExBody"></div>,
    ]

  const r = x.r,
    open = x.open

  let w = null,
    body = null

  if (x.form) {
    body = (
      <>
        <div className="ex-k">
          <input
            className="pl-in"
            id="exKey"
            ref={key}
            type="password"
            placeholder="Gemini API key"
            spellCheck="false"
          />
          <button
            className="pl-btn"
            id="exSave"
            onClick={() => api.exSave(key.current.value.trim())}
          >
            Save
          </button>
        </div>
        <a
          className="ex-l"
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noopener"
        >
          Get a free key from Google AI Studio
        </a>
      </>
    )
  } else if (!r)
    w = (
      <button className="pl-btn ex-b" id="exGo" onClick={api.exGo}>
        Explain
      </button>
    )
  else if (r.loading)
    w = (
      <button className="pl-btn ex-b" disabled>
        Thinking…
      </button>
    )
  else if (r.err) {
    w = (
      <>
        <button className="pl-btn ex-b" id="exGo" onClick={api.exGo}>
          Try again
        </button>
        {/key/i.test(r.err) && (
          <button className="pl-btn ex-b" id="exForget" onClick={api.exForget}>
            Change key
          </button>
        )}
      </>
    )

    if (open) body = <div className="ex-t error">{r.err}</div>
  } else {
    w = (
      <button className="pl-btn ex-b" id="exGo" onClick={api.exGo}>
        {open ? 'Explain again' : 'Explain'}
      </button>
    )

    if (open)
      body = (
        <div className="ex-t">
          <ExText t={r.text} />
        </div>
      )
  }

  return (
    <>
      <div className="pl-exw" id="plExW">
        {w}
      </div>
      <div className="pl-explain-body" id="plExBody">
        {body}
      </div>
    </>
  )
}

function Cands({ api, a, i }) {
  const list = i > 0 ? api.cands(a, i) : []

  return (
    <div
      className="pl-cands"
      id="plCands"
      onMouseOut={(e) => {
        const to =
          e.relatedTarget &&
          e.relatedTarget.closest &&
          e.relatedTarget.closest('.cand')

        if (!to) api.hover(null)
      }}
    >
      {list.map((x) => (
        <button
          key={x.u}
          className="cand"
          data-u={x.u}
          onMouseOver={() => api.hover(x.u)}
          onClick={() => api.playCand(x.u)}
        >
          <span className="cev">{fmtEv(x.e)}</span>
          <span className="csan">
            {x.fig && <span className="fig">{FIG[x.fig]}</span>}
            {x.san}
          </span>
        </button>
      ))}
    </div>
  )
}

function Summary({ api, a }) {
  const st = api.st,
    h = api.hist(),
    n = h.length,
    AC = gameAcc(a, h)

  const sides = [
    ['White', 'w'],
    ['Black', 'b'],
  ]

  const rows = sides.map(([label, color]) => {
    const counts = Object.fromEntries(METRICS.map(([key]) => [key, 0]))
    for (let i = 1; i <= n; i++)
      if (h[i - 1].color === color && counts[a.cls[i]] !== undefined)
        counts[a.cls[i]]++

    const player =
      (st.vs && st.vs[color]) ||
      (st.hd && st.hd[label]) ||
      (st.mode === 'play' && st.user !== color
        ? `Stockfish (${sfN(st.gameElo || st.elo)})`
        : 'You')

    return { color, player, counts, acc: AC[color] }
  })

  return (
    <div className="pl-sum" id="plSum">
      <div className="pl-sum-frame">
        <table className="pl-sum-table">
          <thead>
            <tr>
              <th aria-label="Player"></th>
              <th className="acc" title="Accuracy">
                <span className="pl-sum-label">Accuracy</span>
              </th>
              {METRICS.map(([key, name]) => (
                <th key={key} className={key} title={name}>
                  <span className="pl-sum-label">{name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.color}>
                <th className={r.color === 'w' ? 'pw' : 'pb'} title={r.player}>
                  {r.player}
                </th>
                <td className="acc">
                  {r.acc == null ? '–' : r.acc.toFixed(1)}
                </td>
                {METRICS.map(([key]) => (
                  <td key={key} className={key}>
                    {r.counts[key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default function AnalCard({ api }) {
  useVer(api)

  const st = api.st,
    a = st.anal,
    on = !!(a && a.done)

  if (!on) return null

  const i = st.view,
    c = a.cls[i],
    bm = a.bestSan[i],
    cand = i > 0 ? api.cands(a, i) : []

  return (
    <div className="pl-card pl-anal" id="plAnal">
      <Graph api={api} a={a} n={api.hist().length} />
      <div className="pl-move-head">
        <div className="pl-best" id="plBest">
          {i > 0 && c && (
            <>
              <Badge c={c} />
              <span className={c}>{MARK[c][1]}</span>
              {!cand.length && !TOP.has(c) && bm && (
                <>
                  , best was <b>{bm}</b>
                </>
              )}
            </>
          )}
        </div>
        <Explain api={api} />
      </div>
      <Cands api={api} a={a} i={i} />
      <Summary api={api} a={a} />
    </div>
  )
}
