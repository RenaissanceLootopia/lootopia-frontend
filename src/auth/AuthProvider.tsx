import { useQueryClient } from '@tanstack/react-query'
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { apiRequest, refreshSession } from '../api/httpClient'
import { decodeAccessToken, session } from '../api/session'
import { AuthContext, type AuthState } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const accessToken = useSyncExternalStore(session.subscribe, session.getAccessToken)
  const user = useMemo(() => decodeAccessToken(accessToken), [accessToken])
  const [restoring, setRestoring] = useState(() => !accessToken && !!session.getRefreshToken())

  // Après un rechargement, le jeton d'accès (gardé en mémoire) est perdu : on le redemande.
  useEffect(() => {
    if (!restoring) return
    refreshSession()
      .then((ok) => {
        if (!ok) session.clear()
      })
      .catch(() => {
        // API injoignable : on garde le jeton de rafraîchissement pour une prochaine tentative.
      })
      .finally(() => setRestoring(false))
  }, [restoring])

  const logout = useCallback(async () => {
    const refreshToken = session.getRefreshToken()
    try {
      if (refreshToken) await apiRequest('/auth/logout', { method: 'POST', body: { refreshToken } })
    } catch {
      // La déconnexion doit toujours réussir côté client, même si l'API ne répond pas.
    } finally {
      session.clear()
      queryClient.clear()
    }
  }, [queryClient])

  const value = useMemo<AuthState>(
    () => ({
      status: restoring ? 'loading' : user ? 'authenticated' : 'anonymous',
      user,
      logout,
    }),
    [restoring, user, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
