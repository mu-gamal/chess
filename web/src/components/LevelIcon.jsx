import PIECES from '../data/pieces.js'
import { MAXE, tier } from '../play/format.js'

// The Stockfish level avatar: a piece or an emoji on the tier color, gold ring at Max.
export default function LevelIcon({ e, emoji }) {
  const t = tier(e),
    style = { background: t.c }

  if (e >= MAXE) style.boxShadow = '0 0 0 1.5px #d4a843'

  return emoji ? (
    <span className="eav emo" style={style} title={t.n}>
      {t.e}
    </span>
  ) : (
    <span className="eav" style={style} title={t.n}>
      <img src={PIECES[t.p]} alt="" />
    </span>
  )
}

export function Vs({ w, b }) {
  return (
    <>
      <span className="pw">{w}</span> vs <span className="pb">{b}</span>
    </>
  )
}
