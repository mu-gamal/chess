const KEYS = ['cc_games', 'cc_games_del', 'cc_daily', 'cc_play', 'cc_theme']
const FILE = 'chess-crack-sync.json'

const LS = localStorage,
  set0 = Storage.prototype.setItem,
  get = (k) => LS.getItem(k),
  put = (k, v) => set0.call(LS, k, v)

const tok = () => get('cc_sync_token'),
  meta = () => {
    try {
      return JSON.parse(get('cc_sync_meta') || '{}')
    } catch (e) {
      return {}
    }
  }

let applying = false,
  timer = null,
  busy = false,
  again = false,
  state = 'off',
  last = 0,
  errMsg = ''

Storage.prototype.setItem = function (k, v) {
  set0.call(this, k, v)
  if (this === LS && !applying && KEYS.includes(k)) {
    const m = meta()
    m[k] = Date.now()
    put('cc_sync_meta', JSON.stringify(m))
    schedule()
  }
}

const api = async (path, opt = {}) => {
  const r = await fetch('https://api.github.com' + path, {
    ...opt,
    headers: {
      Authorization: 'Bearer ' + tok(),
      Accept: 'application/vnd.github+json',
      ...(opt.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })

  if (!r.ok)
    throw new Error(
      r.status === 401
        ? 'Invalid token'
        : r.status === 403
          ? 'Token has no Gists permission'
          : 'GitHub error ' + r.status,
    )
  return r.json()
}

const J = (s) => {
  try {
    return JSON.parse(s)
  } catch (e) {
    return null
  }
}

function local() {
  const data = {},
    m = meta()

  KEYS.forEach((k) => {
    const v = get(k)
    if (v !== null) data[k] = v
  })

  return { data, ts: m }
}

function merge(a, b) {
  const out = { data: {}, ts: {} }

  const del = [
    ...new Set([
      ...(J(a.data.cc_games_del) || []),
      ...(J(b.data.cc_games_del) || []),
    ]),
  ]

  const g = new Map()

  const both = [...(J(b.data.cc_games) || []), ...(J(a.data.cc_games) || [])]

  both.forEach((x) => {
    const o = g.get(x.id),
      raw = (y) => !!(y && y.anal && y.anal.l2)

    if (
      !o ||
      (!o.anal && x.anal) ||
      (!raw(o) && raw(x)) ||
      (o.anal && x.anal && (x.anal.at || 0) > (o.anal.at || 0))
    )
      g.set(x.id, x)
  })

  const games = [...g.values()]
    .filter((x) => !del.includes(x.id))
    .sort((x, y) => y.id - x.id)

  if (
    games.length ||
    a.data.cc_games !== undefined ||
    b.data.cc_games !== undefined
  )
    out.data.cc_games = JSON.stringify(games)
  if (del.length) out.data.cc_games_del = JSON.stringify(del)

  const gameKeys = ['cc_games', 'cc_games_del']

  gameKeys.forEach((k) => {
    out.ts[k] = Math.max(a.ts[k] || 0, b.ts[k] || 0)
  })

  KEYS.slice(2).forEach((k) => {
    const ta = a.ts[k] || 0,
      tb = b.ts[k] || 0,
      src =
        a.data[k] === undefined
          ? b
          : b.data[k] === undefined
            ? a
            : ta >= tb
              ? a
              : b

    if (src.data[k] !== undefined) {
      out.data[k] = src.data[k]
      out.ts[k] = Math.max(ta, tb)
    }
  })

  return out
}

const same = (x, y) =>
  KEYS.every((k) => (x.data[k] ?? null) === (y.data[k] ?? null))

async function findGist() {
  let id = get('cc_sync_gist')
  if (id) return id
  for (let p = 1; p <= 10; p++) {
    const l = await api(`/gists?per_page=100&page=${p}`)
    const f = l.find((x) => x.files && x.files[FILE])
    if (f) {
      put('cc_sync_gist', f.id)
      return f.id
    }
    if (l.length < 100) break
  }

  const c = await api('/gists', {
    method: 'POST',
    body: JSON.stringify({
      description: 'Chess Crack sync',
      public: false,
      files: { [FILE]: { content: JSON.stringify({ v: 1, ...local() }) } },
    }),
  })

  put('cc_sync_gist', c.id)
  return c.id
}

async function remote(id) {
  const g = await api('/gists/' + id),
    f = g.files[FILE]

  if (!f) return { data: {}, ts: {} }
  const txt = f.truncated ? await (await fetch(f.raw_url)).text() : f.content
  const o = J(txt) || {}
  return { data: o.data || {}, ts: o.ts || {} }
}

function applyLocal(m) {
  applying = true
  try {
    KEYS.forEach((k) => {
      if (m.data[k] !== undefined) put(k, m.data[k])
    })

    put('cc_sync_meta', JSON.stringify({ ...meta(), ...m.ts }))
  } finally {
    applying = false
  }
}

async function sync(first) {
  if (!tok()) return
  if (busy) {
    again = true
    return
  }
  busy = true
  setState('busy')
  try {
    let id = await findGist(),
      r

    try {
      r = await remote(id)
    } catch (e) {
      if (/404/.test(e.message)) {
        LS.removeItem('cc_sync_gist')
        id = await findGist()
        r = await remote(id)
      } else throw e
    }

    const l = local(),
      m = merge(l, r)

    if (!same(m, r))
      await api('/gists/' + id, {
        method: 'PATCH',
        body: JSON.stringify({
          files: { [FILE]: { content: JSON.stringify({ v: 1, ...m }) } },
        }),
      })
    if (!same(m, l)) {
      applyLocal(m)
      if (first && !sessionStorage.getItem('cc_sync_rl')) {
        sessionStorage.setItem('cc_sync_rl', '1')
        location.reload()
        return
      }
    }
    sessionStorage.removeItem('cc_sync_rl')
    last = Date.now()
    errMsg = ''
    setState('ok')
  } catch (e) {
    errMsg = e.message || 'Sync failed'
    setState('err')
  } finally {
    busy = false
    if (again) {
      again = false
      schedule()
    }
  }
}

function schedule() {
  if (!tok()) return
  clearTimeout(timer)
  setState('busy')
  timer = setTimeout(() => sync(false), 2000)
}

const t12 = (ts) =>
  new Date(ts).toLocaleTimeString('en', {
    hour: 'numeric',
    minute: '2-digit',
  })

const subs = new Set()

function setState(s) {
  state = s
  subs.forEach((f) => f())
}

// For the sync button: a snapshot that changes whenever the state does.
let snap = null

export const syncSnap = () => {
  if (
    !snap ||
    snap.state !== state ||
    snap.last !== last ||
    snap.errMsg !== errMsg ||
    snap.on !== !!tok()
  )
    snap = { state, last, errMsg, on: !!tok() }
  return snap
}

export const syncSub = (f) => {
  subs.add(f)
  return () => subs.delete(f)
}

export const syncTime = t12

// Saves the token if GitHub accepts it, then syncs; throws the error otherwise.
export async function connect(v) {
  put('cc_sync_token', v)
  LS.removeItem('cc_sync_gist')
  try {
    await api('/user')
  } catch (er) {
    LS.removeItem('cc_sync_token')
    throw er
  }
  setState(state)
  sync(true)
}

export const syncNow = () => sync(false)

export function disconnect() {
  LS.removeItem('cc_sync_token')
  LS.removeItem('cc_sync_gist')
  setState('off')
}

export default function startSync() {
  setState(tok() ? 'busy' : 'off')
  sync(true)
}
