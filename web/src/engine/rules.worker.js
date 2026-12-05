import { Chess } from './chess.js'
import RuleEngine from './rules.js'

onmessage = (e) => {
  const { id, startFen, sans, depth, cfg, ph } = e.data,
    R = RuleEngine.rules

  if (ph) Object.assign(RuleEngine.ph, ph)

  cfg.forEach((c) => {
    const r = R.find((x) => x.id === c.id)
    if (r) {
      r.on = c.on
      if (c.weight != null) r.weight = c.weight
      if (c.vals && r.vals) Object.assign(r.vals, c.vals)
      if (c.depth != null) r.depth = c.depth
      if (c.phase) r.phase = c.phase
    }
  })

  let r = null
  try {
    const g = new Chess(startFen)
    sans.forEach((s) => g.move(s))
    r = RuleEngine.best(g, depth)
  } catch (err) {}
  postMessage({ id, r })
}
