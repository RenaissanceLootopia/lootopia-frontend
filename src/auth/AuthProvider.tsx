import { useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { apiRequest } from '../api/httpClient'
import { session, type AuthTokens, type SessionUser } from '../api/session'
import { AuthContext, type AuthState, type Credentials } from './AuthContext'
import { restoreSession } from './restoreSession'

interface LoginResponse extends AuthTokens {
  user: SessionUser
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const user = useSyncExternalStore(session.subscribe, session.getUser)
  const sessionExpired = useSyncExternalStore(session.subscribe, session.isExpired)
  const [restoring, setRestoring] = useState(() => !user && !!session.getRefreshToken())
  const [restoreError, setRestoreError] = useState<unknown>(null)

  useEffect(() => {
    if (!restoring) return
    let ignore = false
    restoreSession()
      .catch((error: unknown) => {
        if (!ignore) setRestoreError(error)
      })
      .finally(() => {
        if (!ignore) setRestoring(false)
      })
    return () => {
      ignore = true
    }
  }, [restoring])

  // La déconnexion a pu se faire dans un autre onglet (storage), ou avant que le bouton retour ne
  // ressorte cette page du cache du navigateur avec son jeton d'accès en mémoire (pageshow).
  useEffect(() => {
    function closeIfSignedOut() {
      if (!session.getAccessToken() || session.getRefreshToken()) return
      session.clear()
      queryClient.clear()
    }
    window.addEventListener('storage', closeIfSignedOut)
    window.addEventListener('pageshow', closeIfSignedOut)
    return () => {
      window.removeEventListener('storage', closeIfSignedOut)
      window.removeEventListener('pageshow', closeIfSignedOut)
    }
  }, [queryClient])

  const restore = useCallback(() => {
    setRestoreError(null)
    setRestoring(true)
  }, [])

  const login = useCallback(
    async (credentials: Credentials) => {
      const response = await apiRequest<LoginResponse>('/auth/login', {
        method: 'POST',
        body: credentials,
      })
      // Une session expirée ne passe pas par logout : le cache peut venir d'un autre compte.
      queryClient.clear()
      setRestoreError(null)
      session.setTokens(response)
      session.setUser(response.user)
    },
    [queryClient],
  )

  const logout = useCallback(async () => {
    const refreshToken = session.getRefreshToken()
    // EF-004 : la session locale se ferme sans attendre l'API, qui peut tarder ou ne pas répondre.
    session.clear()
    queryClient.clear()
    if (!refreshToken) return
    try {
      await apiRequest('/auth/logout', { method: 'POST', body: { refreshToken } })
    } catch {
      // Rien à dire à l'utilisateur : il est déconnecté de cet appareil.
    }
  }, [queryClient])

  const value = useMemo<AuthState>(
    () => ({
      status: user
        ? 'authenticated'
        : restoring
          ? 'loading'
          : restoreError
            ? 'unavailable'
            : 'anonymous',
      user,
      sessionExpired,
      restoreError,
      restore,
      login,
      logout,
    }),
    [user, sessionExpired, restoring, restoreError, restore, login, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
