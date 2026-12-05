import { Fragment, useState } from 'react'
import { maxStat } from '../play/analysis.js'
import { MAXE } from '../play/format.js'
import { useVer, resOf, DelBtn } from './saved.jsx'

const RES = { w: 'Win', l: 'Loss', d: 'Draw', u: 'Unfinished' }

// 4 December 2026
const fullDay = (t) => {
  const d = new Date(t)
  return `${d.getDate()} ${d.toLocaleString('en', { month: 'long' })} ${d.getFullYear()}`
}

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
      <div className="mx-wrap">
        <table
          className="mx-tab"
          onClick={(e) => {
            if (e.target.closest('input, button')) return
            if (ask !== null) return setAsk(null)

            // The row opens the game; the collapse move opens it at that move.
            const r = e.target.closest('[data-gid]'),
              m = e.target.closest('[data-ply]')

            if (r) api.open(+r.dataset.gid, m ? +m.dataset.ply : 0)
          }}
        >
          <thead>
            <tr>
              <th>#</th>
              <th>Color</th>
              <th>Moves</th>
              <th>Collapse move</th>
              <th>Accuracy</th>
              <th>Mistake</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {a.map((g, i) => {
              const k = maxStat(g),
                r = resOf(g),
                dy = fullDay(g.date),
                hd = !i || dy !== fullDay(a[i - 1].date)

              return (
                <Fragment key={g.id}>
                  {hd && (
                    <tr className="mx-day">
                      <td colSpan={7}>{dy}</td>
                    </tr>
                  )}
                  <tr data-gid={g.id}>
                    <td>
                      <span className={'gr r-' + r} title={RES[r]}>
                        {a.length - i}
                      </span>
                    </td>
                    <td>
                      <span
                        className={'gc gc-' + g.user}
                        title={g.user === 'w' ? 'White' : 'Black'}
                      ></span>
                    </td>
                    <td>{Math.ceil(g.moves.length / 2)}</td>
                    <td className={k ? '' : 'na'}>
                      {!k ? (
                        busy === g.id ? (
                          'Analyzing'
                        ) : (
                          'Not analyzed'
                        )
                      ) : k.ply ? (
                        <span className="cm" data-ply={k.ply}>
                          {Math.ceil(k.ply / 2)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="acc">
                      {k && k.acc != null && (
                        <>
                          {k.acc.toFixed(1)}
                          <span className="pct">%</span>
                        </>
                      )}
                    </td>
                    <td>
                      <input key={g.mistake || ''} {...mistakeProps(api, g)} />
                    </td>
                    <td className="x">
                      <DelBtn
                        id={g.id}
                        ask={ask}
                        setAsk={setAsk}
                        onYes={api.delGame}
                      />
                    </td>
                  </tr>
                </Fragment>
              )
            })}
          </tbody>
        </table>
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

const mistakeProps = (api, g) => ({
  className: 'pl-in gmk',
  list: 'plMDl',
  defaultValue: g.mistake || '',
  placeholder: 'Mistake',
  spellCheck: 'false',
  onBlur: (e) => {
    const v = e.target.value.trim()
    if (v !== (g.mistake || '')) api.setMistake(g.id, v)
  },
  onKeyDown: (e) => {
    if (e.key === 'Enter') e.target.blur()
  },
})
