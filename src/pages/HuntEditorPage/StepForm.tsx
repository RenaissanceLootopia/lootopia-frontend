import Save from 'lucide-react/icons/save'
import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { getErrorMessage } from '../../api/errors'
import type { OrganizerStep, StepRequest, StepType } from '../../api/organizerSteps'
import {
  Button,
  ButtonGroup,
  ChoiceCards,
  Message,
  TextAreaField,
  TextField,
  focusFirstInvalid,
  type ChoiceOption,
} from '../../components/ui'
import {
  STEPS_LIMIT_MESSAGE,
  STEP_MAX_LENGTHS,
  STEP_TYPE_LABELS,
  isStepsLimitError,
  mapStepFieldErrors,
  toStepRequest,
  toStepValues,
  validateStep,
  type StepFieldErrors,
  type StepFieldName,
  type StepFormValues,
} from './stepForm'

const TYPE_OPTIONS: ChoiceOption<StepType>[] = [
  { value: 'ENIGME', title: STEP_TYPE_LABELS.ENIGME, help: "La réponse se déduit de l'indice" },
  {
    value: 'CODE_LIEU',
    title: STEP_TYPE_LABELS.CODE_LIEU,
    help: 'La réponse est un code affiché sur place',
  },
]

const PUBLISH_HELP = 'Nécessaire pour publier.'

interface StepFormProps {
  /** Nom du formulaire : « Ajouter une étape » ou « Modifier l'étape 2 ». */
  label: string
  /** Étape modifiée ; absente pour un ajout. */
  step?: OrganizerStep
  /** Enregistre l'étape ; une erreur levée est affichée dans le formulaire. */
  onSave: (body: StepRequest) => Promise<void>
  onCancel: () => void
}

/** Formulaire d'une étape (EF-013 ajout, EF-014 modification), sous sa ligne ou en fin de liste. */
export function StepForm({ label, step, onSave, onCancel }: StepFormProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState<StepFormValues>(() => toStepValues(step))
  const [errors, setErrors] = useState<StepFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function update<Name extends StepFieldName>(name: Name, value: StepFormValues[Name]) {
    const next = { ...values, [name]: value }
    setValues(next)
    // Une erreur affichée suit la saisie et disparaît dès que la valeur convient.
    setErrors((previous) =>
      previous[name] ? { ...previous, [name]: validateStep(next)[name] } : previous,
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const localErrors = validateStep(values)
    if (Object.keys(localErrors).length > 0) {
      flushSync(() => {
        setErrors(localErrors)
        setFormError(null)
      })
      focusFirstInvalid(formRef.current)
      return
    }
    setErrors({})
    setFormError(null)
    setBusy(true)
    try {
      // En cas de succès, la liste referme le formulaire.
      await onSave(toStepRequest(values))
    } catch (error) {
      const fieldErrors = mapStepFieldErrors(error)
      flushSync(() => {
        setErrors(fieldErrors)
        setFormError(isStepsLimitError(error) ? STEPS_LIMIT_MESSAGE : getErrorMessage(error))
        setBusy(false)
      })
      if (!focusFirstInvalid(formRef.current)) errorRef.current?.focus()
    }
  }

  return (
    <form ref={formRef} className="step-form" noValidate aria-label={label} onSubmit={handleSubmit}>
      <div className="hunt-editor__fields">
        <TextField
          className="hunt-editor__wide"
          label="Titre de l'étape"
          name="title"
          autoComplete="off"
          requirement="required"
          maxChars={STEP_MAX_LENGTHS.title}
          value={values.title}
          onChange={(event) => update('title', event.target.value)}
          error={errors.title}
        />
        <TextAreaField
          className="hunt-editor__wide"
          label="Indice"
          name="hint"
          rows={3}
          help={PUBLISH_HELP}
          maxChars={STEP_MAX_LENGTHS.hint}
          value={values.hint}
          onChange={(event) => update('hint', event.target.value)}
          error={errors.hint}
        />
        <ChoiceCards
          className="hunt-editor__wide"
          legend="Type d'étape"
          name="step-type"
          columns={2}
          options={TYPE_OPTIONS}
          help={PUBLISH_HELP}
          value={values.type}
          onChange={(type) => update('type', type)}
          error={errors.type}
        />
        <TextField
          label="Réponse attendue"
          name="expectedAnswer"
          autoComplete="off"
          spellCheck={false}
          help={`${PUBLISH_HELP} Les majuscules, les accents et les espaces au début et à la fin ne comptent pas.`}
          maxChars={STEP_MAX_LENGTHS.expectedAnswer}
          value={values.expectedAnswer}
          onChange={(event) => update('expectedAnswer', event.target.value)}
          error={errors.expectedAnswer}
        />
      </div>
      {formError && (
        <div ref={errorRef} className="hunt-steps__feedback" tabIndex={-1}>
          <Message tone="error" title={formError} />
        </div>
      )}
      <ButtonGroup stack>
        <Button type="submit" variant="secondary" icon={Save} busy={busy}>
          {step ? "Enregistrer l'étape" : "Ajouter l'étape"}
        </Button>
        <Button variant="quiet" disabled={busy} onClick={onCancel}>
          Annuler
        </Button>
      </ButtonGroup>
    </form>
  )
}
