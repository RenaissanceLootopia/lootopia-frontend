import RefreshCw from 'lucide-react/icons/refresh-cw'
import TriangleAlert from 'lucide-react/icons/triangle-alert'
import { Navigate, Outlet, useLocation } from 'react-router'
import { getErrorMessage } from '../api/errors'
import { Button, Loading, Page, StatusPage } from '../components/ui'
import { useAuth } from './useAuth'

export function RequireAuth() {
  const { status, restoreError, restore } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <Page>
        <Loading />
      </Page>
    )
  }
  if (status === 'unavailable') {
    return (
      <Page>
        <StatusPage
          icon={TriangleAlert}
          tone="error"
          title="Oups"
          lead={getErrorMessage(restoreError)}
          action={
            <Button icon={RefreshCw} onClick={restore}>
              Réessayer
            </Button>
          }
        />
      </Page>
    )
  }
  if (status === 'anonymous') {
    return <Navigate to="/connexion" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
