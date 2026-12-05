import { Chess } from '../engine/chess.js'
import RuleEngine from '../engine/rules.js'
import PIECES from '../data/pieces.js'
import OPENINGS from '../data/openings.js'

const BASE = import.meta.env.BASE_URL,
  SF_PATH = BASE + 'stockfish/stockfish-19-lite-single.js'

const newRulesWorker = () =>
  new Worker(new URL('../engine/rules.worker.js', import.meta.url), {
    type: 'module',
  })

const mountPlay = (rootId, gk, E) => {
  const root = document.getElementById(rootId)
  if (!root) return
  const TCS = { '10+5': [600, 5], '15+10': [900, 10], none: [0, 0] }

  const DEF = {
    sound: true,
    legal: true,
    evalbar: false,
    wood: false,
    badges: true,
    lines: 3,
    icons: 'pieces',
  }

  const SET = (() => {
    try {
      return Object.assign(
        {},
        DEF,
        JSON.parse(localStorage.getItem('cc_play') || '{}'),
      )
    } catch (e) {
      return { ...DEF }
    }
  })()

  const saveSet = () => {
    try {
      localStorage.setItem('cc_play', JSON.stringify(SET))
    } catch (e) {}
  }

  const FILES = 'abcdefgh'
  const STD = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

  const st = {
    game: new Chess(),
    user: 'w',
    colorPick: 'r',
    tc: 'none',
    elo: 1000,
    flip: false,
    sel: null,
    view: 0,
    over: null,
    thinking: false,
    clock: { w: 0, b: 0 },
    running: false,
    anal: null,
    analyzing: false,
    drag: null,
    promo: null,
    gen: 0,
    phase: 'setup',
    times: [],
    turnStart: 0,
    startFen: STD,
    mode: 'play',
    fcls: {},
    fTok: 0,
    vars: [],
    cv: -1,
    ck: 0,
    arrows: [],
    marks: {},
    arDown: null,
    rcAt: 0,
  }

  root.innerHTML = `<div class="pl-left"><div class="pl-wrap" id="plWrap"><div class="pl-eval" id="plEval"><div class="w"></div><div class="v"></div></div><div class="board pl-b" id="plB"></div><div class="pl-promo" id="plPromo"></div></div>
<div class="pl-tools"><div class="pl-tbtn"><button id="plGear" title="Settings"><svg viewBox="0 0 24 24"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1L15 3.3h-4l-.3 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.6 7.6 0 0 0 1.7 1l.3 2.6h4l.3-2.6a7.6 7.6 0 0 0 1.7-1l2.5 1 2-3.5zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg></button><button id="plFlip" title="Flip board"><svg viewBox="0 0 24 24"><path d="M7 3 3 7h3v9h2V7h3zM17 21l4-4h-3V8h-2v9h-3z"/></svg></button></div>
<div class="pl-pop" id="plPop"><label><span>Sound</span><input type="checkbox" id="plSound"></label><label><span>Show legal moves</span><input type="checkbox" id="plLegal"></label><label><span>Evaluation bar</span><input type="checkbox" id="plEvalOn"></label><label><span>Wood board</span><input type="checkbox" id="plWood"></label><label><span>Move icons on board</span><input type="checkbox" id="plBadges"></label><label><span>Suggested moves</span><select id="plLines"></select></label><label><span>Level icons</span><select id="plIcons"><option value="pieces">Pieces</option><option value="emoji">Emoji</option></select></label></div><div class="pl-cap" id="plCapT"></div><div class="pl-cap bot" id="plCapB"></div></div></div>
<div class="pl-split" id="plSplit"></div><div class="pl-side" id="plSide">
<div id="plSetup" class="pl-sec">
${E ? '' : `<div class="pl-card"><div class="pl-lbl">Play as</div><div class="seg" id="plColor"><button data-v="w">White</button><button data-v="r" class="on">Random</button><button data-v="b">Black</button></div></div>`}
${E ? '' : `<div class="pl-card"><div class="pl-lbl">Time control</div><div class="seg" id="plTc"><button data-v="none" class="on">No clock</button><button data-v="10+5">10+5</button><button data-v="15+10">15+10</button></div></div>`}
${E ? '' : `<div class="pl-card"><div class="pl-lbl">Engine strength <span class="pl-evr"><span id="plAv"></span><span id="plElo">1000</span></span></div><input type="range" id="plStr" min="1000" max="3200" step="100" value="1000"><div class="pl-ticks"><span>1000</span><span class="pl-lw" id="plLw"></span><span>Max</span></div></div>`}
${E ? `<div class="pl-card" id="plSteps"><div class="pl-lbl"><div>Steps <span id="plRCnt" class="eng-mut"></span></div><div class="eng-clr" id="plClr"></div></div><div class="tscroll"><table class="eng-rules"><thead><tr><th>#</th><th>Step</th><th>Tier</th><th></th><th>On</th></tr></thead><tbody id="plRules"></tbody></table></div></div><div class="pl-card eng-m"><div class="pl-lbl">Match</div><div class="eng-row"><span>Play as</span><div class="seg" id="plColor"><button data-v="w">White</button><button data-v="r" class="on">Random</button><button data-v="b">Black</button></div></div><div class="eng-str"><div class="eng-row"><span>Stockfish strength</span><span class="pl-evr"><span id="plAv"></span><span id="plElo">1000</span></span></div><input type="range" id="plStr" min="1000" max="3100" step="100" value="1000"><div class="pl-ticks"><span>1000</span><span class="pl-lw" id="plLw"></span><span>3100</span></div></div><div class="eng-rr"><div class="eng-row"><span>Games</span><input class="pl-in" id="plGames" type="number" min="1" max="500" value="200"></div><div class="eng-row"><span>Parallel</span><input class="pl-in" id="plPar" type="number" min="1" max="10" value="10"></div></div><button class="pl-btn main" id="plNew">Start match</button></div>` : `<button class="pl-btn main" id="plNew">Start game</button>`}${E ? `<div class="pl-card" id="plMatchS"></div>` : ''}
${E ? '' : `<div class="pl-card" id="plAnaCard"><div class="pl-lbl">Analyze</div><textarea class="pl-in" id="plImp" rows="3" spellcheck="false" placeholder="Paste PGN or FEN"></textarea><div class="pl-err" id="plImpErr"></div><button class="pl-btn" id="plImpGo">Analyze</button></div>`}
${E ? '' : `<div class="pl-card" id="plMax"><div class="pl-lbl"><div>Max games <span id="plMCnt"></span></div></div><div class="pl-glist" id="plMList"></div><datalist id="plMDl"></datalist></div>`}
<div class="pl-card" id="plSaved"><div class="pl-lbl"><div>Saved games <span id="plGCnt"></span></div>${E ? `<div class="eng-clr" id="plGClr"></div>` : ''}</div><div class="pl-glist" id="plGList"></div></div>
</div>
<div id="plGame" class="pl-sec">
<div class="pl-clocks" id="plClocks"><div class="pl-clock" id="plClkTop"><span class="n"></span><span class="t"></span></div><div class="pl-clock" id="plClkBot"><span class="n"></span><span class="t"></span></div></div>
<div class="pl-top"><div class="pl-status" id="plStatus"></div><span class="pl-lvl" id="plLvl"></span><button class="pl-btn pl-ico" id="plAnalyze" title="Analyze"><svg viewBox="0 0 24 24"><path d="M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4z"/></svg></button><button class="pl-btn" id="plCopy">Copy PGN</button><button class="pl-btn main pl-again" id="plAgainTop">New game</button><div class="pl-rsw"><button class="pl-btn" id="plResign">Resign</button><div class="pl-rpop" id="plModal"><div class="pl-mt">Resign this game?</div><div class="pl-mrow"><button class="pl-btn" id="plMNo">Cancel</button><button class="pl-btn danger" id="plMYes">Resign</button></div></div></div></div>
${E ? `<div class="pl-card" id="plMatch"></div><div class="pl-card" id="plRx"></div>` : ''}<div class="pl-card pl-moves"><div class="pl-open" id="plOpen"></div><div class="pl-mv" id="plMoves"></div><div class="pl-nav"><button data-n="first" title="First"><svg viewBox="0 0 24 24"><path d="M18.4 6.4 17 5l-7 7 7 7 1.4-1.4L12.8 12zM11.4 6.4 10 5l-7 7 7 7 1.4-1.4L5.8 12z"/></svg></button><button data-n="prev" title="Previous"><svg viewBox="0 0 24 24"><path d="M15.4 6.4 14 5l-7 7 7 7 1.4-1.4L9.8 12z"/></svg></button><button data-n="next" title="Next"><svg viewBox="0 0 24 24"><path d="M8.6 17.6 10 19l7-7-7-7-1.4 1.4 5.6 5.6z"/></svg></button><button data-n="last" title="Last"><svg viewBox="0 0 24 24"><path d="M5.6 17.6 7 19l7-7-7-7-1.4 1.4 5.6 5.6zM12.6 17.6 14 19l7-7-7-7-1.4 1.4 5.6 5.6z"/></svg></button></div></div>
<div class="pl-card pl-anal" id="plAnal"><svg id="plGraph" viewBox="0 0 300 70" preserveAspectRatio="none"></svg><div class="pl-tip" id="plTip"></div><div class="pl-move-head"><div class="pl-best" id="plBest"></div><div class="pl-exw" id="plExW"></div><div class="pl-explain-body" id="plExBody"></div></div><div class="pl-cands" id="plCands"></div><div class="pl-sum" id="plSum"></div></div>
</div>
</div>`

  const $ = (id) => root.querySelector('#' + id)
  if (E) {
    root.classList.add('eng')
    const L0 = root.querySelector('.pl-left')
    L0.appendChild($('plSteps'))
    L0.appendChild($('plSaved'))
  }

  const exOf = (L) =>
    E && st.phase === 'setup' ? 72 : L.offsetWidth - $('plB').offsetWidth

  st.match = null
  st.rx = null
  const B = $('plB')

  function makeEngine(path) {
    const w = new Worker(path)
    let lis = []

    w.onmessage = (e) => {
      const l = typeof e.data === 'string' ? e.data : String(e.data)
      lis.slice().forEach((f) => f(l))
    }

    const send = (c) => w.postMessage(c)

    const wait = (test) =>
      new Promise((res) => {
        const f = (l) => {
          if (test(l)) {
            lis = lis.filter((x) => x !== f)
            res(l)
          }
        }

        lis.push(f)
      })

    const ready = (async () => {
      send('uci')
      await wait((l) => l === 'uciok')
      send('isready')
      await wait((l) => l === 'readyok')
    })()

    return {
      send,
      wait,
      ready,
      kill: () => w.terminate(),
      on: (f) => {
        lis.push(f)
        return () => {
          lis = lis.filter((x) => x !== f)
        }
      },
    }
  }

  let playEng = null,
    analEng = null

  const getPlay = () => playEng || (playEng = makeEngine(SF_PATH))
  const getAnal = () => analEng || (analEng = makeEngine(SF_PATH))
  let liveEng = null
  const getLive = () => liveEng || (liveEng = makeEngine(SF_PATH))

  const newG = () => new Chess(st.startFen)

  const sOff = () => (st.startFen.split(' ')[1] === 'b' ? 1 : 0),
    sNum = () => +st.startFen.split(' ')[5] || 1

  const plyNo = (i) => sNum() + Math.floor((i - 1 + sOff()) / 2)

  const fenAt = (i) => {
    const g = newG()
    const h = st.game.history({ verbose: true })
    for (let k = 0; k < i; k++) g.move(h[k].san)
    return g
  }

  const hist = () => st.game.history({ verbose: true })
  const live = () => st.view === hist().length

  const canEx = () =>
    st.phase === 'game' &&
    !st.analyzing &&
    (st.mode === 'fen' || st.mode === 'pgn' || !!(st.anal && st.anal.done))

  function curState() {
    if (st.hov && st.cv < 0 && st.view > 0)
      return {
        g: fenAt(st.view - 1),
        last: st.view > 1 ? hist()[st.view - 2] : null,
      }
    if (st.cv < 0)
      return {
        g: live() ? st.game : fenAt(st.view),
        last: st.view > 0 ? hist()[st.view - 1] : null,
      }

    const v = st.vars[st.cv],
      g = fenAt(v.base)

    let last = null
    for (let k = 0; k < st.ck; k++) last = g.move(v.moves[k])
    return { g, last }
  }

  const act = () => (canEx() ? curState().g : live() ? st.game : null)

  const resetVars = () => {
    st.why = []
    st.wo = null
    st.rt = {}
    st.vars = []
    st.cv = -1
    st.ck = 0
    st.fcls = {}
    st.fTok = (st.fTok || 0) + 1
  }

  const userTurn = () =>
    st.phase === 'game' &&
    !st.over &&
    (st.mode === 'fen' || st.game.turn() === st.user) &&
    !st.thinking

  const preOn = () =>
    !E &&
    st.mode === 'play' &&
    st.phase === 'game' &&
    !st.over &&
    live() &&
    st.game.turn() !== st.user

  const preG = () => {
    const f = st.game.fen().split(' ')
    f[1] = st.user
    f[3] = '-'
    try {
      return new Chess(f.join(' '))
    } catch (e) {
      return null
    }
  }

  const mine = (p) =>
    !!p && (canEx() ? p.color === act().turn() : p.color === st.user)

  function sqName(dr, df) {
    const r = st.flip ? 7 - dr : dr,
      f = st.flip ? 7 - df : df

    return FILES[f] + (8 - r)
  }

  function render() {
    const EX = canEx(),
      CS = curState(),
      A = EX ? CS.g : live() ? st.game : null

    const g = CS.g
    const lm = CS.last

    const PG = st.sel && SET.legal && preOn() ? preG() : null,
      legal =
        st.sel && SET.legal
          ? PG
            ? PG.moves({ square: st.sel, verbose: true })
            : A
              ? A.moves({ square: st.sel, verbose: true })
              : []
          : []

    const dests = new Map(legal.map((m) => [m.to, m]))
    let chk = null
    if (g.inCheck()) {
      const bd = g.board()

      bd.forEach((row) =>
        row.forEach((p) => {
          if (p && p.type === 'k' && p.color === g.turn()) chk = p.square
        }),
      )
    }
    let html = ''
    for (let dr = 0; dr < 8; dr++)
      for (let df = 0; df < 8; df++) {
        const s = sqName(dr, df),
          p = g.get(s),
          f = FILES.indexOf(s[0]),
          r = 8 - +s[1]

        const cls = ['sq', (r + f) % 2 ? 'd' : 'l']
        if (lm && (lm.from === s || lm.to === s)) cls.push('last')
        if (st.sel === s && A) cls.push('sel')
        if (st.pre && (st.pre.from === s || st.pre.to === s)) cls.push('pre')
        if (chk === s) cls.push('chk')
        if (st.marks[s]) cls.push('mkd')
        if (
          p &&
          A &&
          (EX
            ? p.color === A.turn()
            : (userTurn() || preOn()) && p.color === st.user)
        )
          cls.push('mv')
        const d = dests.get(s)
        let lab = ''
        if (df === 0) lab += `<span class="crd rk">${s[1]}</span>`
        if (dr === 7) lab += `<span class="crd fl">${s[0]}</span>`

        const pc = p
          ? `<img class="pc${st.drag && st.drag.from === s ? ' ghosted' : ''}" draggable="false" src="${PIECES[p.color === 'w' ? p.type.toUpperCase() : p.type]}" alt="">`
          : ''

        const bc =
          SET.badges && st.cv < 0 && !st.hov && lm && lm.to === s
            ? st.mode === 'fen'
              ? st.fcls[st.view] || null
              : st.anal && st.anal.cls
                ? st.anal.cls[st.view]
                : null
            : null

        html += `<div class="${cls.join(' ')}" data-sq="${s}">${st.marks[s] ? `<span class="mkq ${st.marks[s]}"></span>` : ''}${pc}${d ? `<span class="${p ? 'cap' : 'dot'}"></span>` : ''}${bc ? `<span class="sqb">${badge(bc)}</span>` : ''}${chk === s && g.isCheckmate() ? `<span class="sqb kmw"><span class="cb kmate"><svg viewBox="0 0 24 24"><g transform="rotate(180 12 12)" fill="#fff"><rect x="11" y="2.5" width="2" height="5.5" rx=".5"/><rect x="9" y="4" width="6" height="2" rx=".5"/><path d="M4.5 12.5C4.5 9.5 7.5 8.5 9.5 9.5L12 11l2.5-1.5c2-1 5 0 5 3 0 2-1.6 3.7-2.3 5H6.8c-.7-1.3-2.3-3-2.3-5Z"/><rect x="6" y="18.6" width="12" height="2.6" rx="1"/></g></svg></span></span>` : ''}${lab}</div>`
      }

    const lv = (st.mode === 'fen' || st.cv >= 0) && LIVE[g.fen()],
      au =
        st.mode === 'fen' || st.cv >= 0
          ? lv && lv.u
          : st.anal &&
              st.anal.done &&
              st.view > 0 &&
              st.anal.bestSan[st.view] &&
              st.anal.bestUci
            ? st.anal.bestUci[st.view]
            : null

    B.innerHTML =
      html + arrows(st.hov ? [st.hov] : [...(au ? [au] : []), ...st.arrows])

    if (st.anim) {
      const an = st.anim,
        t = B.querySelector(`.sq[data-sq="${an.to}"] .pc`),
        fs = B.querySelector(`.sq[data-sq="${an.from}"]`),
        ts = B.querySelector(`.sq[data-sq="${an.to}"]`)

      if (t && fs && ts) {
        const a = fs.getBoundingClientRect(),
          b = ts.getBoundingClientRect()

        t.style.transition = 'none'
        t.style.transform = `translate(${a.left - b.left}px,${a.top - b.top}px)`
        t.style.zIndex = 5
        t.getBoundingClientRect()
        t.style.transition = 'transform .15s ease-out'
        t.style.transform = ''
      }
    }
    st.anim = null
    $('plWrap').classList.toggle('idle', st.phase === 'setup')
    root.classList.toggle('setup', st.phase === 'setup')
    $('plWrap').classList.toggle('side', st.cv >= 0)
    $('plSetup').style.display = st.phase === 'setup' ? '' : 'none'
    $('plGame').style.display = st.phase === 'game' ? '' : 'none'

    $('plClocks').style.display =
      st.tc === 'none' || st.mode !== 'play' ? 'none' : ''

    renderCaps(g)
    renderEval()
    renderMoves()
    renderClocks()
    renderStatus()
    renderAnal()
  }

  function renderCaps(g) {
    const V = { p: 1, n: 3, b: 3, r: 5, q: 9 },
      cnt = (gg) => {
        const c = {
          w: { p: 0, n: 0, b: 0, r: 0, q: 0 },
          b: { p: 0, n: 0, b: 0, r: 0, q: 0 },
        }

        gg.board().forEach((r) =>
          r.forEach((q) => {
            if (q && q.type !== 'k') c[q.color][q.type]++
          }),
        )

        return c
      }

    const s0 = cnt(new Chess(st.startFen)),
      s1 = cnt(g),
      mat = { w: 0, b: 0 }

    const sides = ['w', 'b']

    sides.forEach((c) =>
      Object.keys(V).forEach((t) => (mat[c] += s1[c][t] * V[t])),
    )

    const lost = (c) =>
      ['q', 'r', 'b', 'n', 'p'].flatMap((t) =>
        Array(Math.max(0, s0[c][t] - s1[c][t])).fill(t),
      )

    const box = (by) => {
      const victim = by === 'w' ? 'b' : 'w',
        d = mat[by] - mat[victim]

      const other = lost(by),
        used = {}

      return (
        lost(victim)
          .map((t) => {
            const k = (used[t] = (used[t] || 0) + 1),
              hi = k > other.filter((x) => x === t).length

            return `<img class="${victim === 'b' ? 'bk' : ''}${hi ? ' up' : ''}" src="${PIECES[victim === 'w' ? t.toUpperCase() : t]}" alt="">`
          })
          .join('') + (d > 0 ? `<span class="cpd">+${d}</span>` : '')
      )
    }

    const top = st.flip ? 'w' : 'b',
      bot = st.flip ? 'b' : 'w'

    $('plCapT').innerHTML = st.phase === 'setup' ? '' : box(top)
    $('plCapB').innerHTML = st.phase === 'setup' ? '' : box(bot)
  }

  function arrows(list, pv) {
    if (!list.length) return ''

    const xy = (q) => {
      let f = FILES.indexOf(q[0]),
        r = 8 - +q[1]

      if (st.flip) {
        f = 7 - f
        r = 7 - r
      }
      return [f + 0.5, r + 0.5]
    }

    const one = (u) => {
      const [x1, y1] = xy(u.slice(0, 2)),
        [x2, y2] = xy(u.slice(2, 4))

      const dx = x2 - x1,
        dy = y2 - y1

      const pts = [[x1, y1]]
      if (Math.abs(dx) * Math.abs(dy) === 2) {
        Math.abs(dx) > Math.abs(dy) ? pts.push([x2, y1]) : pts.push([x1, y2])
      }
      pts.push([x2, y2])

      const [ax, ay] = pts[pts.length - 2],
        L = Math.hypot(x2 - ax, y2 - ay),
        ux = (x2 - ax) / L,
        uy = (y2 - ay) / L,
        px = -uy,
        py = ux

      const [sx, sy] = pts[1],
        L0 = Math.hypot(sx - x1, sy - y1)

      pts[0] = [x1 + ((sx - x1) / L0) * 0.42, y1 + ((sy - y1) / L0) * 0.42]

      const hl = pv ? 0.38 : 0.42,
        hh = pv ? 0.23 : 0.26,
        bx = x2 - ux * hl,
        by = y2 - uy * hl

      pts[pts.length - 1] = [bx + ux * 0.02, by + uy * 0.02]
      const f = (v) => v.toFixed(3)
      return `<g><polyline points="${pts.map((p) => p.map(f).join(',')).join(' ')}"/><polygon points="${f(bx + px * hh)},${f(by + py * hh)} ${f(x2)},${f(y2)} ${f(bx - px * hh)},${f(by - py * hh)}"/></g>`
    }

    return `<svg class="pl-arrow${pv ? ' pv' : ''}" viewBox="0 0 8 8">${list.map(one).join('')}</svg>`
  }

  function winp(cp) {
    return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1)
  }

  function evalOf(i) {
    return st.anal && st.anal[i]
  }

  const LIVE = {}

  let liveBusy = false,
    liveWant = null

  let liveCur = null

  const scOf = (m, sgn) =>
    m[1] === 'mate'
      ? { mate: +m[2] * sgn, cp: (+m[2] > 0 ? 1 : -1) * sgn * 100000 }
      : { cp: +m[2] * sgn }

  async function liveEval(fen) {
    liveWant = fen
    if (liveBusy) {
      if (E && liveCur && liveCur !== fen)
        try {
          getLive().send('stop')
        } catch (e) {}
      return
    }
    liveBusy = true
    const eng = getLive()
    await eng.ready
    while (liveWant && !(liveWant in LIVE)) {
      const f = liveWant
      const pos = new Chess(f)
      const sgn = pos.turn() === 'w' ? 1 : -1
      if (pos.isCheckmate()) {
        LIVE[f] = { mate: 0, cp: pos.turn() === 'w' ? -100000 : 100000 }
        continue
      }
      if (pos.isDraw()) {
        LIVE[f] = { cp: 0 }
        continue
      }
      liveCur = f
      eng.send('position fen ' + f)
      eng.send('go depth 22 movetime 1500')
      let last = null

      const off = eng.on((l) => {
        if (
          l.startsWith('info') &&
          l.includes(' score ') &&
          !l.includes('bound')
        ) {
          last = l
          if (E && liveWant === f) {
            const mm = l.match(/score (cp|mate) (-?\d+)/)
            if (mm && curState().g.fen() === f) drawBar(scOf(mm, sgn))
          }
        }
      })

      const bl = await eng.wait((l) => l.startsWith('bestmove'))
      off()
      liveCur = null
      if (E && liveWant !== f) continue
      const m = last && last.match(/score (cp|mate) (-?\d+)/)
      LIVE[f] = m ? scOf(m, sgn) : { cp: 0 }
      const bu = bl.split(' ')[1]
      if (bu && bu !== '(none)') LIVE[f].u = bu
    }
    liveBusy = false
    st.mode === 'fen' || st.cv >= 0 ? render() : renderEval()
  }

  function renderEval() {
    const wrap = $('plWrap')
    const show = !!st.anal || SET.evalbar || st.mode === 'fen'
    wrap.classList.toggle('haseval', show)
    if (!show) return
    let e
    if (st.anal && st.cv < 0) e = evalOf(st.view)
    else {
      const f = curState().g.fen()
      e = LIVE[f]
      if (!e) liveEval(f)
    }
    drawBar(e)
  }

  function drawBar(e) {
    const bar = $('plEval')
    bar.classList.toggle('flip', st.flip)
    if (!e) return

    let pct = 50,
      txt = ''

    if (e) {
      if (e.mate !== undefined) {
        pct = e.mate > 0 ? 100 : e.mate < 0 ? 0 : e.cp > 0 ? 100 : 0
        txt = e.mate === 0 ? '#' : 'M' + Math.abs(e.mate)
      } else {
        pct = winp(e.cp)
        txt = (Math.abs(e.cp) / 100).toFixed(1)
      }
    }
    bar.querySelector('.w').style.height = pct + '%'
    const v = bar.querySelector('.v')
    v.textContent = txt
    v.className = 'v ' + (pct >= 50 ? 'bot' : 'top')
  }

  const BOOKI =
    '<svg viewBox="0 0 18 19"><path opacity=".3" d="M9,.5a9,9,0,1,0,9,9A9,9,0,0,0,9,.5Z"/><path fill="#D5A47D" d="M9,0a9,9,0,1,0,9,9A9,9,0,0,0,9,0Z"/><path opacity=".3" d="M8.45,5.9c-1-.75-2.51-1.09-4.83-1.09H2.54v8.71H3.62a8.16,8.16,0,0,1,4.83,1.17Z"/><path opacity=".3" d="M9.54,14.69a8.14,8.14,0,0,1,4.84-1.17h1.08V4.81H14.38c-2.31,0-3.81.34-4.84,1.09Z"/><path fill="#fff" d="M8.45,5.4c-1-.75-2.51-1.09-4.83-1.09H3V13h.58a8.09,8.09,0,0,1,4.83,1.17Z"/><path fill="#fff" d="M9.54,14.19A8.14,8.14,0,0,1,14.38,13H15V4.31h-.58c-2.31,0-3.81.34-4.84,1.09Z"/></svg>'

  const GOODI =
    '<svg viewBox="0 0 18 19"><path opacity=".3" d="M9,.5a9,9,0,1,0,9,9A9,9,0,0,0,9,.5Z"/><path fill="#95b776" d="M9,0a9,9,0,1,0,9,9A9,9,0,0,0,9,0Z"/><path opacity=".2" d="M15.11,6.81,9.45,12.47,7.79,14.13a.39.39,0,0,1-.28.11.39.39,0,0,1-.27-.11L2.89,9.78a.39.39,0,0,1-.11-.28.39.39,0,0,1,.11-.27L4.28,7.85a.34.34,0,0,1,.12-.09l.15,0a.37.37,0,0,1,.15,0,.38.38,0,0,1,.13.09l2.69,2.68,5.650-5.65a.38.38,0,0,1,.13-.09.37.37,0,0,1,.15,0,.4.4,0,0,1,.15,0,.34.34,0,0,1,.12.09l1.39,1.38a.41.41,0,0,1,.08.13.33.33,0,0,1,0,.15.4.4,0,0,1,0,.15A.5.5,0,0,1,15.11,6.81Z"/><path fill="#fff" d="M15.11,6.31,9.45,12,7.790,13.63a.39.39,0,0,1-.28.11.39.39,0,0,1-.27-.11L2.89,9.28A.39.39,0,0,1,2.78,9a.39.39,0,0,1,.11-.27L4.28,7.35a.34.34,0,0,1,.12-.09l.15,0a.37.37,0,0,1,.15,0,.38.38,0,0,1,.13.09L7.52,10l5.65-5.65a.38.38,0,0,1,.13-.09.37.37,0,0,1,.15,0,.4.4,0,0,1,.15,0,.34.34,0,0,1,.12.09l1.39,1.38a.41.41,0,0,1,.08.13.33.33,0,0,1,0,.15.4.4,0,0,1,0,.15A.5.5,0,0,1,15.11,6.31Z"/></svg>'

  const BESTI =
    '<svg viewBox="0 0 18 19"><path opacity=".3" d="M9,.5a9,9,0,1,0,9,9A9,9,0,0,0,9,.5Z"/><path fill="#81B64C" d="M9,0a9,9,0,1,0,9,9A9,9,0,0,0,9,0Z"/><path opacity=".2" d="M9,3.43a.5.5,0,0,0-.27.08.46.46,0,0,0-.17.22L7.24,7.17l-3.68.19a.52.52,0,0,0-.26.1.53.53,0,0,0-.16.23.45.45,0,0,0,0,.28.44.44,0,0,0,.15.23l2.86,2.32-1,3.56a.45.45,0,0,0,0,.28.46.46,0,0,0,.17.22.41.41,0,0,0,.26.09.43.43,0,0,0,.27-.08l3.09-2,3.09,2a.46.46,0,0,0,.53,0,.46.46,0,0,0,.17-.22.53.53,0,0,0,0-.28l-1-3.56L14.71,8.2A.44.44,0,0,0,14.86,8a.45.45,0,0,0,0-.28.53.53,0,0,0-.16-.23.52.52,0,0,0-.26-.1l-3.68-.2L9.44,3.73a.46.46,0,0,0-.17-.22A.5.5,0,0,0,9,3.43Z"/><path fill="#fff" d="M9,2.93A.5.5,0,0,0,8.73,3a.46.46,0,0,0-.17.22L7.24,6.67l-3.68.19A.52.52,0,0,0,3.3,7a.53.53,0,0,0-.16.23.45.45,0,0,0,0,.28.44.44,0,0,0,.15.23L6.15,10l-1,3.56a.45.45,0,0,0,0,.28.46.46,0,0,0,.17.22.41.41,0,0,0,.26.09.43.43,0,0,0,.27-.08l3.09-2,3.09,2a.46.46,0,0,0,.53,0,.46.46,0,0,0,.17-.22.53.53,0,0,0,0-.28l-1-3.56L14.71,7.7a.44.44,0,0,0,.15-.23.45.45,0,0,0,0-.28A.53.53,0,0,0,14.7,7a.52.52,0,0,0-.26-.1l-3.68-.2L9.44,3.23A.46.46,0,0,0,9.27,3,.5.5,0,0,0,9,2.93Z"/></svg>'

  const BLUNI =
    '<svg viewBox="0 0 18 19"><g><path opacity="0.3" d="M9,.5a9,9,0,1,0,9,9A9,9,0,0,0,9,.5Z"/><path fill="#FA412D" d="M9,0a9,9,0,1,0,9,9A9,9,0,0,0,9,0Z"/><g opacity="0.2"><path d="M14.74,5.45A2.58,2.58,0,0,0,14,4.54,3.76,3.76,0,0,0,12.89,4a4.07,4.07,0,0,0-1.2-.19A3.92,3.92,0,0,0,10.51,4a5.87,5.87,0,0,0-.9.37,3,3,0,0,0-.32.2,3.46,3.46,0,0,1,.42.63,3.29,3.29,0,0,1,.36,1.47.31.31,0,0,0,.19-.06l.11-.08a2.9,2.9,0,0,1,.29-.19,3.89,3.89,0,0,1,.41-.17,1.55,1.55,0,0,1,.48-.07,1.1,1.1,0,0,1,.72.24.72.72,0,0,1,.23.26.8.8,0,0,1,.07.34,1,1,0,0,1-.25.67,7.71,7.71,0,0,1-.65.63,6.2,6.2,0,0,0-.48.43,2.93,2.93,0,0,0-.45.54,2.55,2.55,0,0,0-.33.66,2.62,2.62,0,0,0-.13.83V11a.24.24,0,0,0,0,.12.35.35,0,0,0,.17.17l.12,0h1.71l.12,0a.23.23,0,0,0,.1-.07.21.21,0,0,0,.06-.1.27.27,0,0,0,0-.12V10.8a1,1,0,0,1,.26-.7q.27-.28.66-.63A5.79,5.79,0,0,0,14.05,9a4.51,4.51,0,0,0,.48-.6,2.56,2.56,0,0,0,.36-.72,2.81,2.81,0,0,0,.14-1A2.66,2.66,0,0,0,14.74,5.45Z"/><path d="M12.38,12.65H10.5l-.12,0a.34.34,0,0,0-.18.29v1.82a.36.36,0,0,0,.08.23.23.23,0,0,0,.1.07l.12,0h1.88a.24.24,0,0,0,.12,0,.26.26,0,0,0,.11-.07.36.36,0,0,0,.07-.1.28.28,0,0,0,0-.13V13a.27.27,0,0,0,0-.12.61.61,0,0,0-.07-.1A.32.32,0,0,0,12.38,12.65Z"/><path d="M6.79,12.65H4.91l-.12,0a.34.34,0,0,0-.18.29v1.82a.36.36,0,0,0,.08.23.23.23,0,0,0,.1.07l.12,0H6.79a.24.24,0,0,0,.12,0A.26.26,0,0,0,7,15a.36.36,0,0,0,.07-.1.28.28,0,0,0,0-.13V13a.27.27,0,0,0,0-.12.61.61,0,0,0-.07-.1A.32.32,0,0,0,6.79,12.65Z"/><path d="M8.39,4.54A3.76,3.76,0,0,0,7.3,4a4.07,4.07,0,0,0-1.2-.19A3.92,3.92,0,0,0,4.92,4a5.87,5.87,0,0,0-.9.37,3.37,3.37,0,0,0-.55.38l-.21.19a.32.32,0,0,0,0,.41l1,1.2a.26.26,0,0,0,.2.12.48.48,0,0,0,.24-.06l.11-.08a2.9,2.9,0,0,1,.29-.19l.4-.17A1.66,1.66,0,0,1,6,6.06a1.1,1.1,0,0,1,.72.24.72.72,0,0,1,.23.26A.77.77,0,0,1,7,6.9a1,1,0,0,1-.26.67,7.6,7.6,0,0,1-.64.63,6.28,6.28,0,0,0-.49.43,2.93,2.93,0,0,0-.45.54,2.72,2.72,0,0,0-.33.66,2.62,2.62,0,0,0-.13.83V11a.43.43,0,0,0,0,.12.39.39,0,0,0,.08.1.18.18,0,0,0,.1.07.21.21,0,0,0,.12,0H6.72l.12,0a.23.23,0,0,0,.1-.07.36.36,0,0,0,.07-.1A.5.5,0,0,0,7,11V10.8a1,1,0,0,1,.27-.7A8,8,0,0,1,8,9.47c.18-.15.35-.31.52-.48A7,7,0,0,0,9,8.39a3.23,3.23,0,0,0,.36-.72,3.07,3.07,0,0,0,.13-1,2.66,2.66,0,0,0-.29-1.27A2.58,2.58,0,0,0,8.39,4.54Z"/></g><g><path fill="#fff" d="M14.74,5A2.58,2.58,0,0,0,14,4a3.76,3.76,0,0,0-1.09-.56,4.07,4.07,0,0,0-1.2-.19,3.92,3.92,0,0,0-1.18.17,5.87,5.87,0,0,0-.9.37,3,3,0,0,0-.32.2,3.46,3.46,0,0,1,.42.63,3.29,3.29,0,0,1,.36,1.47.31.31,0,0,0,.19-.06L10.37,6a2.9,2.9,0,0,1,.29-.19,3.89,3.89,0,0,1,.41-.17,1.55,1.55,0,0,1,.48-.07,1.1,1.1,0,0,1,.72.24.72.72,0,0,1,.23.26.8.8,0,0,1,.07.34,1,1,0,0,1-.25.67,7.71,7.71,0,0,1-.65.63,6.2,6.2,0,0,0-.48.43,2.93,2.93,0,0,0-.45.54,2.55,2.55,0,0,0-.33.66,2.62,2.62,0,0,0-.13.83v.35a.24.24,0,0,0,0,.12.35.35,0,0,0,.17.17l.12,0h1.71l.12,0a.23.23,0,0,0,.1-.07.21.21,0,0,0,.06-.1.27.27,0,0,0,0-.12V10.3a1,1,0,0,1,.26-.7q.27-.28.66-.63a5.79,5.79,0,0,0,.51-.48,4.51,4.51,0,0,0,.48-.6,2.56,2.56,0,0,0,.36-.72,2.81,2.81,0,0,0,.14-1A2.66,2.66,0,0,0,14.74,5Z"/><path fill="#fff" d="M12.38,12.15H10.5l-.12,0a.34.34,0,0,0-.18.29v1.82a.36.36,0,0,0,.08.23.23.23,0,0,0,.1.07l.12,0h1.88a.24.24,0,0,0,.12,0,.26.26,0,0,0,.11-.07.36.36,0,0,0,.07-.1.28.28,0,0,0,0-.13V12.46a.27.27,0,0,0,0-.12.61.61,0,0,0-.07-.1A.32.32,0,0,0,12.38,12.15Z"/><path fill="#fff" d="M6.79,12.15H4.91l-.12,0a.34.34,0,0,0-.18.29v1.82a.36.36,0,0,0,.08.23.23.23,0,0,0,.1.07l.12,0H6.79a.24.24,0,0,0,.12,0A.26.26,0,0,0,7,14.51a.36.36,0,0,0,.07-.1.28.28,0,0,0,0-.13V12.46a.27.27,0,0,0,0-.12.61.61,0,0,0-.07-.1A.32.32,0,0,0,6.79,12.15Z"/><path fill="#fff" d="M8.39,4A3.76,3.76,0,0,0,7.3,3.48a4.07,4.07,0,0,0-1.2-.19,3.92,3.92,0,0,0-1.18.17,5.87,5.87,0,0,0-.9.37,3.37,3.37,0,0,0-.55.38l-.21.19a.32.32,0,0,0,0,.41l1,1.2a.26.26,0,0,0,.2.12.48.48,0,0,0,.24-.06L4.78,6a2.9,2.9,0,0,1,.29-.19l.4-.17A1.66,1.66,0,0,1,6,5.56a1.1,1.1,0,0,1,.72.24.72.72,0,0,1,.23.26A.77.77,0,0,1,7,6.4a1,1,0,0,1-.26.67,7.6,7.6,0,0,1-.64.63,6.28,6.28,0,0,0-.49.43,2.93,2.93,0,0,0-.45.54,2.72,2.72,0,0,0-.33.66,2.62,2.62,0,0,0-.13.83v.35a.43.43,0,0,0,0,.12.39.39,0,0,0,.08.1.18.18,0,0,0,.1.07.21.21,0,0,0,.12,0H6.72l.12,0a.23.23,0,0,0,.1-.07.36.36,0,0,0,.07-.1.5.5,0,0,0,0-.12V10.3a1,1,0,0,1,.27-.7A8,8,0,0,1,8,9c.18-.15.35-.31.52-.48A7,7,0,0,0,9,7.89a3.23,3.23,0,0,0,.36-.72,3.07,3.07,0,0,0,.13-1A2.66,2.66,0,0,0,9.15,5,2.58,2.58,0,0,0,8.39,4Z"/></g></g></svg>'

  const INACI =
    '<svg viewBox="0 0 18 19"><g><path opacity="0.3" d="M9,.5a9,9,0,1,0,9,9A9,9,0,0,0,9,.5Z"/><path fill="#F7C631" d="M9,0a9,9,0,1,0,9,9A9,9,0,0,0,9,0Z"/><g opacity="0.2"><path d="M13.66,14.8a.28.28,0,0,1,0,.13.23.23,0,0,1-.08.11.28.28,0,0,1-.11.08l-.12,0h-2l-.13,0a.27.27,0,0,1-.1-.08A.36.36,0,0,1,11,14.8V12.9a.59.59,0,0,1,0-.13.36.36,0,0,1,.07-.1l.1-.08.13,0h2a.33.33,0,0,1,.23.1.39.39,0,0,1,.08.1.28.28,0,0,1,0,.13Zm-.12-3.93a.31.31,0,0,1,0,.13.3.3,0,0,1-.07.1.3.3,0,0,1-.23.08H11.43a.31.31,0,0,1-.34-.31L10.94,4.1A.5.5,0,0,1,11,3.86l.11-.08.13,0h2.11a.35.35,0,0,1,.26.1.41.41,0,0,1,.08.24Z"/><path d="M7.65,14.82a.27.27,0,0,1,0,.12.26.26,0,0,1-.07.11l-.1.07-.13,0H5.43a.25.25,0,0,1-.12,0,.27.27,0,0,1-.1-.08.31.31,0,0,1-.09-.22V13a.36.36,0,0,1,.09-.23l.1-.07.12,0H7.32a.32.32,0,0,1,.23.09.3.3,0,0,1,.07.1.28.28,0,0,1,0,.13Zm2.2-7.17a3.1,3.1,0,0,1-.36.73A5.58,5.58,0,0,1,9,9a4.85,4.85,0,0,1-.52.49,8,8,0,0,0-.65.63,1,1,0,0,0-.27.7V11a.21.21,0,0,1,0,.12.17.17,0,0,1-.06.1.23.23,0,0,1-.1.07l-.12,0H5.53a.21.21,0,0,1-.12,0,.18.18,0,0,1-.1-.07.2.2,0,0,1-.08-.1.37.37,0,0,1,0-.12v-.35a2.68,2.68,0,0,1,.13-.84,2.91,2.91,0,0,1,.33-.66,3.38,3.38,0,0,1,.45-.55c.16-.15.33-.29.49-.42a7.84,7.84,0,0,0,.65-.64,1,1,0,0,0,.25-.67.77.77,0,0,0-.07-.34.67.67,0,0,0-.23-.27A1.16,1.16,0,0,0,6.49,6,1.61,1.61,0,0,0,6,6.11a3,3,0,0,0-.41.18,1.75,1.75,0,0,0-.29.18l-.11.09A.5.5,0,0,1,5,6.62a.31.31,0,0,1-.21-.13l-1-1.21a.3.3,0,0,1,0-.4A1.36,1.36,0,0,1,4,4.68a3.07,3.07,0,0,1,.56-.38,5.49,5.49,0,0,1,.9-.37,3.69,3.69,0,0,1,1.19-.17,3.92,3.92,0,0,1,2.3.75,2.85,2.85,0,0,1,.77.92A2.82,2.82,0,0,1,10,6.71,3,3,0,0,1,9.85,7.65Z"/></g><g><path fill="#fff" d="M13.66,14.3a.28.28,0,0,1,0,.13.23.23,0,0,1-.08.11.28.28,0,0,1-.11.08l-.12,0h-2l-.13,0a.27.27,0,0,1-.1-.08A.36.36,0,0,1,11,14.3V12.4a.59.59,0,0,1,0-.13.36.36,0,0,1,.07-.1l.1-.08.13,0h2a.33.33,0,0,1,.23.1.39.39,0,0,1,.08.1.28.28,0,0,1,0,.13Zm-.12-3.93a.31.31,0,0,1,0,.13.3.3,0,0,1-.07.1.3.3,0,0,1-.23.08H11.43a.31.31,0,0,1-.34-.31L10.94,3.6A.5.5,0,0,1,11,3.36l.11-.08.13,0h2.11a.35.35,0,0,1,.26.1.41.41,0,0,1,.08.24Z"/><path fill="#fff" d="M7.65,14.32a.27.27,0,0,1,0,.12.26.26,0,0,1-.07.11l-.1.07-.13,0H5.43a.25.25,0,0,1-.12,0,.27.27,0,0,1-.1-.08.31.31,0,0,1-.09-.22V12.49a.36.36,0,0,1,.09-.23l.1-.07.12,0H7.32a.32.32,0,0,1,.23.09.3.3,0,0,1,.07.1.28.28,0,0,1,0,.13Zm2.2-7.17a3.1,3.1,0,0,1-.36.73,5.58,5.58,0,0,1-.49.6A4.85,4.85,0,0,1,8.48,9a8,8,0,0,0-.65.63,1,1,0,0,0-.27.7v.22a.21.21,0,0,1,0,.12.17.17,0,0,1-.06.1.23.23,0,0,1-.1.07l-.12,0H5.53a.21.21,0,0,1-.12,0,.18.18,0,0,1-.1-.07.2.2,0,0,1-.08-.1.37.37,0,0,1,0-.12v-.35a2.68,2.68,0,0,1,.13-.84,2.91,2.91,0,0,1,.33-.66,3.38,3.38,0,0,1,.45-.55c.16-.15.33-.29.49-.42a7.84,7.84,0,0,0,.65-.64,1,1,0,0,0,.25-.67.77.77,0,0,0-.07-.34.67.67,0,0,0-.23-.27,1.16,1.16,0,0,0-.72-.24A1.61,1.61,0,0,0,6,5.61a3,3,0,0,0-.41.18A1.75,1.75,0,0,0,5.3,6l-.11.09A.5.5,0,0,1,5,6.12.31.31,0,0,1,4.74,6l-1-1.21a.3.3,0,0,1,0-.4A1.36,1.36,0,0,1,4,4.18a3.07,3.07,0,0,1,.56-.38,5.49,5.49,0,0,1,.9-.37,3.69,3.69,0,0,1,1.19-.17A3.92,3.92,0,0,1,8.93,4a2.85,2.85,0,0,1,.77.92A2.82,2.82,0,0,1,10,6.21,3,3,0,0,1,9.85,7.15Z"/></g></g></svg>'

  const BRILI =
    '<svg viewBox="0 0 18 19"><path opacity=".3" d="M9,.5a9,9,0,1,0,9,9A9,9,0,0,0,9,.5Z"/><path fill="#26c2a3" d="M9,0a9,9,0,1,0,9,9A9,9,0,0,0,9,0Z"/><g opacity=".2"><path d="M12.57,14.6a.51.51,0,0,1,0,.13.44.44,0,0,1-.08.11l-.11.08-.13,0h-2l-.13,0L10,14.84A.41.41,0,0,1,10,14.6V12.7a.32.32,0,0,1,.09-.23.39.39,0,0,1,.1-.08l.13,0h2a.31.31,0,0,1,.24.1.39.39,0,0,1,.08.1.51.51,0,0,1,0,.13Zm-.12-3.93a.17.17,0,0,1,0,.12.41.41,0,0,1-.07.11.4.4,0,0,1-.23.08H10.35a.31.31,0,0,1-.34-.31L9.86,3.9A.36.36,0,0,1,10,3.66a.23.23,0,0,1,.11-.08.27.27,0,0,1,.13,0H12.3a.32.32,0,0,1,.25.1.36.36,0,0,1,.09.24Z"/><path d="M8.07,14.6a.51.51,0,0,1,0,.13.44.44,0,0,1-.08.11l-.11.08-.13,0h-2l-.13,0-.11-.08a.41.41,0,0,1-.08-.24V12.7a.27.27,0,0,1,0-.13.36.36,0,0,1,.07-.1.39.39,0,0,1,.1-.08l.13,0h2a.31.31,0,0,1,.24.1.39.39,0,0,1,.08.1.51.51,0,0,1,0,.13ZM8,10.67a.17.17,0,0,1,0,.12.41.41,0,0,1-.07.11.4.4,0,0,1-.23.08H5.85a.31.31,0,0,1-.34-.31L5.36,3.9a.36.36,0,0,1,.09-.24.23.23,0,0,1,.11-.08.27.27,0,0,1,.13,0H7.8a.35.35,0,0,1,.25.1.36.36,0,0,1,.09.24Z"/></g><path fill="#fff" d="M12.57,14.1a.51.51,0,0,1,0,.13.44.44,0,0,1-.08.11l-.11.08-.13,0h-2l-.13,0L10,14.34A.41.41,0,0,1,10,14.1V12.2A.32.32,0,0,1,10,12a.39.39,0,0,1,.1-.08l.13,0h2a.31.31,0,0,1,.24.1.39.39,0,0,1,.08.1.51.51,0,0,1,0,.13Zm-.12-3.93a.17.17,0,0,1,0,.12.41.41,0,0,1-.07.11.4.4,0,0,1-.23.08H10.35a.31.31,0,0,1-.34-.31L9.86,3.4A.36.36,0,0,1,10,3.16a.23.23,0,0,1,.11-.08.27.27,0,0,1,.13,0H12.3a.32.32,0,0,1,.25.1.36.36,0,0,1,.09.24Z"/><path fill="#fff" d="M8.07,14.1a.51.51,0,0,1,0,.13.44.44,0,0,1-.08.11l-.11.08-.13,0h-2l-.13,0-.11-.08a.41.41,0,0,1-.08-.24V12.2a.27.27,0,0,1,0-.13.36.36,0,0,1,.07-.1.39.39,0,0,1,.1-.08l.13,0h2A.31.31,0,0,1,8,12a.39.39,0,0,1,.08.1.51.51,0,0,1,0,.13ZM8,10.17a.17.17,0,0,1,0,.12.41.41,0,0,1-.07.11.4.4,0,0,1-.23.08H5.85a.31.31,0,0,1-.34-.31L5.36,3.4a.36.36,0,0,1,.09-.24.23.23,0,0,1,.11-.08.27.27,0,0,1,.13,0H7.8a.35.35,0,0,1,.25.1.36.36,0,0,1,.09.24Z"/></svg>'

  const GREATI =
    '<svg viewBox="0 0 18 19"><path opacity=".3" d="M9,.5a9,9,0,1,0,9,9A9,9,0,0,0,9,.5Z"/><path fill="#749BBF" d="M9,0a9,9,0,1,0,9,9A9,9,0,0,0,9,0Z"/><path opacity=".2" d="M10.32,14.6a.27.27,0,0,1,0,.13.44.44,0,0,1-.08.11l-.11.08-.13,0H8l-.13,0-.11-.08a.41.41,0,0,1-.08-.24V12.7a.27.27,0,0,1,0-.13.36.36,0,0,1,.07-.1.39.39,0,0,1,.1-.08l.13,0h2a.31.31,0,0,1,.24.1.39.39,0,0,1,.08.1.51.51,0,0,1,0,.13Zm-.12-3.93a.17.17,0,0,1,0,.12.41.41,0,0,1-.07.11.4.4,0,0,1-.23.08H8.1a.31.31,0,0,1-.34-.31L7.61,3.9a.36.36,0,0,1,.09-.24.23.23,0,0,1,.11-.08.27.27,0,0,1,.13,0h2.11a.32.32,0,0,1,.25.1.36.36,0,0,1,.09.24Z"/><path fill="#fff" d="M10.32,14.1a.27.27,0,0,1,0,.13.44.44,0,0,1-.08.11l-.11.08-.13,0H8l-.13,0-.11-.08a.41.41,0,0,1-.08-.24V12.2a.27.27,0,0,1,0-.13.36.36,0,0,1,.07-.1.39.39,0,0,1,.1-.08l.13,0h2a.31.31,0,0,1,.24.1.39.39,0,0,1,.08.1.51.51,0,0,1,0,.13Zm-.12-3.93a.17.17,0,0,1,0,.12.41.41,0,0,1-.07.11.4.4,0,0,1-.23.08H8.1a.31.31,0,0,1-.34-.31L7.61,3.4a.36.36,0,0,1,.09-.24.23.23,0,0,1,.11-.08.27.27,0,0,1,.13,0h2.11a.32.32,0,0,1,.25.1.36.36,0,0,1,.09.24Z"/></svg>'

  const badge = (c) =>
    c === 'bril'
      ? `<span class="cb cb-svg">${BRILI}</span>`
      : c === 'great'
        ? `<span class="cb cb-svg">${GREATI}</span>`
        : c === 'best'
          ? `<span class="cb cb-svg">${BESTI}</span>`
          : c === 'good'
            ? `<span class="cb cb-svg">${GOODI}</span>`
            : c === 'book'
              ? `<span class="cb cb-svg">${BOOKI}</span>`
              : c === 'blun'
                ? `<span class="cb cb-svg">${BLUNI}</span>`
                : c === 'inacc'
                  ? `<span class="cb cb-svg">${INACI}</span>`
                  : `<span class="cb cb-${c}">${MARK[c][0]}</span>`

  const MARK = {
    bril: ['!!', 'Brilliant'],
    great: ['!', 'Great move'],
    book: ['', 'Book move'],
    best: ['★', 'Best move'],
    good: ['✓', 'Good move'],
    inacc: ['?!', 'Inaccuracy'],
    blun: ['??', 'Blunder'],
  }

  function renderMoves() {
    const h = hist()
    let html = ''
    const mx = Math.max(1, ...st.times.filter((x) => x !== undefined))

    const GL = {
      w: { n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
      b: { n: '♘', b: '♗', r: '♖', q: '♕', k: '♔' },
    }

    const cell = (j) => {
      if (j < 0 || j >= h.length) return `<span class="mvc empty"></span>`
      const m = h[j]

      const c =
        st.mode === 'fen'
          ? st.fcls[j + 1] || null
          : st.anal && st.anal.cls
            ? st.anal.cls[j + 1]
            : null

      const isFig = m.piece !== 'p' && !m.san.startsWith('O-')
      const san = isFig ? m.san.slice(1) : m.san

      const fig = isFig
        ? `<span class="fig">${GL[m.color][m.piece]}</span>`
        : ''

      const show = c === 'best' || c === 'blun' || c === 'bril' || c === 'great'

      const wy = st.why && st.why[j],
        tp = wy != null ? ` data-tip="${esc(whyText(wy, st.wo))}"` : ''

      return `<span class="mvc${c ? ' t-' + c : ''}" data-ply="${j + 1}"${tp}><span class="cbs">${show ? badge(c) : ''}</span><span class="mvx${st.cv < 0 && st.view === j + 1 ? ' cur' : ''}">${fig}${san}</span></span>`
    }

    const tb = (j) => {
      const t = st.times[j]
      if (j < 0 || j >= h.length || t === undefined)
        return `<span class="tb"></span>`
      return `<span class="tb"><span class="tbw"><span class="tbar ${h[j].color}" style="width:${Math.max(4, Math.round((t / mx) * 100))}%"></span></span><span class="tv">${fmtT(t)}</span></span>`
    }

    const o = sOff(),
      n0 = sNum()

    const vline = (v, vi) => {
      const t0 = fenAt(v.base).turn()
      return `<div class="mvvar">${v.moves
        .map((m, t) => {
          const w = (t0 === 'w') === (t % 2 === 0),
            num = plyNo(v.base + 1 + t)

          return `${w ? `<span class="vn">${num}.</span>` : t === 0 ? `<span class="vn">${num}...</span>` : ''}<span class="vm${st.cv === vi && st.ck === t + 1 ? ' cur' : ''}" data-v="${vi}" data-k="${t + 1}">${m}</span>`
        })
        .join('')}</div>`
    }

    for (let k = 0; k < h.length + o; k += 2) {
      html += `<div class="mvr${(k / 2) % 2 ? ' alt' : ''}"><span class="mvn">${n0 + k / 2}.</span>${cell(k - o)}${cell(k + 1 - o)}<span class="mvts">${tb(k - o)}${tb(k + 1 - o)}</span></div>`

      st.vars.forEach((v, vi) => {
        if (v.base === k - o || v.base === k - o + 1) html += vline(v, vi)
      })
    }

    st.vars.forEach((v, vi) => {
      if (v.base >= h.length) html += vline(v, vi)
    })

    const mv = $('plMoves')
    const st0 = mv.scrollTop
    mv.innerHTML = html
    mv.scrollTop = st0
    {
      const BK = OPENINGS
      const g = newG()
      let nm = ''
      for (const m of h) {
        g.move(m.san)
        const k = g.fen().split(' ').slice(0, 4).join(' ')
        if (BK[k]) nm = BK[k]
      }
      const el = $('plOpen')
      el.textContent = nm
      el.style.display = nm ? '' : 'none'
    }
    const cur = mv.querySelector('.cur')
    if (cur) {
      const r = (cur.closest('.mvr,.mvvar') || cur).getBoundingClientRect(),
        b = mv.getBoundingClientRect()

      if (r.top < b.top) mv.scrollTop -= b.top - r.top
      else if (r.bottom > b.bottom) mv.scrollTop += r.bottom - b.bottom
    } else if (st.cv < 0 && st.view === h.length) mv.scrollTop = mv.scrollHeight
  }

  const lineF = (L) => 1 + 0.6 * (L - 1)

  const fmtEv = (e) =>
    !e
      ? ''
      : e.mate !== undefined
        ? e.mate === 0
          ? '#'
          : (e.mate > 0 ? '+M' : '-M') + Math.abs(e.mate)
        : (e.cp >= 0 ? '+' : '') + (e.cp / 100).toFixed(1)

  const FIG = { n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' }

  function candHtml(a, i) {
    const al = a.alts && a.alts[i - 1]
    if (!al || !al.length) return ''

    const fen = fenAt(i - 1).fen(),
      o = []

    for (const x of al.slice(0, SET.lines)) {
      try {
        const m = new Chess(fen).move({
          from: x.u.slice(0, 2),
          to: x.u.slice(2, 4),
          promotion: x.u[4],
        })

        const isFig = m.piece !== 'p' && !m.san.startsWith('O-'),
          san = isFig ? m.san.slice(1) : m.san

        o.push(
          `<button class="cand" data-u="${x.u}"><span class="cev">${fmtEv(x.e)}</span><span class="csan">${isFig ? `<span class="fig">${FIG[m.piece]}</span>` : ''}${san}</span></button>`,
        )
      } catch (e) {}
    }
    return o.join('')
  }

  function playCand(u) {
    const i = st.view
    if (i < 1 || st.phase !== 'game') return
    st.cv = -1
    st.ck = 0
    st.view = i - 1
    st.arrows = []
    st.marks = {}
    st.sel = null
    closePromo()
    exMove(fenAt(i - 1), u.slice(0, 2), u.slice(2, 4), u[4])
  }

  function tppBase() {
    try {
      return +localStorage.getItem('cc_tpp') || 2000
    } catch (e) {
      return 2000
    }
  }

  function updLinesOpts() {
    const sel = $('plLines')
    if (!sel) return
    const n = st.phase === 'game' && hist().length ? hist().length : 40
    for (let k = 2; k <= 5; k++) {
      const sec = Math.round(
          ((n + 1) * tppBase() * lineF(Math.max(2, k))) / 1000,
        ),
        t =
          sec < 60
            ? sec + 's'
            : Math.floor(sec / 60) +
              'm ' +
              String(sec % 60).padStart(2, '0') +
              's',
        txt = `${k} (~${t})`

      let o = sel.options[k - 2]
      if (!o) {
        o = new Option(txt, k)
        sel.add(o)
      } else if (o.text !== txt) o.text = txt
    }
    if (SET.lines < 2) SET.lines = 2
    if (+sel.value !== SET.lines) sel.value = SET.lines
  }

  const fmtT = (ms) => {
    const s = ms / 1000
    if (s < 60) return s.toFixed(1) + 's'
    const m = Math.floor(s / 60)
    return m + ':' + String(Math.floor(s % 60)).padStart(2, '0')
  }

  const fmt = (ms) => {
    ms = Math.max(0, ms)
    const s = ms / 1000
    if (s < 10) return s.toFixed(1)

    const m = Math.floor(s / 60),
      ss = Math.floor(s % 60)

    return `${m}:${String(ss).padStart(2, '0')}`
  }

  function renderClocks() {
    const top = st.flip ? 'w' : 'b',
      bot = st.flip ? 'b' : 'w'

    const clocks = [
      ['plClkTop', top],
      ['plClkBot', bot],
    ]

    clocks.forEach(([id, c]) => {
      const el = $(id)
      el.querySelector('.n').textContent = c === st.user ? 'You' : 'Engine'
      el.querySelector('.t').textContent = fmt(st.clock[c])
      el.classList.toggle('on', st.running && !st.over && st.game.turn() === c)
      el.classList.toggle('low', st.clock[c] < 20000)
    })
  }

  function renderStatus() {
    let t
    if (st.over) t = st.over
    else if (st.analyzing) t = ''
    else if (E)
      t =
        st.game.turn() === st.user
          ? 'Rules engine thinking…'
          : 'Stockfish thinking…'
    else if (st.thinking) t = 'Engine is thinking…'
    else t = st.game.turn() === st.user ? 'Your move' : 'Engine to move'
    if (st.analyzing) t = st.analyzing
    const pm = st.mode === 'play'
    if (!pm)
      t = st.analyzing || (st.mode === 'fen' ? 'Analysis board' : st.title)
    {
      const P = $('plStatus')
      if (!pm && st.mode === 'pgn' && st.vs && !st.analyzing)
        P.innerHTML = vsH(st.vs.w, st.vs.b)
      else P.textContent = t
    }

    $('plLvl').innerHTML = pm
      ? `${eAv(st.gameElo || st.elo)}<b>${sfN(st.gameElo || st.elo)}</b>`
      : ''

    $('plResign').parentElement.style.display = st.over || !pm ? 'none' : ''
    $('plAgainTop').style.display = !pm || st.over ? '' : 'none'
    const aDone = !!(st.anal && st.anal.done)
    $('plAnalyze').title = aDone ? 'Re-analyze' : 'Analyze'
    $('plAnalyze').style.display = aDone || st.over || !pm ? '' : 'none'
    $('plCopy').style.display = hist().length && (st.over || !pm) ? '' : 'none'
    $('plAnalyze').disabled = !!st.analyzing || hist().length === 0
  }

  function renderAnal() {
    const box = $('plAnal')
    const a = st.anal
    box.style.display = a && a.done ? '' : 'none'
    if (!a || !a.done) return

    const h = hist(),
      n = h.length,
      W = 300,
      H = 70

    const pts = []
    for (let i = 0; i <= n; i++) {
      const e = a[i]

      const p = e
        ? e.mate !== undefined
          ? e.cp > 0
            ? 100
            : 0
          : winp(e.cp)
        : 50

      pts.push([n ? (i / n) * W : 0, H - (p / 100) * H])
    }
    const line = pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')
    const x = n ? (st.view / n) * W : 0

    $('plGraph').innerHTML =
      `<polygon class="g-area" points="0,${H} ${line} ${W},${H}"/><line class="g-mid" x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}"/><polyline class="g-line" points="${line}"/><line class="g-cur" x1="${x}" y1="0" x2="${x}" y2="${H}"/><line class="g-hov" id="gHov" x1="0" y1="0" x2="0" y2="${H}" style="display:none"/>`

    const c = a.cls[st.view],
      bm = a.bestSan[st.view]

    {
      const cand = st.view > 0 ? candHtml(a, st.view) : '',
        top = c === 'book' || c === 'best' || c === 'bril' || c === 'great'

      $('plBest').innerHTML =
        st.view > 0 && c
          ? `${badge(c)}<span class="${c}">${MARK[c][1]}</span>${!cand && !top && bm ? `, best was <b>${bm}</b>` : ''}`
          : ''

      {
        const el = $('plCands')
        if (el.innerHTML !== cand) el.innerHTML = cand
      }
    }
    renderExplain()

    const metrics = [
      ['bril', 'Brilliant'],
      ['great', 'Great'],
      ['best', 'Best'],
      ['good', 'Good'],
      ['inacc', 'Inaccuracies'],
      ['blun', 'Blunders'],
    ]

    const sides = [
        ['White', 'w'],
        ['Black', 'b'],
      ],
      AC = gameAcc(a, h)

    const rows = sides.map(([label, color]) => {
      const counts = Object.fromEntries(metrics.map(([key]) => [key, 0]))
      for (let i = 1; i <= n; i++)
        if (h[i - 1].color === color && counts[a.cls[i]] !== undefined)
          counts[a.cls[i]]++

      const player =
        (st.vs && st.vs[color]) ||
        (st.hd && st.hd[label]) ||
        (st.mode === 'play' && st.user !== color
          ? `Stockfish (${sfN(st.gameElo || st.elo)})`
          : 'You')

      return { label, color, player, counts, acc: AC[color] }
    })

    $('plSum').innerHTML =
      `<div class="pl-sum-frame"><table class="pl-sum-table"><thead><tr><th aria-label="Player"></th><th class="acc" title="Accuracy"><span class="pl-sum-label">Accuracy</span></th>${metrics.map(([key, name]) => `<th class="${key}" title="${name}"><span class="pl-sum-label">${name}</span></th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th class="${r.color === 'w' ? 'pw' : 'pb'}" title="${esc(r.player)}">${esc(r.player)}</th><td class="acc">${r.acc == null ? '–' : r.acc.toFixed(1)}</td>${metrics.map(([key]) => `<td class="${key}">${r.counts[key]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  }

  // Accuracy (Lichess formula): win% per position, per-move accuracy, then mean of volatility-weighted and harmonic means.
  function gameAcc(a, h) {
    const n = h.length,
      W = []

    for (let i = 0; i <= n; i++) {
      const e = a[i] || { cp: 0 }

      W.push(
        e.mate !== undefined
          ? e.cp > 0
            ? 100
            : 0
          : 50 +
              50 *
                (2 /
                  (1 +
                    Math.exp(
                      -0.00368208 * Math.max(-1000, Math.min(1000, e.cp)),
                    )) -
                  1),
      )
    }

    const ws = Math.max(2, Math.min(8, Math.floor(n / 10))),
      wins = []

    for (let k = 0; k < ws - 2; k++) wins.push(W.slice(0, ws))
    for (let k = 0; k + ws <= W.length; k++) wins.push(W.slice(k, k + ws))
    if (!wins.length) wins.push(W)

    const sd = (x) => {
      const m = x.reduce((s, v) => s + v, 0) / x.length
      return Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / x.length)
    }

    const out = {}

    const colors = ['w', 'b']

    colors.forEach((c) => {
      let sw = 0,
        swa = 0,
        inv = 0,
        k = 0

      for (let i = 0; i < n; i++) {
        if (h[i].color !== c) continue

        const b = c === 'w' ? W[i] : 100 - W[i],
          af = c === 'w' ? W[i + 1] : 100 - W[i + 1]

        const acc = Math.max(
            0,
            Math.min(
              100,
              103.1668100711649 *
                Math.exp(-0.04354415386753951 * Math.max(0, b - af)) -
                3.166924740191411 +
                1,
            ),
          ),
          wt = Math.max(
            0.5,
            Math.min(12, sd(wins[Math.min(i, wins.length - 1)])),
          )

        sw += wt
        swa += wt * acc
        inv += acc > 0 ? 1 / acc : Infinity
        k++
      }
      out[c] = k ? (swa / sw + (inv === Infinity ? 0 : k / inv)) / 2 : null
    })

    return out
  }

  const RES = () =>
    /you win/i.test(st.over)
      ? st.user === 'w'
        ? '1-0'
        : '0-1'
      : /engine wins|you resigned/i.test(st.over)
        ? st.user === 'w'
          ? '0-1'
          : '1-0'
        : /draw/i.test(st.over)
          ? '1/2-1/2'
          : '*'

  function buildPgn() {
    const h = hist(),
      d = new Date(),
      dt = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`

    const hd =
      st.mode === 'play'
        ? {
            Event: 'Chess Crack vs Stockfish',
            Date: dt,
            White: st.user === 'w' ? 'You' : `Stockfish (${sfN(st.gameElo)})`,
            Black: st.user === 'b' ? 'You' : `Stockfish (${sfN(st.gameElo)})`,
            Result: RES(),
            TimeControl: st.tc === 'none' ? '-' : TCS[st.tc].join('+'),
          }
        : Object.assign(
            { Event: st.title || 'Analysis', Date: dt },
            st.hd || {},
          )

    hd.Result = hd.Result || '*'
    if (st.startFen !== STD) {
      hd.SetUp = '1'
      hd.FEN = st.startFen
    }

    let s =
      Object.entries(hd)
        .map(([k, v]) => `[${k} "${v}"]`)
        .join('\n') + '\n\n'

    h.forEach((m, i) => {
      const n = plyNo(i + 1)
      if (m.color === 'w') s += `${n}. `
      else if (i === 0) s += `${n}... `
      s += m.san + ' '
    })

    return s + hd.Result
  }

  const loadGames = () => {
    try {
      return JSON.parse(localStorage.getItem(gk) || '[]')
    } catch (e) {
      return []
    }
  }

  const saveGames = (a) => {
    a = a.slice()
    while (a.length) {
      try {
        localStorage.setItem(gk, JSON.stringify(a))
        return
      } catch (e) {
        a.pop()
      }
    }
    try {
      localStorage.setItem(gk, '[]')
    } catch (e) {}
  }

  let delAsk = null

  function packAnal(a) {
    const ev = []
    for (let i = 0; i <= hist().length; i++) ev.push(a[i])
    return {
      ev,
      l2: a.l2,
      pv: a.pv,
      bestUci: a.bestUci || [],
      alts: a.alts || [],
      at: a.at || Date.now(),
    }
  }

  function buildCls(a, h) {
    const n = h.length,
      g = newG(),
      fens = [g.fen()]

    h.forEach((m) => {
      g.move(m.san)
      fens.push(g.fen())
    })

    a.cls = []
    a.bestSan = []
    for (let i = 1; i <= n; i++) {
      const u = a.bestUci && a.bestUci[i]
      if (u) {
        try {
          a.bestSan[i] = new Chess(fens[i - 1]).move({
            from: u.slice(0, 2),
            to: u.slice(2, 4),
            promotion: u[4],
          }).san
        } catch (e) {}
      }
    }
    const BK = OPENINGS
    let inBook = true
    for (let i = 1; i <= n; i++) {
      if (inBook && fens[i].split(' ').slice(0, 4).join(' ') in BK) {
        a.cls[i] = 'book'
        a.bestSan[i] = null
        continue
      }
      inBook = false
      const played = h[i - 1].from + h[i - 1].to + (h[i - 1].promotion || '')

      a.cls[i] = classifyMove({
        eB: a[i - 1],
        eA: a[i],
        best: a.bestUci && a.bestUci[i],
        l2: a.l2[i - 1],
        pvA: a.pv[i],
        played,
        mover: h[i - 1].color,
        fenB: fens[i - 1],
        fenA: fens[i],
      })

      if (/^(bril|great|best)$/.test(a.cls[i])) a.bestSan[i] = null
    }
  }

  function unpackAnal(r, h) {
    if (!r || !r.ev || !r.l2 || !r.pv) return null

    const a = {
      done: true,
      l2: r.l2,
      pv: r.pv,
      bestUci: r.bestUci || [],
      alts: r.alts || [],
      at: r.at,
    }

    r.ev.forEach((e, i) => (a[i] = e))
    buildCls(a, h)
    return a
  }

  function storeGame() {
    const a = loadGames(),
      id = Date.now()

    a.unshift({
      id,
      date: id,
      user: st.user,
      elo: st.gameElo,
      tc: st.tc,
      res: RES(),
      msg: st.over,
      moves: hist().map((m) => m.san),
      times: st.times.slice(),
      think: +((st.thk || 0) / 1000).toFixed(1),
      why: st.why,
      wo: st.wo,
      rt: rtR(st.rt),
    })

    saveGames(a)
    st.gid = id
    renderSaved()
  }

  function storeImport() {
    const a = loadGames(),
      mv = hist().map((m) => m.san),
      W = st.hd.White || 'White',
      Bk = st.hd.Black || 'Black',
      res = st.hd.Result || '*'

    const ex = a.find(
      (g) =>
        g.kind === 'pgn' &&
        g.white === W &&
        g.black === Bk &&
        g.startFen === st.startFen &&
        g.moves.join(' ') === mv.join(' '),
    )

    if (ex) {
      st.gid = ex.id
      if (!(ex.times && ex.times.length) && st.times.length) {
        ex.times = st.times.slice()
        saveGames(a)
      }
      return ex
    }

    const m = /^(\d{4})\.(\d{2})\.(\d{2})$/.exec(st.hd.Date || ''),
      id = Date.now()

    a.unshift({
      id,
      kind: 'pgn',
      date: m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : id,
      white: W,
      black: Bk,
      res,
      startFen: st.startFen,
      moves: mv,
      times: st.times.slice(),
    })

    saveGames(a)
    st.gid = id
    return null
  }

  function setLastWin() {
    if (E) {
      try {
        const v = +localStorage.getItem('cc_eng_elo')
        if (v >= 1000 && v <= 3100) {
          st.elo = v
          $('plStr').value = v
          $('plElo').textContent = v
          updAv()
        }
      } catch (e) {}
      return
    }

    const g = loadGames()
        .filter(
          (g) => !g.kind && g.elo && g.res === (g.user === 'w' ? '1-0' : '0-1'),
        )
        .sort((a, b) => b.elo - a.elo)[0],
      e = g ? Math.min(MAXE, g.elo + 100) : 1000

    st.elo = e
    $('plStr').value = e
    $('plElo').textContent = sfN(e)
    updAv()
    $('plLw').textContent = g ? `Best win: ${g.elo}` : ''
  }

  const esc = (s) =>
    String(s).replace(
      /[&<>"]/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
    )

  const MAXE = 3200,
    sfN = (e) => (e >= MAXE ? 'Max' : e)

  const vsH = (w, b) =>
    `<span class="pw">${esc(w)}</span> vs <span class="pb">${esc(b)}</span>`

  const tier = (e) =>
    e >= MAXE
      ? { n: 'GOD', p: 'K', e: '🤖', c: '#16140f' }
      : e < 1400
        ? { n: 'Rookie', p: 'P', e: '🙂', c: '#5a9e4b' }
        : e < 1800
          ? { n: 'Intermediate', p: 'N', e: '😄', c: '#3f7fc4' }
          : e < 2300
            ? { n: 'Advanced', p: 'R', e: '😏', c: '#8a5cc7' }
            : { n: 'Beast', p: 'Q', e: '😈', c: '#d0453a' }

  const eAv = (e) => {
    const t = tier(e)
    return SET.icons === 'emoji'
      ? `<span class="eav emo" style="background:${t.c}${e >= MAXE ? ';box-shadow:0 0 0 1.5px #d4a843' : ''}" title="${t.n}">${t.e}</span>`
      : `<span class="eav" style="background:${t.c}${e >= MAXE ? ';box-shadow:0 0 0 1.5px #d4a843' : ''}" title="${t.n}"><img src="${PIECES[t.p]}" alt=""></span>`
  }

  function updAv() {
    const e = st.elo
    $('plAv').innerHTML = `${eAv(e)}<span class="eavn">${tier(e).n}</span>`
  }

  let clrAsk = false,
    bdAsk = null

  const openB = new Set()

  const loadB = () => {
      try {
        return JSON.parse(localStorage.getItem(gk + '_b') || '[]')
      } catch (e) {
        return []
      }
    },
    saveB = (a) => {
      try {
        localStorage.setItem(gk + '_b', JSON.stringify(a))
      } catch (e) {}
    }

  const fmtDur = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000)),
      h = Math.floor(s / 3600),
      m = Math.floor((s % 3600) / 60),
      r = s % 60

    return h ? `${h}h ${m}m` : m ? `${m}m ${r}s` : `${r}s`
  }

  const rtR = (o) => {
    const r = {}
    for (const k in o || {}) r[k] = Math.round(o[k])
    return r
  }

  const packWhy = (r) =>
    [
      r.stage === 'mate' ? 1 : r.stage === 'promote' ? 2 : 0,
      r.excluded || 0,
      ...(r.parts || []).map((p) => Math.round(p.v)),
    ].join(',')

  const addRt = (o, t) => {
    if (t) for (const k in t) o[k] = (o[k] || 0) + t[k]
  }

  const whyText = (w, wo) => {
    const a = String(w).split(',').map(Number),
      R = RuleEngine.rules,
      nm = (id) => (R.find((r) => r.id === id) || {}).name || id

    let t =
      a[0] === 1
        ? 'Forced mate by checks'
        : a[0] === 2
          ? 'Promote when the new piece is safe'
          : 'Evaluation' + (a[1] ? ` (${a[1]} moves excluded)` : '')

    if (a[0] === 0 && wo)
      wo.forEach((id, i) => {
        if (a[i + 2] !== undefined && a[i + 2] !== 0)
          t += `\n${nm(id)}  ${f2(a[i + 2])}`
      })
    return t
  }

  const perfOf = (M) => {
    const s = M.played ? (M.w + M.d / 2) / M.played : 0
    return !M.played
      ? '—'
      : s <= 0
        ? '< ' + (M.elo - 800)
        : s >= 1
          ? '> ' + (M.elo + 800)
          : Math.round(M.elo + 400 * Math.log10(s / (1 - s)))
  }

  const putB = (M) => {
    const a = loadB(),
      o = {
        id: M.id,
        date: M.id,
        elo: M.elo,
        depth: M.depth,
        n: M.n,
        played: M.played,
        w: M.w,
        d: M.d,
        l: M.l,
        rules: M.rules,
        games: M.games,
        last: M.last,
      },
      k = a.findIndex((b) => b.id === M.id)

    if (k < 0) a.unshift(o)
    else a[k] = o
    saveB(a)
  }

  let svAll = false

  function renderSaved() {
    if (!E) renderMax()

    const a = loadGames().filter((g) => E || g.kind || !(g.elo >= MAXE)),
      box = $('plSaved'),
      has = a.length || (E && loadB().length)

    box.style.display = has ? '' : 'none'
    if (!has) return

    $('plGCnt').innerHTML =
      `<span class="rc"><b>${a.length}</b>games</span>${E ? `<span class="rc"><b>${loadB().length}</b>groups</span>` : ''}`

    if (E)
      $('plGClr').innerHTML = clrAsk
        ? `<span class="gq">Delete all?</span><button class="pl-btn gy" data-cy="1">Delete</button><button class="pl-btn gn" data-cn="1">Cancel</button>`
        : `<button class="pl-btn gn" data-cl="1">Clear</button>`

    const B = E ? loadB() : [],
      inB = new Set(B.flatMap((b) => b.games || [])),
      byId = new Map(a.map((g) => [g.id, g]))

    const LIM = 20,
      u0 = a.filter((g) => !inB.has(g.id)),
      tot = B.length + u0.length,
      cut = !svAll && tot > LIM

    let bi = 0

    $('plGList').innerHTML =
      B.filter(() => !cut || bi++ < LIM)
        .map((b) => {
          const d = new Date(b.date),
            gs = (b.games || []).map((x) => byId.get(x)).filter(Boolean)

          return `<div class="eng-bw"><details class="eng-b${bdAsk === b.id ? ' ask' : ''}" data-bid="${b.id}"${openB.has(b.id) ? ' open' : ''}><summary><span class="gd">${d.getDate()} ${d.toLocaleString('en', { month: 'short' })} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</span><span>SF <b>${b.elo}</b></span><span>Depth <b>${b.depth}</b></span><span>Games <b>${b.played}/${b.n}</b></span><span>W <b>${b.w}</b></span><span>D <b>${b.d}</b></span><span>L <b>${b.l}</b></span><span>Score <b>${b.played ? Math.round(((b.w + b.d / 2) / b.played) * 1000) / 10 + '%' : '—'}</b></span><span>Elo ≈ <b>${perfOf(b)}</b></span><span>Time <b>${(() => {
            const e = b.last || Math.max(0, ...gs.map((g) => g.date))
            return e > b.date ? fmtDur(e - b.date) : '—'
          })()}</b></span><span>Per game <b>${(() => {
            const t = gs.filter((g) => g.think != null)
            return t.length
              ? fmtDur((t.reduce((a, g) => a + g.think, 0) / t.length) * 1000)
              : '—'
          })()}</b></span></summary><div class="eng-bd"><div class="eng-mut eng-brl"><div>Rules (${b.rules.length})</div>${(() => {
            const rt = {}

            gs.forEach((g) => {
              if (g.rt) addRt(rt, g.rt)
            })

            const tt = rt.total || 0
            b.rtS = tt > 0 ? { rt, tt } : null
            return ''
          })()}${b.rules
            .map(
              (x) =>
                `<div>${esc(x.name)}${
                  b.rtS && x.id === 'search'
                    ? ` <span class="rtp" title="Share of thinking time (everything not counted in the other rules)">${
                        Math.round(
                          (1 -
                            Object.entries(b.rtS.rt)
                              .filter(([k]) => k !== 'total')
                              .reduce((a, [, v]) => a + v, 0) /
                              b.rtS.tt) *
                            1000,
                        ) / 10
                      }%</span>`
                    : b.rtS && x.id && b.rtS.rt[x.id] != null
                      ? ` <span class="rtp" title="Share of thinking time">${Math.round((b.rtS.rt[x.id] / b.rtS.tt) * 1000) / 10}%</span>`
                      : ''
                }${x.weight != null ? ` <b>×${x.weight}</b>` : ''}${x.depth != null ? ` <b>depth ${x.depth}</b>` : ''}${x.vals ? ` <span class="eng-mut">P${x.vals.p} N${x.vals.n} B${x.vals.b} R${x.vals.r} Q${x.vals.q}</span>` : ''}</div>`,
            )
            .join('')}</div>${gs
            .map((g, i) => [g, i])
            .sort((x, y) => (x[0].n || x[1] + 1) - (y[0].n || y[1] + 1))
            .map(([g, i]) => gRow(g, g.n || i + 1))
            .join(
              '',
            )}</div></details><span class="eng-bx">${bdAsk === b.id ? `<span class="gq">Delete group?</span><button class="pl-btn gy" data-byes="${b.id}">Delete</button><button class="pl-btn gn" data-bno="1">Cancel</button>` : `<button class="x" data-bdel="${b.id}" title="Delete group">×</button>`}</span></div>`
        })
        .join('') +
      (() => {
        const u = u0,
          k = cut ? Math.max(0, LIM - B.length) : u.length

        return u
          .slice(0, k)
          .map((g, i) => gRow(g, E ? u.length - i : 0))
          .join('')
      })() +
      (tot > LIM
        ? `<button class="pl-btn gn" id="plShowAll" style="margin:8px auto 0;display:block">${svAll ? 'Show less' : `Show all (${tot})`}</button>`
        : '')

    $('plGList')
      .querySelectorAll('.eng-bw')
      .forEach((w) => {
        const h = w.querySelector('summary').offsetHeight
        if (h) w.style.setProperty('--sh', h + 'px')
      })
  }

  const rsn = (g) => {
    const m = g.msg || ''

    const t = /repetition/.test(m)
      ? 'Repetition'
      : /50-move/.test(m)
        ? '50-move rule'
        : /stalemate/.test(m)
          ? 'Stalemate'
          : /insufficient/.test(m)
            ? 'Insufficient material'
            : /resign/i.test(m)
              ? 'Resigned'
              : /time/i.test(m)
                ? 'Time'
                : ''

    return t ? `<span class="grs">${t}</span>` : ''
  }

  const gRow = (g, n) => {
    if (g.kind === 'pgn') {
      const d = new Date(g.date),
        rs = g.res === '1/2-1/2' ? '½' : g.res === '*' ? '–' : g.res

      return `<div class="pl-gi" data-gid="${g.id}">${n ? `<span class="gnum">${n}</span>` : ''}<span class="gr gr-p">${rs}</span><span class="gm">${vsH(g.white, g.black)} · ${Math.ceil(g.moves.length / 2)} move${Math.ceil(g.moves.length / 2) === 1 ? '' : 's'}</span>${g.think != null ? `<span class="gt">${g.think}s</span>` : ''}<span class="gd">${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}</span>${delAsk === g.id ? `<span class="gq">Delete?</span><button class="pl-btn gy" data-yes="${g.id}">Delete</button><button class="pl-btn gn" data-no="1">Cancel</button>` : `<button class="gx" data-del="${g.id}" title="Delete">×</button>`}</div>`
    }

    const win = g.res === (g.user === 'w' ? '1-0' : '0-1'),
      r = g.res === '1/2-1/2' ? 'd' : g.res === '*' ? 'u' : win ? 'w' : 'l'

    const d = new Date(g.date)
    return `<div class="pl-gi" data-gid="${g.id}">${n ? `<span class="gnum">${n}</span>` : ''}<span class="gr r-${r}">${{ w: 'W', l: 'L', d: 'D', u: '–' }[r]}</span><span class="gm">${g.user === 'w' ? `<span class="pw">You</span> vs <span class="pb">${eAv(g.elo)}Stockfish (${sfN(g.elo)})</span>` : `<span class="pw">${eAv(g.elo)}Stockfish (${sfN(g.elo)})</span> vs <span class="pb">You</span>`} · ${Math.ceil(g.moves.length / 2)} move${Math.ceil(g.moves.length / 2) === 1 ? '' : 's'}</span>${E ? `${rsn(g)}${g.think != null ? `<span class="gt">${g.think}s</span>` : ''}` : ''}<span class="gd">${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}</span>${delAsk === g.id ? `<span class="gq">Delete?</span><button class="pl-btn gy" data-yes="${g.id}">Delete</button><button class="pl-btn gn" data-no="1">Cancel</button>` : `<button class="gx" data-del="${g.id}" title="Delete">×</button>`}</div>`
  }

  // Collapse = the point of no return: my last move before the evaluation went under -1 (my view) and never came back to -1 or above. Accuracy = mine for the whole game.
  const maxStat = (g) => {
    const ev = g.anal && g.anal.ev
    if (!ev) return null

    const h = g.moves.map((m, i) => ({ color: i % 2 ? 'b' : 'w' })),
      n = h.length

    const my = (e) => (!e ? 0 : (g.user === 'w' ? 1 : -1) * e.cp)
    let k = n
    while (k >= 0 && my(ev[k]) < -100) k--
    let ply = 0
    if (k < n)
      for (let i = k + 1; i >= 1; i--)
        if (h[i - 1].color === g.user) {
          ply = i
          break
        }
    return { ply, acc: gameAcc(ev, h)[g.user] }
  }

  function renderMax() {
    const box = $('plMax')
    if (!box) return
    const a = loadGames().filter((g) => !g.kind && g.elo >= MAXE)
    box.style.display = a.length ? '' : 'none'
    if (!a.length) return
    $('plMCnt').innerHTML = `<span class="rc"><b>${a.length}</b>games</span>`
    {
      const c = {}

      a.forEach((g) => {
        if (g.mistake) c[g.mistake] = (c[g.mistake] || 0) + 1
      })

      $('plMDl').innerHTML = Object.entries(c)
        .sort((x, y) => y[1] - x[1])
        .map(([m, n]) => `<option value="${esc(m)}" label="${n}×"></option>`)
        .join('')
    }
    let day = ''

    $('plMList').innerHTML = a
      .map((g, i) => {
        const k = maxStat(g),
          win = g.res === (g.user === 'w' ? '1-0' : '0-1'),
          r = g.res === '1/2-1/2' ? 'd' : g.res === '*' ? 'u' : win ? 'w' : 'l',
          d = new Date(g.date),
          nm = Math.ceil(g.moves.length / 2),
          dy = `${d.getDate()} ${d.toLocaleString('en', { month: 'short' })}`,
          hd = dy !== day ? `<div class="mx-day">${dy}</div>` : ''

        day = dy

        const c = !k
          ? `<span class="grs mx-na">${st.analyzing && st.gid === g.id ? 'Analyzing' : 'Not analyzed'}</span>`
          : `<span class="grs mx-c">${k.ply ? `Collapse <b class="gv">${Math.ceil(k.ply / 2)}</b>` : 'No collapse'}</span>`

        const ac =
          k && k.acc != null
            ? `Accuracy <b class="gv">${k.acc.toFixed(1)}</b>`
            : ''

        return `${hd}<div class="pl-gi mx" data-ply="${k ? k.ply : 0}" data-gid="${g.id}"><span class="gr r-${r}" title="${{ w: 'Win', l: 'Loss', d: 'Draw', u: 'Unfinished' }[r]}">${a.length - i}</span><span class="gc gc-${g.user}" title="${g.user === 'w' ? 'White' : 'Black'}"></span>${c}<input class="pl-in gmk" data-mk="${g.id}" list="plMDl" value="${esc(g.mistake || '')}" placeholder="Mistake" spellcheck="false"><span class="gd">${nm} move${nm === 1 ? '' : 's'}</span><span class="grs mx-a">${ac}</span>${delAsk === g.id ? `<span class="gq">Delete?</span><button class="pl-btn gy" data-yes="${g.id}">Delete</button><button class="pl-btn gn" data-no="1">Cancel</button>` : `<button class="gx" data-del="${g.id}" title="Delete">×</button>`}</div>`
      })
      .join('')
  }

  function openSaved(id) {
    st.watch = null
    const r = loadGames().find((g) => g.id === id)
    if (!r) return
    const g = new Chess(r.startFen || STD)
    try {
      r.moves.forEach((m) => g.move(m))
    } catch (e) {
      return
    }
    closePromo()
    resetVars()
    st.gen++
    st.analGen = (st.analGen || 0) + 1
    st.mode = 'pgn'
    st.startFen = STD
    st.arrows = []
    st.marks = {}
    st.game = g
    st.user = r.user
    st.flip = r.user === 'b'
    st.gameElo = r.elo
    st.running = false
    st.thinking = false
    st.sel = null
    st.analyzing = false
    st.times = (r.times || []).slice()
    st.phase = 'game'
    st.gid = r.id
    st.why = r.why || []
    st.wo = r.wo || null
    if (r.kind === 'pgn') {
      st.startFen = r.startFen || STD
      st.user = 'w'
      st.flip = false
      st.title = `${r.white} vs ${r.black}`
      st.vs = { w: r.white, b: r.black }
      st.hd = { White: r.white, Black: r.black, Result: r.res }
      st.over = r.res !== '*' ? r.res : 'Imported game'
    } else {
      st.title = `You vs Stockfish (${sfN(r.elo)})`

      st.vs =
        r.user === 'w'
          ? { w: 'You', b: `Stockfish (${sfN(r.elo)})` }
          : { w: `Stockfish (${sfN(r.elo)})`, b: 'You' }

      st.hd = {
        White: r.user === 'w' ? 'You' : `Stockfish (${sfN(r.elo)})`,
        Black: r.user === 'b' ? 'You' : `Stockfish (${sfN(r.elo)})`,
        Result: r.res,
      }

      st.over = r.msg || r.res
    }
    st.view = hist().length
    const a = unpackAnal(r.anal, hist())
    if (a) {
      st.anal = a
      render()
    } else {
      st.anal = null
      render()
    }
  }

  function finish(msg) {
    st.pre = null
    setTimeout(() => sfx('game-end', () => chime('end')), 250)
    st.over = msg
    st.running = false
    st.thinking = false
    st.gen++
    try {
      playEng && playEng.send('stop')
    } catch (e) {}
    if (st.mode === 'play' && hist().length) {
      storeGame()
      if (!E && st.gameElo >= MAXE) setTimeout(analyze, 0)
    }
    if (E && st.mode === 'play') matchNext()
    render()
  }

  function checkEnd() {
    const g = st.game
    if (!g.isGameOver()) return false
    const youWin = g.turn() !== st.user
    if (g.isCheckmate())
      finish(youWin ? 'Checkmate, you win' : 'Checkmate, engine wins')
    else if (g.isStalemate()) finish('Draw by stalemate')
    else if (g.isThreefoldRepetition()) finish('Draw by repetition')
    else if (g.isInsufficientMaterial()) finish('Draw, insufficient material')
    else finish('Draw by 50-move rule')
    return true
  }

  let AC = null
  const SFX = {}

  function sfx(name, fb) {
    if (!SET.sound) return
    let a = SFX[name]
    if (a === false) {
      fb && fb()
      return
    }
    if (!a) {
      a = SFX[name] = new Audio(BASE + 'sounds/' + name + '.mp3')

      a.addEventListener(
        'error',
        () => {
          SFX[name] = false
        },
        { once: true },
      )
    }
    try {
      a.currentTime = 0
    } catch (e) {}

    a.play().catch(() => {
      if (SFX[name] === false) fb && fb()
    })
  }

  function snd(cap) {
    sfx(cap ? 'capture' : 'move', () =>
      cap ? sfx('move', () => synth(cap)) : synth(cap),
    )
  }

  function mvSnd(mv) {
    if (/[+#]/.test(mv.san)) sfx('check', () => snd(!!mv.captured))
    else if (mv.promotion) sfx('promote', () => snd(!!mv.captured))
    else if (/[kq]/.test(mv.flags)) sfx('castle', () => snd(false))
    else snd(!!mv.captured)
  }

  function chime(kind) {
    if (!SET.sound) return
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)()
      const t = AC.currentTime + 0.02

      const n = (f, at, d, v) => {
        const o = AC.createOscillator(),
          g = AC.createGain()

        o.type = 'sine'
        o.frequency.value = f
        g.gain.setValueAtTime(0.0001, t + at)
        g.gain.exponentialRampToValueAtTime(v, t + at + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, t + at + d)
        o.connect(g).connect(AC.destination)
        o.start(t + at)
        o.stop(t + at + d + 0.05)
      }

      if (kind === 'start') {
        n(523.25, 0, 0.35, 0.18)
        n(783.99, 0.12, 0.5, 0.16)
      } else {
        n(783.99, 0, 0.4, 0.16)
        n(659.25, 0.13, 0.4, 0.15)
        n(523.25, 0.26, 0.75, 0.17)
      }
    } catch (e) {}
  }

  function synth(cap) {
    if (!SET.sound) return
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)()
      const t = AC.currentTime

      const tone = (f, d, at, v) => {
        const o = AC.createOscillator(),
          g = AC.createGain()

        o.type = 'triangle'
        o.frequency.value = f
        g.gain.setValueAtTime(v, t + at)
        g.gain.exponentialRampToValueAtTime(0.001, t + at + d)
        o.connect(g).connect(AC.destination)
        o.start(t + at)
        o.stop(t + at + d)
      }

      if (cap) {
        tone(220, 0.09, 0, 0.35)
        tone(160, 0.12, 0.05, 0.3)
      } else tone(420, 0.07, 0, 0.25)
    } catch (e) {}
  }

  function applied(mv) {
    st.arrows = []
    st.marks = {}
    if (st.mode !== 'play') {
      if (!st.noAnim) st.anim = mv
      st.noAnim = false
      mvSnd(mv)
      st.view = hist().length
      st.sel = null
      if (st.mode === 'fen') {
        const ply = hist().length

        liveClassify(
          ply,
          mv.before || fenAt(ply - 1).fen(),
          mv.after || st.game.fen(),
          mv,
        )
      }
      render()
      return
    }
    if (!st.noAnim) st.anim = mv
    st.noAnim = false
    mvSnd(mv)
    const nowT = performance.now()
    st.times[hist().length - 1] = nowT - st.turnStart
    st.turnStart = nowT
    const c = mv.color
    st.clock[c] += TCS[st.tc][1] * 1000
    if (!st.running && hist().length >= 1) st.running = true
    st.view = hist().length
    st.sel = null
    if (!checkEnd()) {
      if (c !== st.user && st.pre) {
        const p = st.pre
        st.pre = null
        let m = null
        try {
          m = st.game.move(p)
        } catch (e) {}
        if (m) {
          render()
          applied(m)
          return
        }
      }
      render()
      maybeEngine()
    }
  }

  function tryMove(from, to, promotion, quiet) {
    if (E && st.mode === 'play' && st.phase === 'game' && !st.over) return false
    if (preOn()) {
      const P = preG(),
        l = P
          ? P.moves({ square: from, verbose: true }).filter((m) => m.to === to)
          : []

      if (!l.length) return false

      st.pre = {
        from,
        to,
        promotion: l.some((m) => m.promotion) ? 'q' : undefined,
      }

      st.sel = null
      render()
      return true
    }
    const G = act()
    if (!G) return false

    const legal = G.moves({ square: from, verbose: true }).filter(
      (m) => m.to === to,
    )

    if (!legal.length) {
      if (!quiet) sfx('illegal')
      return false
    }
    if (legal.some((m) => m.promotion) && !promotion) {
      showPromo(from, to)
      return true
    }
    if (canEx() && !(st.mode === 'fen' && st.cv < 0 && live())) {
      exMove(G, from, to, promotion)
      return true
    }
    const mv = st.game.move({ from, to, promotion: promotion || undefined })
    applied(mv)
    return true
  }

  function exMove(G, from, to, promotion) {
    const mv = G.move({ from, to, promotion: promotion || undefined }),
      san = mv.san,
      h = hist()

    if (st.cv < 0) {
      const i = st.view
      if (i < h.length && h[i].san === san) st.view = i + 1
      else {
        let x = st.vars.findIndex((v) => v.base === i && v.moves[0] === san)
        if (x < 0) {
          st.vars.push({ base: i, moves: [san] })
          x = st.vars.length - 1
        }
        st.cv = x
        st.ck = 1
      }
    } else {
      const v = st.vars[st.cv]
      if (st.ck < v.moves.length && v.moves[st.ck] === san) st.ck++
      else if (st.ck === v.moves.length) {
        v.moves.push(san)
        st.ck++
      } else {
        const pre = v.moves.slice(0, st.ck).concat(san)

        let x = st.vars.findIndex(
          (w) =>
            w.base === v.base &&
            w.moves.length >= pre.length &&
            pre.every((m, k) => w.moves[k] === m),
        )

        if (x < 0) {
          st.vars.push({ base: v.base, moves: pre })
          x = st.vars.length - 1
        }
        st.cv = x
        st.ck = pre.length
      }
    }
    st.arrows = []
    st.marks = {}
    st.sel = null
    st.noAnim ? (st.noAnim = false) : (st.anim = { from: mv.from, to: mv.to })
    mvSnd(mv)
    render()
  }

  function step(d) {
    if (st.cv < 0) {
      go(st.view + d)
      return
    }
    const v = st.vars[st.cv]
    st.arrows = []
    st.marks = {}
    closePromo()
    st.sel = null
    if (d > 0) {
      if (st.ck < v.moves.length) {
        st.ck++
        const l = curState().last
        st.anim = { from: l.from, to: l.to }
      }
    } else {
      const l = curState().last
      st.anim = { from: l.to, to: l.from }
      if (st.ck > 1) st.ck--
      else {
        st.cv = -1
        st.ck = 0
        st.view = v.base
      }
    }
    render()
  }

  function closePromo() {
    $('plPromo').classList.remove('on')
    st.promo = null
  }

  function showPromo(from, to) {
    const el = $('plPromo')
    const c = (act() || st.game).turn()

    const f = FILES.indexOf(to[0]),
      r = 8 - +to[1],
      col = st.flip ? 7 - f : f,
      row = st.flip ? 7 - r : r,
      dir = row === 0 ? 1 : -1,
      wb = $('plWrap').getBoundingClientRect(),
      bb = B.getBoundingClientRect(),
      sq = bb.width / 8

    el.innerHTML = ['q', 'n', 'r', 'b']
      .map(
        (p, k) =>
          `<button data-p="${p}" style="left:${bb.left - wb.left + col * sq}px;top:${bb.top - wb.top + (row + dir * k) * sq}px;width:${sq}px;height:${sq}px"><img src="${PIECES[c === 'w' ? p.toUpperCase() : p]}" alt=""></button>`,
      )
      .join('')

    el.classList.add('on')
    st.promo = { from, to }

    el.onclick = (e) => {
      const b = e.target.closest('button')
      closePromo()
      if (!b) {
        st.sel = null
        render()
        return
      }
      tryMove(from, to, b.dataset.p)
    }
  }

  // One search at a time on the play engine: a new search starts only after the previous bestmove (e.g. from "stop") has arrived, so a stale bestmove can't be taken for the new one.
  function playSearch(eng, cmds, still) {
    const run = async () => {
        if (!still()) return null
        cmds.forEach((c) => eng.send(c))
        return eng.wait((x) => x.startsWith('bestmove'))
      },
      p = (eng.q || Promise.resolve()).then(run, run)

    eng.q = p.catch(() => {})
    return p
  }

  let rw = null,
    rwBusy = false,
    rwId = 0

  const getRW = () => {
    if (rw && rwBusy) {
      rw.terminate()
      rw = null
    }
    if (!rw) rw = newRulesWorker()
    return rw
  }

  const sd = () => RuleEngine.rules.find((r) => r.id === 'search').depth

  const ruleCfg = () =>
    RuleEngine.rules
      .filter((r) => !r.fixed || r.depth != null)
      .map((r) => ({
        id: r.id,
        on: r.on,
        weight: r.weight,
        vals: r.vals,
        depth: r.depth,
        phase: r.phase,
      }))

  function ruleMove() {
    st.thinking = true
    renderStatus()

    const gen = ++st.gen,
      w = getRW(),
      id = ++rwId,
      t0 = performance.now()

    rwBusy = true

    w.onmessage = (e) => {
      if (e.data.id !== id) return
      rwBusy = false
      if (gen !== st.gen || st.over) return
      st.thk = (st.thk || 0) + performance.now() - t0
      const r = e.data.r
      st.thinking = false
      if (!r) {
        render()
        return
      }

      st.rx = {
        san: r.san,
        score: r.score,
        mate: r.mate,
        parts: r.parts,
        nodes: r.nodes,
        excluded: r.excluded,
      }

      st.why[hist().length] = packWhy(r)
      if (!st.wo && r.parts && r.parts.length) st.wo = r.parts.map((p) => p.id)
      addRt(st.rt, r.times)
      applied(st.game.move(r.move))
    }

    w.postMessage({
      id,
      startFen: st.startFen,
      sans: hist().map((m) => m.san),
      depth: sd(),
      ph: RuleEngine.ph,
      cfg: ruleCfg(),
    })
  }

  async function maybeEngine() {
    if (st.mode !== 'play' || st.over) return
    if (st.game.turn() === st.user) {
      if (E) ruleMove()
      return
    }
    st.thinking = true
    renderStatus()
    const gen = ++st.gen
    const eng = getPlay()
    await eng.ready
    if (gen !== st.gen) return

    const opts =
      st.elo >= MAXE
        ? [
            'setoption name UCI_LimitStrength value false',
            'setoption name Skill Level value 20',
          ]
        : st.elo >= 1320
          ? [
              'setoption name Skill Level value 20',
              'setoption name UCI_LimitStrength value true',
              'setoption name UCI_Elo value ' + st.elo,
            ]
          : [
              'setoption name UCI_LimitStrength value false',
              'setoption name Skill Level value ' +
                Math.round((st.elo - 1000) / 100),
            ]

    const [, inc] = TCS[st.tc]

    const go =
      st.elo < 1320
        ? 'go depth ' + (1 + Math.round((st.elo - 1000) / 100))
        : E
          ? 'go nodes 100000'
          : 'go movetime ' +
            (st.tc === 'none'
              ? st.elo >= MAXE
                ? 5000
                : 1000
              : Math.round(
                  Math.min(
                    2500,
                    Math.max(300, st.clock[st.game.turn()] / 40 + inc * 400),
                  ),
                ))

    const fen = st.game.fen(),
      minThinkMs = E ? 0 : 1000 + Math.random() * 2000,
      thinkStart = performance.now()

    const l = await playSearch(
      eng,
      [...opts, 'position fen ' + fen, go],
      () => gen === st.gen,
    )

    if (!l || gen !== st.gen) return
    st.thinking = false
    const u = l.split(' ')[1]
    if (!u || u === '(none)') {
      render()
      return
    }
    {
      const wt = minThinkMs - (performance.now() - thinkStart)
      if (wt > 0) {
        st.thinking = true
        await new Promise((r) => setTimeout(r, wt))
        if (gen !== st.gen) return
        st.thinking = false
      }
    }

    const mv = st.game.move({
      from: u.slice(0, 2),
      to: u.slice(2, 4),
      promotion: u[4],
    })

    applied(mv)
  }

  let tickT = performance.now()

  setInterval(() => {
    const now = performance.now(),
      dt = now - tickT

    tickT = now
    if (!st.running || st.over || st.tc === 'none') return

    const c = st.game.turn(),
      pc = st.clock[c]

    st.clock[c] -= dt
    if (c === st.user && pc >= 10000 && st.clock[c] < 10000) sfx('time')
    if (st.clock[c] <= 0) {
      st.clock[c] = 0
      finish(c === st.user ? 'Time out, engine wins' : 'Time out, you win')
      return
    }
    renderClocks()
  }, 100)

  function newGame() {
    const g = new Chess()
    st.startFen = STD
    st.mode = 'play'
    st.pre = null
    closePromo()
    st.gen++
    try {
      playEng && playEng.send('stop')
      playEng && playEng.send('ucinewgame')
    } catch (e) {}
    resetVars()
    st.gid = null
    st.hd = null
    st.vs = null
    st.arrows = []
    st.marks = {}
    st.gameElo = st.elo
    st.game = g

    st.user =
      st.colorPick === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : st.colorPick

    if (E && st.match && st.match.first !== 'r')
      st.user =
        st.match.played % 2
          ? st.match.first === 'w'
            ? 'b'
            : 'w'
          : st.match.first
    st.rx = null
    st.flip = st.user === 'b'
    const [base] = TCS[st.tc]
    st.clock = { w: base * 1000, b: base * 1000 }
    st.running = false
    st.over = null
    st.thinking = false
    st.sel = null
    st.view = g.history().length
    st.anal = null
    st.analyzing = false
    st.analGen = (st.analGen || 0) + 1
    st.times = []
    st.thk = 0
    st.turnStart = performance.now()
    st.phase = 'game'
    sfx('game-start', () => chime('start'))
    render()
    maybeEngine()
  }

  function importGame() {
    const raw = $('plImp').value,
      err = $('plImpErr')

    const hd = {}

    raw.replace(/\[(\w+)\s+"([^"]*)"\]/g, (_, k, v) => {
      hd[k] = v
    })

    let sv = raw.replace(/^\s*\[\w+\s+"[^"]*"\]\s*$/gm, ' ').trim()
    let g, mode
    if (!sv) sv = hd.FEN || STD
    try {
      if (/^[1-8pnbrqkPNBRQK]+(\/[1-8pnbrqkPNBRQK]+){7}\s/.test(sv + ' ')) {
        try {
          g = new Chess(sv)
        } catch (e) {
          throw new Error('Invalid FEN', { cause: e })
        }
        st.startFen = g.fen()
        mode = 'fen'
      } else {
        try {
          g = new Chess(hd.FEN || STD)
        } catch (e) {
          throw new Error('Invalid FEN header', { cause: e })
        }
        st.startFen = g.fen()
        mode = 'pgn'
        let s2 = sv
        while (/\([^()]*\)/.test(s2)) s2 = s2.replace(/\([^()]*\)/g, ' ')
        const clk = []
        for (const t of s2
          .replace(/\$\d+/g, ' ')
          .match(/\{[^}]*\}|[^\s{}]+/g) || []) {
          if (t[0] === '{') {
            const c = /%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(t)
            if (c && g.history().length)
              clk[g.history().length - 1] =
                (+c[1] * 3600 + +c[2] * 60 + +c[3]) * 1000
            continue
          }
          const mt = t.replace(/^\d+\.(\.\.)?/, '')
          if (!mt || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(mt)) continue
          try {
            g.move(mt)
          } catch (e) {
            throw new Error('Illegal move: ' + mt, { cause: e })
          }
        }
        var pgnTimes = []

        const tcm = /^(\d+)(?:\+(\d+))?/.exec(hd.TimeControl || ''),
          base = tcm ? +tcm[1] * 1000 : null,
          inc = tcm && tcm[2] ? +tcm[2] * 1000 : 0,
          prev = {}

        g.history({ verbose: true }).forEach((m, i) => {
          const c = clk[i]
          if (c === undefined) return
          const pv = prev[m.color] !== undefined ? prev[m.color] : base
          if (pv !== null && pv !== undefined)
            pgnTimes[i] = Math.max(0, pv - c + inc)
          prev[m.color] = c
        })

        if (!g.history().length) throw new Error('No moves found')
      }
    } catch (e) {
      err.textContent = e.message
      return
    }
    err.textContent = ''
    $('plImp').value = ''
    closePromo()
    st.gen++
    st.analGen = (st.analGen || 0) + 1
    try {
      playEng && playEng.send('stop')
    } catch (e) {}
    resetVars()
    st.mode = mode
    st.arrows = []
    st.marks = {}
    st.game = g
    st.user = 'w'
    st.flip = false
    st.running = false
    st.thinking = false
    st.sel = null
    st.anal = null
    st.analyzing = false
    st.times = mode === 'pgn' && typeof pgnTimes !== 'undefined' ? pgnTimes : []
    st.phase = 'game'

    st.title =
      hd.White && hd.Black ? `${hd.White} vs ${hd.Black}` : 'Imported game'

    st.vs = hd.White && hd.Black ? { w: hd.White, b: hd.Black } : null
    st.gid = null

    st.hd = {}

    const headers = ['White', 'Black', 'Result', 'Date', 'Event']

    headers.forEach((k) => {
      if (hd[k]) st.hd[k] = hd[k]
    })

    if (mode === 'pgn') {
      st.over = hd.Result && hd.Result !== '*' ? hd.Result : 'Imported game'
      st.view = 0
      const ex = storeImport()
      const a = ex && unpackAnal(ex.anal, hist())
      if (a) {
        st.anal = a
        render()
      } else {
        render()
      }
    } else {
      st.over = null
      st.view = hist().length
      render()
    }
  }

  function evalPos(eng, fen, depth, mpv, tm) {
    const run = () => evalPos0(eng, fen, depth, mpv, tm),
      p = (eng.q || Promise.resolve()).then(run, run)

    eng.q = p.catch(() => {})
    return p
  }

  async function evalPos0(eng, fen, depth, mpv, tm) {
    const pos = new Chess(fen)

    const stm = pos.turn(),
      sgn = stm === 'w' ? 1 : -1

    if (pos.isCheckmate())
      return { e: { mate: 0, cp: stm === 'w' ? -100000 : 100000 }, lines: [] }
    if (pos.isDraw()) return { e: { cp: 0 }, lines: [] }
    mpv = Math.min(mpv || 1, pos.moves().length)
    eng.send('setoption name UCI_LimitStrength value false')
    eng.send('setoption name MultiPV value ' + mpv)
    eng.send('position fen ' + fen)
    eng.send('go depth ' + depth + (tm ? ' movetime ' + tm : ''))
    const L = []

    const off = eng.on((l) => {
      if (
        l.startsWith('info') &&
        l.includes(' score ') &&
        !l.includes('bound')
      ) {
        const k = +(l.match(/ multipv (\d+)/) || [0, 1])[1]
        L[k - 1] = l
      }
    })

    const bl = await eng.wait((l) => l.startsWith('bestmove'))
    off()

    const pe = (l) => {
      const m = l && l.match(/score (cp|mate) (-?\d+)/)
      if (!m) return { cp: 0 }
      const v = +m[2]
      return m[1] === 'mate'
        ? { mate: v * sgn, cp: (v > 0 ? 1 : -1) * sgn * 100000 }
        : { cp: v * sgn }
    }

    const lines = L.filter(Boolean).map((l) => ({
      e: pe(l),
      pv: (l.match(/ pv (.*)$/) || [0, ''])[1].split(' ').filter(Boolean),
    }))

    const u = bl.split(' ')[1]
    return {
      e: lines[0] ? lines[0].e : { cp: 0 },
      u: u && u !== '(none)' ? u : null,
      lines,
    }
  }

  // Best net material the side to move can win by capturing on `sq` (recaptures included, least valuable attacker first); >=0 since it may decline.
  function seeGain(g, sq, VAL) {
    const KV = { ...VAL, k: 100 },
      caps = g.moves({ verbose: true }).filter((m) => m.to === sq && m.captured)

    if (!caps.length) return 0
    caps.sort((a, b) => KV[a.piece] - KV[b.piece])
    const m = caps[0]
    g.move({ from: m.from, to: m.to, promotion: m.promotion })
    const gain = VAL[m.captured] - seeGain(g, sq, VAL)
    g.undo()
    return Math.max(0, gain)
  }

  function hasSoundMaterialSacrifice(fenB, fenA, pv, played) {
    const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
    try {
      const mv = new Chess(fenB).move({
        from: played.slice(0, 2),
        to: played.slice(2, 4),
        promotion: played[4],
      })

      if (!mv || mv.piece === 'p' || mv.piece === 'k' || mv.promotion)
        return false
      if (VAL[mv.piece] - (mv.captured ? VAL[mv.captured] : 0) < 2) return false

      const caps = new Chess(fenA)
        .moves({ verbose: true })
        .filter((m) => m.to === mv.to && m.captured)

      if (!caps.length) return false
      if (
        seeGain(new Chess(fenA), mv.to, VAL) -
          (mv.captured ? VAL[mv.captured] : 0) <
        2
      )
        return false
      const first = (pv || [])[0]
      return !caps.some((m) => m.from + m.to + (m.promotion || '') === first)
    } catch (e) {
      return false
    }
  }

  function classifyMove(o) {
    const cl = (v) => Math.max(-1e5, Math.min(1e5, v)),
      wpm = (ev, c) => {
        const w = winp(cl(ev.cp))
        return c === 'w' ? w : 100 - w
      }

    const before = wpm(o.eB, o.mover),
      after = wpm(o.eA, o.mover),
      drop = before - after,
      isBest = o.best === o.played

    if (isBest || drop < 2) {
      const sacrifice = hasSoundMaterialSacrifice(
        o.fenB,
        o.fenA,
        o.pvA,
        o.played,
      )

      const easy = !!(
        o.l2 &&
        o.l2.mate === undefined &&
        wpm(o.l2, o.mover) >= winp(500)
      )

      const brilliant = !easy && after >= winp(100) && sacrifice
      if (brilliant) return 'bril'
      if (isBest && o.l2 && before - wpm(o.l2, o.mover) >= 20) return 'great'
    }
    if (isBest) return 'best'
    return drop >= 20 ? 'blun' : drop >= 10 ? 'inacc' : 'good'
  }

  let fq = Promise.resolve()

  function liveClassify(ply, fenB, fenA, mv) {
    const BK = OPENINGS
    if (fenA.split(' ').slice(0, 4).join(' ') in BK) {
      st.fcls[ply] = 'book'
      return
    }
    const tok = st.fTok

    fq = fq
      .then(async () => {
        if (tok !== st.fTok) return
        const eng = getAnal()
        await eng.ready

        const b = await evalPos(eng, fenB, 18, 2),
          a = await evalPos(eng, fenA, 18, 1)

        if (tok !== st.fTok) return

        st.fcls[ply] = classifyMove({
          eB: b.e,
          eA: a.e,
          best: b.u,
          l2: b.lines[1] ? b.lines[1].e : null,
          pvA: a.lines[0] ? a.lines[0].pv : [],
          played: mv.from + mv.to + (mv.promotion || ''),
          mover: mv.color,
          fenB,
          fenA,
        })

        render()
      })
      .catch(() => {})
  }

  const EXC = {}

  let exForm = false,
    exOpen = null

  const gKey = () => {
    try {
      return localStorage.getItem('cc_gemini_key') || ''
    } catch (e) {
      return ''
    }
  }

  function exCtx() {
    const a = st.anal,
      i = st.view

    if (!a || !a.done || st.cv >= 0 || i < 1) return null

    const h = hist(),
      m = h[i - 1],
      fb = fenAt(i - 1).fen()

    return { a, i, m, fb, key: fb + '|' + m.san }
  }

  const evTxt = (e) =>
    !e
      ? 'unknown'
      : e.mate !== undefined
        ? e.mate === 0
          ? 'checkmate'
          : (e.mate > 0 ? 'White' : 'Black') + ' mates in ' + Math.abs(e.mate)
        : (e.cp >= 0 ? '+' : '') +
          (e.cp / 100).toFixed(2) +
          " (from White's view)"

  function renderExplain() {
    const w = $('plExW'),
      body = $('plExBody'),
      c = exCtx()

    if (!w || !body) return
    if (!c) {
      w.innerHTML = ''
      body.innerHTML = ''
      return
    }
    const r = EXC[c.key]
    if (exForm && !gKey()) {
      w.innerHTML = ''
      body.innerHTML = `<div class="ex-k"><input class="pl-in" id="exKey" type="password" placeholder="Gemini API key" spellcheck="false"><button class="pl-btn" id="exSave">Save</button></div><a class="ex-l" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Get a free key from Google AI Studio</a>`
      return
    }
    if (!r) {
      w.innerHTML = `<button class="pl-btn ex-b" id="exGo">Explain</button>`
      body.innerHTML = ''
      return
    }
    const open = exOpen === c.key
    if (r.loading) {
      w.innerHTML = `<button class="pl-btn ex-b" disabled>Thinking…</button>`
      body.innerHTML = ''
      return
    }
    if (r.err) {
      w.innerHTML = `<button class="pl-btn ex-b" id="exGo">Try again</button>${/key/i.test(r.err) ? `<button class="pl-btn ex-b" id="exForget">Change key</button>` : ''}`
      body.innerHTML = open ? `<div class="ex-t error">${esc(r.err)}</div>` : ''
      return
    }
    w.innerHTML = `<button class="pl-btn ex-b" id="exGo">${open ? 'Explain again' : 'Explain'}</button>`

    body.innerHTML = !open
      ? ''
      : `<div class="ex-t">${esc(r.text)
          .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
          .replace(/\n+/g, '<br>')}</div>`
  }

  async function gemini(prompt) {
    const call = async (model) => {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': gKey(),
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 200 },
          }),
        },
      )

      return r
    }

    let r = await call('gemini-3.5-flash-lite')
    if (r.status === 400 || r.status === 401 || r.status === 403)
      throw new Error('Invalid API key')
    if (r.status === 429)
      throw new Error('Free limit reached, try again in a minute')
    if (!r.ok) throw new Error('Gemini error ' + r.status)

    const j = await r.json(),
      t = (((j.candidates || [])[0] || {}).content || {}).parts

    const txt = (t || [])
      .map((x) => x.text || '')
      .join('')
      .trim()

    if (!txt) throw new Error('Empty answer, try again')
    return txt
  }

  // Explain facts: the code finds the reasons (material, loose pieces, forks, pins, mate, activity), the model only phrases them.
  const XV = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 },
    XA = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 },
    XN = {
      p: 'pawn',
      n: 'knight',
      b: 'bishop',
      r: 'rook',
      q: 'queen',
      k: 'king',
    },
    XC = (c) => (c === 'w' ? 'White' : 'Black'),
    XO = (c) => (c === 'w' ? 'b' : 'w')

  const xPcs = (g, c) =>
    g
      .board()
      .flat()
      .filter((q) => q && q.color === c)

  const xMat = (g, c) =>
    xPcs(g, c).reduce((s, q) => s + XV[q.type], 0) -
    xPcs(g, XO(c)).reduce((s, q) => s + XV[q.type], 0)

  const xNm = (q) => `${XN[q.type]} on ${q.square}`

  const xLoose = (g, c) =>
    xPcs(g, c).filter((q) => {
      if (q.type === 'k') return false
      const at = g.attackers(q.square, XO(c))
      if (!at.length) return false
      return (
        !g.attackers(q.square, c).length ||
        Math.min(...at.map((x) => XA[g.get(x).type])) < XV[q.type]
      )
    })

  const xNew = (gA, gB, c) => {
    const b = xLoose(gB, c).map((q) => q.square)
    return xLoose(gA, c).filter((q) => !b.includes(q.square))
  }

  const xMob = (g, c) => {
    let t = g
    if (g.turn() !== c) {
      const f = g.fen().split(' ')
      f[1] = c
      f[3] = '-'
      try {
        t = new Chess(f.join(' '))
      } catch (e) {
        return 0
      }
    }
    return t.moves().length
  }

  const xShield = (g, c) => {
    const k = xPcs(g, c).find((q) => q.type === 'k')
    if (!k) return 0

    const f = k.square.charCodeAt(0) - 97,
      r = +k.square[1],
      d = c === 'w' ? 1 : -1

    let n = 0
    for (let df = -1; df <= 1; df++)
      for (let dr = 1; dr <= 2; dr++) {
        const ff = f + df,
          rr = r + d * dr

        if (ff < 0 || ff > 7 || rr < 1 || rr > 8) continue
        const q = g.get(String.fromCharCode(97 + ff) + rr)
        if (q && q.type === 'p' && q.color === c) n++
      }
    return n
  }

  const XD = {
    b: [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ],
    r: [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ],
  }

  XD.q = [...XD.b, ...XD.r]

  function xMotifs(g, mv) {
    const c = mv.color,
      o = XO(c),
      me = g.get(mv.to),
      out = []

    if (!me) return out
    if (mv.san.includes('#')) return ['it is checkmate']
    if (mv.captured) out.push(`it captures the ${XN[mv.captured]} on ${mv.to}`)

    const hits = xPcs(g, o).filter((q) =>
        g.attackers(q.square, c).includes(mv.to),
      ),
      good = hits.filter(
        (q) =>
          q.type === 'k' ||
          XV[q.type] > XV[me.type] ||
          !g.attackers(q.square, o).length,
      )

    if (good.length >= 2)
      out.push(
        `the ${XN[me.type]} forks the ${good.map((q) => XN[q.type]).join(' and the ')}`,
      )
    else if (mv.san.includes('+')) out.push('it gives check')
    else if (good.length === 1) out.push(`it attacks the ${xNm(good[0])}`)
    if (XD[me.type]) {
      const f0 = mv.to.charCodeAt(0) - 97,
        r0 = +mv.to[1]

      for (const [df, dr] of XD[me.type]) {
        let f = f0 + df,
          r = r0 + dr,
          first = null

        while (f >= 0 && f < 8 && r >= 1 && r <= 8) {
          const q = g.get(String.fromCharCode(97 + f) + r)
          if (q) {
            if (first) {
              if (
                q.color === o &&
                (q.type === 'k' || XV[q.type] > XV[first.type])
              )
                out.push(`it pins the ${XN[first.type]} to the ${XN[q.type]}`)
              else if (
                q.color === o &&
                (first.type === 'k' || XV[first.type] > XV[q.type]) &&
                XV[q.type] >= 3
              )
                out.push(
                  `it skewers the ${XN[first.type]}, winning the ${XN[q.type]} behind it`,
                )
              break
            }
            if (q.color !== o) break
            first = q
          }
          f += df
          r += dr
        }
      }
    }
    return out
  }

  function xLine(fen, pv, c) {
    const t = new Chess(fen),
      m0 = xMat(t, c),
      won = { w: [], b: [] },
      mvs = []

    for (const u of (pv || []).slice(0, 10)) {
      let mv
      try {
        mv = t.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
      } catch (e) {
        break
      }
      mvs.push({ mv, g: new Chess(t.fen()) })
      if (mv.captured) won[mv.color].push(XN[mv.captured])
      if (mv.promotion) won[mv.color].push('a new ' + XN[mv.promotion])
      if (mvs.length >= 6 && !mv.captured) break
    }
    return { d: xMat(t, c) - m0, won, mvs, mate: t.isCheckmate() }
  }

  const xSum = (L, c) => {
    const w =
      [c, XO(c)]
        .map((x) =>
          L.won[x].length ? `${XC(x)} wins ${L.won[x].join(', ')}` : '',
        )
        .filter(Boolean)
        .join('; ') || 'no captures'

    return `${w}, net ${L.d === 0 ? 'material stays even' : L.d > 0 ? `${XC(c)} gains ${L.d}` : `${XC(c)} loses ${-L.d}`}${L.mate ? ', ending in checkmate' : ''}`
  }

  async function explain() {
    const c = exCtx()
    if (!c) return
    if (!gKey()) {
      exForm = true
      renderExplain()
      return
    }

    const { a, i, m, fb, key } = c,
      cls = a.cls[i],
      best = a.bestUci && a.bestUci[i]

    const played = m.from + m.to + (m.promotion || ''),
      playedIsBest = best === played,
      fa = fenAt(i).fen()

    EXC[key] = { loading: true }
    renderExplain()
    try {
      const eng = getAnal()
      await eng.ready

      const rb = await evalPos(eng, fb, 20, 1, 1500),
        ra = await evalPos(eng, fa, 20, 1, 1500)

      const pvB = (rb.lines[0] && rb.lines[0].pv) || [],
        pvA = (ra.lines[0] && ra.lines[0].pv) || []

      const c = m.color,
        o = XO(c),
        gB = new Chess(fb),
        gA = new Chess(fa),
        F = [],
        label = MARK[cls] ? MARK[cls][1] : 'Move'

      const bm =
        best && !playedIsBest
          ? (() => {
              try {
                return new Chess(fb).move({
                  from: best.slice(0, 2),
                  to: best.slice(2, 4),
                  promotion: best[4],
                })
              } catch (e) {
                return null
              }
            })()
          : null

      F.push(
        `${XC(c)} played ${m.san}, rated "${label}".${bm ? ` The engine's best move was ${bm.san}.` : ''}`,
      )

      const mp = xMotifs(gA, m)
      if (mp.length) F.push(`What ${m.san} does: ${mp.join('; ')}.`)
      const ln = xNew(gA, gB, c)
      if (ln.length)
        F.push(
          `After ${m.san}, ${XC(c)}'s ${ln.map(xNm).join(', ')} ${ln.length > 1 ? 'are' : 'is'} undefended or attacked by a cheaper piece.`,
        )

      const LA = xLine(fb, [m.from + m.to + (m.promotion || ''), ...pvA], c),
        rp = LA.mvs[1]

      if (rp) {
        const mr = xMotifs(rp.g, rp.mv)
        if (mr.length)
          F.push(
            `${XC(o)}'s strongest reply is ${rp.mv.san}: ${mr.join('; ')}.`,
          )
      }
      F.push(`Material after ${m.san} with best play: ${xSum(LA, c)}.`)
      // The best line must start with the analysis' best move: the quick search above can pick a different first move.
      if (bm) {
        const pvBm =
          pvB[0] === best
            ? pvB
            : [
                best,
                ...((
                  (
                    await evalPos(
                      eng,
                      (() => {
                        const t = new Chess(fb)
                        t.move(bm.san)
                        return t.fen()
                      })(),
                      20,
                      1,
                      1500,
                    )
                  ).lines[0] || {}
                ).pv || []),
              ]

        const LB = xLine(fb, pvBm, c),
          b0 = LB.mvs[0]

        if (b0) {
          const mb = xMotifs(b0.g, b0.mv)
          if (mb.length) F.push(`What ${bm.san} would do: ${mb.join('; ')}.`)
          const ob = xNew(b0.g, gB, o)
          if (ob.length)
            F.push(
              `After ${bm.san}, ${XC(o)}'s ${ob.map(xNm).join(', ')} would be undefended or attacked by a cheaper piece.`,
            )
        }
        F.push(`Material after ${bm.san} with best play: ${xSum(LB, c)}.`)
      }

      const em = (e) =>
        e && e.mate !== undefined && e.mate !== 0
          ? e.mate > 0
            ? 'w'
            : 'b'
          : null

      if (em(ra.e))
        F.push(`After ${m.san}, ${XC(em(ra.e))} has a forced checkmate.`)
      if (em(rb.e) === c && em(ra.e) !== c)
        F.push(
          `Before ${m.san}, ${XC(c)} had a forced checkmate and missed it.`,
        )

      F.push(
        `Activity: ${XC(c)} has ${xMob(gA, c)} moves (was ${xMob(gB, c)}), ${XC(o)} has ${xMob(gA, o)} (was ${xMob(gB, o)}). ${XC(c)}'s king pawn shield: ${xShield(gA, c)} pawns (was ${xShield(gB, c)}).`,
      )

      F.push(`Evaluation before: ${evTxt(rb.e)}, after: ${evTxt(ra.e)}.`)

      const prompt = `Chess coach. In at most 2 short sentences of plain English, explain ${bm ? `why ${m.san} is rated "${label}" and why ${bm.san} is better` : `why ${m.san} is a strong move`}.
Rules:
- Give the reason in words: what is won or lost in material, king safety or piece activity.
- No move sequences. Besides ${m.san}${bm ? ' and ' + bm.san : ''}, mention at most one move, and only if it is the key tactic itself.
- Use only the facts below, never invent threats. No evaluation numbers, no filler, never comment on missing information.

Facts:
${F.join('\n')}`

      EXC[key] = { text: await gemini(prompt) }
    } catch (e) {
      EXC[key] = { err: e.message || 'Failed' }
    }
    renderExplain()
  }

  $('plAnal').addEventListener('mouseover', (e) => {
    const cd = e.target.closest('.cand')
    if (cd && st.hov !== cd.dataset.u) {
      st.hov = cd.dataset.u
      st.anim = null
      render()
    }
  })

  $('plAnal').addEventListener('mouseout', (e) => {
    if (!st.hov) return

    const to =
      e.relatedTarget &&
      e.relatedTarget.closest &&
      e.relatedTarget.closest('.cand')

    if (to) return
    st.hov = null
    st.anim = null
    render()
  })

  addEventListener('pointerdown', (e) => {
    if (exOpen && !e.target.closest('#plExBody,#plExW')) {
      exOpen = null
      renderExplain()
    }
  })

  $('plAnal').addEventListener('click', (e) => {
    const cd = e.target.closest('.cand')
    if (cd) {
      st.hov = null
      playCand(cd.dataset.u)
      return
    }
    const id = e.target.id
    if (id === 'exGo') {
      const c = exCtx()
      if (!c) return
      const r = EXC[c.key]
      if (r && r.text && exOpen !== c.key) {
        exOpen = c.key
        renderExplain()
        return
      }
      delete EXC[c.key]
      exOpen = c.key
      explain()
    } else if (id === 'exSave') {
      const v = $('exKey').value.trim()
      if (!v) return
      try {
        localStorage.setItem('cc_gemini_key', v)
      } catch (er) {}
      exForm = false
      const c = exCtx()
      if (c) exOpen = c.key
      explain()
    } else if (id === 'exForget') {
      try {
        localStorage.removeItem('cc_gemini_key')
      } catch (er) {}
      const c = exCtx()
      if (c) delete EXC[c.key]
      exForm = true
      renderExplain()
    }
  })

  async function analyze() {
    let fin
    const done = new Promise((r) => (fin = r))
    try {
      navigator.locks &&
        navigator.locks.request('cc-analysis', () => done).catch(() => {})
    } catch (e) {}
    try {
      return await analyze0()
    } finally {
      fin()
    }
  }

  async function analyze0() {
    const h = hist()
    if (!h.length) return
    resetVars()
    const ag = (st.analGen = (st.analGen || 0) + 1)
    const eng = getAnal()
    await eng.ready
    const a = { bestUci: [], alts: [] }

    const n = h.length,
      L = Math.max(2, SET.lines),
      t0 = performance.now()

    const g = newG()
    const fens = [g.fen()]

    h.forEach((m) => {
      g.move(m.san)
      fens.push(g.fen())
    })

    for (let i = 0; i <= n; i++) {
      if (ag !== st.analGen) return
      st.analyzing = `Analyzing ${i}/${n}`
      renderStatus()
      const r = await evalPos(eng, fens[i], 18, L)
      a[i] = r.e

      a.alts[i] = r.lines
        .map((x) => ({ u: x.pv[0], e: x.e }))
        .filter((x) => x.u)

      const u = r.u
      a.l2 = a.l2 || []
      a.pv = a.pv || []
      a.l2[i] = r.lines[1] ? r.lines[1].e : null
      a.pv[i] = r.lines[0] ? r.lines[0].pv.slice(0, 1) : []
      if (u && i < n) a.bestUci[i + 1] = u
    }
    buildCls(a, h)
    try {
      localStorage.setItem(
        'cc_tpp',
        String((performance.now() - t0) / (n + 1) / lineF(L)),
      )
    } catch (e) {}
    a.done = true
    a.at = Date.now()
    st.anal = a
    st.analyzing = false
    if (st.gid) {
      const L = loadGames(),
        r = L.find((g) => g.id === st.gid)

      if (r) {
        r.anal = packAnal(a)
        saveGames(L)
        renderSaved()
      }
    }
    render()
  }

  function go(n) {
    st.arrows = []
    st.marks = {}
    closePromo()
    if (st.cv >= 0) {
      const b = st.vars[st.cv].base
      st.cv = -1
      st.ck = 0
      st.view = b
    }

    const h = hist(),
      L = h.length,
      v = Math.max(0, Math.min(L, n))

    if (v === st.view + 1) st.anim = { from: h[v - 1].from, to: h[v - 1].to }
    else if (v === st.view - 1) st.anim = { from: h[v].to, to: h[v].from }
    st.view = v
    st.sel = null
    render()
  }

  B.addEventListener('contextmenu', (e) => e.preventDefault())

  const rcCancel = (e) => {
    if (st.promo) {
      st.rcAt = performance.now()
      e.preventDefault()
      closePromo()
      st.sel = null
      render()
      return
    }
    if (!(st.drag || st.sel)) return
    st.rcAt = performance.now()
    e.preventDefault()
    if (st.drag) {
      st.drag.cancel = true
      st.drag.ghost.remove()
      const d = st.drag
      st.drag = null
      st.sel = null
      d.cleanup && d.cleanup()
      render()
    } else {
      st.sel = null
      render()
    }
  }

  addEventListener(
    'mousedown',
    (e) => {
      if (e.button === 2) rcCancel(e)
    },
    true,
  )

  addEventListener(
    'contextmenu',
    (e) => {
      if (st.drag || st.sel || st.promo) rcCancel(e)
    },
    true,
  )

  let spDown = false

  const spOk = () =>
    root.closest('.tabpane').classList.contains('on') &&
    !/INPUT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)

  addEventListener('keydown', (e) => {
    if (e.code === 'Space' && spOk()) {
      e.preventDefault()
      spDown = true
    }
  })

  addEventListener('keyup', (e) => {
    if (e.code === 'Space') spDown = false
    if (e.key === 'Escape' && st.pre) {
      st.pre = null
      render()
    }
  })

  addEventListener('blur', () => {
    spDown = false
  })

  B.addEventListener('mousedown', (e) => {
    if (e.button === 2 && st.pre) {
      st.pre = null
      st.rcAt = performance.now()
      render()
      return
    }
    if (
      e.button !== 2 ||
      performance.now() - st.rcAt < 60 ||
      st.phase !== 'game' ||
      (st.over && !(st.anal && st.anal.done))
    )
      return
    const q = e.target.closest('.sq')
    st.arDown = q ? q.dataset.sq : null
  })

  addEventListener('mousemove', (e) => {
    if (!st.arDown) return

    const t = document.elementFromPoint(e.clientX, e.clientY),
      q = t && t.closest && t.closest('#plB .sq'),
      o = B.querySelector('.pl-arrow.pv')

    if (o) o.remove()
    if (q && q.dataset.sq !== st.arDown)
      B.insertAdjacentHTML(
        'beforeend',
        arrows([st.arDown + q.dataset.sq], true),
      )
  })

  addEventListener('mouseup', (e) => {
    if (e.button !== 2 || !st.arDown) return
    const pvEl = B.querySelector('.pl-arrow.pv')
    if (pvEl) pvEl.remove()

    const t = document.elementFromPoint(e.clientX, e.clientY),
      q = t && t.closest && t.closest('#plB .sq'),
      a = st.arDown

    st.arDown = null
    if (!q) return
    if (q.dataset.sq === a) {
      const c = e.shiftKey || spDown ? 'b' : 'r'
      if (st.marks[a] === c) delete st.marks[a]
      else st.marks[a] = c
      render()
      return
    }

    const k = a + q.dataset.sq,
      i = st.arrows.indexOf(k)

    if (i < 0) st.arrows.push(k)
    else st.arrows.splice(i, 1)
    render()
  })

  B.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    const s0 = (e.target.closest('.sq') || {}).dataset
    if (st.arrows.length || Object.keys(st.marks).length) {
      st.arrows = []
      st.marks = {}
      render()
    }
    const sq = s0 && s0.sq ? B.querySelector(`.sq[data-sq="${s0.sq}"]`) : null
    if (!sq) return
    if (!canEx() && !(live() && (userTurn() || preOn()))) return

    const s = sq.dataset.sq,
      p = act().get(s)

    if (st.sel && st.sel !== s && !mine(p)) {
      if (tryMove(st.sel, s, undefined, true)) return
    }
    if (mine(p)) {
      st.sel = s
      e.preventDefault()
      const img = sq.querySelector('.pc')
      const ghost = img.cloneNode()
      ghost.className = 'pl-ghost'
      const w = sq.getBoundingClientRect().width
      ghost.style.width = ghost.style.height = w + 'px'
      document.body.appendChild(ghost)

      const mvG = (ev) => {
        ghost.style.left = ev.clientX - w / 2 + 'px'
        ghost.style.top = ev.clientY - w / 2 + 'px'
      }

      mvG(e)
      st.drag = { from: s, ghost, moved: false }
      document.documentElement.classList.add('pl-grabbing')
      render()

      const hov = (q) => {
        B.querySelectorAll('.sq.hov').forEach((x) => {
          if (x !== q) x.classList.remove('hov')
        })

        if (q) q.classList.add('hov')
      }

      const move = (ev) => {
        st.drag.moved = true
        mvG(ev)
        const t = document.elementFromPoint(ev.clientX, ev.clientY)
        hov(t && t.closest ? t.closest('#plB .sq') : null)
      }

      const up = (ev) => {
        if (!st.drag || ev.button === 2) return
        hov(null)
        document.documentElement.classList.remove('pl-grabbing')
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', up)
        ghost.remove()
        const d = st.drag
        st.drag = null
        const t = document.elementFromPoint(ev.clientX, ev.clientY)
        const tq = t && t.closest && t.closest('#plB .sq')
        if (tq && tq.dataset.sq !== d.from && d.moved) {
          st.noAnim = true
          if (tryMove(d.from, tq.dataset.sq)) return
          st.noAnim = false
        } else if (
          tq &&
          tq.dataset.sq !== d.from &&
          tryMove(d.from, tq.dataset.sq, undefined, true)
        )
          return
        render()
      }

      st.drag.cleanup = () => {
        hov(null)
        document.documentElement.classList.remove('pl-grabbing')
        removeEventListener('pointermove', move)
        removeEventListener('pointerup', up)
      }

      addEventListener('pointermove', move)
      addEventListener('pointerup', up)
    } else {
      st.sel = null
      st.pre = null
      render()
    }
  })

  $('plMoves').addEventListener('click', (e) => {
    const vm = e.target.closest('[data-v]')
    if (vm) {
      st.cv = +vm.dataset.v
      st.ck = +vm.dataset.k
      st.arrows = []
      st.marks = {}
      st.sel = null
      closePromo()
      render()
      return
    }
    const c = e.target.closest('[data-ply]')
    if (c) go(+c.dataset.ply)
  })

  root.querySelector('.pl-nav').addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return

    const L = hist().length

    const nav = {
      first: () => go(0),
      prev: () => step(-1),
      next: () => step(1),
      last: () => go(L),
    }

    nav[b.dataset.n]()
  })

  {
    const G = $('plGraph'),
      T = $('plTip')

    const evs = (e) =>
      !e
        ? ''
        : e.mate !== undefined
          ? e.mate === 0
            ? '#'
            : (e.cp > 0 ? '+' : '-') + 'M' + Math.abs(e.mate)
          : (e.cp >= 0 ? '+' : '-') + (Math.abs(e.cp) / 100).toFixed(1)

    G.addEventListener('mousemove', (ev) => {
      const a = st.anal
      if (!a || !a.done) return

      const h = hist(),
        n = h.length

      if (!n) return

      const r = G.getBoundingClientRect(),
        i = Math.max(
          0,
          Math.min(n, Math.round(((ev.clientX - r.left) / r.width) * n)),
        ),
        x = (i / n) * 300

      const L = root.querySelector('#gHov')
      if (L) {
        L.setAttribute('x1', x)
        L.setAttribute('x2', x)
        L.style.display = ''
      }

      const c = a.cls[i],
        mv = i
          ? `${plyNo(i)}${h[i - 1].color === 'w' ? '.' : '...'} ${h[i - 1].san}`
          : 'Start'

      T.innerHTML = `${i && c ? badge(c) : ''}<b>${mv}</b><span class="tpe">${evs(a[i])}</span>`
      T.classList.add('on')
      T.style.left = '0px'

      const pr = T.parentElement.getBoundingClientRect(),
        px = r.left - pr.left + (i / n) * r.width,
        tw = Math.ceil(T.getBoundingClientRect().width)

      T.style.left =
        Math.floor(Math.max(0, Math.min(pr.width - tw - 2, px - tw / 2))) + 'px'

      T.style.top = r.top - pr.top - T.offsetHeight - 6 + 'px'
    })

    G.addEventListener('mouseleave', () => {
      T.classList.remove('on')
      const L = root.querySelector('#gHov')
      if (L) L.style.display = 'none'
    })
  }

  $('plGraph').addEventListener('click', (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    go(Math.round(((e.clientX - r.left) / r.width) * hist().length))
  })

  addEventListener('keydown', (e) => {
    if (
      !root.closest('.tabpane').classList.contains('on') ||
      (/INPUT|TEXTAREA/.test(document.activeElement.tagName) &&
        document.activeElement.type !== 'range')
    )
      return

    const k = {
      ArrowLeft: () => step(-1),
      ArrowRight: () => step(1),
      Home: () => go(0),
      End: () => go(hist().length),
    }[e.key]

    if (k) {
      e.preventDefault()
      k()
    }
  })

  const seg = (id, cb) =>
    $(id)
      .querySelectorAll('button')
      .forEach((b) =>
        b.addEventListener('click', () => {
          $(id)
            .querySelectorAll('button')
            .forEach((x) => x.classList.toggle('on', x === b))

          cb(b.dataset.v)
        }),
      )

  seg('plColor', (v) => {
    st.colorPick = v
  })

  if (!E)
    seg('plTc', (v) => {
      st.tc = v
    })

  $('plStr').addEventListener('input', (e) => {
    st.elo = +e.target.value
    if (E)
      try {
        localStorage.setItem('cc_eng_elo', st.elo)
      } catch (x) {}
    $('plElo').textContent = sfN(st.elo)
    updAv()
  })

  $('plNew').addEventListener('click', E ? startMatch : newGame)
  if (E)
    $('plGList').addEventListener(
      'toggle',
      (e) => {
        const b = e.target.closest && e.target.closest('[data-bid]')
        if (b) b.open ? openB.add(+b.dataset.bid) : openB.delete(+b.dataset.bid)
      },
      true,
    )
  if (E)
    $('plGClr').addEventListener('click', (e) => {
      const t = e.target.closest('button')
      if (!t) return
      if (t.dataset.cl) clrAsk = true
      else if (t.dataset.cn) clrAsk = false
      else if (t.dataset.cy) {
        try {
          const dl = JSON.parse(localStorage.getItem(gk + '_del') || '[]')
          loadGames().forEach((g) => dl.push(g.id))
          localStorage.setItem(gk + '_del', JSON.stringify(dl))
        } catch (er) {}
        saveGames([])
        saveB([])
        clrAsk = false
      }
      renderSaved()
    })
  if (!E) {
    $('plImp').addEventListener('input', () => {
      $('plImpErr').textContent = ''
    })

    $('plImpGo').addEventListener('click', importGame)
  }

  $('plGList').addEventListener('click', (e) => {
    const bx = e.target.closest('[data-bdel],[data-byes],[data-bno]')
    if (bx) {
      e.preventDefault()
      if (bx.dataset.bdel) bdAsk = +bx.dataset.bdel
      else {
        if (bx.dataset.byes) {
          const id = +bx.dataset.byes,
            B = loadB(),
            b = B.find((x) => x.id === id)

          if (b) {
            if (st.match && st.match.id === id) stopMatch()
            const ids = new Set(b.games || [])
            try {
              const dl = JSON.parse(localStorage.getItem(gk + '_del') || '[]')
              ids.forEach((x) => dl.push(x))
              localStorage.setItem(gk + '_del', JSON.stringify(dl))
            } catch (er) {}
            saveGames(loadGames().filter((g) => !ids.has(g.id)))
            saveB(B.filter((x) => x.id !== id))
          }
        }
        bdAsk = null
      }
      renderSaved()
      return
    }
    if (e.target.closest('#plShowAll')) {
      svAll = !svAll
      renderSaved()
      return
    }
    const d = e.target.closest('[data-del]')
    if (d) {
      delAsk = +d.dataset.del
      renderSaved()
      return
    }
    const y = e.target.closest('[data-yes]')
    if (y) {
      const gid = +y.dataset.yes
      saveGames(loadGames().filter((g) => g.id !== gid))
      try {
        const dl = JSON.parse(localStorage.getItem(gk + '_del') || '[]')
        dl.push(gid)
        localStorage.setItem(gk + '_del', JSON.stringify(dl))
      } catch (er) {}
      delAsk = null
      renderSaved()
      return
    }
    if (e.target.closest('[data-no]')) {
      delAsk = null
      renderSaved()
      return
    }
    if (delAsk !== null) {
      delAsk = null
      renderSaved()
      return
    }
    const r = e.target.closest('[data-gid]')
    if (r) openSaved(+r.dataset.gid)
  })

  if (!E) {
    $('plMList').addEventListener('change', (e) => {
      const id = +e.target.dataset.mk
      if (!id) return

      const L = loadGames(),
        g = L.find((x) => x.id === id)

      if (!g) return
      const v = e.target.value.trim()
      if (v) g.mistake = v
      else delete g.mistake
      saveGames(L)
      renderSaved()
    })

    $('plMList').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.dataset.mk) e.target.blur()
    })
  }
  if (!E)
    $('plMList').addEventListener('click', (e) => {
      if (e.target.closest('input')) return
      const d = e.target.closest('[data-del]')
      if (d) {
        delAsk = +d.dataset.del
        renderSaved()
        return
      }
      const y = e.target.closest('[data-yes]')
      if (y) {
        const gid = +y.dataset.yes
        saveGames(loadGames().filter((g) => g.id !== gid))
        try {
          const dl = JSON.parse(localStorage.getItem(gk + '_del') || '[]')
          dl.push(gid)
          localStorage.setItem(gk + '_del', JSON.stringify(dl))
        } catch (er) {}
        delAsk = null
        renderSaved()
        return
      }
      if (e.target.closest('[data-no]')) {
        delAsk = null
        renderSaved()
        return
      }
      const r = e.target.closest('[data-gid]')
      if (!r) return
      openSaved(+r.dataset.gid)
      const p = +r.dataset.ply
      if (p && st.anal) {
        st.view = p
        render()
      }
    })

  $('plCopy').addEventListener('click', async () => {
    const t = buildPgn(),
      b = $('plCopy')

    let ok = false
    try {
      await navigator.clipboard.writeText(t)
      ok = true
    } catch (e) {
      const ta = document.createElement('textarea')
      ta.value = t
      document.body.appendChild(ta)
      ta.select()
      try {
        ok = document.execCommand('copy')
      } catch (e2) {}
      ta.remove()
    }
    b.textContent = ok ? 'Copied ✓' : 'Copy failed'

    setTimeout(() => {
      b.textContent = 'Copy PGN'
    }, 1500)
  })

  renderSaved()
  setLastWin()

  const again = () => {
    if (!(st.match && st.match.par)) stopMatch()
    st.watch = null
    closePromo()
    st.pre = null
    resetVars()
    renderSaved()
    setLastWin()
    st.mode = 'play'
    st.startFen = STD
    st.gen++
    st.analGen = (st.analGen || 0) + 1
    st.phase = 'setup'
    st.game = new Chess()
    st.view = 0
    st.over = null
    st.anal = null
    st.analyzing = false
    st.running = false
    st.sel = null
    render()
  }

  $('plAgainTop').addEventListener('click', again)

  $('plFlip').addEventListener('click', () => {
    st.flip = !st.flip
    render()
  })

  const pop = $('plPop')

  $('plGear').addEventListener('click', (e) => {
    e.stopPropagation()
    pop.classList.toggle('on')
  })

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.target.closest('#plPop,#plGear')) pop.classList.remove('on')
    },
    true,
  )

  $('plSound').checked = SET.sound
  $('plLegal').checked = SET.legal

  $('plSound').addEventListener('change', (e) => {
    SET.sound = e.target.checked
    saveSet()
  })

  $('plLegal').addEventListener('change', (e) => {
    SET.legal = e.target.checked
    saveSet()
    render()
  })

  $('plIcons').value = SET.icons

  $('plIcons').addEventListener('change', (e) => {
    SET.icons = e.target.value
    saveSet()
    updAv()
    renderSaved()
    render()
  })

  $('plLines').addEventListener('change', (e) => {
    SET.lines = +e.target.value
    saveSet()
    render()
  })

  updLinesOpts()
  $('plBadges').checked = SET.badges

  $('plBadges').addEventListener('change', (e) => {
    SET.badges = e.target.checked
    saveSet()
    render()
  })

  $('plWood').checked = SET.wood
  $('plB').classList.toggle('wood', SET.wood)

  $('plWood').addEventListener('change', (e) => {
    SET.wood = e.target.checked
    saveSet()
    $('plB').classList.toggle('wood', SET.wood)
  })

  $('plEvalOn').checked = SET.evalbar

  $('plEvalOn').addEventListener('change', (e) => {
    SET.evalbar = e.target.checked
    saveSet()
    render()
  })

  const rsB = $('plResign')
  const modal = $('plModal')

  rsB.addEventListener('click', (e) => {
    e.stopPropagation()
    if (!st.over) modal.classList.toggle('on')
  })

  $('plMNo').addEventListener('click', () => modal.classList.remove('on'))

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.target.closest('.pl-rsw')) modal.classList.remove('on')
    },
    true,
  )

  $('plMYes').addEventListener('click', () => {
    modal.classList.remove('on')
    if (!st.over) finish('You resigned, engine wins')
  })

  $('plAnalyze').addEventListener('click', analyze)

  document.addEventListener('click', (e) => {
    if (e.target.id === 'plStopM') {
      stopMatch()
      render()
    }
  })

  function startMatch() {
    stopMatch()
    st.watch = null
    const par = Math.max(1, Math.min(10, Math.round(+$('plPar').value) || 1))

    st.match = {
      id: Date.now(),
      n: Math.max(1, Math.min(500, +$('plGames').value || 1)),
      played: 0,
      w: 0,
      d: 0,
      l: 0,
      elo: st.elo,
      depth: sd(),
      first: st.colorPick,
      on: true,
      games: [],
      rules: RuleEngine.rules
        .filter((r) => r.fixed || r.on)
        .map((r) =>
          r.depth != null
            ? { id: r.id, name: r.name, depth: r.depth }
            : r.kind
              ? { id: r.id, name: r.name }
              : {
                  id: r.id,
                  name: r.name,
                  weight: r.weight,
                  vals: r.vals,
                  phase: r.phase,
                },
        ),
    }

    putB(st.match)
    if (par > 1) runPar(st.match, par)
    else newGame()
  }

  function stopMatch() {
    const M = st.match
    if (M) {
      M.on = false
      if (M.live) M.live = {}
      if (M.kill) M.kill()
    }
  }

  function showWatch() {
    const M = st.match,
      L = M && M.live && M.live[st.watch]

    if (!L) return
    const g = new Chess()
    L.sans.forEach((m) => g.move(m))

    const follow =
      st.mode !== 'pgn' || st.wKey !== L.idx || st.view >= (st.wLen || 0)

    if (st.wKey !== L.idx) {
      closePromo()
      resetVars()
      st.wKey = L.idx
      st.arrows = []
      st.marks = {}
    }

    const nm = (c) => (c === L.user ? 'Rules engine' : `Stockfish (${M.elo})`),
      w = nm('w'),
      b = nm('b')

    st.mode = 'pgn'
    st.startFen = STD
    st.game = g
    st.user = L.user
    st.flip = L.user === 'b'
    st.gameElo = M.elo
    st.running = false
    st.thinking = false
    st.sel = null
    st.analyzing = false
    st.analGen = (st.analGen || 0) + 1
    st.times = (L.times || []).slice()
    st.phase = 'game'
    st.gid = null
    st.anal = null
    st.title = `Live game ${L.idx + 1}`
    st.vs = { w, b }
    st.hd = { White: w, Black: b, Result: '*' }
    st.over = 'Live game'
    st.wLen = g.history().length
    if (follow) st.view = st.wLen
    render()
  }

  let lastGid = 0

  function runPar(M, N) {
    M.par = true
    M.started = 0
    M.live = {}
    M.ws = []
    M.cfg = ruleCfg()
    M.ph = Object.assign({}, RuleEngine.ph)

    M.kill = () => {
      M.ws.forEach((f) => {
        try {
          f()
        } catch (e) {}
      })

      M.ws = []
    }

    st.phase = 'setup'
    st.mode = 'play'
    render()
    let alive = N

    const slot = async (k) => {
      const sf = makeEngine(SF_PATH),
        rw = newRulesWorker()

      M.ws.push(
        () => sf.kill(),
        () => rw.terminate(),
      )

      await sf.ready
      let rid = 0

      const tick = () => {
        renderEng()
        if (st.watch === k && st.match === M) showWatch()
      }

      const askRules = (sans) =>
        new Promise((res) => {
          const id = ++rid

          rw.onmessage = (e) => {
            if (e.data.id === id) res(e.data.r)
          }

          rw.postMessage({
            id,
            startFen: STD,
            sans,
            depth: M.depth,
            ph: M.ph,
            cfg: M.cfg,
          })
        })

      const opts =
        M.elo >= 1320
          ? [
              'setoption name Skill Level value 20',
              'setoption name UCI_LimitStrength value true',
              'setoption name UCI_Elo value ' + M.elo,
            ]
          : [
              'setoption name UCI_LimitStrength value false',
              'setoption name Skill Level value ' +
                Math.round((M.elo - 1000) / 100),
            ]

      const go =
        M.elo < 1320
          ? 'go depth ' + (1 + Math.round((M.elo - 1000) / 100))
          : 'go nodes 100000'

      while (M.on && M.started < M.n) {
        let thk = 0

        const why = [],
          rt = {}

        let wo = null

        const tm = [],
          idx = M.started++,
          pub = () => {
            M.live[k] = { idx, user, sans: g.history(), times: tm }
            tick()
          },
          user =
            M.first === 'r'
              ? Math.random() < 0.5
                ? 'w'
                : 'b'
              : idx % 2
                ? M.first === 'w'
                  ? 'b'
                  : 'w'
                : M.first,
          g = new Chess()

        sf.send('ucinewgame')
        while (M.on && !g.isGameOver() && g.history().length < 1000) {
          if (g.turn() === user) {
            const t0 = performance.now(),
              r = await askRules(g.history()),
              dt = performance.now() - t0

            thk += dt
            if (!M.on) return
            if (r) {
              why[g.history().length] = packWhy(r)
              if (!wo && r.parts && r.parts.length)
                wo = r.parts.map((p) => p.id)
              addRt(rt, r.times)
            }
            const mv = (r && r.move) || g.moves({ verbose: true })[0]
            g.move({ from: mv.from, to: mv.to, promotion: mv.promotion })
            tm[g.history().length - 1] = dt
            pub()
          } else {
            await new Promise((r) =>
              setTimeout(
                r,
                sf.seeded ? Math.random() * 30 : k * 20 + Math.random() * 10,
              ),
            )

            sf.seeded = true
            if (!M.on) return

            const t1 = performance.now()

            for (const c of [...opts, 'position fen ' + g.fen(), go]) sf.send(c)

            const l = await sf.wait((x) => x.startsWith('bestmove')),
              dt = performance.now() - t1

            if (!M.on) return
            const u = l.split(' ')[1]
            if (!u || u === '(none)') break
            g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
            tm[g.history().length - 1] = dt
            pub()
          }
        }
        if (!M.on) return
        delete M.live[k]

        let res = '1/2-1/2',
          msg = 'Draw by 50-move rule'

        if (g.isCheckmate()) {
          const youWin = g.turn() !== user
          res = (youWin ? user === 'w' : user !== 'w') ? '1-0' : '0-1'
          msg = youWin ? 'Checkmate, you win' : 'Checkmate, engine wins'
        } else if (g.isStalemate()) msg = 'Draw by stalemate'
        else if (g.isThreefoldRepetition()) msg = 'Draw by repetition'
        else if (g.isInsufficientMaterial()) msg = 'Draw, insufficient material'

        const id = (lastGid = Math.max(Date.now(), lastGid + 1)),
          a = loadGames()

        a.unshift({
          id,
          date: id,
          user,
          elo: M.elo,
          tc: 'none',
          res,
          msg,
          moves: g.history(),
          times: tm.slice(),
          n: idx + 1,
          think: +(thk / 1000).toFixed(1),
          why,
          wo,
          rt: rtR(rt),
        })

        saveGames(a)
        M.thk = (M.thk || 0) + thk / 1000
        M.played++
        if (res === (user === 'w' ? '1-0' : '0-1')) M.w++
        else if (res === '1/2-1/2') M.d++
        else M.l++
        M.games.push(id)
        M.last = id
        putB(M)
        renderSaved()
        render()
      }
      if (--alive === 0) {
        M.on = false
        M.live = {}
        M.kill()
        st.watch = null
        render()
      }
    }

    for (let k = 0; k < N; k++) slot(k)
  }

  function matchNext() {
    const M = st.match
    if (!M || !M.on) return
    const R = RES()
    M.played++
    M.thk = (M.thk || 0) + (st.thk || 0) / 1000
    if (R === (st.user === 'w' ? '1-0' : '0-1')) M.w++
    else if (R === '1/2-1/2') M.d++
    else M.l++
    if (st.gid) {
      M.games.push(st.gid)
      M.last = st.gid
    }
    putB(M)
    renderSaved()
    if (M.played < M.n)
      setTimeout(() => {
        if (M.on && st.match === M) newGame()
      }, 1500)
    else M.on = false
  }

  const matchHtml = () => {
    const M = st.match,
      s = M.played ? (M.w + M.d / 2) / M.played : 0,
      perf = perfOf(M)

    return `<div class="pl-lbl">Match vs Stockfish ${M.elo}</div><div class="eng-res"><span>Games <b>${M.played}/${M.n}</b></span><span>W <b>${M.w}</b></span><span>D <b>${M.d}</b></span><span>L <b>${M.l}</b></span><span>Score <b>${M.played ? Math.round(s * 1000) / 10 + '%' : '—'}</b></span><span>Elo ≈ <b>${perf}</b></span><span>Time <b>${M.played ? fmtDur((M.on ? Date.now() : M.last || Date.now()) - M.id) : '—'}</b></span><span>Per game <b>${M.played ? fmtDur(((M.thk || 0) / M.played) * 1000) : '—'}</b></span>${M.par && M.on ? `<button class="pl-btn" id="plStopM">Stop</button>` : ''}</div>${
      M.par && M.live
        ? Object.keys(M.live)
            .sort((a, b) => M.live[a].idx - M.live[b].idx)
            .map((k) => {
              const L = M.live[k]
              return `<div class="eng-lg"><a href="#" data-wslot="${k}"${+k === st.watch ? ' class="on"' : ''}>Game ${L.idx + 1}</a><span>move ${Math.ceil(L.sans.length / 2) || 1} · Rules engine ${L.user === 'w' ? 'White' : 'Black'}</span></div>`
            })
            .join('')
        : ''
    }`
  }

  const f2 = (v) => (v >= 0 ? '+' : '') + (v / 100).toFixed(2)

  const rxHtml = () => {
    const x = st.rx
    if (!x)
      return `<div class="pl-lbl">Rules engine move</div><div class="eng-mut">—</div>`
    return `<div class="pl-lbl">Rules engine move <b>${esc(x.san)}</b><span>${x.mate ? (x.score > 0 ? 'Mate found' : 'Getting mated') : f2(x.score)} · ${x.nodes} nodes${x.excluded ? ` · ${x.excluded} excluded` : ''}</span></div><table class="eng-rx">${x.parts.map((p) => `<tr><td>${esc(p.name)}</td><td>${f2(p.v)}</td></tr>`).join('') || `<tr><td class="eng-mut">No active rules</td><td></td></tr>`}</table>`
  }

  function renderEng() {
    const panels = ['plMatch', 'plMatchS']

    panels.forEach((id) => {
      const el = $(id)
      el.style.display = st.match ? '' : 'none'
      if (st.match) el.innerHTML = matchHtml()
    })

    const rx = $('plRx')
    rx.style.display = st.mode === 'play' && st.phase === 'game' ? '' : 'none'
    rx.innerHTML = rxHtml()
  }

  function renderRules() {
    let n = 0
    {
      const R0 = RuleEngine.rules,
        V = R0.filter((r) => !r.fixed && !r.star)

      $('plRCnt').innerHTML =
        `<span class="rc"><b>${R0.length - V.length + V.filter((r) => r.always || r.on).length}/${R0.length}</b>total</span><span class="rc"><b>${R0.length - V.length}</b>★ fixed</span><span class="rc on"><b>${V.filter((r) => r.always || r.on).length}</b>variable on</span>`
    }

    const P = RuleEngine.ph,
      G = [
        ['all', 'General'],
        [
          'end',
          `Endgame: pieces on board at most <input class="pl-in eng-w" type="number" min="2" max="32" data-ph="end" value="${P.end}">`,
        ],
      ]

    const row = (r, i) =>
      `<tr${r.fixed || r.star ? ' class="fx"' : ''}><td>${r.fixed || r.star ? '★' : ++n}</td><td>${esc(r.name)}${
        r.vals
          ? (() => {
              const cur = [...'pnbrq'].map((k) => r.vals[k]).join(','),
                P = [
                  ['Zeros', '0,0,0,0,0'],
                  ['Equal', '1,1,1,1,1'],
                  ['Rising', '1,2,3,4,5'],
                  ['Standard', '1,3,3,5,9'],
                ]

              return `<select class="pl-in eng-pre" data-pres="${i}">${P.some(([, v]) => v === cur) ? '' : `<option selected disabled>Custom</option>`}${P.map(([t, v]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`).join('')}</select>`
            })()
          : ''
      }${r.vals ? `<div class="eng-vals">${[...'pnbrq'].map((k) => `<label>${k.toUpperCase()}<input class="pl-in" type="number" step="0.05" data-i="${i}" data-v="${k}" value="${r.vals[k]}"></label>`).join('')}</div>` : ''}</td><td>${r.tier}</td><td>${r.depth != null ? `<label class="eng-dl">Depth <input class="pl-in eng-w" type="number" min="1" max="12" step="1" data-d="${i}" value="${r.depth}">${r.note ? `<span class="eng-warn" data-tip="${esc(r.note)}">⚠</span>` : ''}</label>` : r.fixed || r.kind ? (r.note ? `<span class="eng-warn" data-tip="${esc(r.note)}">⚠</span>` : r.info ? `<span class="eng-warn" data-tip="${esc(r.info)}">⚠</span>` : '—') : `<label class="eng-dl">Weight <input class="pl-in eng-w" type="number" step="1" data-w="${i}" value="${r.weight}"></label>`}</td><td><input type="checkbox" data-on="${i}" ${r.fixed || r.on ? 'checked' : ''} ${r.fixed || r.always ? 'disabled' : ''}></td></tr>`

    const R = RuleEngine.rules

    $('plRules').innerHTML = G.map(([k, t]) => {
      if (k !== 'all') n = 0
      const it = R.map((r, i) => [r, i]).filter(([r]) => r.phase === k)

      const last = it.filter(([r]) => r.id === 'order'),
        rest = it.filter(([r]) => r.id !== 'order')

      return (
        `<tr class="ph"><td colspan="5">${t}</td></tr>` +
        (it.length
          ? ''
          : `<tr class="phe"><td colspan="5">No steps</td></tr>`) +
        rest
          .concat(last)
          .map(([r, i]) => row(r, i))
          .join('')
      )
    }).join('')
  }

  if (E) {
    renderRules()

    $('plRules').addEventListener('change', (e) => {
      const t = e.target
      if (t.dataset.pres == null) return

      const r = RuleEngine.rules[+t.dataset.pres],
        v = t.value.split(',').map(Number)

      Array.from('pnbrq').forEach((k, j) => (r.vals[k] = v[j]))
      RuleEngine.save()
      renderRules()
    })

    {
      let tip = null

      const hide = () => {
        if (tip) {
          tip.remove()
          tip = null
        }
      }

      const tipIds = ['plRules', 'plMoves']

      tipIds.forEach((id) => {
        $(id).addEventListener('mouseover', (e) => {
          const w = e.target.closest('[data-tip]')
          if (!w) return
          hide()
          tip = document.createElement('div')
          tip.className = 'eng-tip'
          tip.textContent = w.dataset.tip
          document.body.appendChild(tip)

          const r = w.getBoundingClientRect(),
            t = tip.getBoundingClientRect()

          tip.style.left =
            Math.max(
              8,
              Math.min(
                innerWidth - t.width - 8,
                r.left + r.width / 2 - t.width / 2,
              ),
            ) + 'px'

          tip.style.top =
            (r.bottom + 8 + t.height > innerHeight
              ? r.top - t.height - 8
              : r.bottom + 8) + 'px'
        })

        $(id).addEventListener('mouseout', (e) => {
          if (e.target.closest('[data-tip]')) hide()
        })
      })
    }
    let rsAsk = false

    const renderClr = () => {
      $('plClr').innerHTML = rsAsk
        ? `<span class="gq">Reset all?</span><button class="pl-btn gy" data-act="rsy">Reset</button><button class="pl-btn gn" data-act="rsn">Cancel</button>`
        : `<button class="pl-btn" data-act="des">Deselect all</button><button class="pl-btn" data-act="rs">Reset</button>`
    }

    renderClr()

    $('plClr').addEventListener('click', (e) => {
      const a = e.target.closest('[data-act]')
      if (!a) return
      const x = a.dataset.act
      if (x === 'des') {
        RuleEngine.rules.forEach((r) => {
          if (!r.fixed && !r.always) r.on = false
        })

        RuleEngine.save()
        renderRules()
      } else if (x === 'rs') rsAsk = true
      else if (x === 'rsy') {
        rsAsk = false
        RuleEngine.reset()
        renderRules()
      } else rsAsk = false
      renderClr()
    })

    $('plRules').addEventListener('change', (e) => {
      const t = e.target,
        R = RuleEngine.rules

      if (t.dataset.w != null && isFinite(parseFloat(t.value)))
        R[+t.dataset.w].weight = parseFloat(t.value)
      else if (t.dataset.d != null) {
        const n = Math.round(parseFloat(t.value))
        if (n >= 1 && n <= 12) R[+t.dataset.d].depth = n
        else t.value = R[+t.dataset.d].depth
      } else if (t.dataset.v != null) {
        if (isFinite(parseFloat(t.value)))
          R[+t.dataset.i].vals[t.dataset.v] = parseFloat(t.value)
      } else if (t.dataset.on != null) R[+t.dataset.on].on = t.checked
      else if (t.dataset.ph != null) {
        const n = Math.round(parseFloat(t.value))
        if (n >= 1) RuleEngine.ph[t.dataset.ph] = n
        else t.value = RuleEngine.ph[t.dataset.ph]
      }
      RuleEngine.save()
    })
  }

  const BWK = 'cc_bw_' + rootId,
    bwGet = () => {
      try {
        return +localStorage.getItem(BWK) || 0
      } catch (e) {
        return 0
      }
    }

  {
    const sp = $('plSplit')

    sp.addEventListener('dblclick', () => {
      try {
        if (E) {
          const L = root.querySelector('.pl-left'),
            ex = exOf(L)

          localStorage.setItem(BWK, Math.max(240, 850 - ex))
        } else localStorage.removeItem(BWK)
      } catch (e) {}
      fit()
    })

    sp.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      sp.setPointerCapture(e.pointerId)
      sp.classList.add('on')

      const x0 = e.clientX,
        w0 =
          E && st.phase === 'setup'
            ? root.querySelector('.pl-left').offsetWidth - 72
            : B.offsetWidth

      const mv = (ev) => {
        const w = Math.max(240, Math.round(w0 + ev.clientX - x0))
        try {
          localStorage.setItem(BWK, w)
        } catch (er) {}
        fit()
      }

      const up = () => {
        sp.classList.remove('on')
        sp.removeEventListener('pointermove', mv)
        sp.removeEventListener('pointerup', up)
        sp.removeEventListener('pointercancel', up)
      }

      sp.addEventListener('pointermove', mv)
      sp.addEventListener('pointerup', up)
      sp.addEventListener('pointercancel', up)
    })
  }

  const fit = () => {
    const pane = root.closest('.tabpane')
    if (!pane.classList.contains('on')) return

    const L = root.querySelector('.pl-left'),
      side = $('plSide'),
      MV = $('plMoves'),
      mst = MV.scrollTop

    L.style.width = ''
    side.style.height = ''
    const narrow = innerWidth <= 900

    const wrap = document.querySelector('.wrap'),
      pb = parseFloat(getComputedStyle(wrap).paddingBottom) || 0

    const top =
      L.getBoundingClientRect().top +
      (getComputedStyle(L).position === 'sticky' ? 0 : scrollY)

    const ex = exOf(L),
      avail = root.clientWidth - (narrow ? 0 : 300 + 8 + 13) - ex

    const pref = narrow ? 0 : bwGet()

    let w = Math.floor(
      pref
        ? Math.min(avail, pref)
        : Math.min(avail, narrow ? avail : innerHeight - top - pb),
    )

    w = Math.max(240, w)
    L.style.width = w + ex + 'px'

    requestAnimationFrame(() => {
      const bw = B.getBoundingClientRect().width
      B.style.setProperty('--bs', Math.round((bw / 8) * 0.42) + 'px')
    })

    if (!narrow && st.phase !== 'setup') {
      side.style.height = L.getBoundingClientRect().height + 'px'
      const o = document.documentElement.scrollHeight - innerHeight
      if (o > 0 && !pref) {
        L.style.width = Math.max(240, w - o) + ex + 'px'
        side.style.height = L.getBoundingClientRect().height + 'px'
      }
    }
    MV.scrollTop = mst
  }

  addEventListener('resize', fit)
  addEventListener('load', fit)
  if (document.fonts) document.fonts.ready.then(fit)
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => requestAnimationFrame(fit))
    document.querySelectorAll('header,.tabs').forEach((x) => ro.observe(x))
  }

  document
    .querySelectorAll('.tabs button')
    .forEach((b) =>
      b.addEventListener('click', () => requestAnimationFrame(fit)),
    )

  const origRender = render

  // eslint-disable-next-line no-func-assign
  render = function () {
    origRender()
    updLinesOpts()
    if (E) renderEng()
    requestAnimationFrame(fit)
  }

  const [base] = TCS[st.tc]
  st.clock = { w: base * 1000, b: base * 1000 }
  render()
  if (E) {
    root.addEventListener('click', (e) => {
      const a = e.target.closest('[data-wslot]')
      if (!a) return
      e.preventDefault()
      st.watch = +a.dataset.wslot
      showWatch()
    })

    const gp = new URLSearchParams(location.search).get('game')
    if (gp) openSaved(+gp)

    const opn = (e) => {
      const r = e.target.closest('[data-gid]')
      if (!r || e.target.closest('button')) return false
      window.open(location.pathname + '?game=' + r.dataset.gid, '_blank')
      return true
    }

    $('plGList').addEventListener('mousedown', (e) => {
      if (e.button === 1) e.preventDefault()
    })

    $('plGList').addEventListener('auxclick', (e) => {
      if (e.button === 1) opn(e)
    })

    $('plGList').addEventListener(
      'click',
      (e) => {
        if ((e.ctrlKey || e.metaKey) && opn(e)) {
          e.stopImmediatePropagation()
          e.preventDefault()
        }
      },
      true,
    )
  }
}

export default mountPlay
