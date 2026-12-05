import { useLayoutEffect } from 'react'
import { arrowGeo } from '../play/arrows.js'
import Badge from './Badge.jsx'
import { winp } from '../play/analysis.js'
import { useVer } from './saved.jsx'

const MATE = (
  <span className="sqb kmw">
    <span className="cb kmate">
      <svg viewBox="0 0 24 24">
        <g transform="rotate(180 12 12)" fill="#fff">
          <rect x="11" y="2.5" width="2" height="5.5" rx=".5" />
          <rect x="9" y="4" width="6" height="2" rx=".5" />
          <path d="M4.5 12.5C4.5 9.5 7.5 8.5 9.5 9.5L12 11l2.5-1.5c2-1 5 0 5 3 0 2-1.6 3.7-2.3 5H6.8c-.7-1.3-2.3-3-2.3-5Z" />
          <rect x="6" y="18.6" width="12" height="2.6" rx="1" />
        </g>
      </svg>
    </span>
  </span>
)

function Arrows({ list, flip, pv }) {
  if (!list.length) return null

  return (
    <svg className={'pl-arrow' + (pv ? ' pv' : '')} viewBox="0 0 8 8">
      {list.map((u, i) => {
        const a = arrowGeo(u, flip, pv)

        return (
          <g key={i}>
            <polyline points={a.line} />
            <polygon points={a.head} />
          </g>
        )
      })}
    </svg>
  )
}

function Square({ q, pk }) {
  return (
    <div className={q.cls} data-sq={q.s}>
      {q.mark && <span className={'mkq ' + q.mark}></span>}
      {q.pc && (
        // A new img for every new position, so a move animation never leaves styles behind; the clock ticks do not touch it.
        <img
          key={pk}
          className={'pc' + (q.ghost ? ' ghosted' : '')}
          draggable="false"
          src={q.pc}
          alt=""
        />
      )}
      {q.dest && <span className={q.dest}></span>}
      {q.bc && (
        <span className="sqb">
          <Badge c={q.bc} />
        </span>
      )}
      {q.mate && MATE}
      {q.rk && <span className="crd rk">{q.rk}</span>}
      {q.fl && <span className="crd fl">{q.fl}</span>}
    </div>
  )
}

export default function Board({ api }) {
  useVer(api)

  const v = api.boardView(),
    st = api.st

  // Slide the moved piece from its old square.
  useLayoutEffect(() => {
    const an = api.takeAnim()
    if (!an) return

    const B = api.box('plB'),
      t = B.querySelector(`.sq[data-sq="${an.to}"] .pc`),
      fs = B.querySelector(`.sq[data-sq="${an.from}"]`),
      ts = B.querySelector(`.sq[data-sq="${an.to}"]`)

    if (!(t && fs && ts)) return

    const a = fs.getBoundingClientRect(),
      b = ts.getBoundingClientRect()

    t.style.transition = 'none'
    t.style.transform = `translate(${a.left - b.left}px,${a.top - b.top}px)`
    t.style.zIndex = 5
    t.getBoundingClientRect()
    t.style.transition = 'transform .15s ease-out'
    t.style.transform = ''

    // After the slide the piece goes back under the arrows and badges.
    let tm = 0

    const end = () => {
      clearTimeout(tm)
      t.removeEventListener('transitionend', end)
      t.style.transition = ''
      t.style.zIndex = ''
    }

    t.addEventListener('transitionend', end)
    tm = setTimeout(end, 200)
  })

  return (
    <>
      {v.sqs.map((q) => (
        <Square key={q.s} q={q} pk={v.pk} />
      ))}
      <Arrows list={v.arrows} flip={st.flip} />
      {v.pv && <Arrows list={[v.pv]} flip={st.flip} pv />}
    </>
  )
}

export function Caps({ api, side }) {
  useVer(api)

  const c = api.caps(side)
  if (!c) return null

  return (
    <>
      {c.imgs.map((x, i) => (
        <img key={i} className={x.cls} src={x.src} alt="" />
      ))}
      {c.d > 0 && <span className="cpd">+{c.d}</span>}
    </>
  )
}

export function EvalBar({ api }) {
  useVer(api)

  const st = api.st,
    e = st.bar

  let pct = 50,
    txt = ''

  if (e) {
    if (e.mate !== undefined) {
      pct = e.mate > 0 ? 100 : e.mate < 0 ? 0 : e.cp > 0 ? 100 : 0
      txt = e.mate === 0 ? '#' : 'M' + Math.abs(e.mate)
    } else {
      pct = winp(e.cp)
      txt = (Math.abs(e.cp) / 100).toFixed(1)
    }
  }

  return (
    <>
      <div className="w" style={e ? { height: pct + '%' } : undefined}></div>
      <div className={e ? 'v ' + (pct >= 50 ? 'bot' : 'top') : 'v'}>{txt}</div>
    </>
  )
}

export function Promo({ api }) {
  useVer(api)

  const p = api.st.promo

  if (!p) return null

  return p.btns.map((b) => (
    <button
      key={b.p}
      data-p={b.p}
      style={{ left: b.left, top: b.top, width: b.size, height: b.size }}
    >
      <img src={b.src} alt="" />
    </button>
  ))
}
