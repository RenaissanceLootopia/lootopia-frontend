import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, renderRoute } from '../../test/renderRoute'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
})

/** 409 de l'inscription : l'API nomme le champ pris dans le detail, sans tableau errors. */
function conflict(detail: string) {
  return jsonResponse({ type: '/errors/conflict', status: 409, detail }, 409)
}

async function fillValidForm(role: 'Participer à des chasses' | 'Créer et publier des chasses') {
  await userEvent.type(screen.getByLabelText(/Adresse e-mail/), 'camille@exemple.fr')
  await userEvent.type(screen.getByLabelText(/^Pseudo/), 'camille_rando')
  await userEvent.type(screen.getByLabelText(/Mot de passe/), 'motdepasse-solide')
  await userEvent.click(screen.getByRole('radio', { name: new RegExp(role) }))
  await userEvent.click(screen.getByRole('checkbox', { name: /conditions d'utilisation/ }))
  await userEvent.click(screen.getByRole('checkbox', { name: /15 ans ou plus/ }))
}

describe('écran /inscription (LOOT-336)', () => {
  it('crée un compte Joueur et redirige vers /connexion avec un message de succès', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 201 }))
    const router = renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    expect(fetchMock).toHaveBeenCalledOnce()
    const [, init] = fetchMock.mock.calls[0]
    expect(JSON.parse(String(init?.body))).toEqual({
      email: 'camille@exemple.fr',
      pseudo: 'camille_rando',
      password: 'motdepasse-solide',
      role: 'JOUEUR',
      acceptTerms: true,
      ageConfirmed: true,
    })
    expect(router.state.location.pathname).toBe('/connexion')
    expect(await screen.findByText('Compte créé, vous pouvez vous connecter.')).toBeVisible()
    // P-01 étape 5 : il ne reste que le mot de passe à saisir.
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('camille@exemple.fr')
    expect(screen.getByLabelText('Mot de passe')).toHaveFocus()
  })

  it('envoie le rôle ORGANISATEUR quand on le choisit', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 201 }))
    renderRoute('/inscription')

    await fillValidForm('Créer et publier des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    const [, init] = fetchMock.mock.calls[0]
    expect(JSON.parse(String(init?.body)).role).toBe('ORGANISATEUR')
  })

  it("affiche le message d'un e-mail déjà utilisé sous le champ, sans recharger la page", async () => {
    fetchMock.mockResolvedValueOnce(conflict('Cet e-mail est déjà utilisé.'))
    renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    const email = await screen.findByLabelText(/Adresse e-mail/)
    expect(email).toHaveAccessibleDescription('Un compte existe déjà avec cet e-mail')
    expect(email).toBeInvalid()
    expect(email).toHaveFocus()
    expect(screen.getByLabelText('Pseudo')).toBeValid()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText('Compte créé, vous pouvez vous connecter.')).not.toBeInTheDocument()
  })

  it("distingue un pseudo déjà pris d'un e-mail déjà pris", async () => {
    fetchMock.mockResolvedValueOnce(conflict('Ce pseudo est déjà utilisé.'))
    renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    const pseudo = await screen.findByLabelText('Pseudo')
    expect(pseudo).toHaveAccessibleDescription(
      expect.stringContaining('Ce pseudo est déjà utilisé'),
    )
    expect(pseudo).toHaveFocus()
    expect(screen.getByLabelText('Adresse e-mail')).toBeValid()
  })

  it("signale les deux champs quand l'e-mail et le pseudo sont pris", async () => {
    fetchMock.mockResolvedValueOnce(conflict('Cet e-mail et ce pseudo sont déjà utilisés.'))
    renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    expect(await screen.findByText('Un compte existe déjà avec cet e-mail')).toBeVisible()
    expect(screen.getByText('Ce pseudo est déjà utilisé')).toBeVisible()
    expect(screen.getByLabelText('Adresse e-mail')).toHaveFocus()
  })

  it('affiche en message global un 409 qui ne nomme aucun champ', async () => {
    fetchMock.mockResolvedValueOnce(conflict('Ce compte ne peut pas être créé.'))
    renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ce compte ne peut pas être créé.')
    expect(screen.getByLabelText('Adresse e-mail')).toBeValid()
    expect(screen.getByLabelText('Pseudo')).toBeValid()
  })

  it('reporte les erreurs par champ renvoyées par un 400', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          type: '/errors/validation',
          status: 400,
          errors: [{ field: 'password', message: 'Trop court' }],
        },
        400,
      ),
    )
    renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    expect(await screen.findByLabelText(/Mot de passe/)).toHaveAccessibleDescription(
      expect.stringContaining('Trop court'),
    )
  })

  it('garde le bouton désactivé, avec sa raison, tant que les deux cases ne sont pas cochées', async () => {
    renderRoute('/inscription')
    const submit = screen.getByRole('button', { name: /Créer mon compte/ })
    const reason = 'Cochez les deux cases pour créer votre compte.'
    expect(submit).toBeDisabled()
    expect(submit).toHaveAccessibleDescription(reason)

    await userEvent.click(screen.getByRole('checkbox', { name: /conditions d'utilisation/ }))
    expect(submit).toBeDisabled()

    await userEvent.click(screen.getByRole('checkbox', { name: /15 ans ou plus/ }))
    expect(submit).toBeEnabled()
    expect(screen.queryByText(reason)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('checkbox', { name: /conditions d'utilisation/ }))
    expect(submit).toBeDisabled()
  })

  it("n'envoie rien avec la touche Entrée tant que les cases ne sont pas cochées", async () => {
    renderRoute('/inscription')
    await userEvent.type(screen.getByLabelText('Adresse e-mail'), 'camille@exemple.fr{Enter}')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("bloque l'envoi tant que la validation locale échoue (RG-02)", async () => {
    renderRoute('/inscription')

    await userEvent.click(screen.getByRole('checkbox', { name: /conditions d'utilisation/ }))
    await userEvent.click(screen.getByRole('checkbox', { name: /15 ans ou plus/ }))
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    expect(fetchMock).not.toHaveBeenCalled()
    expect(
      screen.getByText('Saisissez une adresse e-mail valide, par exemple nom@exemple.fr'),
    ).toBeVisible()
    expect(
      screen.getByText('3 à 20 caractères : lettres, chiffres, _ ou -, sans espace'),
    ).toBeVisible()
    expect(screen.getByText('Entre 12 et 64 caractères (0 saisi)')).toBeVisible()
    expect(screen.getByText('Choisissez votre rôle')).toBeVisible()
  })

  it('signale un champ invalide en le quittant, puis suit la saisie (RG-01, RG-02)', async () => {
    renderRoute('/inscription')
    const pseudo = screen.getByLabelText('Pseudo')
    const pseudoError = '3 à 20 caractères : lettres, chiffres, _ ou -, sans espace'
    await userEvent.type(pseudo, 'camille o')
    expect(screen.queryByText(pseudoError)).not.toBeInTheDocument()
    await userEvent.tab()
    expect(await screen.findByText(pseudoError)).toBeVisible()
    expect(pseudo).toHaveAccessibleDescription(expect.stringContaining(pseudoError))
    expect(pseudo).toBeInvalid()

    const password = screen.getByLabelText('Mot de passe')
    await userEvent.type(password, 'motdepasse1')
    await userEvent.tab()
    expect(await screen.findByText('Entre 12 et 64 caractères (11 saisis)')).toBeVisible()
    await userEvent.type(password, '2')
    expect(screen.queryByText(/caractères \(\d+ saisis?\)/)).not.toBeInTheDocument()

    await userEvent.clear(pseudo)
    await userEvent.type(pseudo, 'camille_o')
    expect(screen.queryByText(pseudoError)).not.toBeInTheDocument()
    expect(pseudo).toBeValid()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('ne signale rien en passant sur un champ resté vide', async () => {
    renderRoute('/inscription')
    await userEvent.click(screen.getByLabelText('Adresse e-mail'))
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    expect(screen.getByLabelText('Adresse e-mail')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Pseudo')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Mot de passe')).not.toHaveAttribute('aria-invalid')
  })

  it("efface l'erreur de l'API quand on corrige le champ, pas en le quittant", async () => {
    fetchMock.mockResolvedValueOnce(conflict('Ce pseudo est déjà utilisé.'))
    renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))
    expect(await screen.findByText('Ce pseudo est déjà utilisé')).toBeVisible()

    expect(screen.getByLabelText('Pseudo')).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByText('Ce pseudo est déjà utilisé')).toBeVisible()

    await userEvent.type(screen.getByLabelText('Pseudo'), '2')
    expect(screen.queryByText('Ce pseudo est déjà utilisé')).not.toBeInTheDocument()
  })

  it('désactive le bouton pendant l’envoi pour éviter les doubles inscriptions', async () => {
    let resolveFetch: (value: Response) => void = () => {}
    fetchMock.mockImplementationOnce(
      () => new Promise<Response>((resolve) => (resolveFetch = resolve)),
    )
    renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    const submit = screen.getByRole('button', { name: /Créer mon compte/ })
    await userEvent.click(submit)

    expect(submit).toBeDisabled()
    expect(submit).toHaveAttribute('aria-busy', 'true')

    resolveFetch(new Response(null, { status: 201 }))
  })

  it('chaque champ a un libellé visible relié au champ (ENF-004)', () => {
    renderRoute('/inscription')
    expect(screen.getByText('Tous les champs sont obligatoires.')).toBeVisible()
    expect(screen.getByLabelText('Adresse e-mail')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Adresse e-mail')).toBeRequired()
    expect(screen.getByLabelText('Pseudo')).toBeRequired()
    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute('type', 'password')
    expect(screen.getByLabelText('Mot de passe')).toBeRequired()
    const roles = screen.getByRole('group', { name: 'Je souhaite' })
    expect(within(roles).getByRole('radio', { name: /Participer à des chasses/ })).toBeVisible()
    expect(within(roles).getByRole('radio', { name: /Créer et publier des chasses/ })).toBeVisible()
    expect(
      screen.getByRole('checkbox', { name: "J'accepte les conditions d'utilisation" }),
    ).toBeVisible()
    expect(screen.getByRole('checkbox', { name: "J'ai 15 ans ou plus" })).toBeVisible()
  })

  it('indique la longueur attendue du mot de passe', () => {
    renderRoute('/inscription')
    expect(screen.getByLabelText(/Mot de passe/)).toHaveAccessibleDescription(
      expect.stringContaining('Entre 12 et 64 caractères.'),
    )
  })

  it('porte un lien vers la page Confidentialité depuis le formulaire', () => {
    renderRoute('/inscription')
    const link = screen.getByRole('link', { name: 'Confidentialité' })
    expect(link).toHaveAttribute('href', '/confidentialite')
  })

  it('propose de se connecter quand on a déjà un compte', () => {
    renderRoute('/inscription')
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute('href', '/connexion')
  })

  it("s'affiche sans en-tête, navigation ni pied de page", () => {
    renderRoute('/inscription')
    expect(screen.getByRole('heading', { level: 1, name: 'Créer un compte' })).toBeVisible()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })

  it('conserve la saisie sauf le mot de passe après une erreur réseau (P-01 L-08)', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Connexion impossible, vérifiez votre réseau ou réessayez dans une minute',
    )
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Vos informations sont conservées. Saisissez à nouveau votre mot de passe.',
    )
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('camille@exemple.fr')
    expect(screen.getByLabelText('Adresse e-mail')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Pseudo')).toHaveValue('camille_rando')
    expect(screen.getByRole('radio', { name: /Participer à des chasses/ })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: /15 ans ou plus/ })).toBeChecked()
    expect(screen.getByLabelText('Mot de passe')).toHaveValue('')
    expect(screen.getByLabelText('Mot de passe')).not.toHaveAttribute('aria-invalid')
  })

  it('garde le mot de passe quand le serveur répond par une erreur', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ type: '/errors/internal', status: 500 }, 500))
    renderRoute('/inscription')

    await fillValidForm('Participer à des chasses')
    await userEvent.click(screen.getByRole('button', { name: /Créer mon compte/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /^Une erreur est survenue, réessayez plus tard$/,
    )
    expect(screen.getByLabelText('Mot de passe')).toHaveValue('motdepasse-solide')
  })
})

describe('page /confidentialite (EF-008, LOOT-336)', () => {
  it("s'ouvre sans être connecté depuis une URL directe", () => {
    renderRoute('/confidentialite')
    expect(screen.getByRole('heading', { level: 1, name: 'Confidentialité' })).toBeVisible()
    // ENF-012 : contact du responsable et procédure de suppression par e-mail.
    const contactLinks = screen.getAllByRole('link', { name: /confidentialite@lootopia.example/ })
    expect(contactLinks.length).toBeGreaterThan(0)
    for (const link of contactLinks) {
      expect(link).toHaveAttribute('href', 'mailto:confidentialite@lootopia.example')
    }
    expect(screen.getByRole('heading', { level: 2, name: 'Supprimer mon compte' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Durées de conservation' })).toBeVisible()
    expect(screen.getByText('6 mois')).toBeVisible()
  })

  it('se rejoint depuis le lien du pied de page', async () => {
    const router = renderRoute('/')
    await userEvent.click(
      within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Confidentialité' }),
    )
    expect(router.state.location.pathname).toBe('/confidentialite')
  })
})
