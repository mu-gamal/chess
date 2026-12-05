import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  syncSnap,
  syncSub,
  syncTime,
  connect,
  syncNow,
  disconnect,
} from '../sync.js'

const CLOUD =
  'M6.5 19a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 17.7 8.6 5.2 5.2 0 0 1 17.5 19z'

function Pop({ s }) {
  const tok = useRef(null),
    [err, setErr] = useState('')

  if (!s.on)
    return (
      <>
        <div className="sp-t">Sync</div>
        <div className="sp-s">Paste a GitHub token with Gists read & write</div>
        <input
          className="pl-in"
          id="spTok"
          ref={tok}
          type="password"
          placeholder="github_pat_…"
          spellCheck="false"
        />
        <div className="pl-err" id="spErr">
          {err}
        </div>
        <button
          className="pl-btn main"
          id="spGo"
          onClick={async () => {
            const v = tok.current.value.trim()
            if (!v) return
            try {
              await connect(v)
            } catch (e) {
              setErr(e.message)
            }
          }}
        >
          Connect
        </button>
      </>
    )

  return (
    <>
      <div className="sp-t">Sync</div>
      <div className={'sp-s ' + s.state}>
        {s.state === 'ok'
          ? 'Synced at ' + syncTime(s.last)
          : s.state === 'busy'
            ? 'Syncing…'
            : s.state === 'err'
              ? s.errMsg
              : ''}
      </div>
      <div className="sp-row">
        <button className="pl-btn" id="spNow" onClick={syncNow}>
          Sync now
        </button>
        <button className="pl-btn" id="spOff" onClick={disconnect}>
          Disconnect
        </button>
      </div>
    </>
  )
}

export default function SyncButton() {
  const s = useSyncExternalStore(syncSub, syncSnap),
    [open, setOpen] = useState(false)

  useEffect(() => {
    const off = (e) => {
      if (!e.target.closest('.syncw')) setOpen(false)
    }

    document.addEventListener('pointerdown', off, true)
    return () => document.removeEventListener('pointerdown', off, true)
  }, [])

  const title =
    s.state === 'ok'
      ? 'Synced ' + syncTime(s.last)
      : s.state === 'busy'
        ? 'Syncing…'
        : s.state === 'err'
          ? s.errMsg
          : 'Sync off'

  return (
    <div className="syncw">
      <button
        className="themebtn syncbtn"
        id="syncBtn"
        data-s={s.state}
        title={title}
        onClick={(e) => {
          e.stopPropagation()
          setOpen(!open)
        }}
      >
        <svg viewBox="0 0 24 24">
          <path d={CLOUD} />
        </svg>
        <i></i>
      </button>
      <div className={'sync-pop' + (open ? ' on' : '')} id="syncPop">
        {open && <Pop s={s} />}
      </div>
    </div>
  )
}
