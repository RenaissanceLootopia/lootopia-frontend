import { useQueryClient } from '@tanstack/react-query'
import CircleCheck from 'lucide-react/icons/circle-check'
import CircleX from 'lucide-react/icons/circle-x'
import Globe from 'lucide-react/icons/globe'
import { useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, getErrorMessage } from '../../api/errors'
import {
  organizerHuntQueryKey,
  organizerHuntsQueryKey,
  publicationMissing,
  publishOrganizerHunt,
  type OrganizerHunt,
} from '../../api/organizerHunts'
import { DATE_FORMAT, STATUS_PILLS } from '../../components/huntDisplay'
import { HOME_PATHS, type DashboardState } from '../../components/navigation'
import { Button, Card, Message, Modal, StatusPill } from '../../components/ui'
import {
  focusMissing,
  missingHref,
  publicationChecklist,
  publicationHelp,
  type ChecklistLine,
} from './publication'
import { usePendingFocus } from './usePendingFocus'
import { useWriteLock } from './useWriteLock'

const NBSP = ' '

interface PublishError {
  message: string
  /** 409 d'une chasse incomplète : le message n'a plus lieu d'être une fois tout complété. */
  incomplete: boolean
  /** updatedAt de la chasse au moment du refus. */
  huntUpdatedAt: string
}

function ChecklistItem({ line, hunt }: { line: ChecklistLine; hunt: OrganizerHunt }) {
  const item = line.missing
  if (!item) {
    return (
      <li>
        <CircleCheck size={20} aria-hidden="true" />
        <span>
          {line.label}
          <span className="visually-hidden"> : fait</span>
        </span>
      </li>
    )
  }
  return (
    <li className="hunt-editor__check--missing">
      <CircleX size={20} aria-hidden="true" />
      {/* Le lien mène à l'endroit où corriger le manque, au clavier comme à la souris. */}
      <a
        href={missingHref(item)}
        onClick={(event) => {
          event.preventDefault()
          focusMissing(hunt, item)
        }}
      >
        {line.label}
        <span className="visually-hidden"> : manquant</span>
      </a>
    </li>
  )
}

/** Statut d'une chasse publiée ou clôturée, à la place de la liste de contrôle. */
function PublishedStatus({ hunt }: { hunt: OrganizerHunt }) {
  const closed = hunt.status === 'CLOTUREE'
  // L'API peut renvoyer null malgré le contrat.
  const date = (closed ? hunt.closedAt : hunt.publishedAt) ?? null
  return (
    <>
      <p className="row">
        <StatusPill status={STATUS_PILLS[hunt.status]} />
        {date && (
          <span className="text-sm text-muted">
            le <time dateTime={date}>{DATE_FORMAT.format(new Date(date))}</time>
          </span>
        )}
      </p>
      <p>
        {closed
          ? "La chasse n'apparaît plus dans le catalogue des joueurs."
          : 'La chasse apparaît dans le catalogue des joueurs.'}
      </p>
    </>
  )
}

/** Zone Publication de E-09 (EF-016, UC-05) : ce qui manque, bouton Publier et confirmation. */
export function HuntPublication({ hunt }: { hunt: OrganizerHunt }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const feedbackRef = useRef<HTMLDivElement>(null)
  const helpId = useId()
  const { pending, exclusive } = useWriteLock()
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<PublishError | null>(null)
  const focusWhen = usePendingFocus(hunt)

  const lines = publicationChecklist(hunt)
  const missingCount = lines.filter((line) => line.missing).length
  // Décision des maquettes : Publier reste inactif tant que la liste n'est pas complète ; le 409
  // de l'API reste le filet de sécurité (chasse modifiée ailleurs entre-temps).
  const ready = missingCount === 0
  // Le refus d'une chasse incomplète disparaît quand elle a été complétée depuis (étape ajoutée,
  // description enregistrée), pas avant que la liste du 409 soit affichée.
  const outdated = error?.incomplete && ready && hunt.updatedAt !== error.huntUpdatedAt
  const visibleError = outdated ? null : error

  function openConfirmation() {
    setError(null)
    setConfirming(true)
  }

  function cancel() {
    // Pendant l'envoi, la fenêtre reste ouverte : c'est la réponse qui décide de la suite.
    if (!pending) setConfirming(false)
  }

  const publish = () =>
    exclusive(async () => {
      const key = organizerHuntQueryKey(hunt.id)
      try {
        const published = await publishOrganizerHunt(hunt.id)
        queryClient.setQueryData(key, published)
        void queryClient.invalidateQueries({ queryKey: organizerHuntsQueryKey, exact: true })
        // Maquettes E-08 et P-13 : retour au tableau de bord, qui annonce la publication.
        const state: DashboardState = { published: published.title }
        navigate(HOME_PATHS.ORGANISATEUR, { state })
      } catch (caught) {
        const missing = publicationMissing(caught)
        setConfirming(false)
        setError({
          message: getErrorMessage(caught),
          incomplete: missing !== undefined,
          huntUpdatedAt: hunt.updatedAt,
        })
        // Le bouton Publier devient inactif ou disparaît : le focus va au message.
        focusWhen(
          () => true,
          () => feedbackRef.current,
        )
        if (!(caught instanceof ApiError) || caught.status !== 409) return
        // RG-05 : la liste du 409 s'affiche tout de suite, puis la chasse est relue (RG-12),
        // déjà publiée ou clôturée par exemple.
        if (missing) {
          queryClient.setQueryData<OrganizerHunt>(
            key,
            (current) => current && { ...current, missing },
          )
        }
        void queryClient.invalidateQueries({ queryKey: organizerHuntsQueryKey, exact: true })
        void queryClient.invalidateQueries({ queryKey: key })
      }
    })

  return (
    <Card as="section" aria-labelledby="hunt-publication-title" className="hunt-editor__aside">
      <h2 id="hunt-publication-title">Publication</h2>
      {visibleError && (
        <div ref={feedbackRef} className="hunt-editor__publication-feedback" tabIndex={-1}>
          <Message tone="error" title={visibleError.message} />
        </div>
      )}
      {hunt.status === 'BROUILLON' ? (
        <>
          <p>Pour publier, la chasse doit avoir :</p>
          <ul className="hunt-editor__checklist">
            {lines.map((line) => (
              <ChecklistItem key={line.key} line={line} hunt={hunt} />
            ))}
          </ul>
          <Button
            fullWidth
            icon={Globe}
            disabled={!ready}
            aria-describedby={helpId}
            onClick={openConfirmation}
          >
            Publier
          </Button>
          <p id={helpId} className="text-sm text-muted">
            {publicationHelp(missingCount)}
          </p>
          <p className="text-sm text-muted">Après publication, le badge ne sera plus modifiable.</p>
        </>
      ) : (
        <PublishedStatus hunt={hunt} />
      )}
      {/* Fenêtre de la maquette E-09 (état publication) : Annuler reçoit le focus. */}
      <Modal
        open={confirming}
        onClose={cancel}
        title={`Publier «${NBSP}${hunt.title}${NBSP}»${NBSP}?`}
        actions={
          <>
            <Button variant="secondary" onClick={cancel}>
              Annuler
            </Button>
            <Button icon={Globe} busy={pending} onClick={() => void publish()}>
              Publier la chasse
            </Button>
          </>
        }
      >
        {/* RG-20 : le badge est figé dès la publication ; l'API refuse aussi toute écriture d'étape. */}
        <p>Après publication, le libellé du badge et les étapes ne seront plus modifiables.</p>
        <p>La chasse apparaîtra dans le catalogue des joueurs.</p>
      </Modal>
    </Card>
  )
}
