import { apiRequest } from './httpClient'

export type OrganizerHuntStatus = 'BROUILLON' | 'PUBLIEE' | 'CLOTUREE'

/** Ce qui manque encore pour publier une chasse ; position désigne une étape. */
export interface MissingItem {
  /** Codes connus de l'API ; toute autre valeur reste acceptée. */
  code:
    | 'DESCRIPTION_MISSING'
    | 'NOT_ENOUGH_STEPS'
    | 'STEP_HINT_MISSING'
    | 'STEP_TYPE_MISSING'
    | 'STEP_ANSWER_MISSING'
    | (string & {})
  message: string
  position?: number
}

/** Résumé d'une chasse dans GET /api/organizer/hunts (dates ISO 8601 en UTC). */
export interface OrganizerHuntSummary {
  id: string
  title: string
  location: string | null
  status: OrganizerHuntStatus
  stepCount: number
  updatedAt: string
  publishedAt: string | null
  closedAt: string | null
  /** Vide quand la chasse est publiable, toujours vide une fois publiée ou clôturée. */
  missing: MissingItem[]
}

export const organizerHuntsQueryKey = ['organizer', 'hunts'] as const

/**
 * Chasses de l'Organisateur connecté, de la plus récemment modifiée à la plus ancienne.
 * RG-04 : c'est l'API qui ne renvoie que ses chasses, le front n'applique aucun filtre.
 */
export function fetchOrganizerHunts(signal?: AbortSignal) {
  return apiRequest<OrganizerHuntSummary[]>('/organizer/hunts', { signal })
}

const STEP_LABELS: Record<string, (position: number) => string> = {
  STEP_HINT_MISSING: (position) => `indice de l'étape ${position}`,
  STEP_TYPE_MISSING: (position) => `type de l'étape ${position}`,
  STEP_ANSWER_MISSING: (position) => `réponse attendue de l'étape ${position}`,
}

/**
 * Libellé court d'un manque (« description », « indice de l'étape 2 »), pour la liste
 * « À compléter ». Code inconnu ou étape sans position : on reprend le message de l'API,
 * sans point final et en minuscule initiale.
 */
export function missingLabel(item: MissingItem): string {
  if (item.code === 'DESCRIPTION_MISSING') return 'description'
  if (item.code === 'NOT_ENOUGH_STEPS') return 'au moins 2 étapes'
  const stepLabel = STEP_LABELS[item.code]
  if (stepLabel && item.position !== undefined) return stepLabel(item.position)
  const message = item.message.trim().replace(/\.$/, '')
  return message.charAt(0).toLowerCase() + message.slice(1)
}
