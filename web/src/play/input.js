export default function makeInput(C) {
  const {
    B,
    act,
    bump,
    canEx,
    closePromo,
    go,
    hist,
    live,
    mine,
    preOn,
    render,
    root,
    setLastWin,
    st,
    step,
    tryMove,
    userTurn,
  } = C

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
      pv = q && q.dataset.sq !== st.arDown ? st.arDown + q.dataset.sq : null

    if (pv !== (st.arPv || null)) {
      st.arPv = pv
      bump()
    }
  })

  addEventListener('mouseup', (e) => {
    if (e.button !== 2 || !st.arDown) return
    if (st.arPv) {
      st.arPv = null
      bump()
    }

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

  setLastWin()

  return {}
}
