import { ApiError } from './errors'
import { apiRequest } from './httpClient'
import type { Schema } from './schema'

/** Ce qui manque encore pour publier une chasse ; position désigne une étape. */
export type MissingItem = Schema<'MissingItem'>

/** Résumé d'une chasse dans GET /api/organizer/hunts (dates ISO 8601 en UTC). */
export type OrganizerHuntSummary = Schema<'OrganizerHuntSummary'>

export type OrganizerHuntStatus = OrganizerHuntSummary['status']

/**
 * Chasse détaillée renvoyée par GET, POST et PUT /api/organizer/hunts. Le contrat déclare
 * description, location, publishedAt et closedAt en chaîne, mais l'API renvoie null quand ils sont
 * vides : les lire avec optionalText ou un test de présence.
 */
export type OrganizerHunt = Schema<'OrganizerHuntResponse'>

/** Corps de création et de modification (RG-26) ; un champ facultatif absent vaut null. */
export type HuntRequest = Schema<'HuntRequest'>

export const organizerHuntsQueryKey = ['organizer', 'hunts'] as const

export function organizerHuntQueryKey(huntId: string) {
  return [...organizerHuntsQueryKey, huntId] as const
}

/** Texte facultatif de l'API, qui peut valoir null malgré le contrat. */
export function optionalText(value: string | null | undefined): string {
  return value ?? ''
}

/**
 * Chasses de l'Organisateur connecté, de la plus récemment modifiée à la plus ancienne.
 * RG-04 : c'est l'API qui ne renvoie que ses chasses, le front n'applique aucun filtre.
 */
export function fetchOrganizerHunts(signal?: AbortSignal) {
  return apiRequest<OrganizerHuntSummary[]>('/organizer/hunts', { signal })
}

/** Chemin d'une chasse de l'Organisateur, repris par les routes de ses étapes. */
export function huntPath(huntId: string) {
  return `/organizer/hunts/${encodeURIComponent(huntId)}`
}

/** Une chasse de l'Organisateur connecté ; 403 si elle est à un autre (RG-04), 404 si elle n'existe pas. */
export function fetchOrganizerHunt(huntId: string, signal?: AbortSignal) {
  return apiRequest<OrganizerHunt>(huntPath(huntId), { signal })
}

/** EF-011 : crée la chasse en brouillon, sans étape. */
export function createOrganizerHunt(body: HuntRequest) {
  return apiRequest<OrganizerHunt>('/organizer/hunts', { method: 'POST', body })
}

/**
 * EF-012 : remplace les informations de la chasse. 409 si le badge change sur une chasse publiée
 * (RG-20), si sa description est vidée (RG-05) ou si la chasse est clôturée.
 */
export function updateOrganizerHunt(huntId: string, body: HuntRequest) {
  return apiRequest<OrganizerHunt>(huntPath(huntId), { method: 'PUT', body })
}

/**
 * EF-016 (UC-05) : publie le brouillon et renvoie la chasse en PUBLIEE. 409 si elle est incomplète
 * (RG-05, voir publicationMissing), déjà publiée ou clôturée.
 */
export function publishOrganizerHunt(huntId: string) {
  return apiRequest<OrganizerHunt>(`${huntPath(huntId)}/publish`, { method: 'POST' })
}

function isMissingItem(value: unknown): value is MissingItem {
  if (typeof value !== 'object' || value === null) return false
  const { code, message } = value as Record<string, unknown>
  return typeof code === 'string' && typeof message === 'string'
}

/**
 * Manques d'un 409 de publication (RG-05), au format de OrganizerHunt.missing ; undefined pour une
 * autre erreur ou un 409 sans liste (chasse déjà publiée ou clôturée). Le contrat déclare
 * ProblemDetail.missing en liste de chaînes, mais l'API renvoie des objets MissingItem : seuls les
 * éléments qui ont un code et un message sont gardés.
 */
export function publicationMissing(error: unknown): MissingItem[] | undefined {
  if (!(error instanceof ApiError) || error.status !== 409) return undefined
  const missing: unknown = error.problem?.missing
  return Array.isArray(missing) ? missing.filter(isMissingItem) : undefined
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
