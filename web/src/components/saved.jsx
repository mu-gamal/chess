import { useLayoutEffect, useSyncExternalStore } from 'react'

export const useVer = (api) => useSyncExternalStore(api.subscribe, api.ver)

// The card shell belongs to play.js, so its visibility is set from here.
export const useShow = (api, id, on) =>
  useLayoutEffect(() => {
    api.box(id).style.display = on ? '' : 'none'
  }, [api, id, on])

export const dayOf = (t) => {
  const d = new Date(t)
  return `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`
}

export const resOf = (g) => {
  const win = g.res === (g.user === 'w' ? '1-0' : '0-1')
  return g.res === '1/2-1/2' ? 'd' : g.res === '*' ? 'u' : win ? 'w' : 'l'
}

export const movesTxt = (g) => {
  const n = Math.ceil(g.moves.length / 2)
  return `${n} move${n === 1 ? '' : 's'}`
}

export function DelBtn({ id, ask, setAsk, onYes, q = 'Delete?', cls = 'gx' }) {
  return ask === id ? (
    <>
      <span className="gq">{q}</span>
      <button
        className="pl-btn gy"
        onClick={(e) => {
          e.stopPropagation()
          e.preventDefault()
          setAsk(null)
          onYes(id)
        }}
      >
        Delete
      </button>
      <button
        className="pl-btn gn"
        onClick={(e) => {
          e.stopPropagation()
          e.preventDefault()
          setAsk(null)
        }}
      >
        Cancel
      </button>
    </>
  ) : (
    <button
      className={cls}
      title={q === 'Delete?' ? 'Delete' : 'Delete group'}
      onClick={(e) => {
        e.stopPropagation()
        e.preventDefault()
        setAsk(id)
      }}
    >
      ×
    </button>
  )
}
