import { Navigate, Outlet } from 'react-router'
import { HOME_PATHS } from '../components/navigation'
import { Loading, Page } from '../components/ui'
import { useAuth } from './useAuth'

/** Écrans réservés aux visiteurs : un utilisateur connecté est renvoyé vers l'accueil de son rôle. */
export function GuestOnly() {
  const { status, user } = useAuth()

  if (status === 'loading') {
    return (
      <Page centered>
        <Loading />
      </Page>
    )
  }
  if (user) return <Navigate to={HOME_PATHS[user.role]} replace />
  return <Outlet />
}
