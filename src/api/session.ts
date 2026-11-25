export type Role = 'JOUEUR' | 'ORGANISATEUR'

/** Compte connecté, tel que l'API le renvoie à la connexion et sur GET /api/me. */
export interface SessionUser {
  id: string
  pseudo: string
  role: Role
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

const REFRESH_TOKEN_KEY = 'lootopia.refreshToken'

// ADR-002 : jeton d'accès en mémoire seulement, jeton de rafraîchissement dans le localStorage.
let accessToken: string | null = null
let user: SessionUser | null = null
// RG-24 : l'API a refusé de prolonger la session, l'écran de connexion l'explique.
let expired = false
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

function close(becauseExpired: boolean) {
  accessToken = null
  user = null
  expired = becauseExpired
  writeStorage(null)
  notify()
}

export const session = {
  getAccessToken: () => accessToken,
  getRefreshToken: readStorage,
  getUser: () => user,
  isExpired: () => expired,
  setTokens(tokens: AuthTokens) {
    accessToken = tokens.accessToken
    expired = false
    writeStorage(tokens.refreshToken)
    notify()
  },
  setUser(account: SessionUser) {
    // La session a pu être fermée pendant la lecture du compte.
    if (!accessToken) return
    user = account
    notify()
  },
  clear: () => close(false),
  expire: () => close(true),
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}
