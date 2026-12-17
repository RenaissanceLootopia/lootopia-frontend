import { apiRequest } from './httpClient'
import type { Schema } from './schema'

/**
 * Chasse du catalogue Joueur, GET /api/hunts. Le contrat déclare location en chaîne, mais l'API
 * renvoie null pour une chasse sans lieu : le lire avec un test de présence.
 */
export type CatalogHunt = Schema<'CatalogHuntResponse'>

export const catalogQueryKey = ['catalog', 'hunts'] as const

/**
 * EF-020 : chasses publiées, les plus récemment publiées d'abord. RG-07 et RG-16 : c'est l'API qui
 * écarte brouillons et chasses clôturées et ne renvoie rien des étapes, le front ne filtre rien.
 */
export function fetchCatalog(signal?: AbortSignal) {
  return apiRequest<CatalogHunt[]>('/hunts', { signal })
}
