import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import mountPlay from '../play/play.js'
import SavedGames from './SavedGames.jsx'
import MaxGames from './MaxGames.jsx'
import StepsCard from './StepsCard.jsx'
import { MatchCard, RxCard } from './MatchCards.jsx'
import Toolbar from './Toolbar.jsx'
import SetupCards from './SetupCards.jsx'
import GameTop, { Clocks } from './GameTop.jsx'
import MoveList from './MoveList.jsx'
import AnalCard from './AnalCard.jsx'
import ImportCard from './ImportCard.jsx'
import Board, { Caps, EvalBar, Promo } from './Board.jsx'

const noSub = () => () => {},
  zero = () => 0

const hide = (h) => (h ? { display: 'none' } : undefined)

const cls = (...a) => a.filter(Boolean).join(' ')

export default function PlayTab({ t, on, storeKey, engine = false }) {
  const mounted = useRef(false),
    [api, setApi] = useState(null)

  // play.js runs the game on this layout: the board input, engines and sizing.
  useLayoutEffect(() => {
    if (mounted.current) return
    mounted.current = true
    setApi(mountPlay(t, storeKey, engine))
  }, [t, storeKey, engine])

  useSyncExternalStore(api ? api.subscribe : noSub, api ? api.ver : zero)

  // The board size depends on the cards around it.
  useLayoutEffect(() => {
    if (api) requestAnimationFrame(api.fit)
  }, [api])

  const st = api && api.st,
    setup = !st || st.phase === 'setup',
    a = !!api

  const evalOn = st && (!!st.anal || api.SET.evalbar || st.mode === 'fen')

  return (
    <div className={'tabpane' + (on ? ' on' : '')} data-t={t}>
      <div className={cls('play', engine && 'eng', setup && 'setup')} id={t}>
        <div className="pl-left">
          <div
            className={cls(
              'pl-wrap',
              setup && 'idle',
              st && st.cv >= 0 && 'side',
              evalOn && 'haseval',
            )}
            id="plWrap"
          >
            <div
              className={cls('pl-eval', st && st.flip && 'flip')}
              id="plEval"
            >
              {a && <EvalBar api={api} />}
            </div>
            <div
              className={cls('board pl-b', api && api.SET.wood && 'wood')}
              id="plB"
            >
              {a && <Board api={api} />}
            </div>
            <div
              className={cls('pl-promo', st && st.promo && 'on')}
              id="plPromo"
            >
              {a && <Promo api={api} />}
            </div>
          </div>
          <div className="pl-tools">
            {a && <Toolbar api={api} />}
            <div className="pl-cap" id="plCapT">
              {a && <Caps api={api} side="top" />}
            </div>
            <div className="pl-cap bot" id="plCapB">
              {a && <Caps api={api} side="bot" />}
            </div>
          </div>
          {engine && a && <StepsCard />}
          {engine && a && <SavedGames api={api} />}
        </div>
        <div className="pl-split" id="plSplit"></div>
        <div className="pl-side" id="plSide">
          <div id="plSetup" className="pl-sec" style={hide(!setup)}>
            {a && <SetupCards api={api} />}
            {engine && a && <MatchCard api={api} id="plMatchS" />}
            {!engine && a && <ImportCard api={api} />}
            {!engine && a && <MaxGames api={api} />}
            {!engine && a && <SavedGames api={api} />}
          </div>
          <div
            id="plGame"
            className="pl-sec"
            style={hide(!st || st.phase !== 'game')}
          >
            {a && <Clocks api={api} />}
            <div className="pl-top" id="plTop">
              {a && <GameTop api={api} />}
            </div>
            {engine && a && <MatchCard api={api} id="plMatch" />}
            {engine && a && <RxCard api={api} />}
            <div className="pl-card pl-moves" id="plMv">
              {a && <MoveList api={api} />}
            </div>
            {a && <AnalCard api={api} />}
          </div>
        </div>
      </div>
    </div>
  )
}
