// Saved games live in IndexedDB. The list (without analysis) is also kept in memory, so reading it stays instant; analysis is read only when a game opens.
// Stores: games and anal keyed by [list, id], kv for small values (match groups, deleted ids, sync state).

const NAME = 'chess-crack'

// Play games and Engine games; both sync to GitHub.
export const LISTS = ['cc_games', 'cc_eng_games']

let db = null

const lists = {},
  kv = {},
  subs = new Set()

const req = (r) =>
  new Promise((ok, no) => {
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error)
  })

const done = (t) =>
  new Promise((ok, no) => {
    t.oncomplete = () => ok()
    t.onerror = t.onabort = () => no(t.error)
  })

const range = (k) => IDBKeyRange.bound([k, -Infinity], [k, Infinity])

// The sync file a game goes in, from its id (the time it was saved): a month for Play games, ten days for Engine games, which come in thousands.
export const bucketOf = (k, id) => {
  const d = new Date(id),
    m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

  if (k === 'cc_games') return m
  return m + '-' + 'abc'[Math.min(2, Math.floor((d.getDate() - 1) / 10))]
}

// Writes run in the order they were made; a failed write is logged and the copy in memory stays.
function write(stores, fn) {
  if (!db) return Promise.resolve()
  const t = db.transaction(stores, 'readwrite')
  fn(t)
  return done(t).catch((e) => console.error('Saving failed', e))
}

// Marks sync files as changed (list|bucket, or list|groups), each with the time of the change.
function mark(keys) {
  const d = { ...(kv.sync_dirty || {}) },
    now = Date.now()

  keys.forEach((x) => (d[x] = now))
  setKV('sync_dirty', d)
  subs.forEach((f) => f())
}

const changed = (k, ids) => mark(ids.map((id) => k + '|' + bucketOf(k, id)))

// Called when a synced game changes.
export const onGames = (f) => {
  subs.add(f)
  return () => subs.delete(f)
}

const sortList = (k) => lists[k].sort((a, b) => b.id - a.id)

// Saved games, newest first, without analysis. The objects are shared: after changing one, call putGame.
export const games = (k) => (lists[k] || []).slice()

export function getKV(key, def) {
  return key in kv ? kv[key] : def
}

export function setKV(key, v) {
  kv[key] = v
  return write(['kv'], (t) => t.objectStore('kv').put(v, key))
}

// Adds or replaces a game. Analysis inside it (g.anal) goes to its own store; the game keeps only the evaluations (ev), which the lists need.
export function putGame(k, g, quiet) {
  const { anal, ...rec } = g,
    L = (lists[k] ||= []),
    i = L.findIndex((x) => x.id === rec.id)

  // An edit made here carries its time, so a sync keeps the newer copy.
  if (i >= 0 && !quiet) rec.mt = Date.now()
  if (anal && anal.ev) rec.ev = anal.ev

  if (i < 0) {
    L.push(rec)
    sortList(k)
  } else L[i] = rec

  const w = write(['games', 'anal'], (t) => {
    t.objectStore('games').put(rec, [k, rec.id])
    if (anal) t.objectStore('anal').put(anal, [k, rec.id])
  })

  if (!quiet) changed(k, [rec.id])
  return w
}

export function putAnal(k, id, a) {
  const rec = (lists[k] || []).find((g) => g.id === id)
  if (rec) rec.ev = a.ev

  const w = write(['games', 'anal'], (t) => {
    t.objectStore('anal').put(a, [k, id])
    if (rec) t.objectStore('games').put(rec, [k, id])
  })

  changed(k, [id])
  return w
}

export async function getAnal(k, id) {
  if (!db) return (lists[k] || []).find((g) => g.id === id)?.anal || null
  return (
    (await req(db.transaction('anal').objectStore('anal').get([k, id]))) || null
  )
}

export function dropGames(k, ids, quiet) {
  if (!ids.length) return Promise.resolve()
  const s = new Set(ids)
  lists[k] = (lists[k] || []).filter((g) => !s.has(g.id))

  const w = write(['games', 'anal'], (t) => {
    ids.forEach((id) => {
      t.objectStore('games').delete([k, id])
      t.objectStore('anal').delete([k, id])
    })
  })

  if (!quiet) changed(k, ids)
  return w
}

// Match groups. Removed ones are remembered so a sync does not bring them back.
export function putGroups(k, a, quiet) {
  const ids = new Set(a.map((x) => x.id)),
    gone = getKV(k + '_b', [])
      .filter((x) => !ids.has(x.id))
      .map((x) => x.id)

  if (gone.length)
    setKV(k + '_bdel', [...new Set([...getKV(k + '_bdel', []), ...gone])])

  const w = setKV(k + '_b', a)
  if (!quiet) mark([k + '|groups'])
  return w
}

// One sync file's games, analysis included, newest first.
export async function bucketGames(k, m) {
  const L = (lists[k] || []).filter((g) => bucketOf(k, g.id) === m)
  if (!db) return L
  const st = db.transaction('anal').objectStore('anal')
  const an = await Promise.all(L.map((g) => req(st.get([k, g.id]))))
  return L.map((g, i) => (an[i] ? { ...g, anal: an[i] } : g))
}

export const buckets = (k) => [
  ...new Set((lists[k] || []).map((g) => bucketOf(k, g.id))),
]

// Moves games and match groups saved by the older version from localStorage. The old copy is removed only after the new one is written.
async function fromLocal() {
  for (const k of LISTS) {
    const raw = localStorage.getItem(k),
      b = localStorage.getItem(k + '_b'),
      del = localStorage.getItem(k + '_del')

    if (raw === null && b === null && del === null) continue

    const J = (x, d) => {
      try {
        return JSON.parse(x) || d
      } catch (e) {
        return d
      }
    }

    const a = J(raw, []),
      dl = [...new Set([...getKV(k + '_del', []), ...J(del, [])])],
      t = db.transaction(['games', 'anal', 'kv'], 'readwrite')

    a.forEach(({ anal, ...g }) => {
      if (anal && anal.ev) g.ev = anal.ev
      t.objectStore('games').put(g, [k, g.id])
      if (anal) t.objectStore('anal').put(anal, [k, g.id])
    })

    if (b !== null) t.objectStore('kv').put(J(b, []), k + '_b')
    if (del !== null) t.objectStore('kv').put(dl, k + '_del')
    await done(t)

    const L = (lists[k] ||= [])

    a.forEach((x) => {
      const g = { ...x }
      if (g.anal && g.anal.ev) g.ev = g.anal.ev
      delete g.anal

      const i = L.findIndex((x) => x.id === g.id)
      if (i < 0) L.push(g)
      else L[i] = g
    })

    sortList(k)
    if (b !== null) kv[k + '_b'] = J(b, [])
    if (del !== null) kv[k + '_del'] = dl

    // The next sync sends these games too.
    if (a.length)
      changed(
        k,
        a.map((g) => g.id),
      )
    if (b !== null) mark([k + '|groups'])
    ;[k, k + '_b', k + '_del'].forEach((x) => localStorage.removeItem(x))
  }
}

// Games saved by the first IndexedDB version have no ev of their own: copy it once from their analysis.
async function addEv() {
  for (const k of LISTS) {
    const keys = await req(
        db.transaction('anal').objectStore('anal').getAllKeys(range(k)),
      ),
      has = new Set(keys.map((x) => x[1])),
      need = lists[k].filter((g) => !g.ev && has.has(g.id))

    if (!need.length) continue

    const st = db.transaction('anal').objectStore('anal'),
      an = await Promise.all(need.map((g) => req(st.get([k, g.id])))),
      t = db.transaction('games', 'readwrite')

    need.forEach((g, i) => {
      if (!an[i] || !an[i].ev) return
      g.ev = an[i].ev
      t.objectStore('games').put(g, [k, g.id])
    })

    await done(t)
  }
}

export async function initDb() {
  // Asks the browser not to clear saved games when the disk fills up.
  navigator.storage?.persist?.().catch(() => {})

  try {
    db = await new Promise((ok, no) => {
      const r = indexedDB.open(NAME, 1)

      r.onupgradeneeded = () => {
        const d = r.result
        d.createObjectStore('games')
        d.createObjectStore('anal')
        d.createObjectStore('kv')
      }

      r.onsuccess = () => ok(r.result)
      r.onerror = () => no(r.error)
    })

    const t = db.transaction(['games', 'kv']),
      gs = t.objectStore('games'),
      ks = t.objectStore('kv')

    const [keys, vals, ...ls] = await Promise.all([
      req(ks.getAllKeys()),
      req(ks.getAll()),
      ...LISTS.map((k) => req(gs.getAll(range(k)))),
    ])

    keys.forEach((x, i) => (kv[x] = vals[i]))

    LISTS.forEach((k, i) => {
      lists[k] = ls[i]
      sortList(k)
    })
  } catch (e) {
    // Without IndexedDB the old localStorage copy stays and is shown.
    console.error('IndexedDB unavailable', e)
    db = null
    for (const k of LISTS)
      try {
        lists[k] = JSON.parse(localStorage.getItem(k) || '[]')
        kv[k + '_b'] = JSON.parse(localStorage.getItem(k + '_b') || '[]')
      } catch (er) {}
    return
  }

  try {
    await fromLocal()
    await addEv()
  } catch (e) {
    console.error('Moving saved games failed', e)
  }
}
