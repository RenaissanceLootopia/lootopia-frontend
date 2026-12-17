import { useRef, useState } from 'react'

/**
 * Une seule écriture à la fois. La référence bloque aussi un second appel parti dans le même
 * rendu (Entrée répété) ; l'état `pending` sert à désactiver les boutons pendant l'envoi.
 */
export function useWriteLock() {
  const locked = useRef(false)
  const [pending, setPending] = useState(false)

  async function exclusive<R>(run: () => Promise<R>): Promise<R | undefined> {
    if (locked.current) return undefined
    locked.current = true
    setPending(true)
    try {
      return await run()
    } finally {
      locked.current = false
      setPending(false)
    }
  }

  return { pending, exclusive }
}
