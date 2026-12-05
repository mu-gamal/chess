import { useEffect, useState } from 'react'
import { useVer } from './saved.jsx'

const GEAR =
  'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.3 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.6 7.6 0 0 0 1.7 1l.3 2.6h4l.3-2.6a7.6 7.6 0 0 0 1.7-1l2.5 1 2-3.5zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z'

const FLIP = 'M7 3 3 7h3v9h2V7h3zM17 21l4-4h-3V8h-2v9h-3z'

const CHECKS = [
  ['sound', 'Sound', false],
  ['legal', 'Show legal moves', true],
  ['evalbar', 'Evaluation bar', true],
  ['wood', 'Wood board', false],
  ['badges', 'Move icons on board', true],
]

export default function Toolbar({ api }) {
  useVer(api)

  const S = api.SET,
    [open, setOpen] = useState(false)

  useEffect(() => {
    const off = (e) => {
      if (!e.target.closest('#plPop,#plGear')) setOpen(false)
    }

    document.addEventListener('pointerdown', off, true)
    return () => document.removeEventListener('pointerdown', off, true)
  }, [])

  return (
    <>
      <div className="pl-tbtn">
        <button
          id="plGear"
          title="Settings"
          onClick={(e) => {
            e.stopPropagation()
            setOpen(!open)
          }}
        >
          <svg viewBox="0 0 24 24">
            <path d={GEAR} />
          </svg>
        </button>
        <button id="plFlip" title="Flip board" onClick={api.flip}>
          <svg viewBox="0 0 24 24">
            <path d={FLIP} />
          </svg>
        </button>
      </div>
      <div className={'pl-pop' + (open ? ' on' : '')} id="plPop">
        {CHECKS.map(([k, t, redraw]) => (
          <label key={k}>
            <span>{t}</span>
            <input
              type="checkbox"
              checked={!!S[k]}
              onChange={(e) => api.setOpt(k, e.target.checked, redraw)}
            />
          </label>
        ))}
        <label>
          <span>Suggested moves</span>
          <select
            value={S.lines}
            onChange={(e) => api.setOpt('lines', +e.target.value, true)}
          >
            {api.linesOpts().map(([k, t]) => (
              <option key={k} value={k}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Level icons</span>
          <select
            value={S.icons}
            onChange={(e) => api.setOpt('icons', e.target.value, true)}
          >
            <option value="pieces">Pieces</option>
            <option value="emoji">Emoji</option>
          </select>
        </label>
      </div>
    </>
  )
}
