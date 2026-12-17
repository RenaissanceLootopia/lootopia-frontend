import { apiRequest } from './httpClient'
import { huntPath } from './organizerHunts'
import type { Schema } from './schema'

/**
 * Étape d'une chasse vue par son Organisateur (OrganizerHuntResponse.steps, position à partir de 1).
 * Le contrat déclare hint, type et expectedAnswer en valeurs non nulles, mais l'API renvoie null sur
 * un brouillon incomplet : les lire avec optionalText ou un test de présence.
 */
export type OrganizerStep = Schema<'OrganizerStepResponse'>

/** Corps d'ajout et de modification d'une étape ; en brouillon, seul le titre est obligatoire. */
export type StepRequest = Schema<'StepRequest'>

/** Corps du réordonnancement : tous les identifiants d'étapes, dans le nouvel ordre. */
export type StepOrderRequest = Schema<'StepOrderRequest'>

/** RG-19 : énigme ou code de lieu. */
export type StepType = NonNullable<StepRequest['type']>

function stepsPath(huntId: string) {
  return `${huntPath(huntId)}/steps`
}

function stepPath(huntId: string, stepId: string) {
  return `${stepsPath(huntId)}/${encodeURIComponent(stepId)}`
}

/** EF-013 : ajoute l'étape en dernière position ; 400 sur le champ « steps » au-delà de 20 (RG-26). */
export function createStep(huntId: string, body: StepRequest) {
  return apiRequest<OrganizerStep>(stepsPath(huntId), { method: 'POST', body })
}

/** EF-014 : remplace l'étape (corps complet, un champ absent est effacé), sans changer sa position. */
export function updateStep(huntId: string, stepId: string, body: StepRequest) {
  return apiRequest<OrganizerStep>(stepPath(huntId, stepId), { method: 'PUT', body })
}

/** EF-014 : supprime l'étape, les suivantes remontent d'une position. */
export function deleteStep(huntId: string, stepId: string) {
  return apiRequest<void>(stepPath(huntId, stepId), { method: 'DELETE' })
}

/** RG-09 : enregistre le nouvel ordre et renvoie les étapes dans cet ordre. */
export function reorderSteps(huntId: string, body: StepOrderRequest) {
  return apiRequest<OrganizerStep[]>(`${stepsPath(huntId)}/order`, { method: 'PUT', body })
}
