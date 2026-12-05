import { useEffect, useRef } from 'react'
import mountPlay from '../play/play.js'

export default function PlayTab({ t, on, storeKey, engine = false }) {
  const mounted = useRef(false)

  useEffect(() => {
    if (mounted.current) return
    mounted.current = true
    mountPlay(t, storeKey, engine)
    // play.js owns this DOM after the first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className={'tabpane' + (on ? ' on' : '')} data-t={t}>
      <div className="play" id={t}></div>
    </div>
  )
}
