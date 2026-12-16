import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { session } from '../api/session'
import { fakeUser, jsonResponse, renderRoute, signIn } from '../test/renderRoute'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
})

/** Ce qui reste après un rechargement : le jeton de rafraîchissement, rien en mémoire. */
function reloadWithToken(token = 'refresh-1') {
  localStorage.setItem('lootopia.refreshToken', token)
}

function refreshResponse() {
  return jsonResponse({ accessToken: 'acces-2', refreshToken: 'refresh-2' })
}

function pathOf(call: number) {
  return new URL(String(fetchMock.mock.calls[call][0])).pathname.replace(/^\/api/, '')
}

function bodyOf(call: number) {
  return JSON.parse(String(fetchMock.mock.calls[call][1]?.body))
}

describe('session restaurée au chargement (EF-003)', () => {
  it('rafraîchit la session, lit le compte et reste sur la même page', async () => {
    reloadWithToken()
    fetchMock
      .mockResolvedValueOnce(refreshResponse())
      .mockResolvedValueOnce(jsonResponse({ ...fakeUser('JOUEUR'), email: 'camille@exemple.fr' }))
    const router = renderRoute('/mon-espace')

    expect(await screen.findByRole('heading', { level: 1, name: 'Mon espace' })).toBeVisible()
    expect(router.state.location.pathname).toBe('/mon-espace')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(pathOf(0)).toBe('/auth/refresh')
    expect(bodyOf(0)).toEqual({ refreshToken: 'refresh-1' })
    expect(pathOf(1)).toBe('/me')
    expect(fetchMock.mock.calls[1][1]?.headers).toMatchObject({ Authorization: 'Bearer acces-2' })
    expect(session.getRefreshToken()).toBe('refresh-2')
    expect(session.getUser()).toMatchObject({ pseudo: 'camille_rando', role: 'JOUEUR' })
  })

  it("affiche un chargement jusqu'à la lecture du compte, jamais l'écran de connexion", async () => {
    reloadWithToken()
    let answerMe: (response: Response) => void = () => {}
    fetchMock
      .mockResolvedValueOnce(refreshResponse())
      .mockImplementationOnce(() => new Promise<Response>((resolve) => (answerMe = resolve)))
    const router = renderRoute('/mon-espace')

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('status')).toHaveTextContent('Chargement…')
    expect(router.state.location.pathname).toBe('/mon-espace')
    expect(screen.queryByRole('link', { name: 'Se connecter' })).not.toBeInTheDocument()

    answerMe(jsonResponse(fakeUser('JOUEUR')))
    expect(await screen.findByRole('heading', { level: 1, name: 'Mon espace' })).toBeVisible()
  })

  it('sans jeton de rafraîchissement, n’appelle pas l’API', () => {
    const router = renderRoute('/mon-espace')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(router.state.location.pathname).toBe('/connexion')
    expect(screen.queryByText(/Votre session a expiré/)).not.toBeInTheDocument()
  })

  it('un Joueur qui tape une adresse Organisateur voit un refus', async () => {
    reloadWithToken()
    fetchMock
      .mockResolvedValueOnce(refreshResponse())
      .mockResolvedValueOnce(jsonResponse(fakeUser('JOUEUR')))
    renderRoute('/organisateur/chasses')

    expect(await screen.findByText("Vous n'avez pas accès à cette page")).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Mes chasses' })).not.toBeInTheDocument()
  })

  it('jeton refusé (RG-24) : vide la session et demande de se reconnecter', async () => {
    reloadWithToken()
    fetchMock.mockResolvedValueOnce(jsonResponse({ type: '/errors/unauthenticated' }, 401))
    const router = renderRoute('/mon-espace')

    expect(await screen.findByText('Votre session a expiré, reconnectez-vous.')).toBeVisible()
    expect(router.state.location.pathname).toBe('/connexion')
    expect(session.getRefreshToken()).toBeNull()
  })

  it('compte introuvable après le refresh : vide la session', async () => {
    reloadWithToken()
    fetchMock.mockImplementation(async (input) =>
      String(input).endsWith('/auth/refresh')
        ? refreshResponse()
        : jsonResponse({ type: '/errors/unauthenticated' }, 401),
    )
    const router = renderRoute('/mon-espace')

    expect(await screen.findByLabelText('Mot de passe')).toBeVisible()
    expect(router.state.location.pathname).toBe('/connexion')
    expect(session.getRefreshToken()).toBeNull()
  })

  it.each([
    [
      'réseau coupé',
      () => Promise.reject(new TypeError('Failed to fetch')),
      'Connexion impossible, vérifiez votre réseau ou réessayez dans une minute',
    ],
    [
      'serveur en panne',
      () => Promise.resolve(jsonResponse({ status: 503 }, 503)),
      'Une erreur est survenue, réessayez plus tard',
    ],
  ])('%s : garde le jeton et permet de réessayer sur la même page', async (_, answer, message) => {
    reloadWithToken()
    fetchMock
      .mockImplementationOnce(answer)
      .mockResolvedValueOnce(refreshResponse())
      .mockResolvedValueOnce(jsonResponse(fakeUser('JOUEUR')))
    const router = renderRoute('/mon-espace')

    expect(await screen.findByText(message)).toBeVisible()
    expect(session.getRefreshToken()).toBe('refresh-1')

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Mon espace' })).toBeVisible()
    expect(router.state.location.pathname).toBe('/mon-espace')
  })

  it('compte illisible après le refresh : réessaie sans échanger le jeton une deuxième fois', async () => {
    reloadWithToken()
    fetchMock
      .mockResolvedValueOnce(refreshResponse())
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse(fakeUser('JOUEUR')))
    renderRoute('/mon-espace')

    await userEvent.click(await screen.findByRole('button', { name: 'Réessayer' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Mon espace' })).toBeVisible()
    expect([0, 1, 2].map(pathOf)).toEqual(['/auth/refresh', '/me', '/me'])
  })

  it('API en panne au chargement : /connexion reste utilisable, puis la déconnexion fonctionne', async () => {
    reloadWithToken()
    fetchMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(
        jsonResponse({
          accessToken: 'acces-3',
          refreshToken: 'refresh-3',
          expiresIn: 900,
          user: fakeUser('JOUEUR'),
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    const router = renderRoute('/connexion')

    await userEvent.type(await screen.findByLabelText('Adresse e-mail'), 'camille@exemple.fr')
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'motdepasse-solide')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Se déconnecter' }))

    expect(router.state.location.pathname).toBe('/connexion')
    // La panne du démarrage est oubliée : une page protégée demande de se connecter.
    await act(() => router.navigate('/mon-espace'))
    expect(router.state.location.pathname).toBe('/connexion')
    expect(screen.getByLabelText('Mot de passe')).toBeVisible()
  })

  it("déconnecté dans un autre onglet pendant la lecture du compte : n'ouvre pas la session", async () => {
    reloadWithToken()
    let answerMe: (response: Response) => void = () => {}
    fetchMock
      .mockResolvedValueOnce(refreshResponse())
      .mockImplementationOnce(() => new Promise<Response>((resolve) => (answerMe = resolve)))
    const router = renderRoute('/mon-espace')
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))

    localStorage.removeItem('lootopia.refreshToken')
    act(() => {
      window.dispatchEvent(new Event('storage'))
    })
    answerMe(jsonResponse(fakeUser('JOUEUR')))

    await waitFor(() => expect(router.state.location.pathname).toBe('/connexion'))
    expect(session.getUser()).toBeNull()
  })
})

describe('déconnexion (EF-004)', () => {
  it('révoque le jeton côté API, vide la session et renvoie vers /connexion', async () => {
    signIn('JOUEUR')
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    const router = renderRoute('/mon-espace')

    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }))

    expect(router.state.location.pathname).toBe('/connexion')
    expect(screen.getByRole('heading', { level: 1, name: 'Connexion' })).toBeVisible()
    expect(pathOf(0)).toBe('/auth/logout')
    expect(bodyOf(0)).toEqual({ refreshToken: 'refresh-1' })
    expect(session.getAccessToken()).toBeNull()
    expect(session.getUser()).toBeNull()
    expect(localStorage.getItem('lootopia.refreshToken')).toBeNull()
    // Départ volontaire : rien à expliquer.
    expect(screen.queryByText(/Votre session a expiré/)).not.toBeInTheDocument()
  })

  it.each([
    ['ne répond pas', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['renvoie une erreur', () => Promise.resolve(jsonResponse({ status: 500 }, 500))],
    ['met trop de temps à répondre', () => new Promise<Response>(() => {})],
  ])('vide la session locale même quand l’API %s', async (_, answer) => {
    signIn('JOUEUR')
    fetchMock.mockImplementationOnce(answer)
    const router = renderRoute('/mon-espace')

    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }))

    expect(router.state.location.pathname).toBe('/connexion')
    expect(session.getAccessToken()).toBeNull()
    expect(session.getRefreshToken()).toBeNull()
  })

  it('renvoie aussi vers /connexion depuis une page publique', async () => {
    signIn('ORGANISATEUR')
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    const router = renderRoute('/confidentialite')

    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }))
    expect(router.state.location.pathname).toBe('/connexion')
  })

  it('le bouton retour ne redonne pas accès aux pages protégées', async () => {
    signIn('JOUEUR')
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    const router = renderRoute('/catalogue')
    await act(() => router.navigate('/mon-espace'))
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }))

    for (let step = 0; step < 3; step++) {
      await act(() => router.navigate(-1))
      expect(router.state.location.pathname).toBe('/connexion')
      expect(screen.queryByRole('heading', { name: 'Mon espace' })).not.toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: /Catalogue/ })).not.toBeInTheDocument()
    }
  })

  it.each([
    ['pageshow', 'une page ressortie du cache du navigateur'],
    ['storage', 'un autre onglet resté ouvert'],
  ])('une déconnexion faite ailleurs ferme aussi la session ici (%s : %s)', async (eventName) => {
    signIn('JOUEUR')
    const router = renderRoute('/mon-espace')
    expect(screen.getByRole('heading', { level: 1, name: 'Mon espace' })).toBeVisible()

    localStorage.removeItem('lootopia.refreshToken')
    act(() => {
      window.dispatchEvent(new Event(eventName))
    })

    expect(session.getAccessToken()).toBeNull()
    expect(router.state.location.pathname).toBe('/connexion')
  })

  it('une rotation du jeton dans un autre onglet ne déconnecte pas', () => {
    signIn('JOUEUR')
    const router = renderRoute('/mon-espace')

    localStorage.setItem('lootopia.refreshToken', 'refresh-2')
    act(() => {
      window.dispatchEvent(new Event('storage'))
    })

    expect(router.state.location.pathname).toBe('/mon-espace')
    expect(session.getAccessToken()).toBe('acces-1')
  })
})
