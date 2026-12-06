import { useLayoutEffect, useRef, useState } from 'react'
import { MAXE, sfN, fmtDur, perfOf, addRt } from '../play/format.js'
import LevelIcon, { Vs } from './LevelIcon.jsx'
import { useVer, dayOf, resOf, movesTxt, DelBtn } from './saved.jsx'

const LIM = 20,
  LONG = 100

const isLong = (g) => Math.ceil(g.moves.length / 2) > LONG,
  FLT = {
    d: (g) => resOf(g) === 'd',
    l: (g) => resOf(g) === 'l',
    long: isLong,
  }

const REASONS = [
  [/repetition/, 'Repetition'],
  [/50-move/, '50-move rule'],
  [/stalemate/, 'Stalemate'],
  [/insufficient/, 'Insufficient material'],
  [/resign/i, 'Resigned'],
  [/time/i, 'Time'],
]

const reason = (g) => {
  const m = g.msg || '',
    r = REASONS.find(([re]) => re.test(m))

  return r && <span className="grs">{r[1]}</span>
}

const S = ({ k, v }) => (
  <span>
    {k} <b>{v}</b>
  </span>
)

const pad = (v) => String(v).padStart(2, '0')

function Players({ g, emoji }) {
  if (g.kind === 'pgn') return <Vs w={g.white} b={g.black} />

  const sf = (
    <>
      <LevelIcon e={g.elo} emoji={emoji} />
      Stockfish ({sfN(g.elo)})
    </>
  )

  return g.user === 'w' ? <Vs w="You" b={sf} /> : <Vs w={sf} b="You" />
}

function Row({ g, n, api, ask, setAsk }) {
  const E = api.E

  const r = resOf(g),
    rs =
      g.kind === 'pgn'
        ? g.res === '1/2-1/2'
          ? '½'
          : g.res === '*'
            ? '–'
            : g.res
        : { w: 'W', l: 'L', d: 'D', u: '–' }[r]

  return (
    <div className="pl-gi" data-gid={g.id}>
      {n ? <span className="gnum">{n}</span> : null}
      <span className={g.kind === 'pgn' ? 'gr gr-p' : 'gr r-' + r}>{rs}</span>
      <span className="gm">
        <Players g={g} emoji={api.SET.icons === 'emoji'} /> · {movesTxt(g)}
      </span>
      {g.kind !== 'pgn' && E && reason(g)}
      {(g.kind === 'pgn' || E) && g.think != null && (
        <span className="gt">{g.think}s</span>
      )}
      <span className="gd">{dayOf(g.date)}</span>
      <DelBtn id={g.id} ask={ask} setAsk={setAsk} onYes={api.delGame} />
    </div>
  )
}

function Group({ b, byId, api, ask, setAsk, bAsk, setBAsk, open, setOpen }) {
  const d = new Date(b.date),
    gs = (b.games || []).map((x) => byId.get(x)).filter(Boolean),
    end = b.last || Math.max(0, ...gs.map((g) => g.date)),
    th = gs.filter((g) => g.think != null)

  const [f, setF] = useState('all'),
    rt = {}

  // The rules and the games are drawn only while the group is open.
  if (open)
    gs.forEach((g) => {
      if (g.rt) addRt(rt, g.rt)
    })

  const tt = rt.total || 0

  const share = (x) => {
    if (!(tt > 0)) return null
    if (x.id === 'search') {
      const used = Object.entries(rt)
        .filter(([k]) => k !== 'total')
        .reduce((a, [, v]) => a + v, 0)

      return (
        <span
          className="rtp"
          title="Share of thinking time (everything not counted in the other rules)"
        >
          {Math.round((1 - used / tt) * 1000) / 10}%
        </span>
      )
    }
    if (x.id && rt[x.id] != null)
      return (
        <span className="rtp" title="Share of thinking time">
          {Math.round((rt[x.id] / tt) * 1000) / 10}%
        </span>
      )
    return null
  }

  return (
    <div className="eng-bw">
      <details
        className="eng-b"
        data-bid={b.id}
        open={open}
        onToggle={(e) => setOpen(b.id, e.currentTarget.open)}
      >
        <summary>
          <span className="gd">
            {dayOf(b.date)} {pad(d.getHours())}:{pad(d.getMinutes())}
          </span>
          <S k="SF" v={b.elo} />
          <S k="Depth" v={b.depth} />
          <S k="Games" v={`${b.played}/${b.n}`} />
          <S k="W" v={b.w} />
          <S k="D" v={b.d} />
          <S k="L" v={b.l} />
          <S
            k="Score"
            v={
              b.played
                ? Math.round(((b.w + b.d / 2) / b.played) * 1000) / 10 + '%'
                : '—'
            }
          />
          <S k="Elo ≈" v={perfOf(b)} />
          <S k="Time" v={end > b.date ? fmtDur(end - b.date) : '—'} />
          <S
            k="Per game"
            v={
              th.length
                ? fmtDur(
                    (th.reduce((a, g) => a + g.think, 0) / th.length) * 1000,
                  )
                : '—'
            }
          />
        </summary>
        <div className="eng-bd">
          <div className="eng-mut eng-brl">
            <div>Rules ({b.rules.length})</div>
            {b.rules.map((x, i) => (
              <div key={i}>
                {x.name}
                {share(x) && <> {share(x)}</>}
                {x.weight != null && (
                  <>
                    {' '}
                    <b>×{x.weight}</b>
                  </>
                )}
                {x.depth != null && (
                  <>
                    {' '}
                    <b>depth {x.depth}</b>
                  </>
                )}
                {x.vals && (
                  <>
                    {' '}
                    <span className="eng-mut">
                      P{x.vals.p} N{x.vals.n} B{x.vals.b} R{x.vals.r} Q
                      {x.vals.q}
                    </span>
                  </>
                )}
              </div>
            ))}
          </div>
          {open && (
            <div className="eng-flt">
              {[
                ['all', 'All'],
                ['d', 'Draws'],
                ['l', 'Losses'],
                ['long', 'Over 100 moves'],
              ].map(([k, t]) => (
                <button
                  key={k}
                  className={'pl-btn' + (f === k ? ' on' : '')}
                  onClick={() => setF(k)}
                >
                  {k === 'all' ? t : `${t} (${gs.filter(FLT[k]).length})`}
                </button>
              ))}
            </div>
          )}
          {open &&
            gs
              .map((g, i) => [g, i])
              .filter(([g]) => f === 'all' || FLT[f](g))
              .sort((x, y) => (x[0].n || x[1] + 1) - (y[0].n || y[1] + 1))
              .map(([g, i]) => (
                <Row
                  key={g.id}
                  g={g}
                  n={g.n || i + 1}
                  api={api}
                  ask={ask}
                  setAsk={setAsk}
                />
              ))}
        </div>
      </details>
      <span className="eng-bx">
        <DelBtn
          id={b.id}
          ask={bAsk}
          setAsk={setBAsk}
          onYes={api.delGroup}
          q="Delete group?"
          cls="x"
        />
      </span>
    </div>
  )
}

export default function SavedGames({ api }) {
  useVer(api)

  const E = api.E,
    list = useRef(null)

  const [ask, setAsk] = useState(null),
    [bAsk, setBAsk] = useState(null),
    [clr, setClr] = useState(false),
    [all, setAll] = useState(false),
    [openB, setOpenB] = useState(() => new Set())

  const a = api.loadGames().filter((g) => E || g.kind || !(g.elo >= MAXE)),
    B = E ? api.loadB() : [],
    has = a.length > 0 || B.length > 0

  useLayoutEffect(() => {
    if (!list.current) return

    list.current.querySelectorAll('.eng-bw').forEach((w) => {
      const h = w.querySelector('summary').offsetHeight
      if (h) w.style.setProperty('--sh', h + 'px')
    })
  })

  if (!has) return null

  const inB = new Set(B.flatMap((b) => b.games || [])),
    byId = new Map(a.map((g) => [g.id, g])),
    u = a.filter((g) => !inB.has(g.id)),
    tot = B.length + u.length,
    cut = !all && tot > LIM,
    bs = cut ? B.slice(0, LIM) : B,
    us = cut ? u.slice(0, Math.max(0, LIM - B.length)) : u

  const setOpen = (id, on) =>
    setOpenB((s) => {
      if (s.has(id) === on) return s
      const n = new Set(s)
      on ? n.add(id) : n.delete(id)
      return n
    })

  const newTab = (e) => {
    const r = e.target.closest('[data-gid]')
    if (!r || e.target.closest('button')) return false
    window.open(location.pathname + '?game=' + r.dataset.gid, '_blank')
    return true
  }

  return (
    <div className="pl-card" id="plSaved">
      <div className="pl-lbl">
        <div>
          Saved games{' '}
          <span id="plGCnt">
            <span className="rc">
              <b>{a.length}</b>games
            </span>
            {E && (
              <span className="rc">
                <b>{B.length}</b>groups
              </span>
            )}
          </span>
        </div>
        {E && (
          <div className="eng-clr" id="plGClr">
            {clr ? (
              <>
                <span className="gq">Delete all?</span>
                <button
                  className="pl-btn gy"
                  onClick={() => {
                    setClr(false)
                    api.clearAll()
                  }}
                >
                  Delete
                </button>
                <button className="pl-btn gn" onClick={() => setClr(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <button className="pl-btn gn" onClick={() => setClr(true)}>
                Clear
              </button>
            )}
          </div>
        )}
      </div>
      <div
        className="pl-glist"
        id="plGList"
        ref={list}
        onMouseDown={(e) => {
          if (E && e.button === 1) e.preventDefault()
        }}
        onAuxClick={(e) => {
          if (E && e.button === 1) newTab(e)
        }}
        onClickCapture={(e) => {
          if (E && (e.ctrlKey || e.metaKey) && newTab(e)) {
            e.stopPropagation()
            e.preventDefault()
          }
        }}
        onClick={(e) => {
          if (ask !== null) return setAsk(null)
          const r = e.target.closest('[data-gid]')
          if (r) api.open(+r.dataset.gid)
        }}
      >
        {bs.map((b) => (
          <Group
            key={b.id}
            b={b}
            byId={byId}
            api={api}
            ask={ask}
            setAsk={setAsk}
            bAsk={bAsk}
            setBAsk={setBAsk}
            open={openB.has(b.id)}
            setOpen={setOpen}
          />
        ))}
        {us.map((g, i) => (
          <Row
            key={g.id}
            g={g}
            n={E ? u.length - i : 0}
            api={api}
            ask={ask}
            setAsk={setAsk}
          />
        ))}
        {tot > LIM && (
          <button
            className="pl-btn gn"
            id="plShowAll"
            style={{ margin: '8px auto 0', display: 'block' }}
            onClick={() => setAll(!all)}
          >
            {all ? 'Show less' : `Show all (${tot})`}
          </button>
        )}
      </div>
    </div>
  )
}
