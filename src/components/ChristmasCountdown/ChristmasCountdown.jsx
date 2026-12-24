import { useEffect, useState } from 'react'
import './ChristmasCountdown.css'

const BENIN_TIME_ZONE = 'Africa/Porto-Novo'
const DAY_IN_MS = 24 * 60 * 60 * 1000
const LIGHT_COUNT = 18

function getBeninYear(timestamp) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BENIN_TIME_ZONE,
    year: 'numeric',
  }).formatToParts(new Date(timestamp))
  return Number(parts.find(part => part.type === 'year')?.value)
}

function getChristmasCountdown(now) {
  const year = getBeninYear(now)
  // Minuit le 25 décembre au Bénin (UTC+1), soit 23:00 UTC le 24 décembre.
  let target = Date.UTC(year, 11, 24, 23, 0, 0)

  if (now >= target && now < target + DAY_IN_MS) {
    return { isChristmas: true, days: 0, hours: 0, minutes: 0, seconds: 0, target }
  }

  if (now >= target + DAY_IN_MS) {
    target = Date.UTC(year + 1, 11, 24, 23, 0, 0)
  }

  const totalSeconds = Math.max(0, Math.ceil((target - now) / 1000))
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return { isChristmas: false, days, hours, minutes, seconds, target }
}

function pad(value) {
  return String(value).padStart(2, '0')
}

function TimeUnit({ value, label, seconds = false }) {
  return (
    <span className={`christmas-countdown__unit${seconds ? ' christmas-countdown__unit--seconds' : ''}`}>
      <strong key={seconds ? value : undefined}>{pad(value)}</strong>
      <small>{label}</small>
    </span>
  )
}

export default function ChristmasCountdown({ variant = 'platform' }) {
  const [countdown, setCountdown] = useState(() => getChristmasCountdown(Date.now()))

  useEffect(() => {
    const update = () => setCountdown(getChristmasCountdown(Date.now()))
    update()
    const timer = window.setInterval(update, 1000)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') update()
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [])

  const label = countdown.isChristmas
    ? 'Joyeux Noël au Bénin'
    : 'avant Noël au Bénin'

  return (
    <div className={`christmas-countdown christmas-countdown--${variant}`}>
      <div className="christmas-countdown__lights" aria-hidden="true">
        <span className="christmas-countdown__wire" />
        {Array.from({ length: LIGHT_COUNT }, (_, index) => (
          <i key={index} style={{ '--light-index': index }} />
        ))}
      </div>

      <div
        className="christmas-countdown__pill"
        role="timer"
        aria-label={countdown.isChristmas
          ? 'Joyeux Noël au Bénin'
          : `${countdown.days} jours, ${countdown.hours} heures, ${countdown.minutes} minutes et ${countdown.seconds} secondes avant Noël au Bénin`}
      >
        <span className="christmas-countdown__sparkle" aria-hidden="true">✦</span>
        {countdown.isChristmas ? (
          <strong className="christmas-countdown__greeting">Joyeux Noël !</strong>
        ) : (
          <span className="christmas-countdown__clock" aria-hidden="true">
            {countdown.days > 0 && <TimeUnit value={countdown.days} label="j" />}
            <TimeUnit value={countdown.hours} label="h" />
            <TimeUnit value={countdown.minutes} label="min" />
            <TimeUnit value={countdown.seconds} label="s" seconds />
          </span>
        )}
        <span className="christmas-countdown__divider" aria-hidden="true" />
        <span className="christmas-countdown__caption">{label}</span>
      </div>
    </div>
  )
}
