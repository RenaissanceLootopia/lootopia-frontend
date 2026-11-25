import ArrowLeft from 'lucide-react/icons/arrow-left'
import Ban from 'lucide-react/icons/ban'
import { Outlet } from 'react-router'
import type { Role } from '../api/session'
import { MESSAGES } from '../api/errors'
import { ButtonLink, Page, StatusPage } from '../components/ui'
import { useAuth } from './useAuth'

/** À placer sous RequireAuth. Confort d'affichage seulement : l'API refuse elle-même (403). */
export function RequireRole({ role }: { role: Role }) {
  const { user } = useAuth()
  if (user?.role !== role) {
    return (
      <Page>
        <StatusPage
          icon={Ban}
          tone="error"
          title="Accès refusé"
          lead={MESSAGES.forbidden}
          action={
            <ButtonLink to="/" icon={ArrowLeft}>
              Retour à l'accueil
            </ButtonLink>
          }
        >
          Cette page est réservée à un autre type de compte.
        </StatusPage>
      </Page>
    )
  }
  return <Outlet />
}
