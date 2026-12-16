import { useCallback, useEffect, useRef } from 'react'

/**
 * Reporte une action après le clic ou l'appui en cours. Un clic retire le focus d'un champ dès
 * l'appui : une erreur affichée à ce moment décale la page, le relâchement tombe à côté de la
 * cible et le clic est perdu.
 */
export function useAfterClick(): (action: () => void) => void {
  const pressed = useRef(false)
  const waiting = useRef<(() => void)[]>([])

  useEffect(() => {
    function press() {
      pressed.current = true
    }
    function release() {
      pressed.current = false
      // Le navigateur émet click juste après pointerup, dans la même tâche.
      setTimeout(() => waiting.current.splice(0).forEach((action) => action()))
    }
    document.addEventListener('pointerdown', press, true)
    document.addEventListener('pointerup', release, true)
    document.addEventListener('pointercancel', release, true)
    return () => {
      document.removeEventListener('pointerdown', press, true)
      document.removeEventListener('pointerup', release, true)
      document.removeEventListener('pointercancel', release, true)
    }
  }, [])

  return useCallback((action) => {
    if (pressed.current) waiting.current.push(action)
    // Au doigt, le focus change après pointerup, dans la même tâche que click.
    else setTimeout(action)
  }, [])
}
