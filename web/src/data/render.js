import PIECES from './pieces.js'
import EVALS from './evals.js'

const esc = (s) =>
  String(s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  )

function evalBar(e) {
  if (!e) return ''
  let pct, txt
  if (e.mate !== undefined) {
    pct = e.mate > 0 ? 100 : 0
    txt = 'M' + Math.abs(e.mate)
  } else if (Math.abs(e.cp) >= 15000) {
    pct = e.cp > 0 ? 100 : 0
    txt = 'TB'
  } else {
    pct = 50 + 50 * (2 / (1 + Math.exp(-0.004 * e.cp)) - 1)
    txt = (Math.abs(e.cp) / 100).toFixed(1)
  }
  const whiteAhead = pct >= 50
  return `<div class="evalbar"><div class="w" style="height:${pct}%"></div><div class="v ${whiteAhead ? 'bot' : 'top'}">${txt}</div></div>`
}

function board(fen, note, flip) {
  const rows = fen.split(' ')[0].split('/')

  const g = rows.map((row) => {
    const a = []
    for (const ch of row) {
      if (/\d/.test(ch)) {
        for (let i = 0; i < +ch; i++) a.push('')
      } else a.push(`<img class="pc" src="${PIECES[ch]}" alt="${ch}">`)
    }
    return a
  })

  let h = ''
  for (let dr = 0; dr < 8; dr++)
    for (let df = 0; df < 8; df++) {
      const r = flip ? 7 - dr : dr,
        f = flip ? 7 - df : df

      const c = (r + f) % 2 ? 'd' : 'l'
      let lab = ''
      if (df === 0) lab += `<span class="crd rk">${8 - r}</span>`
      if (dr === 7) lab += `<span class="crd fl">${'abcdefgh'[f]}</span>`
      h += `<div class="sq ${c}">${g[r][f]}${lab}</div>`
    }
  const e = EVALS[fen]
  return `<div class="board-wrap${flip ? ' flip' : ''}">${evalBar(e)}<div class="board">${h}</div></div>`
}

export function buildLog(L) {
  let h = ''

  const fmtBig = (v) => {
    if (!/^[\d,]+$/.test(v)) return v
    const n = Number(v.replace(/,/g, ''))
    if (n < 1e6) return v
    const e = Math.floor(Math.log10(n))
    return `${(n / 10 ** e).toFixed(2)} × 10<sup>${e}</sup>`
  }

  if (L.numbers?.length) {
    h +=
      `<details open><summary><h2>Position Counts</h2></summary><div class="numbers">` +
      L.numbers
        .map(
          (n) =>
            `<div class="num"><div class="label">${esc(n.label)}</div><div class="value" title="${/^[\d,]+$/.test(n.value) ? n.value : ''}">${fmtBig(n.value)}</div>${n.pct ? `<div class="pct">${n.pct}</div>` : ''}${n.note ? `<div class="note">${n.note}</div>` : ''}</div>`,
        )
        .join('') +
      `</div></details>`
  }
  if (L.phases?.length) {
    h +=
      `<details><summary><h2>Phases <span class="cnt">(${L.phases.length})</span></h2></summary><ol class="phases">` +
      L.phases
        .map(
          (p) =>
            `<li class="phase ${p.status}"><div class="n">${p.n}</div><div><div class="t">${esc(p.title)}</div>${p.note ? `<div class="d">${esc(p.note)}</div>` : ''}</div></li>`,
        )
        .join('') +
      `</ol></details>`
  }
  if (L.rules?.length) {
    const done = L.rules.filter((r) => r.status !== 'pending').length,
      pend = L.rules.length - done

    const cnt = pend ? `(${done} done · ${pend} pending)` : `(${done})`

    h +=
      `<details><summary><h2>Space Rules <span class="cnt">${cnt}</span></h2></summary><div class="tscroll"><table><thead><tr><th>#</th><th>Rule</th><th>Why it is guaranteed</th><th>Impact</th></tr></thead><tbody>` +
      L.rules
        .map((r, i) => {
          const p = r.status === 'pending'
          return `<tr class="${p ? 'pend' : ''}"><td>${i + 1}</td><td>${esc(r.rule)}</td><td>${esc(r.why || '')}</td><td>${p ? `<span class="pbadge">Pending</span>${r.est ? `<div class="est">${esc(r.est)}</div>` : ''}` : r.impact}</td></tr>`
        })
        .join('') +
      `</tbody></table></div></details>`
  }

  const pcs = (str) =>
    [...(str || '')]
      .map(
        (c) =>
          `<span class="egp"><img class="egpc" src="${PIECES[c]}" alt="${c}"><i>${c.toUpperCase()}</i></span>`,
      )
      .join('')

  const egCell = (r) =>
    r.white
      ? `<div class="eg"><span class="side w">${pcs(r.white)}</span><span class="vs">vs</span><span class="side b">${pcs(r.black)}</span></div>`
      : esc(r.endgame)

  const MS = new Set(L.mastered || [])
  const M = (k) => MS.has(k)
  const DN = (k) => (M(k) ? ' done' : '')
  const IP = new Set(L.inProgress || [])

  const CK = (k) =>
    M(k)
      ? `<span class="ck">✓</span>`
      : IP.has(k)
        ? `<span class="ip"></span>`
        : ''

  const CNT = (a) => {
    const d = a.filter(M).length
    return ` <span class="cnt">(${d}/${a.length} ✓)</span>`
  }

  const TW = { rep: 5, ex: 3, ol: 2, gambit: 2, ul: 1, chips: 1 },
    W = {}

  const SK = (nm) => {
    const k = (L.sections || [])
      .filter((s) => s.stage === nm)
      .flatMap((s) =>
        s.items.map((x) => {
          const y = Array.isArray(x)
            ? x[s.type === 'gambit' || s.type === 'rep' ? 1 : 0]
            : x

          W[y] = TW[s.type] || 1
          return y
        }),
      )

    if (nm === 'Middlegame')
      k.push(
        ...[...(L.middlegame || []), ...(L.middlegameExtra || [])].map(
          (r) => ((W[r.tactic] = 1), r.tactic),
        ),
      )
    if (nm === 'Endgame')
      k.push(
        ...L.strategy.flatMap((g) =>
          g.items
            .filter((r) => r.status !== 'pending')
            .map((r) => ((W[r.endgame] = 2), r.endgame)),
        ),
      )
    return k
  }

  const secs = (nm, late) =>
    (L.sections || [])
      .filter((s) => s.stage === nm && (s.type === 'gambit') === !!late)
      .map(
        (s) =>
          `<div class="stagebody secb">${s.title ? `<h4 class="sub">${esc(s.title)}${s.stage === 'Pieces' ? '' : CNT(s.items.map((x) => (Array.isArray(x) ? x[s.type === 'gambit' || s.type === 'rep' ? 1 : 0] : x)))}</h4>` : ''}${
            s.type === 'gambit' || s.type === 'rep'
              ? `<div class="tcards">${s.items.map(([sd, n, mv, f], i) => `<div class="tcard${DN(n)}"><div class="tch"><b><span class="tcn">${i + 1}.</span> ${esc(n)}</b>${CK(n)}</div><div class="tdesc">${s.type === 'gambit' ? `${sd} gambit · ` : ''}${esc(mv)}</div><div class="tcb">${exCell(f, sd === 'Black')}</div></div>`).join('')}</div>`
              : s.type === 'ex'
                ? `<div class="tcards">${s.items.map(([n, d, f, k], i) => `<div class="tcard${DN(n)}"><div class="tch"><b><span class="tcn">${i + 1}.</span> ${esc(n)}</b>${CK(n)}</div><div class="tdesc">${esc(d)}</div><div class="tcb">${exCell(f)}</div><div class="tdesc">${f.split(' ')[1] === 'w' ? 'White' : 'Black'} to move · ${esc(k)}</div></div>`).join('')}</div>`
                : s.type === 'chips'
                  ? `<div class="chips">${s.items.map(([n, u], i) => (u ? `<a class="chip olink${DN(n)}" target="_blank" href="${u}">${i + 1}. ${esc(n)}${CK(n)}</a>` : `<span class="chip${DN(n)}">${i + 1}. ${esc(n)}${CK(n)}</span>`)).join('')}</div>`
                  : s.type === 'ol'
                    ? `<ol class="rsteps tsteps">${s.items.map(([n, d, f, k]) => `<li class="${DN(n)}"><b>${esc(n)}${CK(n)}</b><span>${esc(d)}${f ? `<span class="stepex"><span class="tcb">${exCell(f)}</span><span class="tdesc">${esc(k)}</span></span>` : ''}</span></li>`).join('')}</ol>`
                    : (() => {
                        const l = `<ol class="plist">${s.items.map((x) => `<li class="${DN(x)}">${esc(x)}${CK(x)}</li>`).join('')}</ol>`
                        return s.fen
                          ? `<div class="pwrap">${l}<div class="pboard">${board(s.fen)}</div></div>`
                          : l
                      })()
          }</div>`,
      )
      .join('')

  const exCell = (fen, flip) => {
    if (flip === undefined) flip = fen.split(' ')[1] === 'b'
    const e = EVALS[fen] || {}

    const t = e.draw
      ? 'Draw'
      : e.mate !== undefined
        ? `${e.mate > 0 ? 'White' : 'Black'} mates in ${Math.abs(e.mate)}`
        : ''

    return `<a class="ex" href="https://www.chess.com/analysis?fen=${encodeURIComponent(fen)}" target="_blank" rel="noopener" title="Analyze on Chess.com">${board(fen, '', flip)}${t ? `<div class="turn ${e.draw ? 'draw' : e.mate > 0 ? 'win' : 'loss'}">${t}</div>` : ''}</a>`
  }

  const RORD = {
    'White wins': 0,
    'Black wins': 0,
    Depends: 1,
    Draw: 2,
    'White loses': 3,
    'Black loses': 3,
  }

  const stTag = (st) =>
    st === 'proven'
      ? `<span class="stag ok">✓ Solved</span>`
      : st === 'pending'
        ? `<span class="stag pend">Pending</span>`
        : `<span class="stag wip">In progress</span>`

  const ruleCell = (x) =>
    typeof x === 'string'
      ? esc(x)
      : `<div class="rt">${esc(x.title)}</div><ol class="rsteps">${x.steps.map(([n, d]) => `<li><b>${esc(n)}</b><span>${/<(br|a )/.test(d) ? d.replace(/(^|<br>)White:/g, `$1<img class="rpc" src="${PIECES.K}" alt="">White:`).replace(/(^|<br>)Black:/g, `$1<img class="rpc" src="${PIECES.k}" alt="">Black:`) : esc(d)}</span></li>`).join('')}</ol>${x.always?.length ? `<div class="ralw"><div class="ralh">Always</div><ul>${x.always.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></div>` : ''}`

  const research = h
  h = ''
  if (L.strategy?.length) {
    h +=
      `<div class="strwrap">` +
      [
        ['Pieces', []],
        ['Thinking Process', []],
        ['Opening', L.opening || []],
        ['Middlegame', L.middlegame || []],
      ]
        .map(
          ([nm, its]) =>
            `<details ${nm === 'Thinking Process' ? 'open' : ''} class="stage"><summary><h3 class="stg">${nm}${nm === 'Pieces' ? '' : CNT(SK(nm))}${(() => {
              const t =
                nm === 'Middlegame'
                  ? L.middlegameTotal
                  : nm === 'Opening'
                    ? L.openingTotal
                    : ''

              return t ? `<span class="lvltot">${t}</span>` : ''
            })()}</h3></summary>${(() => {
              const nt =
                (nm === 'Opening'
                  ? L.openingNotes
                  : nm === 'Middlegame'
                    ? L.middlegameNotes
                    : []) || []

              return nt.length
                ? `<div class="stagebody"><ul class="stnotes">${nt.map((x) => `<li>${x}</li>`).join('')}</ul></div>`
                : ''
            })()}${secs(nm)}${nm === 'Middlegame' ? `<div class="stagebody"><h4 class="sub">Tactics${CNT([...its, ...(L.middlegameExtra || [])].map((r) => r.tactic))}</h4><div class="chips">${[...its, ...(L.middlegameExtra || [])].map((r, i) => `<a class="chip olink${DN(r.tactic)}" target="_blank" rel="noopener" href="${r.link || 'https://lichess.org/training'}">${i + 1}. ${esc(r.tactic)}${CK(r.tactic)}</a>`).join('')}</div></div>` : ''}${secs(nm, 1)}</details>`,
        )
        .join('') +
      `<details class="stage"><summary><h3 class="stg">Endgame${CNT(SK('Endgame'))}${L.endgameTotal ? `<span class="lvltot">${L.endgameTotal}</span>` : ''}</h3></summary><div class="stagebody">${(L.endgameNotes || []).length ? `<ul class="stnotes">${L.endgameNotes.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}${secs('Endgame')}` +
      L.strategy
        .map(
          (g) =>
            `${(() => {
              const ks = g.items
                .filter((r) => r.status !== 'pending')
                .map((r) => r.endgame)

              g._ks = ks
              g._all = ks.length && ks.every(M)
              return ''
            })()}<details class="lvlbox${g.items.length ? '' : ' empty'}${g._all ? ' done' : ''}"><summary><h3 class="lvl">${esc(g.level)}${g._all ? `<span class="ck">✓</span>` : ''} ${g._ks.length ? CNT(g._ks).trim() : `<span class="cnt">(${g.items.length})</span>`}${(() => {
              const left = g.items.filter((i) => i.status !== 'proven').length
              return !g.items.length
                ? `<span class="stag pend">Pending</span>`
                : left
                  ? `<span class="stag wip">${left} left</span>`
                  : `<span class="stag ok">✓ Solved</span>`
            })()}${g.total ? `<span class="lvltot">${esc(g.total)}</span>` : ''}</h3></summary><div class="tscroll"><table class="strat"><colgroup><col style="width:16%"><col style="width:19%"><col style="width:39%"><col style="width:26%"></colgroup><thead><tr><th>Endgame</th><th>Example</th><th>Rule</th><th>Coverage</th></tr></thead><tbody>` +
            [...g.items]
              .sort((x, y) => (RORD[x.result] ?? 9) - (RORD[y.result] ?? 9))
              .map((r) => {
                return `<tr class="${DN(r.endgame)}"><td style="white-space:nowrap">${egCell(r)}${CK(r.endgame)}<div class="stagw">${stTag(r.status)}</div></td><td>${(r.examples || []).map((f) => exCell(f)).join('')}</td><td>${ruleCell(r.rule)}</td><td>${r.coverage || `<span class="pbadge">${r.status === 'proposed' ? 'Proposed' : 'Pending'}</span>`}</td></tr>`
              })
              .join('') +
            `</tbody></table></div></details>`,
        )
        .join('') +
      `</div></details></div>`
  }

  const k = [
    ...new Set(
      ['Thinking Process', 'Opening', 'Middlegame', 'Endgame'].flatMap(SK),
    ),
  ]

  const ws = (a) => a.reduce((t, x) => t + (W[x] || 1), 0),
    wt = ws(k),
    dk = k.filter(M),
    ik = k.filter((x) => !M(x) && IP.has(x))

  const progress = {
    done: dk.length,
    total: k.length,
    inProgress: ik.length,
    pc: Math.round((ws(dk) / wt) * 1000) / 10,
    pq: Math.round(((ws(dk) + ws(ik)) / wt) * 1000) / 10,
  }

  return { training: h, research, progress }
}
