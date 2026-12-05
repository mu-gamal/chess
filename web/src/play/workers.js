const BASE = import.meta.env.BASE_URL

export const SF_PATH = BASE + 'stockfish/stockfish-19-lite-single.js'

export const newRulesWorker = () =>
  new Worker(new URL('../engine/rules.worker.js', import.meta.url), {
    type: 'module',
  })
