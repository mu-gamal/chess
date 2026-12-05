import { useEffect, useRef } from 'react'

const GOALS = `<div class="daily goals"><b>Goals</b><span class="gnext"><span class="gs">1 Oct 2026<i>→</i><strong>1 Oct 2027</strong></span><u></u><span class="gs"><em>FIDE</em>0<i>→</i><strong>1800</strong></span><u></u><span class="gs"><em>Online</em>1600<i>→</i><strong>2600</strong></span></span></div><div class="daily goals"><b>Big goals</b><span>World #1</span><span>Beat the engine</span><span>Solve chess</span></div><div class="daily"><b>Daily</b><span>3 rapid games (10+5 or 15+10)</span><span>Analyze at least 1 of them</span><span>10 puzzles minimum</span><span>2 items from Training</span></div>`

// Clicking a daily item marks it done for today (cc_daily), indexed by its place among all .daily spans.
function bindDaily(root) {
  const t = new Date(),
    day = `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`

  let st = {}
  try {
    const o = JSON.parse(localStorage.getItem('cc_daily') || '{}')
    st = o.day === day ? o.done || {} : {}
  } catch (e) {}

  const save = () => {
    try {
      localStorage.setItem('cc_daily', JSON.stringify({ day, done: st }))
    } catch (e) {}
  }

  root.querySelectorAll('.daily span').forEach((el, i) => {
    el.classList.toggle('done', !!st[i])

    el.addEventListener('click', () => {
      st[i] = !st[i]
      if (!st[i]) delete st[i]
      el.classList.toggle('done', !!st[i])
      save()
    })
  })
}

export default function TrainingTab({ on, html }) {
  const ref = useRef(null),
    bound = useRef(false)

  useEffect(() => {
    if (bound.current) return
    bound.current = true
    bindDaily(ref.current)
  }, [])

  return (
    <div
      ref={ref}
      className={'tabpane' + (on ? ' on' : '')}
      data-t="training"
      dangerouslySetInnerHTML={{ __html: GOALS + html }}
    />
  )
}
