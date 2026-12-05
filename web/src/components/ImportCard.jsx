import { useState } from 'react'

export default function ImportCard({ api }) {
  const [txt, setTxt] = useState(''),
    [err, setErr] = useState('')

  return (
    <div className="pl-card" id="plAnaCard">
      <div className="pl-lbl">Analyze</div>
      <textarea
        className="pl-in"
        id="plImp"
        rows="3"
        spellCheck="false"
        placeholder="Paste PGN or FEN"
        value={txt}
        onChange={(e) => {
          setTxt(e.target.value)
          setErr('')
        }}
      ></textarea>
      <div className="pl-err" id="plImpErr">
        {err}
      </div>
      <button
        className="pl-btn"
        id="plImpGo"
        onClick={() => {
          const e = api.importGame(txt)
          setErr(e || '')
          if (!e) setTxt('')
        }}
      >
        Analyze
      </button>
    </div>
  )
}
