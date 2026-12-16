import ArrowLeft from 'lucide-react/icons/arrow-left'
import TriangleAlert from 'lucide-react/icons/triangle-alert'
import { MESSAGES } from '../../api/errors'
import { ButtonLink, Page, StatusPage } from '../../components/ui'

/** Affichée quand un écran plante, pour ne jamais laisser une page blanche. */
export function RouteErrorPage() {
  return (
    <main id="contenu">
      <Page>
        <StatusPage
          icon={TriangleAlert}
          tone="error"
          title="Oups"
          lead={MESSAGES.internal}
          action={
            <ButtonLink to="/" icon={ArrowLeft}>
              Retour à l'accueil
            </ButtonLink>
          }
        />
      </Page>
    </main>
  )
}
