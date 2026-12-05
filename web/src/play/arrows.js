const FILES = 'abcdefgh'

// One arrow in board units (0-8): the shaft points and the head triangle. Knight moves get an L shape.
export function arrowGeo(u, flip, pv) {
  const xy = (q) => {
    let f = FILES.indexOf(q[0]),
      r = 8 - +q[1]

    if (flip) {
      f = 7 - f
      r = 7 - r
    }
    return [f + 0.5, r + 0.5]
  }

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

  return {
    line: pts.map((p) => p.map(f).join(',')).join(' '),
    head: `${f(bx + px * hh)},${f(by + py * hh)} ${f(x2)},${f(y2)} ${f(bx - px * hh)},${f(by - py * hh)}`,
  }
}
