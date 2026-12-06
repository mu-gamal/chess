import { fmtDur, perfOf, f2, matchTime } from '../play/format.js'
import { useVer } from './saved.jsx'

const S = ({ k, v }) => (
  <span>
    {k} <b>{v}</b>
  </span>
)

export function MatchCard({ api, id }) {
  useVer(api)

  const st = api.st,
    M = st.match

  if (!M) return null

  const s = M.played ? (M.w + M.d / 2) / M.played : 0,
    live = M.par && M.live ? Object.keys(M.live) : []

  return (
    <div className="pl-card" id={id}>
      <div className="pl-lbl">
        <div>Match vs Stockfish {M.elo}</div>
        {M.par && M.on && (
          <div className="eng-clr">
            <button className="pl-btn gn" onClick={api.stopMatch}>
              Stop
            </button>
          </div>
        )}
      </div>
      <div className="eng-res">
        <S k="Games" v={`${M.played}/${M.n}`} />
        <S k="W" v={M.w} />
        <S k="D" v={M.d} />
        <S k="L" v={M.l} />
        <S k="Score" v={M.played ? Math.round(s * 1000) / 10 + '%' : '—'} />
        <S k="Elo ≈" v={perfOf(M)} />
        <S k="Time" v={M.played ? matchTime(M) : '—'} />
        <S
          k="Per game"
          v={M.played ? fmtDur(((M.thk || 0) / M.played) * 1000) : '—'}
        />
      </div>
      {live
        .sort((a, b) => M.live[a].idx - M.live[b].idx)
        .map((k) => {
          const L = M.live[k]

          return (
            <div className="eng-lg" key={k}>
              <a
                href="#"
                className={+k === st.watch ? 'on' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  api.watch(+k)
                }}
              >
                Game {L.idx + 1}
              </a>
              <span>
                move {Math.ceil(L.sans.length / 2) || 1} · Rules engine{' '}
                {L.user === 'w' ? 'White' : 'Black'}
              </span>
            </div>
          )
        })}
    </div>
  )
}

export function RxCard({ api }) {
  useVer(api)

  const st = api.st,
    x = st.rx

  if (!(st.mode === 'play' && st.phase === 'game')) return null
  if (!x)
    return (
      <div className="pl-card" id="plRx">
        <div className="pl-lbl">Rules engine move</div>
        <div className="eng-mut">—</div>
      </div>
    )

  return (
    <div className="pl-card" id="plRx">
      <div className="pl-lbl">
        Rules engine move <b>{x.san}</b>
        <span>
          {x.mate
            ? x.score > 0
              ? 'Mate found'
              : 'Getting mated'
            : f2(x.score)}{' '}
          · {x.nodes} nodes{x.excluded ? ` · ${x.excluded} excluded` : ''}
        </span>
      </div>
      <table className="eng-rx">
        <tbody>
          {x.parts.length ? (
            x.parts.map((p, i) => (
              <tr key={i}>
                <td>{p.name}</td>
                <td>{f2(p.v)}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="eng-mut">No active rules</td>
              <td></td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
