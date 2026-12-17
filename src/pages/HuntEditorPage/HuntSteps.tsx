import { useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'
import { ApiError, getErrorMessage, getFieldErrors } from '../../api/errors'
import {
  organizerHuntQueryKey,
  organizerHuntsQueryKey,
  type OrganizerHunt,
} from '../../api/organizerHunts'
import {
  createStep,
  deleteStep,
  reorderSteps,
  updateStep,
  type OrganizerStep,
  type StepRequest,
} from '../../api/organizerSteps'
import { Card, Message } from '../../components/ui'
import { DeleteStepModal } from './DeleteStepModal'
import { StepForm } from './StepForm'
import { StepRow, type StepAction } from './StepRow'
import { NewStep } from './NewStep'
import { STEPS_TITLE_ID } from './publication'
import { MAX_STEPS, isStepsLimitError } from './stepForm'
import { usePendingFocus } from './usePendingFocus'
import { useWriteLock } from './useWriteLock'
import './HuntSteps.css'

/** Un seul formulaire d'étape ouvert à la fois : ajout en fin de liste ou modification d'une étape. */
type Editing = { kind: 'add' } | { kind: 'edit'; stepId: string } | null

interface Notice {
  tone: 'success' | 'error'
  title: string
  text?: string
}

const ORDER_ERROR = "L'ordre des étapes a changé entre-temps, la liste a été rechargée. Réessayez."
const STEP_GONE = "Cette étape ou cette chasse n'existe plus. La page a été rechargée."
const FORM_OPEN_HELP = "Enregistrez ou annulez l'étape en cours avant d'en modifier une autre."

function enabled(element: HTMLElement | null | undefined) {
  return element instanceof HTMLButtonElement && !element.disabled ? element : null
}

/** Étapes d'une chasse dans E-09 : liste, ajout, modification, suppression et ordre (EF-013, EF-014). */
export function HuntSteps({ hunt }: { hunt: OrganizerHunt }) {
  const queryClient = useQueryClient()
  const rootRef = useRef<HTMLDivElement>(null)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const helpId = useId()
  const { pending, exclusive } = useWriteLock()
  const [editing, setEditing] = useState<Editing>(null)
  const [deleting, setDeleting] = useState<OrganizerStep | null>(null)
  const [locked, setLocked] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [announcement, setAnnouncement] = useState({ id: 0, text: '' })

  const steps = [...hunt.steps].sort((a, b) => a.position - b.position)
  // Seul un brouillon accepte des écritures ; un 409 (RG-06) bascule aussi la liste en lecture seule.
  const readOnly = locked || hunt.status !== 'BROUILLON'
  const formOpen = editing !== null && !readOnly

  // Après une écriture, la chasse est relue : le focus attend que la liste affichée soit à jour.
  const focusWhen = usePendingFocus(steps)

  const find = (selector: string) => rootRef.current?.querySelector<HTMLElement>(selector)
  const stepButton = (stepId: string, action: StepAction) =>
    find(`[data-step-id="${stepId}"] [data-action="${action}"]`)
  const addButton = () => find('[data-action="add"]')
  const lastEditButton = () => {
    const rows = rootRef.current?.querySelectorAll<HTMLElement>('.hunt-steps__list > li')
    return rows?.[rows.length - 1]?.querySelector<HTMLElement>('[data-action="edit"]')
  }

  /** RG-12 : après chaque écriture, la chasse (étapes, manques, date) est relue à l'API. */
  async function refresh() {
    void queryClient.invalidateQueries({ queryKey: organizerHuntsQueryKey, exact: true })
    const key = organizerHuntQueryKey(hunt.id)
    await queryClient.invalidateQueries({ queryKey: key })
    return queryClient.getQueryState(key)?.status !== 'error'
  }

  /** Focus après relecture ; si elle a échoué, la liste ne changera pas : on ne l'attend pas. */
  function focusAfter(
    refreshed: boolean,
    ready: Parameters<typeof focusWhen>[0],
    target: Parameters<typeof focusWhen>[1],
  ) {
    focusWhen(refreshed ? ready : () => true, target)
  }

  function announce(text: string) {
    setAnnouncement((previous) => ({ id: previous.id + 1, text }))
  }

  function showError(title: string) {
    setNotice({ tone: 'error', title })
    focusWhen(
      () => true,
      () => feedbackRef.current,
    )
  }

  /**
   * Erreurs qui ferment le formulaire : 409 (chasse plus en brouillon, RG-06), qui passe en lecture
   * seule, et 404 (étape ou chasse disparue). Renvoie false pour les autres, affichées sur place.
   */
  function handleWriteError(error: unknown): boolean {
    if (!(error instanceof ApiError)) return false
    const conflict = error.status === 409
    if (!conflict && error.status !== 404) return false
    if (conflict) setLocked(true)
    setEditing(null)
    setDeleting(null)
    showError(conflict ? getErrorMessage(error) : STEP_GONE)
    void refresh()
    return true
  }

  function openForm(next: NonNullable<Editing>) {
    setNotice(null)
    setEditing(next)
    focusWhen(
      () => true,
      () => find('.step-form input'),
    )
  }

  function closeForm() {
    const current = editing
    setEditing(null)
    // Le focus revient au bouton qui a ouvert le formulaire.
    focusWhen(
      () => true,
      () =>
        current?.kind === 'edit'
          ? stepButton(current.stepId, 'edit')
          : (enabled(addButton()) ?? lastEditButton()),
    )
  }

  const saveNew = (body: StepRequest) =>
    exclusive(async () => {
      try {
        const created = await createStep(hunt.id, body)
        const refreshed = await refresh()
        setEditing(null)
        announce(`Étape ${created.position} ajoutée`)
        // Retour au bouton d'ajout pour enchaîner, ou à la nouvelle étape s'il est devenu inactif.
        focusAfter(
          refreshed,
          (list) => list.some((step) => step.id === created.id),
          () => enabled(addButton()) ?? stepButton(created.id, 'edit') ?? lastEditButton(),
        )
      } catch (error) {
        if (handleWriteError(error)) return
        if (isStepsLimitError(error)) void refresh()
        throw error
      }
    })

  const saveEdit = (step: OrganizerStep, body: StepRequest) =>
    exclusive(async () => {
      try {
        await updateStep(hunt.id, step.id, body)
        const refreshed = await refresh()
        setEditing(null)
        announce(`Étape ${step.position} enregistrée`)
        focusAfter(
          refreshed,
          () => true,
          () => stepButton(step.id, 'edit'),
        )
      } catch (error) {
        if (!handleWriteError(error)) throw error
      }
    })

  /** RG-09 : Monter et Descendre échangent l'étape avec sa voisine, sans glisser-déposer. */
  const move = (step: OrganizerStep, offset: -1 | 1) =>
    exclusive(async () => {
      const index = steps.findIndex((item) => item.id === step.id)
      const neighbour = steps[index + offset]
      if (!neighbour) return
      const stepIds = steps.map((item) => item.id)
      stepIds[index] = neighbour.id
      stepIds[index + offset] = step.id
      setNotice(null)
      try {
        const ordered = await reorderSteps(hunt.id, { stepIds })
        const position = ordered.find((item) => item.id === step.id)?.position ?? index + offset + 1
        const refreshed = await refresh()
        announce(`Étape « ${step.title} » déplacée en position ${position}`)
        // Le focus reste sur le bouton utilisé, à la nouvelle place ; s'il devient inactif, sur l'autre.
        const [same, other]: StepAction[] = offset < 0 ? ['up', 'down'] : ['down', 'up']
        focusAfter(
          refreshed,
          (list) => list.find((item) => item.id === step.id)?.position === position,
          () => enabled(stepButton(step.id, same)) ?? stepButton(step.id, other),
        )
      } catch (error) {
        if (handleWriteError(error)) return
        // Seul un 400 sur stepIds dit que l'ordre a changé ailleurs ; sinon message standard.
        const stale = error instanceof ApiError && getFieldErrors(error).stepIds !== undefined
        setNotice({ tone: 'error', title: stale ? ORDER_ERROR : getErrorMessage(error) })
        if (stale) void refresh()
      }
    })

  const confirmDelete = () =>
    exclusive(async () => {
      const step = deleting
      if (!step) return
      try {
        await deleteStep(hunt.id, step.id)
        const refreshed = await refresh()
        setDeleting(null)
        setNotice({
          tone: 'success',
          title: `Étape ${step.position} supprimée`,
          text:
            step.position < steps.length ? 'Les étapes suivantes ont été renumérotées.' : undefined,
        })
        focusAfter(
          refreshed,
          (list) => !list.some((item) => item.id === step.id),
          () => feedbackRef.current,
        )
      } catch (error) {
        if (!handleWriteError(error)) {
          setDeleting(null)
          showError(getErrorMessage(error))
        }
      }
    })

  function handleAction(step: OrganizerStep, action: StepAction) {
    if (action === 'up' || action === 'down') {
      void move(step, action === 'up' ? -1 : 1)
    } else if (action === 'delete') {
      setNotice(null)
      setDeleting(step)
    } else if (editing?.kind === 'edit' && editing.stepId === step.id) {
      closeForm()
    } else {
      openForm({ kind: 'edit', stepId: step.id })
    }
  }

  const cancelDelete = () => {
    if (!pending) setDeleting(null)
  }

  return (
    <Card as="section" aria-labelledby={STEPS_TITLE_ID}>
      <div ref={rootRef} className="hunt-steps">
        <div className="hunt-steps__header">
          <h2 id={STEPS_TITLE_ID}>Étapes</h2>
          <span className="text-sm text-muted">
            {steps.length} sur {MAX_STEPS} au maximum
          </span>
        </div>
        <p className="text-sm text-muted">
          {readOnly
            ? 'Lecture seule.'
            : "Utilisez les boutons Monter et Descendre pour changer l'ordre."}{' '}
          La dernière étape est l'objectif final.
        </p>
        {notice && (
          <div ref={feedbackRef} className="hunt-steps__feedback" tabIndex={-1}>
            <Message tone={notice.tone} title={notice.title}>
              {notice.text}
            </Message>
          </div>
        )}
        {/* Annonce des déplacements et enregistrements, sans déplacer le focus. */}
        <p className="visually-hidden" aria-live="polite" aria-atomic="true">
          {announcement.text && <span key={announcement.id}>{announcement.text}</span>}
        </p>
        {steps.length === 0 && editing?.kind !== 'add' && (
          <p className="text-muted">Aucune étape pour l'instant.</p>
        )}
        {steps.length > 0 && (
          <ol className="hunt-steps__list">
            {steps.map((step, index) => {
              const open = !readOnly && editing?.kind === 'edit' && editing.stepId === step.id
              return (
                <StepRow
                  key={step.id}
                  step={step}
                  last={index === steps.length - 1}
                  missing={hunt.missing.filter((item) => item.position === step.position)}
                  readOnly={readOnly}
                  open={open}
                  busy={pending}
                  formOpen={formOpen}
                  helpId={helpId}
                  onAction={(action) => handleAction(step, action)}
                >
                  {open && (
                    <StepForm
                      label={`Modifier l'étape ${step.position}`}
                      step={step}
                      onSave={(body) => saveEdit(step, body)}
                      onCancel={closeForm}
                    />
                  )}
                </StepRow>
              )
            })}
          </ol>
        )}
        {formOpen && (
          <p id={helpId} className="text-sm text-muted">
            {FORM_OPEN_HELP}
          </p>
        )}
        {!readOnly && (
          <NewStep
            adding={editing?.kind === 'add'}
            busy={pending}
            formOpen={formOpen}
            helpId={helpId}
            count={steps.length}
            onOpen={() => openForm({ kind: 'add' })}
            onSave={saveNew}
            onCancel={closeForm}
          />
        )}
      </div>
      <DeleteStepModal
        step={deleting}
        busy={pending}
        onCancel={cancelDelete}
        onConfirm={confirmDelete}
      />
    </Card>
  )
}
