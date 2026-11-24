export type Role = 'JOUEUR' | 'ORGANISATEUR'

export interface SessionUser {
  id: string
  role: Role
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

const REFRESH_TOKEN_KEY = 'lootopia.refreshToken'

// ADR-002 : jeton d'accès en mémoire seulement, jeton de rafraîchissement dans le localStorage.
let accessToken: string | null = null
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) listener()
}

function readStorage(): string | null {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY)
  } catch {
    return null
  }
}

function writeStorage(value: string | null) {
  try {
    if (value) localStorage.setItem(REFRESH_TOKEN_KEY, value)
    else localStorage.removeItem(REFRESH_TOKEN_KEY)
  } catch {
    // Stockage indisponible (navigation privée stricte) : la session durera jusqu'au rechargement.
  }
}

export const session = {
  getAccessToken: () => accessToken,
  getRefreshToken: readStorage,
  setTokens(tokens: AuthTokens) {
    accessToken = tokens.accessToken
    writeStorage(tokens.refreshToken)
    notify()
  },
  clear() {
    accessToken = null
    writeStorage(null)
    notify()
  },
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

/**
 * Lit l'identifiant et le rôle dans le jeton d'accès, pour l'affichage seulement.
 * La signature n'est pas vérifiée ici : l'API reste seule juge des droits.
 */
export function decodeAccessToken(token: string | null): SessionUser | null {
  if (!token) return null
  try {
    const payload = token.split('.')[1]
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const claims: unknown = JSON.parse(json)
    if (typeof claims !== 'object' || claims === null) return null
    const { sub, role } = claims as { sub?: unknown; role?: unknown }
    if (typeof sub !== 'string' || (role !== 'JOUEUR' && role !== 'ORGANISATEUR')) return null
    return { id: sub, role }
  } catch {
    return null
  }
}
