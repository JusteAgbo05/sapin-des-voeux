const NOTES = [
  [659.25, 0, 1.2], [783.99, 0.42, 1.25], [987.77, 0.84, 1.4],
  [783.99, 1.28, 1.1], [698.46, 1.72, 1.2], [880, 2.16, 1.25],
  [1046.5, 2.6, 1.45], [880, 3.04, 1.2], [587.33, 3.55, 1.35],
  [698.46, 3.98, 1.25], [880, 4.42, 1.5], [698.46, 4.9, 1.3],
]

const TRACK_URL = `${import.meta.env.BASE_URL}audio/ambiance-noel.mp3`
let audioContext = null
let synthTimer = null
let audioTrack = null

function startChimes() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) throw new Error('Web Audio API indisponible')

  const context = new AudioContextClass()
  const master = context.createGain()
  master.gain.value = 0.3
  master.connect(context.destination)
  audioContext = context

  const playBell = (frequency, startAt, duration, pan) => {
    const voice = context.createGain()
    const panner = context.createStereoPanner ? context.createStereoPanner() : null
    const destination = panner || master

    if (panner) {
      panner.pan.value = pan
      panner.connect(master)
    }

    voice.gain.setValueAtTime(0.0001, startAt)
    voice.gain.exponentialRampToValueAtTime(0.095, startAt + 0.018)
    voice.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
    voice.connect(destination)

    for (const [partial, level] of [[1, 0.7], [2.71, 0.2], [5.06, 0.08]]) {
      const oscillator = context.createOscillator()
      const overtone = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency * partial
      overtone.gain.value = level
      oscillator.connect(overtone).connect(voice)
      oscillator.start(startAt)
      oscillator.stop(startAt + duration + 0.02)
    }
  }

  const playSequence = () => {
    if (audioContext !== context || context.state === 'closed') return
    const startAt = context.currentTime + 0.12
    NOTES.forEach(([frequency, offset, duration], index) => {
      playBell(frequency, startAt + offset, duration, index % 2 ? 0.22 : -0.22)
    })
    synthTimer = window.setTimeout(playSequence, 7800)
  }

  context.resume().then(() => {
    if (audioContext === context) playSequence()
  }).catch(() => stop())
}

export async function start() {
  stop()

  const track = new Audio(TRACK_URL)
  track.loop = true
  track.preload = 'auto'
  track.volume = 0.36
  audioTrack = track

  try {
    await track.play()
    return 'track'
  } catch {
    if (audioTrack !== track) return false
    audioTrack = null
    track.pause()
    startChimes()
    return 'chimes'
  }
}

export function stop() {
  window.clearTimeout(synthTimer)
  synthTimer = null

  if (audioTrack) {
    audioTrack.pause()
    try { audioTrack.currentTime = 0 } catch { /* Le média peut ne pas avoir fini de charger. */ }
    audioTrack = null
  }

  const context = audioContext
  audioContext = null
  if (context && context.state !== 'closed') void context.close()
}
