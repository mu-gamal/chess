import { Fragment, useEffect, useRef, useState } from 'react'
import RuleEngine from '../engine/rules.js'
import { bindTip } from '../play/tip.js'

const PRESETS = [
  ['Zeros', '0,0,0,0,0'],
  ['Equal', '1,1,1,1,1'],
  ['Rising', '1,2,3,4,5'],
  ['Standard', '1,3,3,5,9'],
]

const PCS = [...'pnbrq']

const Warn = ({ t }) => (
  <span className="eng-warn" data-tip={t}>
    ⚠
  </span>
)

function Setting({ r, i }) {
  if (r.depth != null)
    return (
      <label className="eng-dl">
        Depth{' '}
        <input
          className="pl-in eng-w"
          type="number"
          min="1"
          max="12"
          step="1"
          data-d={i}
          defaultValue={r.depth}
        />
        {r.note && <Warn t={r.note} />}
      </label>
    )
  if (r.fixed || r.kind)
    return r.note ? <Warn t={r.note} /> : r.info ? <Warn t={r.info} /> : '—'
  return (
    <label className="eng-dl">
      Weight{' '}
      <input
        className="pl-in eng-w"
        type="number"
        step="1"
        data-w={i}
        defaultValue={r.weight}
      />
    </label>
  )
}

function Row({ r, i, n, onPreset }) {
  const fx = r.fixed || r.star,
    cur = r.vals && PCS.map((k) => r.vals[k]).join(',')

  return (
    <tr className={fx ? 'fx' : undefined}>
      <td>{fx ? '★' : n}</td>
      <td>
        {r.name}
        {r.vals && (
          <select
            className="pl-in eng-pre"
            value={PRESETS.some(([, v]) => v === cur) ? cur : ''}
            onChange={(e) => onPreset(r, e.target.value)}
          >
            {!PRESETS.some(([, v]) => v === cur) && (
              <option value="" disabled>
                Custom
              </option>
            )}
            {PRESETS.map(([t, v]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        )}
        {r.vals && (
          <div className="eng-vals">
            {PCS.map((k) => (
              <label key={k}>
                {k.toUpperCase()}
                <input
                  className="pl-in"
                  type="number"
                  step="0.05"
                  data-i={i}
                  data-v={k}
                  defaultValue={r.vals[k]}
                />
              </label>
            ))}
          </div>
        )}
      </td>
      <td>{r.tier}</td>
      <td>
        <Setting r={r} i={i} />
      </td>
      <td>
        <input
          type="checkbox"
          data-on={i}
          defaultChecked={!!(r.fixed || r.on)}
          disabled={!!(r.fixed || r.always)}
        />
      </td>
    </tr>
  )
}

// Inputs save on the native change event (on commit, not on every key), as before.
function onChange(e) {
  const t = e.target,
    R = RuleEngine.rules

  if (t.dataset.w != null) {
    if (isFinite(parseFloat(t.value)))
      R[+t.dataset.w].weight = parseFloat(t.value)
  } else if (t.dataset.d != null) {
    const n = Math.round(parseFloat(t.value))
    if (n >= 1 && n <= 12) R[+t.dataset.d].depth = n
    else t.value = R[+t.dataset.d].depth
  } else if (t.dataset.v != null) {
    if (isFinite(parseFloat(t.value)))
      R[+t.dataset.i].vals[t.dataset.v] = parseFloat(t.value)
  } else if (t.dataset.on != null) R[+t.dataset.on].on = t.checked
  else if (t.dataset.ph != null) {
    const n = Math.round(parseFloat(t.value))
    if (n >= 1) RuleEngine.ph[t.dataset.ph] = n
    else t.value = RuleEngine.ph[t.dataset.ph]
  } else return
  RuleEngine.save()
}

export default function StepsCard() {
  const body = useRef(null),
    [rev, setRev] = useState(0),
    [ask, setAsk] = useState(false)

  useEffect(() => {
    const el = body.current
    el.addEventListener('change', onChange)
    const off = bindTip(el)

    return () => {
      el.removeEventListener('change', onChange)
      off()
    }
  }, [])

  const redraw = () => setRev((v) => v + 1)

  const onPreset = (r, val) => {
    const v = val.split(',').map(Number)
    PCS.forEach((k, j) => (r.vals[k] = v[j]))
    RuleEngine.save()
    redraw()
  }

  const R = RuleEngine.rules,
    V = R.filter((r) => !r.fixed && !r.star),
    on = V.filter((r) => r.always || r.on).length

  const groups = [
    ['all', 'General'],
    [
      'end',
      <>
        Endgame: pieces on board at most{' '}
        <input
          className="pl-in eng-w"
          type="number"
          min="2"
          max="32"
          data-ph="end"
          defaultValue={RuleEngine.ph.end}
        />
      </>,
    ],
  ]

  return (
    <div className="pl-card" id="plSteps">
      <div className="pl-lbl">
        <div>
          Steps{' '}
          <span id="plRCnt" className="eng-mut">
            <span className="rc">
              <b>
                {R.length - V.length + on}/{R.length}
              </b>
              total
            </span>
            <span className="rc">
              <b>{R.length - V.length}</b>★ fixed
            </span>
            <span className="rc on">
              <b>{on}</b>variable on
            </span>
          </span>
        </div>
        <div className="eng-clr" id="plClr">
          {ask ? (
            <>
              <span className="gq">Reset all?</span>
              <button
                className="pl-btn gy"
                onClick={() => {
                  setAsk(false)
                  RuleEngine.reset()
                  redraw()
                }}
              >
                Reset
              </button>
              <button className="pl-btn gn" onClick={() => setAsk(false)}>
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                className="pl-btn"
                onClick={() => {
                  R.forEach((r) => {
                    if (!r.fixed && !r.always) r.on = false
                  })

                  RuleEngine.save()
                  redraw()
                }}
              >
                Deselect all
              </button>
              <button className="pl-btn" onClick={() => setAsk(true)}>
                Reset
              </button>
            </>
          )}
        </div>
      </div>
      <div className="tscroll" ref={body}>
        <table className="eng-rules">
          <thead>
            <tr>
              <th>#</th>
              <th>Step</th>
              <th>Tier</th>
              <th></th>
              <th>On</th>
            </tr>
          </thead>
          <tbody id="plRules" key={rev}>
            {groups.map(([k, t]) => {
              const it = R.map((r, i) => [r, i]).filter(([r]) => r.phase === k),
                rows = it
                  .filter(([r]) => r.id !== 'order')
                  .concat(it.filter(([r]) => r.id === 'order'))

              let n = 0

              return (
                <Fragment key={k}>
                  <tr className="ph">
                    <td colSpan="5">{t}</td>
                  </tr>
                  {!it.length && (
                    <tr className="phe">
                      <td colSpan="5">No steps</td>
                    </tr>
                  )}
                  {rows.map(([r, i]) => (
                    <Row
                      key={r.id || i}
                      r={r}
                      i={i}
                      n={r.fixed || r.star ? 0 : ++n}
                      onPreset={onPreset}
                    />
                  ))}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
