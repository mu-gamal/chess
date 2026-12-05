import Rich, { rich } from './Rich.jsx'

const isNum = (v) => /^[\d,]+$/.test(v)

// Big counts as a power of ten: 1.23 × 10^9. Other values may carry their own markup.
function big(v) {
  if (!isNum(v)) return v
  const n = Number(v.replace(/,/g, ''))
  if (n < 1e6) return v
  const e = Math.floor(Math.log10(n))
  return `${(n / 10 ** e).toFixed(2)} × 10<sup>${e}</sup>`
}

function Numbers({ L }) {
  if (!L.numbers?.length) return null

  return (
    <details open>
      <summary>
        <h2>Position Counts</h2>
      </summary>
      <div className="numbers">
        {L.numbers.map((n, i) => (
          <div key={i} className="num">
            <div className="label">{n.label}</div>
            <Rich
              as="div"
              className="value"
              title={isNum(n.value) ? n.value : ''}
              h={big(n.value)}
            />
            {n.pct && <Rich as="div" className="pct" h={n.pct} />}
            {n.note && <Rich as="div" className="note" h={n.note} />}
          </div>
        ))}
      </div>
    </details>
  )
}

function Phases({ L }) {
  if (!L.phases?.length) return null

  return (
    <details>
      <summary>
        <h2>
          Phases <span className="cnt">({L.phases.length})</span>
        </h2>
      </summary>
      <ol className="phases">
        {L.phases.map((p, i) => (
          <li key={i} className={'phase ' + p.status}>
            <div className="n">{p.n}</div>
            <div>
              <div className="t">{p.title}</div>
              {p.note && <div className="d">{p.note}</div>}
            </div>
          </li>
        ))}
      </ol>
    </details>
  )
}

function Rules({ L }) {
  if (!L.rules?.length) return null

  const done = L.rules.filter((r) => r.status !== 'pending').length,
    pend = L.rules.length - done

  return (
    <details>
      <summary>
        <h2>
          Space Rules{' '}
          <span className="cnt">
            {pend ? `(${done} done · ${pend} pending)` : `(${done})`}
          </span>
        </h2>
      </summary>
      <div className="tscroll">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Rule</th>
              <th>Why it is guaranteed</th>
              <th>Impact</th>
            </tr>
          </thead>
          <tbody>
            {L.rules.map((r, i) => {
              const p = r.status === 'pending'

              return (
                <tr key={i} className={p ? 'pend' : ''}>
                  <td>{i + 1}</td>
                  <td>{r.rule}</td>
                  <td>{r.why || ''}</td>
                  <td>
                    {p ? (
                      <>
                        <span className="pbadge">Pending</span>
                        {r.est && <div className="est">{r.est}</div>}
                      </>
                    ) : (
                      rich(r.impact)
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </details>
  )
}

export default function ResearchTab({ on, L }) {
  return (
    <div className={'tabpane' + (on ? ' on' : '')} data-t="research">
      <Numbers L={L} />
      <Phases L={L} />
      <Rules L={L} />
    </div>
  )
}
