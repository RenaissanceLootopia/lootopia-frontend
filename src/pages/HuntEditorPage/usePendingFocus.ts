import { useEffect, useRef } from 'react'

interface PendingFocus<T> {
  /** Vrai quand les données affichées permettent de poser le focus (réponse de l'API affichée). */
  ready: (data: T) => boolean
  /** Élément à focaliser ; null tant qu'il n'est pas encore rendu. */
  target: () => HTMLElement | null | undefined
}

/**
 * Focus différé : posé au premier rendu où les données sont prêtes, puis abandonné même sans cible. Sert après
 * une écriture suivie d'une relecture, quand l'élément visé n'est à sa place qu'une fois la réponse
 * affichée (étape déplacée, ajoutée ou supprimée).
 */
export function usePendingFocus<T>(data: T) {
  const pending = useRef<PendingFocus<T> | null>(null)

  useEffect(() => {
    const current = pending.current
    if (!current?.ready(data)) return
    // Armé une seule fois : sans cible, on abandonne plutôt que de voler le focus à un rendu suivant.
    pending.current = null
    current.target()?.focus()
  })

  // Dès que l'utilisateur agit ailleurs, le focus attendu est abandonné : jamais volé à une saisie.
  useEffect(() => {
    const cancel = () => {
      pending.current = null
    }
    document.addEventListener('keydown', cancel, true)
    document.addEventListener('pointerdown', cancel, true)
    return () => {
      document.removeEventListener('keydown', cancel, true)
      document.removeEventListener('pointerdown', cancel, true)
    }
  }, [])

  return function focusWhen(ready: PendingFocus<T>['ready'], target: PendingFocus<T>['target']) {
    pending.current = { ready, target }
  }
}
