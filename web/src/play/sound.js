const BASE = import.meta.env.BASE_URL

export function createSound(SET) {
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

  return { sfx, snd, mvSnd, chime, synth }
}
