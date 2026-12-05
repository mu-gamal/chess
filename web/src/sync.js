import {
  LISTS,
  onGames,
  getKV,
  setKV,
  games,
  buckets,
  bucketGames,
  bucketOf,
  putGame,
  dropGames,
  putGroups,
} from './db.js'

// Settings kept in localStorage. Games sync from IndexedDB: a Gist file per month of Play games, per ten days of Engine games, and one for match groups.
const KEYS = ['cc_daily', 'cc_play', 'cc_theme']

const FILE = 'chess-crack-sync.json',
  TAG = { cc_games: 'games', cc_eng_games: 'eng' },
  GFILE = (k, b) => `chess-crack-${TAG[k]}-${b}.json`,
  GROUPS = (k) => `chess-crack-${TAG[k]}-groups.json`,
  BUCKET = (k) =>
    new RegExp(`^chess-crack-${TAG[k]}-(\\d{4}-\\d{2}(?:-[abc])?)\\.json$`)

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

// Short fingerprint of a file, to skip months that did not change.
const hash = (s) => {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) | 0
  return s.length + ':' + (h >>> 0).toString(36)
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

// Settings: the newer side wins for each key.
function mergeSet(a, b) {
  const out = { data: {}, ts: {} }

  KEYS.forEach((k) => {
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

const sameSet = (x, y) =>
  KEYS.every((k) => (x.data[k] ?? null) === (y.data[k] ?? null))

// Analysis last, so the same game always gives the same text.
const norm = (x) => {
  const g = { ...x },
    anal = g.anal

  // The evaluations travel inside the analysis only.
  delete g.anal
  delete g.ev
  return anal ? { ...g, anal } : g
}

const raw = (y) => !!(y && y.anal && y.anal.l2),
  newer = (y) => Math.max(y.mt || 0, (y.anal && y.anal.at) || 0)

// Games: kept by id. A copy with analysis beats one without, then the one changed last; on a tie the remote copy stays.
function mergeGames(loc, rem, del) {
  const g = new Map()

  ;[...rem, ...loc].forEach((x) => {
    const o = g.get(x.id)

    if (
      !o ||
      (!o.anal && x.anal) ||
      (!raw(o) && raw(x)) ||
      (!!o.anal === !!x.anal && raw(o) === raw(x) && newer(x) > newer(o))
    )
      g.set(x.id, x)
  })

  return [...g.values()]
    .filter((x) => !del.has(x.id))
    .sort((x, y) => y.id - x.id)
    .map(norm)
}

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
      files: { [FILE]: { content: JSON.stringify({ v: 2, ...local() }) } },
    }),
  })

  put('cc_sync_gist', c.id)
  setKV('sync_hash', null)
  return c.id
}

const read = async (f) =>
  !f ? null : f.truncated ? await (await fetch(f.raw_url)).text() : f.content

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

// Sends changed files, a few megabytes per request.
async function upload(id, files) {
  let part = {},
    size = 0

  const send = async () => {
    if (!size) return

    await api('/gists/' + id, {
      method: 'PATCH',
      body: JSON.stringify({ files: part }),
    })

    part = {}
    size = 0
  }

  for (const [n, f] of Object.entries(files)) {
    part[n] = f
    size += f ? f.content.length : 1
    if (size > 4e6) await send()
  }
  await send()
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
    const t0 = Date.now()

    let id = await findGist(),
      gist

    try {
      gist = await api('/gists/' + id)
    } catch (e) {
      if (/404/.test(e.message)) {
        LS.removeItem('cc_sync_gist')
        id = await findGist()
        gist = await api('/gists/' + id)
      } else throw e
    }

    const files = gist.files || {},
      mainTxt = await read(files[FILE]),
      mo = J(mainTxt) || {},
      r = { data: { ...(mo.data || {}) }, ts: mo.ts || {} }

    // Version 1 kept Play games in the main file; version 2 kept one deleted list.
    const legacy = J(r.data.cc_games) || [],
      delR = Array.isArray(mo.del) ? { cc_games: mo.del } : mo.del || {},
      gdelR = mo.gdel || {}

    if (r.data.cc_games_del)
      delR.cc_games = [...(delR.cc_games || []), ...J(r.data.cc_games_del)]
    delete r.data.cc_games
    delete r.data.cc_games_del

    let changed = false

    const hs = getKV('sync_hash', null) || {},
      newH = { ...hs },
      dirty = {},
      out = {},
      dels = {},
      gdels = {}

    // Older versions marked Play months without the list name.
    for (const [x, t] of Object.entries(getKV('sync_dirty', {})))
      dirty[x.includes('|') ? x : 'cc_games|' + x] = t

    for (const k of LISTS) {
      const del = new Set([...getKV(k + '_del', []), ...(delR[k] || [])]),
        fresh = !hs['_' + k],
        byB = {},
        re = BUCKET(k)

      if (k === 'cc_games')
        legacy.forEach((x) => (byB[bucketOf(k, x.id)] ||= []).push(x))

      const gone = games(k)
        .filter((x) => del.has(x.id))
        .map((x) => x.id)

      if (gone.length) {
        await dropGames(k, gone, true)
        changed = true
      }

      const bs = new Set([
        ...Object.keys(files)
          .map((n) => re.exec(n)?.[1])
          .filter(Boolean),
        ...Object.keys(dirty)
          .filter((x) => x.startsWith(k + '|') && x !== k + '|groups')
          .map((x) => x.slice(k.length + 1)),
        ...Object.keys(byB),
        ...(fresh ? buckets(k) : []),
      ])

      for (const m of bs) {
        const f = GFILE(k, m),
          hk = k + '|' + m,
          rt = await read(files[f])

        if (
          !dirty[hk] &&
          !byB[m] &&
          !fresh &&
          rt !== null &&
          hs[hk] === hash(rt)
        )
          continue

        const loc = await bucketGames(k, m),
          merged = mergeGames(loc, [...(J(rt) || []), ...(byB[m] || [])], del),
          txt = JSON.stringify(merged)

        if (txt !== (rt ?? '[]'))
          out[f] = merged.length ? { content: txt } : null

        const had = new Map(loc.map((x) => [x.id, JSON.stringify(norm(x))])),
          keep = new Set(merged.map((x) => x.id))

        for (const x of merged)
          if (had.get(x.id) !== JSON.stringify(x)) {
            await putGame(k, x, true)
            changed = true
          }

        const rm = loc.filter((x) => !keep.has(x.id)).map((x) => x.id)
        if (rm.length) {
          await dropGames(k, rm, true)
          changed = true
        }

        if (merged.length) newH[hk] = hash(txt)
        else delete newH[hk]
      }

      // Match groups: kept by id, the one with more games played wins; removed ones stay removed.
      const gdel = new Set([...getKV(k + '_bdel', []), ...(gdelR[k] || [])]),
        gf = GROUPS(k),
        grt = await read(files[gf]),
        gl = getKV(k + '_b', [])

      if (gl.length || grt !== null || gdel.size) {
        const g = new Map()

        ;[...(J(grt) || []), ...gl].forEach((x) => {
          const o = g.get(x.id)
          if (
            !o ||
            (x.played || 0) > (o.played || 0) ||
            ((x.played || 0) === (o.played || 0) &&
              (x.last || 0) > (o.last || 0))
          )
            g.set(x.id, x)
        })

        const merged = [...g.values()]
            .filter((x) => !gdel.has(x.id))
            .sort((x, y) => y.id - x.id),
          txt = JSON.stringify(merged)

        if (txt !== (grt ?? '[]'))
          out[gf] = merged.length ? { content: txt } : null
        if (JSON.stringify(gl) !== txt) {
          await putGroups(k, merged, true)
          changed = true
        }
      }

      newH['_' + k] = 1
      dels[k] = [...del].sort((a, b) => a - b)
      gdels[k] = [...gdel].sort((a, b) => a - b)
    }

    const l = local(),
      s = mergeSet(l, r),
      mainOut = JSON.stringify({ v: 3, ...s, del: dels, gdel: gdels })

    if (mainOut !== mainTxt) out[FILE] = { content: mainOut }
    // Files of months not on GitHub yet that ended empty need no delete.
    for (const n of Object.keys(out))
      if (out[n] === null && !files[n]) delete out[n]

    await upload(id, out)

    for (const k of LISTS) {
      if (dels[k].length !== getKV(k + '_del', []).length)
        setKV(k + '_del', dels[k])
      if (gdels[k].length !== getKV(k + '_bdel', []).length)
        setKV(k + '_bdel', gdels[k])
    }
    setKV('sync_hash', newH)

    // Files changed while this sync ran stay marked for the next one.
    const d2 = {}
    for (const [x, t] of Object.entries(dirty)) if (t > t0) d2[x] = t
    for (const [x, t] of Object.entries(getKV('sync_dirty', {})))
      if (t > t0) d2[x] = t
    setKV('sync_dirty', d2)

    if (!sameSet(s, l)) {
      applyLocal(s)
      changed = true
    }

    if (changed && first && !sessionStorage.getItem('cc_sync_rl')) {
      sessionStorage.setItem('cc_sync_rl', '1')
      location.reload()
      return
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

function schedule(ms = 2000) {
  if (!tok()) return
  clearTimeout(timer)
  setState('busy')
  timer = setTimeout(() => sync(false), ms)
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
  setKV('sync_hash', null)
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
  setKV('sync_hash', null)
  setState('off')
}

// Engine matches save a game every few seconds, so games wait for a longer pause.
onGames(() => schedule(10000))

export default function startSync() {
  setState(tok() ? 'busy' : 'off')
  sync(true)
}
