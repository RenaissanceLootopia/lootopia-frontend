import { getFieldErrors, pickFieldErrors } from '../../api/errors'
import { optionalText, type MissingItem } from '../../api/organizerHunts'
import type { OrganizerStep, StepRequest, StepType } from '../../api/organizerSteps'

/** Saisie du formulaire d'une étape, telle que l'Organisateur la tape ; type vide tant qu'il n'est pas choisi. */
export interface StepFormValues {
  title: string
  hint: string
  type: StepType | ''
  expectedAnswer: string
}

export type StepFieldName = keyof StepFormValues
export type StepFieldErrors = Partial<Record<StepFieldName, string>>

const FIELD_NAMES: StepFieldName[] = ['title', 'hint', 'type', 'expectedAnswer']

// RG-26 : longueurs maximales d'une étape et nombre maximal d'étapes d'une chasse.
export const STEP_MAX_LENGTHS = {
  title: 100,
  hint: 500,
  expectedAnswer: 100,
} as const satisfies Partial<Record<StepFieldName, number>>

export const MAX_STEPS = 20
export const STEPS_LIMIT_MESSAGE = 'Une chasse compte au plus 20 étapes'

// RG-19 : les deux types d'étape.
export const STEP_TYPE_LABELS: Record<StepType, string> = {
  ENIGME: 'Énigme',
  CODE_LIEU: 'Code de lieu',
}

export function toStepValues(step?: OrganizerStep): StepFormValues {
  return {
    title: step?.title ?? '',
    hint: optionalText(step?.hint),
    type: step?.type ?? '',
    expectedAnswer: optionalText(step?.expectedAnswer),
  }
}

// RG-26 : contrôles avant l'envoi pour éviter un aller-retour inutile, l'API reste l'arbitre final.
export function validateStep(values: StepFormValues): StepFieldErrors {
  const errors: StepFieldErrors = {}
  for (const name of ['title', 'hint', 'expectedAnswer'] as const) {
    // Longueur de la valeur brute, espaces compris, comme le compteur affiché sous le champ.
    if (values[name].length > STEP_MAX_LENGTHS[name]) {
      errors[name] = `${STEP_MAX_LENGTHS[name]} caractères au maximum`
    }
  }
  if (!values.title.trim()) errors.title = "Saisissez le titre de l'étape"
  return errors
}

/**
 * Corps complet envoyé à l'API : un champ facultatif vide est omis, ce qui l'efface. La réponse
 * attendue part telle que saisie, sans changer la casse ni les accents : c'est l'API qui retire
 * les espaces aux extrémités (RG-10).
 */
export function toStepRequest(values: StepFormValues): StepRequest {
  const hint = values.hint.trim()
  const hasAnswer = values.expectedAnswer.trim() !== ''
  return {
    title: values.title.trim(),
    ...(hint && { hint }),
    ...(values.type && { type: values.type }),
    ...(hasAnswer && { expectedAnswer: values.expectedAnswer }),
  }
}

/** Erreurs 400 de l'API rangées sous les champs de l'étape (même nom que dans StepRequest). */
export function mapStepFieldErrors(error: unknown): StepFieldErrors {
  return pickFieldErrors(error, FIELD_NAMES)
}

/** RG-26 : l'API refuse une 21e étape par un 400 sur le champ « steps ». */
export function isStepsLimitError(error: unknown): boolean {
  return getFieldErrors(error).steps !== undefined
}

const MISSING_LABELS: Record<string, string> = {
  STEP_HINT_MISSING: 'Indice manquant',
  STEP_TYPE_MISSING: 'Type manquant',
  STEP_ANSWER_MISSING: 'Réponse attendue manquante',
}

/** Ce qui manque à une étape pour publier, sous sa ligne ; code inconnu : message de l'API. */
export function stepMissingLabel(item: MissingItem): string {
  return MISSING_LABELS[item.code] ?? item.message.trim().replace(/\.$/, '')
}
