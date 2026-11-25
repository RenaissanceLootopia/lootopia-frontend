import { Navigate, Outlet, useLocation } from 'react-router'
import { Loading, Page } from '../components/ui'
import { useAuth } from './useAuth'

export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <Page>
        <Loading />
      </Page>
    )
  }
  if (status === 'anonymous') {
    return <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
