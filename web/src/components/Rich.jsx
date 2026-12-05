import { createElement } from 'react'

// Text from data/log.js carries a few tags (line breaks, powers, bold, links). This draws them as React elements; anything else stays plain text.
const TAG = /<(\/?)(a|b|br|sup|span|img)\b([^>]*)>/g

const ATTR = /([\w-]+)=(?:'([^']*)'|"([^"]*)")/g

const VOID = new Set(['br', 'img'])

function attrs(s, key) {
  const p = { key }
  for (const m of s.matchAll(ATTR)) {
    const v = m[2] ?? m[3]
    p[m[1] === 'class' ? 'className' : m[1]] = v
  }
  return p
}

export function rich(s) {
  const root = { kids: [] },
    stack = [root]

  let at = 0,
    k = 0

  const top = () => stack[stack.length - 1]

  for (const m of String(s).matchAll(TAG)) {
    if (m.index > at) top().kids.push(s.slice(at, m.index))
    at = m.index + m[0].length
    const [, close, tag, rest] = m

    if (close) {
      if (stack.length > 1 && top().tag === tag) {
        const n = stack.pop()
        top().kids.push(createElement(n.tag, n.props, ...n.kids))
      }
    } else if (VOID.has(tag))
      top().kids.push(createElement(tag, attrs(rest, k++)))
    else stack.push({ tag, props: attrs(rest, k++), kids: [] })
  }
  if (at < s.length) top().kids.push(s.slice(at))

  // Close anything left open.
  while (stack.length > 1) {
    const n = stack.pop()
    top().kids.push(createElement(n.tag, n.props, ...n.kids))
  }
  return root.kids
}

export default function Rich({ h, as: T = 'span', ...p }) {
  return <T {...p}>{rich(h)}</T>
}
