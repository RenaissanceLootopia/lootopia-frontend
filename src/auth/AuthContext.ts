import { createContext } from 'react'
import type { Schema } from '../api/schema'
import type { SessionUser } from '../api/session'

export type Credentials = Schema<'LoginRequest'>

export interface AuthState {
  /**
   * "loading" tant que la session n'a pas été restaurée au démarrage. "unavailable" si l'API n'a pas
   * pu répondre à ce moment-là : la session existe peut-être encore, restore() réessaie.
   */
  status: 'loading' | 'authenticated' | 'anonymous' | 'unavailable'
  user: SessionUser | null
  /** L'API a refusé de prolonger la session (RG-24). Vrai jusqu'à la connexion suivante. */
  sessionExpired: boolean
  /** Raison du statut "unavailable". */
  restoreError: unknown
  restore: () => void
  login: (credentials: Credentials) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)
