import Trash2 from 'lucide-react/icons/trash-2'
import type { OrganizerStep } from '../../api/organizerSteps'
import { Button, Modal } from '../../components/ui'

const NBSP = '\u00a0'

interface DeleteStepModalProps {
  /** Étape à supprimer ; null : fenêtre fermée. */
  step: OrganizerStep | null
  busy: boolean
  onCancel: () => void
  onConfirm: () => void
}

/** Confirmation de la suppression d'une étape (EF-014) : Annuler reçoit le focus. */
export function DeleteStepModal({ step, busy, onCancel, onConfirm }: DeleteStepModalProps) {
  return (
    <Modal
      open={step !== null}
      onClose={onCancel}
      title={`Supprimer l'étape ${step?.position ?? ''}${NBSP}?`}
      actions={
        <>
          <Button variant="secondary" onClick={onCancel}>
            Annuler
          </Button>
          <Button variant="danger" icon={Trash2} busy={busy} onClick={onConfirm}>
            Supprimer l'étape
          </Button>
        </>
      }
    >
      <p>
        {`«${NBSP}${step?.title ?? ''}${NBSP}» sera supprimée. Les étapes suivantes remonteront d'une position.`}
      </p>
    </Modal>
  )
}
