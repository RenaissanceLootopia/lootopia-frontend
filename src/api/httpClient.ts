import { API_URL } from './config'
import { ApiError, type ProblemDetail } from './errors'
import type { Schema } from './schema'
import { session } from './session'

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

let onSessionExpired: () => void = () => {
  window.location.assign('/connexion')
}

/** Permet à l'application de choisir comment renvoyer vers /connexion quand la session est perdue. */
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler
}

async function send(path: string, options: RequestOptions, token: string | null) {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    return await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    // Réseau coupé ou API qui se réveille : fetch échoue sans réponse.
    throw new ApiError('network')
  }
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 204) return undefined as T
  const isJson = response.headers.get('Content-Type')?.includes('json') ?? false
  if (response.ok) return (isJson ? await response.json() : undefined) as T

  let problem: ProblemDetail = { status: response.status }
  if (isJson) {
    try {
      problem = (await response.json()) as ProblemDetail
    } catch {
      // Corps illisible : on garde seulement le code HTTP.
    }
  }
  throw new ApiError('http', response.status, problem)
}

let refreshInFlight: Promise<boolean> | null = null

/**
 * Les onglets partagent le jeton de rafraîchissement, un seul à la fois peut l'échanger. Sans verrou,
 * deux onglets rouverts ensemble présenteraient le même jeton et l'API couperait toutes les sessions
 * du compte (RG-24).
 */
async function withRefreshLock(task: () => Promise<boolean>): Promise<boolean> {
  // Absent hors HTTPS et localhost.
  const locks = navigator.locks as LockManager | undefined
  return locks ? await locks.request('lootopia.refresh', task) : await task()
}

/**
 * Échange le jeton de rafraîchissement contre une nouvelle paire de jetons (rotation, ADR-002).
 * Les appels simultanés partagent le même refresh, sinon le second présenterait un jeton déjà révoqué.
 * Renvoie false si la session est perdue. Une panne de l'API ou du réseau lève une erreur et garde
 * le jeton, qui reste valable.
 */
export function refreshSession(): Promise<boolean> {
  refreshInFlight ??= withRefreshLock(async () => {
    const refreshToken = session.getRefreshToken()
    if (!refreshToken) return false
    const body: Schema<'RefreshRequest'> = { refreshToken }
    const response = await send('/auth/refresh', { method: 'POST', body }, null)
    const refused = response.status === 400 || response.status === 401
    const tokens = refused ? null : await parse<Schema<'LoginResponse'>>(response)
    // Déconnexion pendant l'appel : la réponse ne doit pas rouvrir la session.
    if (session.getRefreshToken() !== refreshToken) return false
    if (!tokens) {
      session.expire()
      return false
    }
    session.setTokens(tokens)
    return true
  }).finally(() => {
    refreshInFlight = null
  })
  return refreshInFlight
}

/** Seul point d'entrée vers l'API : ajoute le jeton, tente un refresh sur un 401 et rejoue une fois. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options, session.getAccessToken())
  if (response.status !== 401 || path.startsWith('/auth/') || !session.getRefreshToken()) {
    return parse<T>(response)
  }

  if (await refreshSession()) {
    return parse<T>(await send(path, options, session.getAccessToken()))
  }

  onSessionExpired()
  return parse<T>(response)
}
