import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { createQueryClient } from '../api/queryClient'
import { session, type Role, type SessionUser } from '../api/session'
import { AuthProvider } from '../auth/AuthProvider'
import { routes } from '../routes'

export function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <QueryClientProvider client={createQueryClient()}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
  return router
}

export function fakeUser(role: Role): SessionUser {
  return { id: 'u1', pseudo: 'camille_rando', role }
}

/** Ouvre une session en mémoire, comme après une connexion dans cet onglet. */
export function signIn(role: Role) {
  session.setTokens({ accessToken: 'acces-1', refreshToken: 'refresh-1' })
  session.setUser(fakeUser(role))
}

export function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': status >= 400 ? 'application/problem+json' : 'application/json' },
  })
}
