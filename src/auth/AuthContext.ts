import { createContext } from 'react'
import type { SessionUser } from '../api/session'

export interface AuthState {
  /** "loading" tant que la session n'a pas été restaurée au démarrage. */
  status: 'loading' | 'authenticated' | 'anonymous'
  user: SessionUser | null
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)
