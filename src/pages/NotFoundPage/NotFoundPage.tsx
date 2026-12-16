import ArrowLeft from 'lucide-react/icons/arrow-left'
import SearchX from 'lucide-react/icons/search-x'
import { ButtonLink, Page, StatusPage } from '../../components/ui'

export function NotFoundPage() {
  return (
    <Page>
      <StatusPage
        icon={SearchX}
        title="Page introuvable"
        lead="La page demandée n'existe pas ou a été déplacée."
        action={
          <ButtonLink to="/" icon={ArrowLeft}>
            Retour à l'accueil
          </ButtonLink>
        }
      />
    </Page>
  )
}
