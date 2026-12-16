import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { session } from '../../api/session'
import { fakeUser, jsonResponse, renderRoute, signIn } from '../../test/renderRoute'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
})

function loginResponse(role: 'JOUEUR' | 'ORGANISATEUR') {
  return jsonResponse({
    accessToken: 'acces-1',
    refreshToken: 'refresh-1',
    expiresIn: 900,
    user: fakeUser(role),
  })
}

function bodyOf(call: number) {
  return JSON.parse(String(fetchMock.mock.calls[call][1]?.body))
}

async function submitForm(password = 'motdepasse-solide') {
  await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'camille@exemple.fr')
  await userEvent.type(screen.getByLabelText('Mot de passe'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))
}

describe('écran /connexion (EF-002)', () => {
  it.each([
    ['JOUEUR', '/catalogue', 'Catalogue des chasses'],
    ['ORGANISATEUR', '/organisateur/chasses', 'Mes chasses'],
  ] as const)('connecte un %s et ouvre %s', async (role, path, title) => {
    fetchMock.mockResolvedValueOnce(loginResponse(role))
    const router = renderRoute('/connexion')

    await submitForm()

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeVisible()
    expect(router.state.location.pathname).toBe(path)
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/auth\/login$/)
    expect(bodyOf(0)).toEqual({ email: 'camille@exemple.fr', password: 'motdepasse-solide' })
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeVisible()
  })

  it("garde le jeton d'accès en mémoire et le jeton de rafraîchissement dans le localStorage (ADR-002)", async () => {
    fetchMock.mockResolvedValueOnce(loginResponse('JOUEUR'))
    renderRoute('/connexion')

    await submitForm()
    await screen.findByRole('heading', { level: 1, name: 'Catalogue des chasses' })

    expect(session.getAccessToken()).toBe('acces-1')
    expect(localStorage.getItem('lootopia.refreshToken')).toBe('refresh-1')
    expect(Object.values(localStorage)).not.toContain('acces-1')
  })

  it('sur un 401, garde l’e-mail et place le focus sur le mot de passe vidé', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { type: '/errors/unauthenticated', status: 401, detail: 'Détail technique' },
        401,
      ),
    )
    const router = renderRoute('/connexion')

    await submitForm()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('E-mail ou mot de passe incorrect')
    expect(alert).not.toHaveTextContent('Détail technique')
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('camille@exemple.fr')
    expect(screen.getByLabelText('Mot de passe')).toHaveValue('')
    expect(screen.getByLabelText('Mot de passe')).toHaveFocus()
    expect(screen.queryByRole('button', { name: 'Réessayer' })).not.toBeInTheDocument()
    // Pas de refresh : ici, un 401 ne veut pas dire que le jeton a expiré.
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(router.state.location.pathname).toBe('/connexion')
  })

  it.each([
    [{ retryAfterSeconds: 899 }, 'Trop de tentatives, réessayez dans 15 minutes.'],
    [{}, 'Trop de tentatives, réessayez dans quelques minutes'],
  ])('sur un 429, indique quand réessayer (RG-23) : %o', async (extra, message) => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ type: '/errors/too-many-attempts', status: 429, ...extra }, 429),
    )
    renderRoute('/connexion')

    await submitForm()

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByLabelText('Mot de passe')).toHaveValue('')
  })

  it('sur une coupure réseau, affiche le message générique et propose de réessayer', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(loginResponse('JOUEUR'))
    const router = renderRoute('/connexion')

    await submitForm()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Connexion impossible, vérifiez votre réseau ou réessayez dans une minute',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Catalogue des chasses' }),
    ).toBeVisible()
    expect(bodyOf(1)).toEqual(bodyOf(0))
    expect(router.state.location.pathname).toBe('/catalogue')
  })

  it('sur une erreur du serveur, affiche un message sans détail technique', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ type: '/errors/internal', status: 500, detail: 'NullPointerException' }, 500),
    )
    renderRoute('/connexion')

    await submitForm()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /^Une erreur est survenue, réessayez plus tard$/,
    )
  })

  it("signale les champs à corriger avant l'envoi", async () => {
    renderRoute('/connexion')
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'camille@exemple')
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }))

    expect(fetchMock).not.toHaveBeenCalled()
    const email = screen.getByLabelText('Adresse e-mail')
    expect(email).toHaveFocus()
    expect(email).toHaveAccessibleDescription(
      'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr',
    )
    expect(screen.getByLabelText('Mot de passe')).toHaveAccessibleDescription(
      'Saisissez votre mot de passe',
    )

    await userEvent.type(email, '.fr')
    expect(email).toBeValid()
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'm')
    expect(screen.getByLabelText('Mot de passe')).toBeValid()
  })

  it('désactive le bouton pendant l’envoi', async () => {
    fetchMock.mockImplementationOnce(() => new Promise<Response>(() => {}))
    renderRoute('/connexion')

    await submitForm()

    const submit = screen.getByRole('button', { name: /Envoi/ })
    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('aria-busy', 'true')
  })

  it('se remplit et s’envoie au clavier (ENF-006)', async () => {
    fetchMock.mockResolvedValueOnce(loginResponse('JOUEUR'))
    renderRoute('/connexion')

    await userEvent.tab()
    expect(screen.getByLabelText('Adresse e-mail')).toHaveFocus()
    await userEvent.keyboard('camille@exemple.fr')
    await userEvent.tab()
    expect(screen.getByLabelText('Mot de passe')).toHaveFocus()
    await userEvent.keyboard('motdepasse-solide')
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Afficher le mot de passe' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Se connecter' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Catalogue des chasses' }),
    ).toBeVisible()
  })

  it('a des libellés reliés aux champs et les indices de remplissage automatique', () => {
    renderRoute('/connexion')
    const email = screen.getByLabelText('Adresse e-mail')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'email')
    expect(email).toBeRequired()
    const password = screen.getByLabelText('Mot de passe')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
    expect(password).toBeRequired()
  })

  it("s'affiche sans en-tête ni pied de page, avec les liens utiles (E-01)", () => {
    renderRoute('/connexion')
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Créer un compte' })).toHaveAttribute(
      'href',
      '/inscription',
    )
    expect(screen.getByRole('link', { name: 'Confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    )
  })
})

describe('utilisateur déjà connecté', () => {
  it.each([
    ['/connexion', 'JOUEUR', '/catalogue'],
    ['/inscription', 'JOUEUR', '/catalogue'],
    ['/connexion', 'ORGANISATEUR', '/organisateur/chasses'],
    ['/inscription', 'ORGANISATEUR', '/organisateur/chasses'],
  ] as const)('%s renvoie un %s vers %s', (path, role, home) => {
    signIn(role)
    const router = renderRoute(path)
    expect(router.state.location.pathname).toBe(home)
  })

  it('un compte restauré au chargement est renvoyé vers son accueil, sans voir le formulaire', async () => {
    localStorage.setItem('lootopia.refreshToken', 'refresh-1')
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ accessToken: 'acces-2', refreshToken: 'refresh-2' }))
      .mockResolvedValueOnce(jsonResponse(fakeUser('JOUEUR')))
    const router = renderRoute('/connexion')

    expect(screen.getByRole('status')).toHaveTextContent('Chargement…')
    expect(screen.queryByLabelText('Mot de passe')).not.toBeInTheDocument()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Catalogue des chasses' }),
    ).toBeVisible()
    expect(router.state.location.pathname).toBe('/catalogue')
  })
})
