// Hover tooltip for any [data-tip] inside el; returns the cleanup.
export function bindTip(el) {
  let tip = null

  const hide = () => {
    if (tip) {
      tip.remove()
      tip = null
    }
  }

  const over = (e) => {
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
        Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2),
      ) + 'px'

    tip.style.top =
      (r.bottom + 8 + t.height > innerHeight
        ? r.top - t.height - 8
        : r.bottom + 8) + 'px'
  }

  const out = (e) => {
    if (e.target.closest('[data-tip]')) hide()
  }

  el.addEventListener('mouseover', over)
  el.addEventListener('mouseout', out)
  return () => {
    hide()
    el.removeEventListener('mouseover', over)
    el.removeEventListener('mouseout', out)
  }
}
