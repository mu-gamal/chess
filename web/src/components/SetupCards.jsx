import { sfN, tier } from '../play/format.js'
import { useVer } from './saved.jsx'
import LevelIcon from './LevelIcon.jsx'

const COLORS = [
  ['w', 'White'],
  ['r', 'Random'],
  ['b', 'Black'],
]

const TCS = [
  ['none', 'No clock'],
  ['10+5', '10+5'],
  ['15+10', '15+10'],
]

function Seg({ id, opts, value, onPick }) {
  return (
    <div className="seg" id={id}>
      {opts.map(([v, t]) => (
        <button
          key={v}
          data-v={v}
          className={v === value ? 'on' : undefined}
          onClick={() => onPick(v)}
        >
          {t}
        </button>
      ))}
    </div>
  )
}

function EloTag({ api }) {
  const e = api.st.elo

  return (
    <span className="pl-evr">
      <span id="plAv">
        <LevelIcon e={e} emoji={api.SET.icons === 'emoji'} />
        <span className="eavn">{tier(e).n}</span>
      </span>
      <span id="plElo">{sfN(e)}</span>
    </span>
  )
}

function EloSlider({ api, max }) {
  const st = api.st

  return (
    <>
      <input
        type="range"
        id="plStr"
        min="1000"
        max={max}
        step="100"
        value={st.elo}
        onChange={(e) => api.setElo(+e.target.value)}
      />
      <div className="pl-ticks">
        <span>1000</span>
        <span className="pl-lw" id="plLw">
          {st.bestWin ? `Best win: ${st.bestWin}` : ''}
        </span>
        <span>{max === 3200 ? 'Max' : max}</span>
      </div>
    </>
  )
}

export default function SetupCards({ api }) {
  useVer(api)

  const st = api.st

  const color = (
    <Seg
      id="plColor"
      opts={COLORS}
      value={st.colorPick}
      onPick={(v) => api.pick('colorPick', v)}
    />
  )

  if (api.E)
    return (
      <div className="pl-card eng-m">
        <div className="pl-lbl">Match</div>
        <div className="eng-row">
          <span>Play as</span>
          {color}
        </div>
        <div className="eng-str">
          <div className="eng-row">
            <span>Stockfish strength</span>
            <EloTag api={api} />
          </div>
          <EloSlider api={api} max={3100} />
        </div>
        <div className="eng-rr">
          <div className="eng-row">
            <span>Games</span>
            <input
              className="pl-in"
              id="plGames"
              type="number"
              min="1"
              max="1000"
              defaultValue="200"
            />
          </div>
          <div className="eng-row">
            <span>Parallel</span>
            <input
              className="pl-in"
              id="plPar"
              type="number"
              min="1"
              max="10"
              defaultValue="10"
            />
          </div>
        </div>
        <button className="pl-btn main" id="plNew" onClick={api.start}>
          Start match
        </button>
      </div>
    )

  return (
    <>
      <div className="pl-card">
        <div className="pl-lbl">Play as</div>
        {color}
      </div>
      <div className="pl-card">
        <div className="pl-lbl">Time control</div>
        <Seg
          id="plTc"
          opts={TCS}
          value={st.tc}
          onPick={(v) => api.pick('tc', v)}
        />
      </div>
      <div className="pl-card">
        <div className="pl-lbl">
          Engine strength <EloTag api={api} />
        </div>
        <EloSlider api={api} max={3200} />
      </div>
      <button className="pl-btn main" id="plNew" onClick={api.start}>
        Start game
      </button>
    </>
  )
}
