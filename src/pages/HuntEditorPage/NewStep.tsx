import Plus from 'lucide-react/icons/plus'
import { useId } from 'react'
import type { StepRequest } from '../../api/organizerSteps'
import { Button } from '../../components/ui'
import { StepForm } from './StepForm'
import { MAX_STEPS, STEPS_LIMIT_MESSAGE } from './stepForm'

interface NewStepProps {
  /** Formulaire d'ajout ouvert à la place du bouton. */
  adding: boolean
  /** Nombre d'étapes de la chasse. */
  count: number
  /** Une écriture est en cours. */
  busy: boolean
  /** Un formulaire d'étape est ouvert ailleurs. */
  formOpen: boolean
  /** Aide expliquant pourquoi le bouton est inactif quand un formulaire est ouvert. */
  helpId: string
  onOpen: () => void
  onSave: (body: StepRequest) => Promise<void>
  onCancel: () => void
}

/** Bouton « Ajouter une étape » en fin de liste, ou formulaire d'ajout (EF-013) ; 20 au plus (RG-26). */
export function NewStep({
  adding,
  count,
  busy,
  formOpen,
  helpId,
  onOpen,
  onSave,
  onCancel,
}: NewStepProps) {
  const limitId = useId()
  const full = count >= MAX_STEPS

  if (adding) {
    return (
      <div className="step-row step-row--open">
        <span className="step-row__number" aria-hidden="true">
          {count + 1}
        </span>
        <p className="step-row__title">Nouvelle étape</p>
        <StepForm label="Ajouter une étape" onSave={onSave} onCancel={onCancel} />
      </div>
    )
  }
  return (
    <div className="hunt-steps__add">
      <Button
        variant="secondary"
        icon={Plus}
        data-action="add"
        disabled={full || busy || formOpen}
        aria-describedby={full ? limitId : formOpen ? helpId : undefined}
        onClick={onOpen}
      >
        Ajouter une étape
      </Button>
      {full && (
        <p id={limitId} className="text-sm text-muted">
          {STEPS_LIMIT_MESSAGE}
        </p>
      )}
    </div>
  )
}
