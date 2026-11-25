import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'

export function secondsLeft(until: number, now: number) {
  return Math.max(0, Math.ceil((until - now) / 1000))
}

/**
 * Secondes restantes jusqu'à `until` (horodatage en ms). La valeur est toujours recalculée depuis
 * Date.now() : un nouveau `until` donne tout de suite le bon nombre, même si le compte précédent
 * était fini et l'horloge arrêtée, et aucun tic retardé ne fait dériver le compte. `onEnd` est
 * appelé quand le compte atteint zéro pendant que le composant est affiché.
 */
export function useCountdown(until: number, onEnd?: () => void): number {
  const onEndRef = useRef(onEnd)
  useEffect(() => {
    onEndRef.current = onEnd
  })

  const subscribe = useCallback(
    (notify: () => void) => {
      if (until <= Date.now()) return () => {}
      const timer = window.setInterval(() => {
        notify()
        if (Date.now() >= until) {
          window.clearInterval(timer)
          onEndRef.current?.()
        }
      }, 1000)
      return () => window.clearInterval(timer)
    },
    [until],
  )

  return useSyncExternalStore(subscribe, () => secondsLeft(until, Date.now()))
}
