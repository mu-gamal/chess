import { useEffect, useMemo, useState } from 'react'
import LOG from './data/log.js'
import { buildLog } from './data/render.js'
import Header from './components/Header.jsx'
import TabBar from './components/TabBar.jsx'
import TrainingTab from './components/TrainingTab.jsx'
import ResearchTab from './components/ResearchTab.jsx'
import PlayTab from './components/PlayTab.jsx'

const firstTab = () => {
  let t = 'training'
  try {
    t = localStorage.getItem('cc_tab') || 'training'
  } catch (e) {}
  if (new URLSearchParams(location.search).has('game')) t = 'engine'
  return t
}

export default function App() {
  const log = useMemo(() => buildLog(LOG), [])
  const [tab, setTab] = useState(firstTab)

  useEffect(() => {
    try {
      localStorage.setItem('cc_tab', tab)
    } catch (e) {}
  }, [tab])

  useEffect(() => {
    const sh = () => {
      const hd = document.querySelector('header'),
        tb = document.querySelector('.tabs'),
        r = document.documentElement.style

      if (hd) r.setProperty('--hh', hd.offsetHeight + 'px')
      if (tb) r.setProperty('--th', tb.offsetHeight + 'px')
    }

    sh()
    addEventListener('resize', sh)
    addEventListener('load', sh)
    return () => {
      removeEventListener('resize', sh)
      removeEventListener('load', sh)
    }
  }, [])

  return (
    <div className="wrap">
      <Header />
      <div id="app">
        <TabBar tab={tab} onTab={setTab} progress={log.progress} />
        <TrainingTab on={tab === 'training'} html={log.training} />
        <ResearchTab on={tab === 'research'} html={log.research} />
        <PlayTab t="play" on={tab === 'play'} storeKey="cc_games" />
        <PlayTab
          t="engine"
          on={tab === 'engine'}
          storeKey="cc_eng_games"
          engine
        />
      </div>
    </div>
  )
}
