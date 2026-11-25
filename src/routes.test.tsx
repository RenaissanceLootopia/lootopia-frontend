import { useQuery } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './api/httpClient'
import { createQueryClient } from './api/queryClient'
import { session } from './api/session'
import { ErrorMessage } from './components/ErrorMessage/ErrorMessage'
import { fakeAccessToken, jsonResponse, renderRoute } from './test/renderRoute'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
})

function signIn(role: 'JOUEUR' | 'ORGANISATEUR') {
  session.setTokens({ accessToken: fakeAccessToken({ sub: 'u1', role }), refreshToken: 'r1' })
}

describe('routes', () => {
  it("affiche l'accueil avec un lien d'évitement vers le contenu", () => {
    renderRoute('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Bienvenue sur Lootopia' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Aller au contenu' })).toHaveAttribute(
      'href',
      '#contenu',
    )
  })

  it('affiche une page introuvable pour une adresse inconnue', () => {
    renderRoute('/adresse-inconnue')
    expect(screen.getByRole('heading', { level: 1, name: 'Page introuvable' })).toBeVisible()
  })

  it('renvoie un visiteur non connecté vers /connexion', () => {
    const router = renderRoute('/mon-espace')
    expect(router.state.location.pathname).toBe('/connexion')
    expect(screen.getByRole('heading', { level: 1, name: 'Connexion' })).toBeVisible()
  })

  it('refuse une page Organisateur à un Joueur', () => {
    signIn('JOUEUR')
    renderRoute('/organisateur')
    expect(screen.getByText("Vous n'avez pas accès à cette page")).toBeVisible()
  })

  it('ouvre la page Organisateur à un Organisateur', () => {
    signIn('ORGANISATEUR')
    renderRoute('/organisateur')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Tableau de bord Organisateur' }),
    ).toBeVisible()
  })

  it('restaure la session au rechargement grâce au jeton de rafraîchissement', async () => {
    localStorage.setItem('lootopia.refreshToken', 'r1')
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        accessToken: fakeAccessToken({ sub: 'u1', role: 'JOUEUR' }),
        refreshToken: 'r2',
      }),
    )
    renderRoute('/mon-espace')
    expect(await screen.findByRole('heading', { level: 1, name: 'Mon espace' })).toBeVisible()
  })

  it('déconnecte même quand l’API ne répond pas', async () => {
    signIn('JOUEUR')
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    const router = renderRoute('/mon-espace')

    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }))
    expect(router.state.location.pathname).toBe('/connexion')
    expect(session.getRefreshToken()).toBeNull()
  })
})

describe("quand l'API est coupée", () => {
  function HuntsProbe() {
    const query = useQuery({ queryKey: ['hunts'], queryFn: () => apiRequest('/hunts') })
    return query.isError ? <ErrorMessage error={query.error} /> : <p>Chargement…</p>
  }

  it('affiche le message réseau au lieu d’une page blanche', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    render(
      <QueryClientProvider client={createQueryClient()}>
        <HuntsProbe />
      </QueryClientProvider>,
    )
    // Une coupure réseau est retentée une fois (environ 1 s) avant d'afficher l'erreur.
    expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent(
      'Connexion impossible, vérifiez votre réseau ou réessayez dans une minute',
    )
  })
})
