import PIECES from '../data/pieces.js'
import EVALS from '../data/evals.js'

function EvalBar({ e }) {
  if (!e) return null

  let pct, txt
  if (e.mate !== undefined) {
    pct = e.mate > 0 ? 100 : 0
    txt = 'M' + Math.abs(e.mate)
  } else if (Math.abs(e.cp) >= 15000) {
    pct = e.cp > 0 ? 100 : 0
    txt = 'TB'
  } else {
    pct = 50 + 50 * (2 / (1 + Math.exp(-0.004 * e.cp)) - 1)
    txt = (Math.abs(e.cp) / 100).toFixed(1)
  }

  return (
    <div className="evalbar">
      <div className="w" style={{ height: pct + '%' }}></div>
      <div className={'v ' + (pct >= 50 ? 'bot' : 'top')}>{txt}</div>
    </div>
  )
}

export function MiniBoard({ fen, flip }) {
  const g = fen
    .split(' ')[0]
    .split('/')
    .map((row) => {
      const a = []
      for (const ch of row)
        if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) a.push('')
        else a.push(ch)
      return a
    })

  const sqs = []
  for (let dr = 0; dr < 8; dr++)
    for (let df = 0; df < 8; df++) {
      const r = flip ? 7 - dr : dr,
        f = flip ? 7 - df : df,
        p = g[r][f]

      sqs.push(
        <div key={dr * 8 + df} className={'sq ' + ((r + f) % 2 ? 'd' : 'l')}>
          {p && <img className="pc" src={PIECES[p]} alt={p} />}
          {df === 0 && <span className="crd rk">{8 - r}</span>}
          {dr === 7 && <span className="crd fl">{'abcdefgh'[f]}</span>}
        </div>,
      )
    }

  return (
    <div className={'board-wrap' + (flip ? ' flip' : '')}>
      <EvalBar e={EVALS[fen]} />
      <div className="board">{sqs}</div>
    </div>
  )
}

// A position that opens on Chess.com, with its result under it.
export function ExCell({ fen, flip }) {
  if (flip === undefined) flip = fen.split(' ')[1] === 'b'
  const e = EVALS[fen] || {}

  const t = e.draw
    ? 'Draw'
    : e.mate !== undefined
      ? `${e.mate > 0 ? 'White' : 'Black'} mates in ${Math.abs(e.mate)}`
      : ''

  return (
    <a
      className="ex"
      href={`https://www.chess.com/analysis?fen=${encodeURIComponent(fen)}`}
      target="_blank"
      rel="noopener"
      title="Analyze on Chess.com"
    >
      <MiniBoard fen={fen} flip={flip} />
      {t && (
        <div
          className={'turn ' + (e.draw ? 'draw' : e.mate > 0 ? 'win' : 'loss')}
        >
          {t}
        </div>
      )}
    </a>
  )
}
