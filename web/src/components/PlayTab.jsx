import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import mountPlay from '../play/play.js'
import SavedGames from './SavedGames.jsx'
import MaxGames from './MaxGames.jsx'

export default function PlayTab({ t, on, storeKey, engine = false }) {
  const mounted = useRef(false),
    [api, setApi] = useState(null)

  useEffect(() => {
    if (mounted.current) return
    mounted.current = true
    setApi(mountPlay(t, storeKey, engine))
    // play.js owns this DOM after the first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className={'tabpane' + (on ? ' on' : '')} data-t={t}>
      <div className="play" id={t}></div>
      {api && createPortal(<SavedGames api={api} />, api.box('plSaved'))}
      {api && !engine && createPortal(<MaxGames api={api} />, api.box('plMax'))}
    </div>
  )
}
