import { useCallback, useEffect, useRef, useState } from 'react'
import './ChristmasIntro.css'
import ChristmasCountdown from '../ChristmasCountdown/ChristmasCountdown.jsx'

const LETTERS = [
  { word: 'Merry', delay: 0 },
  { word: 'Christmas', delay: 0.66 },
]

const SNOW_PARTICLES = [
  [5, 12, 0, 12], [13, 28, 2.4, 15], [21, 8, 1.1, 13], [29, 61, 3.8, 17],
  [38, 18, 1.8, 14], [47, 73, 4.2, 18], [56, 11, 2.9, 13], [64, 43, .7, 16],
  [72, 19, 3.1, 15], [81, 65, 1.5, 17], [91, 27, 4.7, 14], [96, 78, 2.1, 16],
  [8, 84, 3.4, 18], [34, 88, .4, 14], [59, 91, 2.7, 16], [88, 8, 1.9, 13],
]

function AnimatedGreeting() {
  return (
    <h1 className="christmas-intro__title" aria-label="Merry Christmas">
      <span className="christmas-intro__word" aria-hidden="true">
        {LETTERS.map(({ word, delay }, lineIndex) => (
          <span className="christmas-intro__line" key={word}>
            {Array.from(word).map((letter, index) => {
              return (
                <span
                  className="christmas-intro__letter"
                  key={`${lineIndex}-${letter}-${index}`}
                  style={{ '--letter-delay': `${delay + index * 0.095}s` }}
                >
                  {letter}
                </span>
              )
            })}
          </span>
        ))}
      </span>
      <span className="sr-only">Merry Christmas</span>
    </h1>
  )
}

export default function ChristmasIntro({ sound, onToggleSound, onEnter }) {
  const introRef = useRef(null)
  const exitTimerRef = useRef(null)
  const exitStartedRef = useRef(false)
  const [isExiting, setIsExiting] = useState(false)

  const handleEnter = useCallback(() => {
    if (exitStartedRef.current) return
    exitStartedRef.current = true

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    if (prefersReducedMotion) {
      onEnter()
      return
    }

    setIsExiting(true)
    exitTimerRef.current = window.setTimeout(onEnter, 980)
  }, [onEnter])

  useEffect(() => {
    document.body.classList.add('has-christmas-intro')
    introRef.current?.querySelector('.christmas-intro__skip')?.focus({ preventScroll: true })

    const handleKeyDown = event => {
      if (event.key === 'Escape') {
        handleEnter()
        return
      }

      if (event.key === 'Tab') {
        const buttons = introRef.current?.querySelectorAll('button:not(:disabled)')
        if (!buttons?.length) return
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.classList.remove('has-christmas-intro')
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [handleEnter])

  useEffect(() => () => {
    if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current)
  }, [])

  return (
    <section
      ref={introRef}
      className={`christmas-intro${isExiting ? ' is-exiting' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenue dans la magie de Noël"
      aria-busy={isExiting}
    >
      <img
        className="christmas-intro__cover"
        src="/images/christmas-cover.webp"
        alt=""
        fetchPriority="high"
        draggable="false"
      />
      <div className="christmas-intro__shade" aria-hidden="true" />
      <div className="christmas-intro__grain" aria-hidden="true" />
      <div className="christmas-intro__transition-glow" aria-hidden="true" />
      <ChristmasCountdown variant="intro" />

      <div className="christmas-intro__snow" aria-hidden="true">
        {SNOW_PARTICLES.map(([left, top, delay, duration], index) => (
          <span
            key={index}
            style={{
              '--snow-left': `${left}%`,
              '--snow-top': `${top}%`,
              '--snow-delay': `${delay}s`,
              '--snow-duration': `${duration}s`,
            }}
          />
        ))}
      </div>

      <button className="christmas-intro__sound" type="button" onClick={onToggleSound} aria-pressed={sound} disabled={isExiting}>
        <span className="christmas-intro__sound-icon" aria-hidden="true">♫</span>
        <span>{sound ? 'Musique activée' : 'Activer la musique'}</span>
        <i className={sound ? 'is-on' : ''} aria-hidden="true" />
      </button>

      <button className="christmas-intro__skip" type="button" onClick={handleEnter} disabled={isExiting}>
        Passer l'introduction <span aria-hidden="true">↗</span>
      </button>

      <div className="christmas-intro__content">
        <p className="christmas-intro__eyebrow"><span /> La magie de Noël commence ici <span /></p>
        <AnimatedGreeting />
        <div className="christmas-intro__ornament" aria-hidden="true"><span /><i>✦</i><span /></div>
        <p className="christmas-intro__signature">Une lumière pour chaque souhait.</p>
        <button className="christmas-intro__enter" type="button" onClick={handleEnter} disabled={isExiting}>
          <span>Entrer dans la magie</span>
          <b aria-hidden="true">→</b>
        </button>
      </div>

      <div className="christmas-intro__footnote" aria-hidden="true">
        <span>LE SAPIN DES VŒUX</span><i>✦</i><span>CHRISTMAS DEV CHALLENGE · 2026</span>
      </div>
    </section>
  )
}
