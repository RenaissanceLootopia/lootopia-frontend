import Timer from 'lucide-react/icons/timer'
import { useEffect, useRef } from 'react'
import { secondsLeft, useCountdown } from './useCountdown'
import './Countdown.css'

export interface CountdownProps {
  /** Fin du blocage, en millisecondes depuis l'époque (Date.now() + durée). */
  until: number
  onEnd?: () => void
  /** Texte affiché, à partir du nombre de secondes restantes. */
  format?: (seconds: number) => string
  /** Affiché et annoncé à la fin du compte à rebours. */
  endMessage?: string
}

function defaultFormat(seconds: number) {
  const unit = seconds > 1 ? 'secondes' : 'seconde'
  return `Vous pourrez répondre à nouveau dans ${seconds}\u00a0${unit}.`
}

/**
 * Compte à rebours (RG-11). L'écran change chaque seconde, mais un lecteur d'écran n'est prévenu
 * qu'au début (et à chaque nouveau blocage) et à la fin : une annonce par seconde rendrait la page
 * inutilisable.
 */
export function Countdown({
  until,
  onEnd,
  format = defaultFormat,
  endMessage = 'Vous pouvez répondre à nouveau.',
}: CountdownProps) {
  const remaining = useCountdown(until, onEnd)
  const ended = remaining === 0
  const statusRef = useRef<HTMLSpanElement>(null)
  const formatRef = useRef(format)
  useEffect(() => {
    formatRef.current = format
  })

  // La zone d'annonce est montée vide puis remplie ici : un lecteur d'écran n'annonce que les
  // changements d'une zone déjà présente. Elle n'est réécrite qu'au début et à la fin du compte.
  useEffect(() => {
    if (!statusRef.current) return
    statusRef.current.textContent = ended
      ? endMessage
      : formatRef.current(secondsLeft(until, Date.now()))
  }, [until, ended, endMessage])

  return (
    <span className="countdown">
      <Timer className="countdown__icon" size={20} aria-hidden="true" />
      <span aria-hidden="true">{ended ? endMessage : format(remaining)}</span>
      <span ref={statusRef} className="visually-hidden" role="status" />
    </span>
  )
}
