import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, renderRoute, signIn } from '../../test/renderRoute'

const fetchMock = vi.fn<typeof fetch>()

/** Réponses en file par « MÉTHODE /chemin » ; un appel imprévu fait échouer le test. */
const responses = new Map<string, Response[]>()

function on(method: string, path: string, ...replies: Response[]) {
  const key = `${method} ${path}`
  responses.set(key, [...(responses.get(key) ?? []), ...replies])
}

function calls(method: string, path: string) {
  return fetchMock.mock.calls.filter(
    ([url, init]) => (init?.method ?? 'GET') === method && String(url).endsWith(`/api${path}`),
  )
}

function bodyOf(call: Parameters<typeof fetch>) {
  return JSON.parse(String(call[1]?.body))
}

beforeEach(() => {
  responses.clear()
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (input, init) => {
    const path = String(input).replace(/^.*\/api/, '')
    const key = `${init?.method ?? 'GET'} ${path}`
    const reply = responses.get(key)?.shift()
    if (!reply) throw new Error(`Appel imprévu : ${key}`)
    return reply
  })
  vi.stubGlobal('fetch', fetchMock)
})

const HUNT_ID = '6f1c2a9e-0b7d-4c1e-9a52-1d3e5f7a9b01'
const HUNT_PATH = `/organizer/hunts/${HUNT_ID}`

// Réponse brute de l'API (LOOT-356). Pas typée Schema<'OrganizerHuntResponse'> : le contrat déclare
// description, location, publishedAt et closedAt en chaîne, mais l'API renvoie null quand ils sont vides.
const DRAFT = {
  id: HUNT_ID,
  title: 'Les secrets de la halle aux grains',
  description: null,
  location: null,
  badgeLabel: 'Mesureur de grain',
  status: 'BROUILLON',
  createdAt: '2026-11-24T12:00:00Z',
  updatedAt: '2026-11-24T12:00:00Z',
  publishedAt: null,
  closedAt: null,
  steps: [],
  missing: [
    { code: 'DESCRIPTION_MISSING', message: 'Ajoutez une description.' },
    { code: 'NOT_ENOUGH_STEPS', message: 'Ajoutez au moins 2 étapes.' },
  ],
}

const PUBLISHED = {
  ...DRAFT,
  title: 'La ronde des fontaines',
  description: 'Saint-Aurèle compte onze fontaines, et chacune a son histoire.',
  location: 'Centre historique, Saint-Aurèle',
  badgeLabel: 'Gardien des fontaines',
  status: 'PUBLIEE',
  publishedAt: '2026-11-03T12:00:00Z',
  missing: [],
}

const CLOSED = {
  ...PUBLISHED,
  status: 'CLOTUREE',
  closedAt: '2026-12-06T12:00:00Z',
}

const titleField = () => screen.getByLabelText(/^Titre/)
const descriptionField = () => screen.getByLabelText(/^Description/)
const locationField = () => screen.getByLabelText(/^Lieu/)
const badgeField = () => screen.getByLabelText(/^Libellé du badge/)

/** Ligne sous le titre : pastille de statut et dernière action. */
const huntMeta = () => screen.getByText(/^(Enregistrée|Publiée|Clôturée) le$/).closest('p')

function openEditor(path: string) {
  signIn('ORGANISATEUR')
  return renderRoute(path)
}

describe('E-09 création d’une chasse (EF-011)', () => {
  it('depuis le tableau de bord, crée un brouillon avec titre et badge puis ouvre son édition', async () => {
    on('GET', '/organizer/hunts', jsonResponse([]))
    on('POST', '/organizer/hunts', jsonResponse(DRAFT, 201))
    on('GET', HUNT_PATH, jsonResponse(DRAFT))
    const router = openEditor('/organisateur/chasses')

    // Le bouton passe de l'en-tête à l'état vide une fois la liste chargée.
    await screen.findByText("Vous n'avez pas encore créé de chasse")
    await userEvent.click(screen.getByRole('link', { name: 'Créer une chasse' }))

    // Éditeur vide, le même écran que l'édition.
    expect(await screen.findByRole('heading', { level: 1, name: 'Créer une chasse' })).toBeVisible()
    expect(screen.getByRole('navigation', { name: "Fil d'Ariane" })).toHaveTextContent(
      'Mes chasses',
    )
    for (const field of [titleField(), descriptionField(), locationField(), badgeField()]) {
      expect(field).toHaveValue('')
    }
    expect(titleField()).toHaveAccessibleDescription('0 / 100 caractères')
    expect(badgeField()).toHaveAccessibleDescription(
      'Ne pourra plus être modifié après la publication. 0 / 60 caractères',
    )

    // RG-26 : titre et libellé du badge sont les deux champs obligatoires du contrat.
    await userEvent.type(titleField(), DRAFT.title)
    await userEvent.type(badgeField(), DRAFT.badgeLabel)
    await userEvent.click(screen.getByRole('button', { name: 'Créer le brouillon' }))

    expect(await screen.findByRole('heading', { level: 1, name: DRAFT.title })).toBeInTheDocument()
    const [post] = calls('POST', '/organizer/hunts')
    // Les champs facultatifs vides ne sont pas envoyés : l'API les enregistre comme null.
    expect(bodyOf(post)).toEqual({ title: DRAFT.title, badgeLabel: DRAFT.badgeLabel })
    expect((post[1]?.headers as Record<string, string>).Authorization).toBe('Bearer acces-1')

    // L'Organisateur reste dans l'édition de la chasse créée, sans pouvoir revenir à la création.
    expect(router.state.location.pathname).toBe(`/organisateur/chasses/${HUNT_ID}`)
    expect(router.state.historyAction).toBe('REPLACE')
    expect(screen.getByText('Chasse créée en brouillon')).toBeVisible()
    expect(screen.getByText('Brouillon')).toBeVisible()
    expect(screen.getByRole('heading', { level: 2, name: 'Étapes' })).toBeVisible()
    // Description et lieu à null dans la réponse : champs vides, sans plantage.
    expect(descriptionField()).toHaveValue('')
    expect(locationField()).toHaveValue('')
    expect(badgeField()).toHaveValue(DRAFT.badgeLabel)
  })

  it('n’affiche le message de création qu’une fois, ni au rechargement ni pendant la saisie', async () => {
    on('POST', '/organizer/hunts', jsonResponse(DRAFT, 201))
    on('GET', HUNT_PATH, jsonResponse(DRAFT))
    on('PUT', HUNT_PATH, jsonResponse({ ...DRAFT, updatedAt: '2026-11-24T12:05:00Z' }))
    const router = openEditor('/organisateur/chasses/nouvelle')

    await userEvent.type(titleField(), DRAFT.title)
    await userEvent.type(badgeField(), DRAFT.badgeLabel)
    await userEvent.click(screen.getByRole('button', { name: 'Créer le brouillon' }))

    // Avec l'état de navigation : message affiché et focus dessus, puis l'état est effacé.
    const notice = await screen.findByText('Chasse créée en brouillon')
    expect(notice.closest('.hunt-editor__status')).toHaveFocus()
    await waitFor(() => expect(router.state.location.state).toBeNull())
    expect(router.state.location.pathname).toBe(`/organisateur/chasses/${HUNT_ID}`)

    // Après un enregistrement puis une nouvelle frappe, il ne revient pas.
    await userEvent.type(locationField(), 'Valmont')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les informations' }))
    expect(await screen.findByText('Informations enregistrées')).toBeVisible()
    expect(screen.queryByText('Chasse créée en brouillon')).not.toBeInTheDocument()
    await userEvent.type(locationField(), ' centre')
    expect(screen.queryByText('Informations enregistrées')).not.toBeInTheDocument()
    expect(screen.queryByText('Chasse créée en brouillon')).not.toBeInTheDocument()

    // Rechargement, donc sans l'état : pas de message.
    cleanup()
    on('GET', HUNT_PATH, jsonResponse(DRAFT))
    openEditor(`/organisateur/chasses/${HUNT_ID}`)
    await screen.findByRole('heading', { level: 1, name: DRAFT.title })
    expect(screen.queryByText('Chasse créée en brouillon')).not.toBeInTheDocument()
  })

  it('signale un titre et un badge vides avant l’envoi et place le focus sur le titre (RG-26)', async () => {
    openEditor('/organisateur/chasses/nouvelle')

    await userEvent.click(screen.getByRole('button', { name: 'Créer le brouillon' }))

    expect(titleField()).toHaveFocus()
    expect(titleField()).toHaveAttribute('aria-invalid', 'true')
    expect(titleField()).toHaveAccessibleDescription(expect.stringContaining('Saisissez un titre'))
    expect(badgeField()).toHaveAccessibleDescription(
      expect.stringContaining('Saisissez le libellé du badge'),
    )
    expect(fetchMock).not.toHaveBeenCalled()

    // L'erreur disparaît dès que la saisie convient.
    await userEvent.type(titleField(), 'La ronde des fontaines')
    expect(titleField()).not.toHaveAttribute('aria-invalid')
  })

  it('signale un champ trop long avant l’envoi, compteur en erreur et focus sur le premier fautif (RG-26)', async () => {
    openEditor('/organisateur/chasses/nouvelle')

    await userEvent.type(titleField(), 'La ronde des fontaines')
    await userEvent.click(locationField())
    await userEvent.paste('L'.repeat(101))
    await userEvent.click(badgeField())
    await userEvent.paste('B'.repeat(61))
    await userEvent.click(screen.getByRole('button', { name: 'Créer le brouillon' }))

    expect(locationField()).toHaveFocus()
    expect(locationField()).toHaveAccessibleDescription(
      '100 caractères au maximum 101 / 100 caractères, limite dépassée',
    )
    expect(badgeField()).toHaveAccessibleDescription(
      expect.stringContaining('60 caractères au maximum 61 / 60 caractères, limite dépassée'),
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('affiche une erreur 400 de l’API sous le bon champ', async () => {
    on(
      'POST',
      '/organizer/hunts',
      jsonResponse(
        {
          type: '/errors/validation',
          status: 400,
          detail: 'Requête invalide',
          errors: [{ field: 'badgeLabel', message: 'Le libellé du badge est trop long' }],
        },
        400,
      ),
    )
    openEditor('/organisateur/chasses/nouvelle')

    await userEvent.type(titleField(), 'La ronde des fontaines')
    await userEvent.type(badgeField(), 'Gardien des fontaines')
    await userEvent.click(screen.getByRole('button', { name: 'Créer le brouillon' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Certains champs ne sont pas valides, corrigez-les puis réessayez.',
    )
    expect(badgeField()).toHaveAttribute('aria-invalid', 'true')
    expect(badgeField()).toHaveAccessibleDescription(
      expect.stringContaining('Le libellé du badge est trop long'),
    )
    expect(badgeField()).toHaveFocus()
    expect(titleField()).not.toHaveAttribute('aria-invalid')
    // La saisie est conservée.
    expect(titleField()).toHaveValue('La ronde des fontaines')
  })

  it('se remplit et s’envoie au clavier, chaque champ ayant son libellé (ENF-006)', async () => {
    on('POST', '/organizer/hunts', jsonResponse(DRAFT, 201))
    on('GET', HUNT_PATH, jsonResponse(DRAFT))
    openEditor('/organisateur/chasses/nouvelle')

    screen.getByRole('main').focus()
    await userEvent.tab()
    expect(screen.getByRole('link', { name: 'Mes chasses', current: false })).toHaveFocus()
    await userEvent.tab()
    expect(titleField()).toHaveFocus()
    await userEvent.keyboard(DRAFT.title)
    await userEvent.tab()
    expect(descriptionField()).toHaveFocus()
    await userEvent.tab()
    expect(locationField()).toHaveFocus()
    await userEvent.tab()
    expect(badgeField()).toHaveFocus()
    await userEvent.keyboard(DRAFT.badgeLabel)
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Créer le brouillon' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('link', { name: 'Annuler' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByRole('heading', { level: 1, name: DRAFT.title })).toBeInTheDocument()
    expect(calls('POST', '/organizer/hunts')).toHaveLength(1)
  })
})

describe('E-09 modification des informations (EF-012)', () => {
  it('enregistre les modifications, visibles après rechargement (RG-12)', async () => {
    const saved = {
      ...DRAFT,
      title: 'Les secrets du marché couvert',
      description: 'Une enquête au marché.',
      location: 'Halle aux grains, Valmont',
      updatedAt: '2026-11-25T12:00:00Z',
    }
    on('GET', HUNT_PATH, jsonResponse({ ...DRAFT, description: saved.description }))
    on('PUT', HUNT_PATH, jsonResponse(saved))
    openEditor(`/organisateur/chasses/${HUNT_ID}`)

    await screen.findByRole('heading', { level: 1, name: DRAFT.title })
    expect(huntMeta()).toHaveTextContent(/^Brouillon\s*Enregistrée le 24 nov\. 2026 à \d+ h \d{2}$/)
    await userEvent.clear(titleField())
    await userEvent.type(titleField(), saved.title)
    await userEvent.type(locationField(), '  Halle aux grains, Valmont ')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les informations' }))

    expect(await screen.findByText('Informations enregistrées')).toBeVisible()
    expect(screen.getByRole('heading', { level: 1, name: saved.title })).toBeVisible()
    // Corps complet, textes nettoyés de leurs espaces.
    expect(bodyOf(calls('PUT', HUNT_PATH)[0])).toEqual({
      title: saved.title,
      description: 'Une enquête au marché.',
      location: 'Halle aux grains, Valmont',
      badgeLabel: DRAFT.badgeLabel,
    })

    // Rechargement : rien n'est gardé côté client, la page relit la chasse à l'API.
    cleanup()
    on('GET', HUNT_PATH, jsonResponse(saved))
    openEditor(`/organisateur/chasses/${HUNT_ID}`)

    await screen.findByRole('heading', { level: 1, name: saved.title })
    expect(titleField()).toHaveValue(saved.title)
    expect(locationField()).toHaveValue(saved.location)
    expect(descriptionField()).toHaveValue(saved.description)
    expect(calls('GET', HUNT_PATH)).toHaveLength(2)
  })

  it('affiche le libellé du badge d’une chasse publiée en lecture seule (RG-20)', async () => {
    on('GET', HUNT_PATH, jsonResponse(PUBLISHED))
    on('PUT', HUNT_PATH, jsonResponse({ ...PUBLISHED, title: 'La ronde des onze fontaines' }))
    openEditor(`/organisateur/chasses/${HUNT_ID}`)

    await screen.findByRole('heading', { level: 1, name: PUBLISHED.title })
    expect(huntMeta()).toHaveTextContent(/^Publiée\s*Publiée le 3 nov\. 2026$/)
    expect(badgeField()).toHaveAttribute('readonly')
    expect(badgeField()).toHaveValue(PUBLISHED.badgeLabel)
    expect(badgeField()).toHaveAccessibleDescription(
      'Le badge ne peut plus être modifié après la publication.',
    )
    // Les autres informations restent modifiables.
    expect(titleField()).not.toHaveAttribute('readonly')
    expect(descriptionField()).not.toHaveAttribute('readonly')

    await userEvent.type(badgeField(), ' modifié')
    expect(badgeField()).toHaveValue(PUBLISHED.badgeLabel)
    await userEvent.type(titleField(), '{Control>}a{/Control}La ronde des onze fontaines')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les informations' }))

    expect(await screen.findByText('Informations enregistrées')).toBeVisible()
    // Le badge enregistré est renvoyé tel quel, sinon l'API répondrait 409.
    expect(bodyOf(calls('PUT', HUNT_PATH)[0]).badgeLabel).toBe(PUBLISHED.badgeLabel)
  })

  it('refuse de vider la description d’une chasse publiée avant l’envoi (RG-05)', async () => {
    on('GET', HUNT_PATH, jsonResponse(PUBLISHED))
    openEditor(`/organisateur/chasses/${HUNT_ID}`)

    await userEvent.clear(await screen.findByLabelText(/^Description/))
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les informations' }))

    expect(descriptionField()).toHaveFocus()
    expect(descriptionField()).toHaveAccessibleDescription(
      expect.stringContaining('Saisissez une description, une chasse publiée en a besoin'),
    )
    expect(calls('PUT', HUNT_PATH)).toHaveLength(0)
  })

  it('affiche une erreur 400 de l’API sous le bon champ lors d’une modification', async () => {
    on('GET', HUNT_PATH, jsonResponse(DRAFT))
    on(
      'PUT',
      HUNT_PATH,
      jsonResponse(
        {
          type: '/errors/validation',
          status: 400,
          detail: 'Requête invalide',
          errors: [{ field: 'location', message: 'Le lieu contient des caractères interdits' }],
        },
        400,
      ),
    )
    openEditor(`/organisateur/chasses/${HUNT_ID}`)

    await screen.findByRole('heading', { level: 1, name: DRAFT.title })
    await userEvent.type(locationField(), 'Halle <aux> grains')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les informations' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Certains champs ne sont pas valides, corrigez-les puis réessayez.',
    )
    expect(locationField()).toHaveAttribute('aria-invalid', 'true')
    expect(locationField()).toHaveAccessibleDescription(
      expect.stringContaining('Le lieu contient des caractères interdits'),
    )
    expect(locationField()).toHaveFocus()
    expect(titleField()).not.toHaveAttribute('aria-invalid')
    // La saisie est conservée et la chasse n'est pas relue.
    expect(locationField()).toHaveValue('Halle <aux> grains')
    expect(calls('GET', HUNT_PATH)).toHaveLength(1)
  })

  it('sur un 409, affiche le message de l’API, relit la chasse et montre ses valeurs', async () => {
    on('GET', HUNT_PATH, jsonResponse(DRAFT), jsonResponse(CLOSED))
    on(
      'PUT',
      HUNT_PATH,
      jsonResponse(
        { type: '/errors/conflict', status: 409, detail: 'Cette chasse est clôturée.' },
        409,
      ),
    )
    openEditor(`/organisateur/chasses/${HUNT_ID}`)

    await screen.findByRole('heading', { level: 1, name: DRAFT.title })
    await userEvent.clear(titleField())
    await userEvent.type(titleField(), 'Titre refusé')
    await userEvent.type(locationField(), 'Lieu refusé')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les informations' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Cette chasse est clôturée.')
    await waitFor(() => expect(calls('GET', HUNT_PATH)).toHaveLength(2))
    expect(await screen.findByText('Cette chasse est clôturée')).toBeVisible()
    // Le formulaire reflète la chasse relue, pas la saisie refusée.
    expect(titleField()).toHaveValue(CLOSED.title)
    expect(descriptionField()).toHaveValue(CLOSED.description)
    expect(locationField()).toHaveValue(CLOSED.location)
    expect(badgeField()).toHaveValue(CLOSED.badgeLabel)
    expect(titleField()).toHaveAttribute('readonly')
    expect(screen.getByRole('alert')).toHaveTextContent('Cette chasse est clôturée.')
  })

  it('sur un 409 RG-20 (badge changé, chasse publiée entre-temps), montre le badge enregistré', async () => {
    const draft = { ...DRAFT, description: 'Une enquête au marché.' }
    const published = {
      ...draft,
      status: 'PUBLIEE',
      publishedAt: '2026-11-25T09:00:00Z',
      updatedAt: '2026-11-25T09:00:00Z',
      missing: [],
    }
    on('GET', HUNT_PATH, jsonResponse(draft), jsonResponse(published))
    on(
      'PUT',
      HUNT_PATH,
      jsonResponse(
        {
          type: '/errors/conflict',
          status: 409,
          detail: 'Le libellé du badge ne peut plus être modifié après la publication.',
        },
        409,
      ),
    )
    openEditor(`/organisateur/chasses/${HUNT_ID}`)

    await screen.findByRole('heading', { level: 1, name: DRAFT.title })
    await userEvent.clear(badgeField())
    await userEvent.type(badgeField(), 'Maître du grain')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les informations' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le libellé du badge ne peut plus être modifié après la publication.',
    )
    expect(bodyOf(calls('PUT', HUNT_PATH)[0]).badgeLabel).toBe('Maître du grain')
    // Le bandeau suffit : le badge relu est en lecture seule avec sa valeur enregistrée.
    await waitFor(() => expect(badgeField()).toHaveAttribute('readonly'))
    expect(badgeField()).toHaveValue(DRAFT.badgeLabel)
    expect(badgeField()).not.toHaveAttribute('aria-invalid')
    expect(huntMeta()).toHaveTextContent(/^Publiée\s*Publiée le 25 nov\. 2026$/)
  })

  it('sur un 409 RG-05 (description vidée, chasse publiée entre-temps), signale le champ description', async () => {
    const draft = { ...DRAFT, description: 'Une enquête au marché.' }
    const published = {
      ...draft,
      status: 'PUBLIEE',
      publishedAt: '2026-11-25T09:00:00Z',
      updatedAt: '2026-11-25T09:00:00Z',
      missing: [],
    }
    on('GET', HUNT_PATH, jsonResponse(draft), jsonResponse(published))
    on(
      'PUT',
      HUNT_PATH,
      jsonResponse(
        {
          type: '/errors/conflict',
          status: 409,
          detail: 'Une chasse publiée doit garder une description.',
        },
        409,
      ),
    )
    openEditor(`/organisateur/chasses/${HUNT_ID}`)

    await screen.findByRole('heading', { level: 1, name: DRAFT.title })
    await userEvent.clear(descriptionField())
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer les informations' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Une chasse publiée doit garder une description.',
    )
    expect(bodyOf(calls('PUT', HUNT_PATH)[0])).not.toHaveProperty('description')
    // Comme une 400 : l'erreur est sous le champ, qui reçoit le focus et montre la description relue.
    await waitFor(() => expect(descriptionField()).toHaveAttribute('aria-invalid', 'true'))
    expect(descriptionField()).toHaveAccessibleDescription(
      expect.stringContaining('Saisissez une description, une chasse publiée en a besoin'),
    )
    expect(descriptionField()).toHaveFocus()
    expect(descriptionField()).toHaveValue(draft.description)
    expect(badgeField()).toHaveAttribute('readonly')
  })

  it('présente une chasse clôturée sans possibilité de la modifier', async () => {
    on('GET', HUNT_PATH, jsonResponse(CLOSED))
    openEditor(`/organisateur/chasses/${HUNT_ID}`)

    await screen.findByRole('heading', { level: 1, name: CLOSED.title })
    const status = screen.getByRole('status')
    expect(within(status).getByText('Cette chasse est clôturée')).toBeVisible()
    expect(status).toHaveTextContent('Ses informations ne sont plus modifiables.')
    for (const field of [titleField(), descriptionField(), locationField(), badgeField()]) {
      expect(field).toHaveAttribute('readonly')
    }
    expect(
      screen.queryByRole('button', { name: 'Enregistrer les informations' }),
    ).not.toBeInTheDocument()
  })

  it.each([
    [403, '/errors/forbidden', 'Accès refusé', "Vous n'avez pas accès à cette page"],
    [
      404,
      '/errors/not-found',
      'Chasse introuvable',
      "Cette chasse n'existe pas ou n'est plus disponible",
    ],
  ])(
    'sur un %i à la lecture, affiche la page d’état sans détail technique (RG-04)',
    async (code, type, title, message) => {
      on('GET', HUNT_PATH, jsonResponse({ type, status: code, detail: 'Hunt 42 owner u2' }, code))
      openEditor(`/organisateur/chasses/${HUNT_ID}`)

      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeVisible()
      expect(screen.getByText(message)).toBeVisible()
      expect(screen.queryByText(/Hunt 42/)).not.toBeInTheDocument()
      expect(screen.queryByLabelText(/^Titre/)).not.toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Retour à mes chasses' })).toHaveAttribute(
        'href',
        '/organisateur/chasses',
      )
    },
  )
})
