import type { OrganizerHuntStatus } from '../api/organizerHunts'
import type { HuntStatus } from './ui'

/** Pastille de la charte pour chaque statut de chasse de l'API (E-08, E-09). */
export const STATUS_PILLS: Record<OrganizerHuntStatus, HuntStatus> = {
  BROUILLON: 'draft',
  PUBLIEE: 'published',
  CLOTUREE: 'closed',
}

/** Date courte des maquettes, « 24 nov. 2026 ». */
export const DATE_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
