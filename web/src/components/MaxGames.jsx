import { Fragment, useState } from 'react'
import { maxStat } from '../play/analysis.js'
import { MAXE } from '../play/format.js'
import { useVer, dayOf, resOf, movesTxt, DelBtn } from './saved.jsx'

const RES = { w: 'Win', l: 'Loss', d: 'Draw', u: 'Unfinished' }

// Collapse = the point of no return: my last move before the evaluation went under -1 (my view) and never came back to -1 or above. Accuracy = mine for the whole game.

export default function MaxGames({ api }) {
  useVer(api)

  const [ask, setAsk] = useState(null)

  const a = api.loadGames().filter((g) => !g.kind && g.elo >= MAXE)

  if (!a.length) return null

  const cnt = {}

  a.forEach((g) => {
    if (g.mistake) cnt[g.mistake] = (cnt[g.mistake] || 0) + 1
  })

  const busy = api.analyzingId()

  return (
    <div className="pl-card" id="plMax">
      <div className="pl-lbl">
        <div>
          Max games{' '}
          <span id="plMCnt">
            <span className="rc">
              <b>{a.length}</b>games
            </span>
          </span>
        </div>
      </div>
      <div
        className="pl-glist"
        id="plMList"
        onClick={(e) => {
          if (e.target.closest('input')) return
          if (ask !== null) return setAsk(null)
          const r = e.target.closest('[data-gid]')
          if (r) api.open(+r.dataset.gid, +r.dataset.ply)
        }}
      >
        {a.map((g, i) => {
          const k = maxStat(g),
            r = resOf(g),
            dy = dayOf(g.date),
            hd = !i || dy !== dayOf(a[i - 1].date)

          return (
            <Fragment key={g.id}>
              {hd && <div className="mx-day">{dy}</div>}
              <div
                className="pl-gi mx"
                data-gid={g.id}
                data-ply={k ? k.ply : 0}
              >
                <span className={'gr r-' + r} title={RES[r]}>
                  {a.length - i}
                </span>
                <span
                  className={'gc gc-' + g.user}
                  title={g.user === 'w' ? 'White' : 'Black'}
                ></span>
                {!k ? (
                  <span className="grs mx-na">
                    {busy === g.id ? 'Analyzing' : 'Not analyzed'}
                  </span>
                ) : (
                  <span className="grs mx-c">
                    {k.ply ? (
                      <>
                        Collapse move{' '}
                        <b className="gv">{Math.ceil(k.ply / 2)}</b>
                      </>
                    ) : (
                      'No collapse'
                    )}
                  </span>
                )}
                <input
                  key={g.mistake || ''}
                  className="pl-in gmk"
                  list="plMDl"
                  defaultValue={g.mistake || ''}
                  placeholder="Mistake"
                  spellCheck="false"
                  onBlur={(e) => {
                    const v = e.target.value.trim()
                    if (v !== (g.mistake || '')) api.setMistake(g.id, v)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.target.blur()
                  }}
                />
                <span className="gd">{movesTxt(g)}</span>
                <span className="grs mx-a">
                  {k && k.acc != null && (
                    <>
                      Accuracy <b className="gv">{k.acc.toFixed(1)}</b>
                    </>
                  )}
                </span>
                <DelBtn
                  id={g.id}
                  ask={ask}
                  setAsk={setAsk}
                  onYes={api.delGame}
                />
              </div>
            </Fragment>
          )
        })}
      </div>
      <datalist id="plMDl">
        {Object.entries(cnt)
          .sort((x, y) => y[1] - x[1])
          .map(([m, n]) => (
            <option key={m} value={m} label={n + '×'}></option>
          ))}
      </datalist>
    </div>
  )
}
