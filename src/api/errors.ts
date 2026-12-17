import type { Schema } from './schema'

/**
 * Corps d'erreur RFC 9457 renvoyé par l'API (ADR-003). Partiel : un corps illisible ou absent
 * (proxy, panne) ne laisse que le code HTTP.
 */
export type ProblemDetail = Partial<Schema<'ProblemDetail'>>

export class ApiError extends Error {
  readonly kind: 'http' | 'network'
  readonly status?: number
  readonly problem?: ProblemDetail

  constructor(kind: 'http' | 'network', status?: number, problem?: ProblemDetail) {
    super(kind === 'network' ? 'Erreur réseau' : `Erreur HTTP ${status}`)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
    this.problem = problem
  }
}

export function isNetworkError(error: unknown): boolean {
  return error instanceof ApiError && error.kind === 'network'
}

/** Un 4xx ne changera pas en redemandant ; une coupure réseau ou une panne du serveur, peut-être. */
export function canRetry(error: unknown): boolean {
  return isNetworkError(error) || (error instanceof ApiError && (error.status ?? 0) >= 500)
}

export const MESSAGES = {
  network: 'Connexion impossible, vérifiez votre réseau ou réessayez dans une minute',
  validation: 'Certains champs ne sont pas valides, corrigez-les puis réessayez.',
  invalidCredentials: 'E-mail ou mot de passe incorrect',
  sessionExpired: 'Votre session a expiré, reconnectez-vous.',
  forbidden: "Vous n'avez pas accès à cette page",
  notFound: "Cette chasse n'existe pas ou n'est plus disponible",
  conflict: "L'action n'a pas pu aboutir, rechargez la page puis réessayez.",
  tooManyAttempts: 'Trop de tentatives, réessayez plus tard.',
  loginLocked: 'Trop de tentatives, réessayez dans quelques minutes',
  internal: 'Une erreur est survenue, réessayez plus tard',
} as const

const TYPE_BY_STATUS: Record<number, string> = {
  400: '/errors/validation',
  401: '/errors/unauthenticated',
  403: '/errors/forbidden',
  404: '/errors/not-found',
  409: '/errors/conflict',
  429: '/errors/too-many-attempts',
}

function formatDelay(seconds: number): string {
  if (seconds < 60) return seconds <= 1 ? '1 seconde' : `${seconds} secondes`
  const minutes = Math.ceil(seconds / 60)
  return minutes === 1 ? '1 minute' : `${minutes} minutes`
}

interface ErrorMessageOptions {
  /**
   * Sur l'écran de connexion, un 401 veut dire identifiants faux et non session expirée, et un 429
   * un blocage de quelques minutes (RG-23).
   */
  context?: 'login'
}

/**
 * Traduit n'importe quelle erreur en message pour l'utilisateur, d'après DOC-02 §8.
 * Seul le "detail" des 409 est affiché tel quel : l'API l'écrit en français pour ce cas (ADR-003).
 */
export function getErrorMessage(error: unknown, options: ErrorMessageOptions = {}): string {
  if (!(error instanceof ApiError)) return MESSAGES.internal
  if (error.kind === 'network') return MESSAGES.network

  const type = error.problem?.type ?? (error.status ? TYPE_BY_STATUS[error.status] : undefined)
  switch (type) {
    case '/errors/validation':
      return MESSAGES.validation
    case '/errors/unauthenticated':
      return options.context === 'login' ? MESSAGES.invalidCredentials : MESSAGES.sessionExpired
    case '/errors/forbidden':
      return MESSAGES.forbidden
    case '/errors/not-found':
      return MESSAGES.notFound
    case '/errors/conflict':
      return error.problem?.detail?.trim() || MESSAGES.conflict
    case '/errors/too-many-attempts': {
      const seconds = error.problem?.retryAfterSeconds
      if (seconds && seconds > 0) {
        return `Trop de tentatives, réessayez dans ${formatDelay(seconds)}.`
      }
      return options.context === 'login' ? MESSAGES.loginLocked : MESSAGES.tooManyAttempts
    }
    default:
      return MESSAGES.internal
  }
}

/** Messages par champ d'un 400, pour les afficher sous chaque champ du formulaire. */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.problem?.errors) return {}
  const fields: Record<string, string> = {}
  for (const { field, message } of error.problem.errors) {
    fields[field] ??= message
  }
  return fields
}

/** Messages d'un 400 pour les seuls champs nommés d'un formulaire ; les autres champs sont ignorés. */
export function pickFieldErrors<Name extends string>(
  error: unknown,
  names: readonly Name[],
): Partial<Record<Name, string>> {
  const fields = getFieldErrors(error)
  const picked: Partial<Record<Name, string>> = {}
  for (const name of names) {
    if (fields[name]) picked[name] = fields[name]
  }
  return picked
}
