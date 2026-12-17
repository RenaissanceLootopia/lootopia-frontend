import type { OrganizerHuntStatus } from '../api/organizerHunts'
import type { HuntStatus } from './ui'

/** Pastille de la charte pour chaque statut de chasse de l'API (E-08, E-09). */
export const STATUS_PILLS: Record<OrganizerHuntStatus, HuntStatus> = {
  BROUILLON: 'draft',
  PUBLIEE: 'published',
  CLOTUREE: 'closed',
}

/** Unité après un nombre d'étapes : « 1 étape », « 5 étapes » (E-03, E-08). */
export function stepUnit(count: number) {
  return count > 1 ? 'étapes' : 'étape'
}

/** Date courte des maquettes, « 24 nov. 2026 ». */
export const DATE_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
