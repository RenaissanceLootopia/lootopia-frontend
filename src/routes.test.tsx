import { useQuery } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from './api/httpClient'
import { createQueryClient } from './api/queryClient'
import { ErrorMessage } from './components/ErrorMessage/ErrorMessage'
import { renderRoute, signIn } from './test/renderRoute'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
})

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
    renderRoute('/organisateur/chasses')
    expect(screen.getByText("Vous n'avez pas accès à cette page")).toBeVisible()
  })

  it('refuse à un Joueur toutes les adresses sous /organisateur', () => {
    signIn('JOUEUR')
    renderRoute('/organisateur')
    expect(screen.getByText("Vous n'avez pas accès à cette page")).toBeVisible()
  })

  it('ouvre la page Organisateur à un Organisateur', () => {
    signIn('ORGANISATEUR')
    renderRoute('/organisateur/chasses')
    expect(screen.getByRole('heading', { level: 1, name: 'Mes chasses' })).toBeVisible()
  })

  it('mène de /organisateur à la liste des chasses', () => {
    signIn('ORGANISATEUR')
    const router = renderRoute('/organisateur')
    expect(router.state.location.pathname).toBe('/organisateur/chasses')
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
