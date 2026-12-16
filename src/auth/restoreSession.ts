import { ApiError } from '../api/errors'
import { apiRequest, refreshSession } from '../api/httpClient'
import type { Schema } from '../api/schema'
import { session } from '../api/session'

/**
 * Rouvre la session après un rechargement, sans redemander le mot de passe (EF-003). Si l'API ne
 * répond pas, lève une erreur et garde le jeton de rafraîchissement pour une nouvelle tentative.
 */
export async function restoreSession(): Promise<void> {
  if (!session.getAccessToken() && !(await refreshSession())) return
  try {
    session.setUser(await apiRequest<Schema<'UserResponse'>>('/me'))
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error
    session.expire()
  }
}
