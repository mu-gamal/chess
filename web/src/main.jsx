import './sync.js'
import './styles/base.css'
import './styles/sections.css'
import './styles/training.css'
import './styles/play.css'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { initDb } from './db.js'

// Saved games are read before the page draws.
initDb().then(() => createRoot(document.getElementById('root')).render(<App />))
