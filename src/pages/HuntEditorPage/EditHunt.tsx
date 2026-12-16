import { useQuery } from '@tanstack/react-query'
import ArrowLeft from 'lucide-react/icons/arrow-left'
import Ban from 'lucide-react/icons/ban'
import SearchX from 'lucide-react/icons/search-x'
import type { ReactNode } from 'react'
import { ApiError, canRetry, getErrorMessage } from '../../api/errors'
import {
  fetchOrganizerHunt,
  organizerHuntQueryKey,
  type OrganizerHunt,
} from '../../api/organizerHunts'
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage'
import { HOME_PATHS } from '../../components/navigation'
import { ButtonLink, Loading, Page, StatusPage } from '../../components/ui'

interface EditHuntProps {
  huntId: string
  /** Formulaire affiché une fois la chasse chargée. */
  children: (hunt: OrganizerHunt) => ReactNode
}

/** Charge la chasse à modifier, puis affiche son formulaire ; page d'état si elle est inaccessible. */
export function EditHunt({ huntId, children }: EditHuntProps) {
  // RG-12 : la chasse est relue à l'API à chaque ouverture, rien n'est gardé côté client.
  // RG-04 : l'API refuse (403) une chasse qui appartient à un autre Organisateur.
  const query = useQuery({
    queryKey: organizerHuntQueryKey(huntId),
    queryFn: ({ signal }) => fetchOrganizerHunt(huntId, signal),
  })

  if (query.isPending || (query.isError && query.isFetching)) {
    return (
      <Page>
        <Loading label="Chargement de la chasse…" />
      </Page>
    )
  }
  if (query.isError) {
    const status = query.error instanceof ApiError ? query.error.status : undefined
    if (status === 403 || status === 404) {
      return (
        <Page>
          <StatusPage
            icon={status === 403 ? Ban : SearchX}
            tone={status === 403 ? 'error' : 'neutral'}
            title={status === 403 ? 'Accès refusé' : 'Chasse introuvable'}
            lead={getErrorMessage(query.error)}
            action={
              <ButtonLink to={HOME_PATHS.ORGANISATEUR} icon={ArrowLeft}>
                Retour à mes chasses
              </ButtonLink>
            }
          />
        </Page>
      )
    }
    return (
      <Page>
        <ErrorMessage
          error={query.error}
          onRetry={canRetry(query.error) ? () => void query.refetch() : undefined}
        />
      </Page>
    )
  }
  return children(query.data)
}
