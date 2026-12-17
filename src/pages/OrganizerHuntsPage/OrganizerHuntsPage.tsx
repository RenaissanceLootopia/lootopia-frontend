import { useQuery } from '@tanstack/react-query'
import Plus from 'lucide-react/icons/plus'
import Signpost from 'lucide-react/icons/signpost'
import TriangleAlert from 'lucide-react/icons/triangle-alert'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { canRetry } from '../../api/errors'
import {
  fetchOrganizerHunts,
  missingLabel,
  organizerHuntsQueryKey,
  type OrganizerHuntSummary,
} from '../../api/organizerHunts'
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage'
import { DATE_FORMAT, STATUS_PILLS } from '../../components/huntDisplay'
import { huntEditorPath, NEW_HUNT_PATH, type DashboardState } from '../../components/navigation'
import {
  ButtonLink,
  EmptyState,
  Loading,
  Message,
  Page,
  PageHeader,
  Skeleton,
  StatusPill,
} from '../../components/ui'
import './OrganizerHuntsPage.css'

const NBSP = '\u00a0'

/** Dernière action sur la chasse, selon son statut (maquette E-08). */
function lastActivity(hunt: OrganizerHuntSummary): { label: string; date: string } {
  if (hunt.status === 'CLOTUREE' && hunt.closedAt) {
    return { label: 'Clôturée le', date: hunt.closedAt }
  }
  if (hunt.status === 'PUBLIEE' && hunt.publishedAt) {
    return { label: 'Publiée le', date: hunt.publishedAt }
  }
  return { label: 'Modifiée le', date: hunt.updatedAt }
}

function stepUnit(count: number) {
  return count > 1 ? 'étapes' : 'étape'
}

function HuntRow({ hunt }: { hunt: OrganizerHuntSummary }) {
  const activity = lastActivity(hunt)
  const editable = hunt.status !== 'CLOTUREE'
  return (
    <tr>
      <th scope="row">
        <div className="hunt-cell">
          <Link className="hunt-cell__title" to={huntEditorPath(hunt.id)}>
            {hunt.title}
          </Link>
          {hunt.location && <span className="text-sm text-muted">{hunt.location}</span>}
          {/* Une liste « missing » non vide : il reste des manques avant de pouvoir publier. */}
          {hunt.missing.length > 0 && (
            <span className="hunt-cell__missing text-sm">
              <TriangleAlert size={16} aria-hidden="true" />
              <span>À compléter : {hunt.missing.map((item) => missingLabel(item)).join(', ')}</span>
            </span>
          )}
        </div>
      </th>
      <td>
        <StatusPill status={STATUS_PILLS[hunt.status]} />
      </td>
      <td className="hunt-table__number">
        {hunt.stepCount} <span className="hunt-table__unit">{stepUnit(hunt.stepCount)}</span>
      </td>
      <td className="hunt-table__date">
        {activity.label}{' '}
        <time dateTime={activity.date}>{DATE_FORMAT.format(new Date(activity.date))}</time>
      </td>
      <td className="hunt-table__actions">
        {editable && (
          <ButtonLink to={huntEditorPath(hunt.id)} variant="quiet" compact>
            Modifier <span className="visually-hidden">{hunt.title}</span>
          </ButtonLink>
        )}
      </td>
    </tr>
  )
}

function SkeletonRow() {
  return (
    <tr className="hunt-table__skeleton" aria-hidden="true">
      <td>
        <Skeleton shape="title" />
      </td>
      <td>
        <Skeleton shape="medium" />
      </td>
      <td>
        <Skeleton shape="short" />
      </td>
      <td>
        <Skeleton shape="medium" />
      </td>
      <td>
        <Skeleton shape="field" />
      </td>
    </tr>
  )
}

function HuntTable({ hunts }: { hunts?: OrganizerHuntSummary[] }) {
  return (
    <div className="hunt-table-container" aria-hidden={hunts ? undefined : true}>
      <table className="hunt-table">
        <caption className="visually-hidden">Mes chasses</caption>
        <thead>
          <tr>
            <th scope="col">Chasse</th>
            <th scope="col">Statut</th>
            <th scope="col" className="hunt-table__number">
              Étapes
            </th>
            <th scope="col">Dernière mise à jour</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {hunts
            ? hunts.map((hunt) => <HuntRow key={hunt.id} hunt={hunt} />)
            : [0, 1, 2].map((index) => <SkeletonRow key={index} />)}
        </tbody>
      </table>
    </div>
  )
}

/** E-08 : tableau de bord de l'Organisateur, liste de ses chasses (EF-010). */
export function OrganizerHuntsPage() {
  // RG-12 : aucun état métier gardé côté client, la liste est redemandée à l'API à chaque ouverture.
  const query = useQuery({
    queryKey: organizerHuntsQueryKey,
    queryFn: ({ signal }) => fetchOrganizerHunts(signal),
  })
  const resultsRef = useRef<HTMLDivElement>(null)
  const location = useLocation()
  const navigate = useNavigate()
  // Titre de la chasse publiée depuis E-09. L'état de navigation n'est lu qu'à l'arrivée : il
  // survivrait sinon à un rechargement.
  const [published] = useState(() => (location.state as DashboardState | null)?.published)
  const noticeRef = useRef<HTMLDivElement>(null)
  const noticeHandled = useRef(false)

  useEffect(() => {
    if (!published || noticeHandled.current) return
    noticeHandled.current = true
    // Le bouton de confirmation a disparu avec l'éditeur : le focus va au message, qui est lu.
    noticeRef.current?.focus()
    // Effacé de l'historique pour que le message ne revienne pas au rechargement.
    navigate(location.pathname, { replace: true, state: null })
  }, [published, location.pathname, navigate])

  // Pendant un nouvel essai après une erreur, on montre le chargement plutôt que l'ancienne erreur.
  const loading = query.isPending || (query.isError && query.isFetching)
  const empty = query.isSuccess && query.data.length === 0

  function retry() {
    // Le bouton disparaît pendant le chargement : le focus reste dans la zone au lieu de partir en haut.
    resultsRef.current?.focus()
    void query.refetch()
  }

  function renderResults() {
    if (loading) {
      return (
        <>
          <Loading label="Chargement de vos chasses…" />
          <HuntTable />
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
        <EmptyState
          icon={Signpost}
          title="Vous n'avez pas encore créé de chasse"
          action={
            <ButtonLink to={NEW_HUNT_PATH} icon={Plus}>
              Créer une chasse
            </ButtonLink>
          }
        >
          Commencez par le titre et le badge à gagner, vous ajouterez les étapes ensuite.
        </EmptyState>
      )
    }
    return <HuntTable hunts={query.data} />
  }

  return (
    <Page className="organizer-hunts">
      <PageHeader
        title="Mes chasses"
        intro="Créez, publiez et suivez vos chasses."
        // Un seul bouton principal par écran : sans chasse, il est dans l'état vide.
        actions={
          !empty && (
            <ButtonLink to={NEW_HUNT_PATH} icon={Plus}>
              Créer une chasse
            </ButtonLink>
          )
        }
      />
      {published && (
        <div ref={noticeRef} className="organizer-hunts__notice" tabIndex={-1}>
          <Message tone="success" title="Chasse publiée.">
            {`«${NBSP}${published}${NBSP}» apparaît maintenant dans le catalogue.`}
          </Message>
        </div>
      )}
      <div ref={resultsRef} className="organizer-hunts__results stack" tabIndex={-1}>
        {renderResults()}
      </div>
    </Page>
  )
}
