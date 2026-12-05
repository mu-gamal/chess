import { useEffect } from 'react'
import PIECES from '../data/pieces.js'
import startSync from '../sync.js'
import SyncButton from './SyncButton.jsx'

const toggleTheme = () => {
  const d = document.documentElement,
    dk = d.dataset.theme !== 'dark'

  if (dk) d.dataset.theme = 'dark'
  else delete d.dataset.theme
  try {
    localStorage.setItem('cc_theme', dk ? 'dark' : 'purple')
  } catch (e) {}
}

export default function Header() {
  useEffect(() => {
    document.getElementById('favicon').href = PIECES.P
    startSync()
  }, [])

  return (
    <header>
      <h1 className="hlogo">
        <img className="logo" id="logo" alt="" src={PIECES.P} />
        Chess
        <span className="me" aria-hidden="true">
          <svg viewBox="0 0 300 50" width="300" height="50">
            <path className="me-p" d="M200 30C150 44 70 46 36 12" />
            <path className="me-h" d="M36 12l3.5 11.5M36 12l11.5 3.5" />
          </svg>
          <b>That's me</b>
        </span>
      </h1>
      <SyncButton />
      <button
        className="themebtn"
        id="themeBtn"
        title="Theme"
        onClick={toggleTheme}
      >
        <svg viewBox="0 0 24 24">
          <path d="M12 3a9 9 0 1 0 9 9c0-.5 0-1-.1-1.4A5.5 5.5 0 0 1 13.4 3.1 9.3 9.3 0 0 0 12 3z" />
        </svg>
      </button>
    </header>
  )
}
