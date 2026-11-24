import { Outlet } from 'react-router'
import type { Role } from '../api/session'
import { MESSAGES } from '../api/errors'
import { useAuth } from './useAuth'

/** À placer sous RequireAuth. Confort d'affichage seulement : l'API refuse elle-même (403). */
export function RequireRole({ role }: { role: Role }) {
  const { user } = useAuth()
  if (user?.role !== role) {
    return (
      <section>
        <h1>Accès refusé</h1>
        <p>{MESSAGES.forbidden}</p>
      </section>
    )
  }
  return <Outlet />
}
