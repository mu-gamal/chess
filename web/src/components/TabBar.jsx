export default function TabBar({ tab, onTab, progress: p }) {
  const cls = (t) => (t === tab ? 'on' : undefined)
  return (
    <nav className="tabs">
      <button
        data-t="training"
        className={'tprog' + (tab === 'training' ? ' on' : '')}
        style={{ '--p': p.pc + '%', '--q': p.pq + '%' }}
        onClick={() => onTab('training')}
      >
        Training
        <span className="tcnt">
          {p.done}/{p.total} · {p.pc}%
          {p.inProgress ? ` · ${p.inProgress} in progress` : ''}
        </span>
      </button>
      <button
        data-t="research"
        className={cls('research')}
        onClick={() => onTab('research')}
      >
        Research
      </button>
      <button
        data-t="play"
        className={cls('play')}
        onClick={() => onTab('play')}
      >
        Play
      </button>
      <button
        data-t="engine"
        className={cls('engine')}
        onClick={() => onTab('engine')}
      >
        Engine
      </button>
    </nav>
  )
}
