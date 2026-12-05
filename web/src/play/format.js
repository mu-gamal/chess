export const lineF = (L) => 1 + 0.6 * (L - 1)

export const fmtEv = (e) =>
  !e
    ? ''
    : e.mate !== undefined
      ? e.mate === 0
        ? '#'
        : (e.mate > 0 ? '+M' : '-M') + Math.abs(e.mate)
      : (e.cp >= 0 ? '+' : '') + (e.cp / 100).toFixed(1)

export const FIG = { n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }

export const fmtT = (ms) => {
  const s = ms / 1000
  if (s < 60) return s.toFixed(1) + 's'
  const m = Math.floor(s / 60)
  return m + ':' + String(Math.floor(s % 60)).padStart(2, '0')
}

export const fmt = (ms) => {
  ms = Math.max(0, ms)
  const s = ms / 1000
  if (s < 10) return s.toFixed(1)

  const m = Math.floor(s / 60),
    ss = Math.floor(s % 60)

  return `${m}:${String(ss).padStart(2, '0')}`
}

export const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  )

export const MAXE = 3200,
  sfN = (e) => (e >= MAXE ? 'Max' : e)

export const vsH = (w, b) =>
  `<span class="pw">${esc(w)}</span> vs <span class="pb">${esc(b)}</span>`

export const tier = (e) =>
  e >= MAXE
    ? { n: 'GOD', p: 'K', e: '🤖', c: '#16140f' }
    : e < 1400
      ? { n: 'Rookie', p: 'P', e: '🙂', c: '#5a9e4b' }
      : e < 1800
        ? { n: 'Intermediate', p: 'N', e: '😄', c: '#3f7fc4' }
        : e < 2300
          ? { n: 'Advanced', p: 'R', e: '😏', c: '#8a5cc7' }
          : { n: 'Beast', p: 'Q', e: '😈', c: '#d0453a' }

export const fmtDur = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000)),
    h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    r = s % 60

  return h ? `${h}h ${m}m` : m ? `${m}m ${r}s` : `${r}s`
}

export const rtR = (o) => {
  const r = {}
  for (const k in o || {}) r[k] = Math.round(o[k])
  return r
}

export const packWhy = (r) =>
  [
    r.stage === 'mate' ? 1 : r.stage === 'promote' ? 2 : 0,
    r.excluded || 0,
    ...(r.parts || []).map((p) => Math.round(p.v)),
  ].join(',')

export const addRt = (o, t) => {
  if (t) for (const k in t) o[k] = (o[k] || 0) + t[k]
}

export const perfOf = (M) => {
  const s = M.played ? (M.w + M.d / 2) / M.played : 0
  return !M.played
    ? '—'
    : s <= 0
      ? '< ' + (M.elo - 800)
      : s >= 1
        ? '> ' + (M.elo + 800)
        : Math.round(M.elo + 400 * Math.log10(s / (1 - s)))
}

export const f2 = (v) => (v >= 0 ? '+' : '') + (v / 100).toFixed(2)

export const matchTime = (M) =>
  fmtDur((M.on ? Date.now() : M.last || Date.now()) - M.id)
