import { useEffect, useState } from 'react'
import { sfN, fmt } from '../play/format.js'
import LevelIcon, { Vs } from './LevelIcon.jsx'
import { useVer } from './saved.jsx'

const REDO =
  'M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z'

function statusText(api) {
  const st = api.st,
    pm = st.mode === 'play'

  if (st.analyzing) return st.analyzing
  if (!pm) return st.mode === 'fen' ? 'Analysis board' : st.title
  if (st.over) return st.over
  if (api.E)
    return st.game.turn() === st.user
      ? 'Rules engine thinking…'
      : 'Stockfish thinking…'
  if (st.thinking) return 'Engine is thinking…'
  return st.game.turn() === st.user ? 'Your move' : 'Engine to move'
}

function CopyBtn({ api, on }) {
  const [msg, setMsg] = useState('')

  const copy = async () => {
    const t = api.buildPgn()

    let ok = false
    try {
      await navigator.clipboard.writeText(t)
      ok = true
    } catch (e) {
      const ta = document.createElement('textarea')
      ta.value = t
      document.body.appendChild(ta)
      ta.select()
      try {
        ok = document.execCommand('copy')
      } catch (e2) {}
      ta.remove()
    }
    setMsg(ok ? 'Copied ✓' : 'Copy failed')
    setTimeout(() => setMsg(''), 1500)
  }

  return (
    <button
      className="pl-btn"
      id="plCopy"
      style={on ? undefined : { display: 'none' }}
      onClick={copy}
    >
      {msg || 'Copy PGN'}
    </button>
  )
}

function Resign({ api, on }) {
  const [ask, setAsk] = useState(false)

  useEffect(() => {
    const off = (e) => {
      if (!e.target.closest('.pl-rsw')) setAsk(false)
    }

    document.addEventListener('pointerdown', off, true)
    return () => document.removeEventListener('pointerdown', off, true)
  }, [])

  return (
    <div className="pl-rsw" style={on ? undefined : { display: 'none' }}>
      <button
        className="pl-btn"
        id="plResign"
        onClick={(e) => {
          e.stopPropagation()
          if (!api.st.over) setAsk(!ask)
        }}
      >
        Resign
      </button>
      <div className={'pl-rpop' + (ask ? ' on' : '')} id="plModal">
        <div className="pl-mt">Resign this game?</div>
        <div className="pl-mrow">
          <button className="pl-btn" onClick={() => setAsk(false)}>
            Cancel
          </button>
          <button
            className="pl-btn danger"
            onClick={() => {
              setAsk(false)
              api.resign()
            }}
          >
            Resign
          </button>
        </div>
      </div>
    </div>
  )
}

export default function GameTop({ api }) {
  useVer(api)

  const st = api.st,
    pm = st.mode === 'play',
    n = api.nMoves(),
    done = !!(st.anal && st.anal.done),
    e = st.gameElo || st.elo

  return (
    <>
      {!pm && st.mode === 'pgn' && st.vs && !st.analyzing ? (
        <div className="pl-status" id="plStatus">
          <Vs w={st.vs.w} b={st.vs.b} />
        </div>
      ) : (
        <div className="pl-status" id="plStatus">
          {statusText(api)}
        </div>
      )}
      <span className="pl-lvl" id="plLvl">
        {pm && (
          <>
            <LevelIcon e={e} emoji={api.SET.icons === 'emoji'} />
            <b>{sfN(e)}</b>
          </>
        )}
      </span>
      <button
        className="pl-btn pl-ico"
        id="plAnalyze"
        title={done ? 'Re-analyze' : 'Analyze'}
        style={done || st.over || !pm ? undefined : { display: 'none' }}
        disabled={!!st.analyzing || n === 0}
        onClick={api.analyze}
      >
        <svg viewBox="0 0 24 24">
          <path d={REDO} />
        </svg>
      </button>
      <CopyBtn api={api} on={n > 0 && (st.over || !pm)} />
      <button
        className="pl-btn main pl-again"
        id="plAgainTop"
        style={!pm || st.over ? undefined : { display: 'none' }}
        onClick={api.again}
      >
        New game
      </button>
      <Resign api={api} on={!st.over && pm} />
    </>
  )
}

export function Clocks({ api }) {
  useVer(api)

  const st = api.st

  if (st.tc === 'none' || st.mode !== 'play') return null

  const clocks = [
    ['plClkTop', st.flip ? 'w' : 'b'],
    ['plClkBot', st.flip ? 'b' : 'w'],
  ]

  return (
    <div className="pl-clocks" id="plClocks">
      {clocks.map(([id, c]) => (
        <div
          key={id}
          id={id}
          className={
            'pl-clock' +
            (st.running && !st.over && st.game.turn() === c ? ' on' : '') +
            (st.clock[c] < 20000 ? ' low' : '')
          }
        >
          <span className="n">{c === st.user ? 'You' : 'Engine'}</span>
          <span className="t">{fmt(st.clock[c])}</span>
        </div>
      ))}
    </div>
  )
}
