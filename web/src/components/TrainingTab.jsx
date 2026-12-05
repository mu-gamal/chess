import { createContext, useContext } from 'react'
import PIECES from '../data/pieces.js'
import { itemName } from '../data/training.js'
import { MiniBoard, ExCell } from './MiniBoard.jsx'
import Rich, { rich } from './Rich.jsx'

function Goal({ k, from, to }) {
  return (
    <span className="gs">
      {k && <em>{k}</em>}
      {from}
      <i>→</i>
      <strong>{to}</strong>
    </span>
  )
}

// A big goal's name and target.
function BigGoal({ k, v }) {
  return (
    <span className="gs">
      <em>{k}</em>
      <strong>{v}</strong>
    </span>
  )
}

// Goals and the daily list: shown for reference only.
function Daily() {
  return (
    <>
      <div className="daily goals">
        <b>Goals</b>
        <span className="gnext main">
          <Goal from="1 Oct 2026" to="1 Oct 2027" />
          <u></u>
          <Goal k="Online" from="1600" to="2600" />
          <u></u>
          <Goal k="FIDE" from="0" to="1800" />
        </span>
        {/* Placeholder numbers, to be set. */}
        <span className="gnext">
          <Goal k="Engine" from="1500" to="2000" />
        </span>
        <span className="gnext">
          <Goal k="My Engine" from="1000" to="0%" />
        </span>
      </div>
      <div className="daily goals">
        <b>Big goals</b>
        <span className="gnext">
          <span className="gs">
            <strong>World #1</strong>
          </span>
          <u></u>
          <BigGoal k="Online" v="+3500" />
          <u></u>
          <BigGoal k="FIDE" v="+3000" />
        </span>
        <span className="gnext">
          <span className="gs">
            <strong>Beat the engine</strong>
          </span>
          <u></u>
          <BigGoal k="Engine" v="Max" />
        </span>
        <span className="gnext">
          <span className="gs">
            <strong>Solve chess</strong>
          </span>
          <u></u>
          <BigGoal k="My Engine" v="100%" />
        </span>
      </div>
      <div className="daily">
        <b>Daily</b>
        <span>3 rapid games (10+5 or 15+10)</span>
        <span>Analyze at least 1 of them</span>
        <span>10 puzzles minimum</span>
        <span>2 items from Training</span>
      </div>
    </>
  )
}

const RORD = {
  'White wins': 0,
  'Black wins': 0,
  Depends: 1,
  Draw: 2,
  'White loses': 3,
  'Black loses': 3,
}

function StTag({ st }) {
  if (st === 'proven') return <span className="stag ok">✓ Solved</span>
  if (st === 'pending') return <span className="stag pend">Pending</span>
  return <span className="stag wip">In progress</span>
}

function Pcs({ s }) {
  return [...(s || '')].map((c, i) => (
    <span key={i} className="egp">
      <img className="egpc" src={PIECES[c]} alt={c} />
      <i>{c.toUpperCase()}</i>
    </span>
  ))
}

function EgCell({ r }) {
  if (!r.white) return r.endgame

  return (
    <div className="eg">
      <span className="side w">
        <Pcs s={r.white} />
      </span>
      <span className="vs">vs</span>
      <span className="side b">
        <Pcs s={r.black} />
      </span>
    </div>
  )
}

// Steps with markup get a king icon before each "White:" / "Black:" line.
const stepHtml = (d) =>
  d
    .replace(
      /(^|<br>)White:/g,
      `$1<img class="rpc" src="${PIECES.K}" alt="">White:`,
    )
    .replace(
      /(^|<br>)Black:/g,
      `$1<img class="rpc" src="${PIECES.k}" alt="">Black:`,
    )

function RuleCell({ x }) {
  if (typeof x === 'string') return x

  return (
    <>
      <div className="rt">{x.title}</div>
      <ol className="rsteps">
        {x.steps.map(([n, d], i) => (
          <li key={i}>
            <b>{n}</b>
            {/<(br|a )/.test(d) ? <Rich h={stepHtml(d)} /> : <span>{d}</span>}
          </li>
        ))}
      </ol>
      {x.always?.length > 0 && (
        <div className="ralw">
          <div className="ralh">Always</div>
          <ul>
            {x.always.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}

const TC = createContext(null)

const useT = () => useContext(TC)

const dn = (T, k) => (T.M(k) ? ' done' : '')

function CK({ k }) {
  const T = useT()
  if (T.M(k)) return <span className="ck">✓</span>
  return T.IP.has(k) ? <span className="ip"></span> : null
}

function Cnt({ a }) {
  const T = useT()

  return (
    <>
      {' '}
      <span className="cnt">
        ({a.filter(T.M).length}/{a.length} ✓)
      </span>
    </>
  )
}

function Notes({ a }) {
  if (!a.length) return null

  return (
    <ul className="stnotes">
      {a.map((x, i) => (
        <Rich key={i} as="li" h={x} />
      ))}
    </ul>
  )
}

const Num = ({ i }) => <span className="tcn">{i + 1}.</span>

function Section({ s }) {
  const T = useT(),
    DN = (k) => dn(T, k)

  const nm = (x) => itemName(s, x)

  let body
  if (s.type === 'gambit' || s.type === 'rep')
    body = (
      <div className="tcards">
        {s.items.map(([sd, n, mv, f], i) => (
          <div key={i} className={'tcard' + DN(n)}>
            <div className="tch">
              <b>
                <Num i={i} /> {n}
              </b>
              <CK k={n} />
            </div>
            <div className="tdesc">
              {s.type === 'gambit' ? `${sd} gambit · ` : ''}
              {mv}
            </div>
            <div className="tcb">
              <ExCell fen={f} flip={sd === 'Black'} />
            </div>
          </div>
        ))}
      </div>
    )
  else if (s.type === 'ex')
    body = (
      <div className="tcards">
        {s.items.map(([n, d, f, k], i) => (
          <div key={i} className={'tcard' + DN(n)}>
            <div className="tch">
              <b>
                <Num i={i} /> {n}
              </b>
              <CK k={n} />
            </div>
            <div className="tdesc">{d}</div>
            <div className="tcb">
              <ExCell fen={f} />
            </div>
            <div className="tdesc">
              {f.split(' ')[1] === 'w' ? 'White' : 'Black'} to move · {k}
            </div>
          </div>
        ))}
      </div>
    )
  else if (s.type === 'chips')
    body = (
      <div className="chips">
        {s.items.map(([n, u], i) =>
          u ? (
            <a
              key={i}
              className={'chip olink' + DN(n)}
              target="_blank"
              href={u}
            >
              {i + 1}. {n}
              <CK k={n} />
            </a>
          ) : (
            <span key={i} className={'chip' + DN(n)}>
              {i + 1}. {n}
              <CK k={n} />
            </span>
          ),
        )}
      </div>
    )
  else if (s.type === 'ol')
    body = (
      <ol className="rsteps tsteps">
        {s.items.map(([n, d, f, k], i) => (
          <li key={i} className={DN(n)}>
            <b>
              {n}
              <CK k={n} />
            </b>
            <span>
              {d}
              {f && (
                <span className="stepex">
                  <span className="tcb">
                    <ExCell fen={f} />
                  </span>
                  <span className="tdesc">{k}</span>
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
    )
  else {
    const l = (
      <ol className="plist">
        {s.items.map((x, i) => (
          <li key={i} className={DN(x)}>
            {x}
            <CK k={x} />
          </li>
        ))}
      </ol>
    )

    body = s.fen ? (
      <div className="pwrap">
        {l}
        <div className="pboard">
          <MiniBoard fen={s.fen} />
        </div>
      </div>
    ) : (
      l
    )
  }

  return (
    <div className="stagebody secb">
      {s.title && (
        <h4 className="sub">
          {s.title}
          {s.stage !== 'Pieces' && <Cnt a={s.items.map(nm)} />}
        </h4>
      )}
      {body}
    </div>
  )
}

function Sections({ L, stage, late }) {
  return (L.sections || [])
    .filter((s) => s.stage === stage && (s.type === 'gambit') === !!late)
    .map((s, i) => <Section key={i} s={s} />)
}

function Level({ g }) {
  const T = useT(),
    M = T.M,
    DN = (k) => dn(T, k)

  const ks = g.items
      .filter((r) => r.status !== 'pending')
      .map((r) => r.endgame),
    all = ks.length > 0 && ks.every(M),
    left = g.items.filter((i) => i.status !== 'proven').length

  return (
    <details
      className={
        'lvlbox' + (g.items.length ? '' : ' empty') + (all ? ' done' : '')
      }
    >
      <summary>
        <h3 className="lvl">
          {g.level}
          {all && <span className="ck">✓</span>}{' '}
          {ks.length ? (
            <span className="cnt">
              ({ks.filter(M).length}/{ks.length} ✓)
            </span>
          ) : (
            <span className="cnt">({g.items.length})</span>
          )}
          {!g.items.length ? (
            <span className="stag pend">Pending</span>
          ) : left ? (
            <span className="stag wip">{left} left</span>
          ) : (
            <span className="stag ok">✓ Solved</span>
          )}
          {g.total && <span className="lvltot">{g.total}</span>}
        </h3>
      </summary>
      <div className="tscroll">
        <table className="strat">
          <colgroup>
            <col style={{ width: '16%' }} />
            <col style={{ width: '19%' }} />
            <col style={{ width: '39%' }} />
            <col style={{ width: '26%' }} />
          </colgroup>
          <thead>
            <tr>
              <th>Endgame</th>
              <th>Example</th>
              <th>Rule</th>
              <th>Coverage</th>
            </tr>
          </thead>
          <tbody>
            {[...g.items]
              .sort((x, y) => (RORD[x.result] ?? 9) - (RORD[y.result] ?? 9))
              .map((r, i) => (
                <tr key={i} className={DN(r.endgame)}>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <EgCell r={r} />
                    <CK k={r.endgame} />
                    <div className="stagw">
                      <StTag st={r.status} />
                    </div>
                  </td>
                  <td>
                    {(r.examples || []).map((f, j) => (
                      <ExCell key={j} fen={f} />
                    ))}
                  </td>
                  <td>
                    <RuleCell x={r.rule} />
                  </td>
                  <td>
                    {r.coverage ? (
                      rich(r.coverage)
                    ) : (
                      <span className="pbadge">
                        {r.status === 'proposed' ? 'Proposed' : 'Pending'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

function Training({ L, T }) {
  const { SK } = T,
    DN = (k) => dn(T, k)

  const tactics = [...(L.middlegame || []), ...(L.middlegameExtra || [])]

  const stages = [
    ['Pieces', null, []],
    ['Thinking Process', null, []],
    ['Opening', L.openingTotal, L.openingNotes],
    ['Middlegame', L.middlegameTotal, L.middlegameNotes],
  ]

  return (
    <TC.Provider value={T}>
      <div className="strwrap">
        {stages.map(([nm, tot, notes]) => (
          <details key={nm} open={nm === 'Thinking Process'} className="stage">
            <summary>
              <h3 className="stg">
                {nm}
                {nm !== 'Pieces' && <Cnt a={SK(nm)} />}
                {tot && <Rich className="lvltot" h={tot} />}
              </h3>
            </summary>
            {(notes || []).length > 0 && (
              <div className="stagebody">
                <Notes a={notes} />
              </div>
            )}
            <Sections L={L} stage={nm} />
            {nm === 'Middlegame' && (
              <div className="stagebody">
                <h4 className="sub">
                  Tactics
                  <Cnt a={tactics.map((r) => r.tactic)} />
                </h4>
                <div className="chips">
                  {tactics.map((r, i) => (
                    <a
                      key={i}
                      className={'chip olink' + DN(r.tactic)}
                      target="_blank"
                      rel="noopener"
                      href={r.link || 'https://lichess.org/training'}
                    >
                      {i + 1}. {r.tactic}
                      <CK k={r.tactic} />
                    </a>
                  ))}
                </div>
              </div>
            )}
            <Sections L={L} stage={nm} late />
          </details>
        ))}
        <details className="stage">
          <summary>
            <h3 className="stg">
              Endgame
              <Cnt a={SK('Endgame')} />
              {L.endgameTotal && <Rich className="lvltot" h={L.endgameTotal} />}
            </h3>
          </summary>
          <div className="stagebody">
            <Notes a={L.endgameNotes || []} />
            <Sections L={L} stage="Endgame" />
            {(L.strategy || []).map((g, i) => (
              <Level key={i} g={g} />
            ))}
          </div>
        </details>
      </div>
    </TC.Provider>
  )
}

export default function TrainingTab({ on, L, T }) {
  return (
    <div className={'tabpane' + (on ? ' on' : '')} data-t="training">
      <Daily />
      {L.strategy?.length > 0 && <Training L={L} T={T} />}
    </div>
  )
}
