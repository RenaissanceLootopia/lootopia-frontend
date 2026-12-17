import { useQuery } from '@tanstack/react-query'
import Flag from 'lucide-react/icons/flag'
import MapPin from 'lucide-react/icons/map-pin'
import Signpost from 'lucide-react/icons/signpost'
import { useRef } from 'react'
import { catalogQueryKey, fetchCatalog, type CatalogHunt } from '../../api/catalog'
import { canRetry } from '../../api/errors'
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage'
import { stepUnit } from '../../components/huntDisplay'
import { catalogHuntPath } from '../../components/navigation'
import { EmptyState, LinkCard, Loading, Page, PageHeader, SkeletonCard } from '../../components/ui'
import './CatalogPage.css'

function HuntCard({ hunt }: { hunt: CatalogHunt }) {
  return (
    <LinkCard as="li" className="catalog-card" to={catalogHuntPath(hunt.id)} title={hunt.title}>
      <div className="catalog-card__meta">
        {/* Le lieu est facultatif : sans lieu, seule la ligne des étapes reste. */}
        {hunt.location && (
          <span>
            <MapPin size={16} aria-hidden="true" />
            {hunt.location}
          </span>
        )}
        <span>
          <Flag size={16} aria-hidden="true" />
          {hunt.stepCount} {stepUnit(hunt.stepCount)}
        </span>
      </div>
    </LinkCard>
  )
}

/** E-03 : catalogue des chasses publiées, accueil du Joueur après la connexion (EF-020). */
export function CatalogPage() {
  const query = useQuery({
    queryKey: catalogQueryKey,
    queryFn: ({ signal }) => fetchCatalog(signal),
  })
  const resultsRef = useRef<HTMLDivElement>(null)

  // Pendant un nouvel essai après une erreur, on montre le chargement plutôt que l'ancienne erreur.
  const loading = query.isPending || (query.isError && query.isFetching)

  function retry() {
    // Le bouton disparaît pendant le chargement : le focus reste dans la zone au lieu de partir en haut.
    resultsRef.current?.focus()
    void query.refetch()
  }

  function renderResults() {
    if (loading) {
      return (
        <>
          <Loading label="Chargement des chasses…" />
          <div className="catalog-list" aria-hidden="true">
            {[0, 1, 2, 3].map((index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        </>
      )
    }
    if (query.isError) {
      return (
        <ErrorMessage error={query.error} onRetry={canRetry(query.error) ? retry : undefined} />
      )
    }
    if (query.data.length === 0) {
      return (
        <EmptyState icon={Signpost} title="Aucune chasse disponible pour le moment">
          De nouvelles chasses sont publiées régulièrement. Revenez bientôt.
        </EmptyState>
      )
    }
    return (
      <ul className="catalog-list">
        {query.data.map((hunt) => (
          <HuntCard key={hunt.id} hunt={hunt} />
        ))}
      </ul>
    )
  }

  return (
    <Page>
      <PageHeader
        title="Catalogue des chasses"
        intro="Choisissez une chasse et partez explorer, étape par étape."
      />
      <div ref={resultsRef} className="catalog__results stack" tabIndex={-1}>
        {renderResults()}
      </div>
    </Page>
  )
}
