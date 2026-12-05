export default function makeLayout(C) {
  const { $, B, E, exOf, root, rootId, st } = C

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
      mst = MV ? MV.scrollTop : 0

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
    if (MV) MV.scrollTop = mst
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

  return { fit }
}
