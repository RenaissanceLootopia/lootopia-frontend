import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, renderRoute, signIn } from '../../test/renderRoute'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
})

const NETWORK_MESSAGE = 'Connexion impossible, vérifiez votre réseau ou réessayez dans une minute'

// Réponse brute de GET /api/organizer/hunts (LOOT-357), triée par updatedAt décroissant.
// Pas typée Schema<'OrganizerHuntSummary'> : le contrat ne déclare pas encore les champs
// nullables (location, publishedAt, closedAt, position), que l'API renvoie pourtant à null ou omet.
const HUNTS = [
  {
    id: '6f1c2a9e-0b7d-4c1e-9a52-1d3e5f7a9b01',
    title: 'Les secrets de la halle aux grains',
    location: 'Halle aux grains, Valmont',
    status: 'BROUILLON',
    stepCount: 3,
    updatedAt: '2026-11-24T12:00:00Z',
    publishedAt: null,
    closedAt: null,
    missing: [
      { code: 'DESCRIPTION_MISSING', message: 'Ajoutez une description.' },
      { code: 'STEP_HINT_MISSING', message: "Ajoutez l'indice de l'étape 2.", position: 2 },
    ],
  },
  {
    id: '2b4d6f80-1a3c-4e5f-8b9d-0c2e4a6b8d02',
    title: 'La ronde des fontaines',
    location: 'Centre historique, Saint-Aurèle',
    status: 'PUBLIEE',
    stepCount: 5,
    updatedAt: '2026-11-03T12:00:00Z',
    publishedAt: '2026-11-03T12:00:00Z',
    closedAt: null,
    missing: [],
  },
  {
    id: '9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c03',
    title: 'Noël au Vieux-Bourg',
    location: null,
    status: 'CLOTUREE',
    stepCount: 1,
    updatedAt: '2026-01-06T12:00:00Z',
    publishedAt: '2025-12-01T12:00:00Z',
    closedAt: '2026-01-06T12:00:00Z',
    missing: [],
  },
]

function huntsCalls() {
  return fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/organizer/hunts'))
}

function openAsOrganizer() {
  signIn('ORGANISATEUR')
  return renderRoute('/organisateur/chasses')
}

/** Attend la liste réelle : pendant le chargement, le tableau squelette porte le même nom. */
function waitForList() {
  return screen.findByRole('link', { name: HUNTS[0].title })
}

async function findRow(title: string) {
  const link = await screen.findByRole('link', { name: title })
  return link.closest('tr') as HTMLTableRowElement
}

describe('E-08 tableau de bord Organisateur (EF-010)', () => {
  it('liste les chasses avec titre, statut, nombre d’étapes et dernière action', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsOrganizer()

    expect(screen.getByRole('heading', { level: 1, name: 'Mes chasses' })).toBeVisible()
    await waitForList()
    const table = screen.getByRole('table', { name: 'Mes chasses' })
    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(3)
    // L'ordre de l'API (updatedAt décroissant) est conservé.
    expect(
      rows.map((row) => within(row).getByRole('rowheader').querySelector('a')?.textContent),
    ).toEqual(HUNTS.map((hunt) => hunt.title))

    const draft = await findRow('Les secrets de la halle aux grains')
    expect(draft).toHaveTextContent('Halle aux grains, Valmont')
    expect(draft).toHaveTextContent('Brouillon')
    expect(draft).toHaveTextContent('3 étapes')
    expect(draft).toHaveTextContent('Modifiée le 24 nov. 2026')

    const published = await findRow('La ronde des fontaines')
    expect(published).toHaveTextContent('Publiée')
    expect(published).toHaveTextContent('5 étapes')
    expect(published).toHaveTextContent('Publiée le 3 nov. 2026')

    const closed = await findRow('Noël au Vieux-Bourg')
    expect(closed).toHaveTextContent('Clôturée')
    expect(closed).toHaveTextContent('1 étape')
    expect(closed).toHaveTextContent('Clôturée le 6 janv. 2026')
  })

  it('appelle GET /organizer/hunts avec le jeton, sans filtrer la réponse (RG-04)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsOrganizer()

    await waitForList()
    expect(huntsCalls()).toHaveLength(1)
    const [, init] = huntsCalls()[0]
    expect(init?.method).toBe('GET')
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer acces-1')
  })

  it('signale ce qui reste à compléter pour publier, seulement si missing n’est pas vide', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsOrganizer()

    const draft = await findRow('Les secrets de la halle aux grains')
    expect(draft).toHaveTextContent("À compléter : description, indice de l'étape 2")
    expect(await findRow('La ronde des fontaines')).not.toHaveTextContent('À compléter')
    expect(await findRow('Noël au Vieux-Bourg')).not.toHaveTextContent('À compléter')
  })

  it('libelle chaque manque en court, avec repli sur le message de l’API', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([
        {
          ...HUNTS[0],
          missing: [
            { code: 'NOT_ENOUGH_STEPS', message: 'Ajoutez au moins 2 étapes.' },
            { code: 'STEP_TYPE_MISSING', message: "Choisissez le type de l'étape 1.", position: 1 },
            {
              code: 'STEP_ANSWER_MISSING',
              message: "Saisissez la réponse de l'étape 3.",
              position: 3,
            },
            { code: 'AUTRE_CODE', message: 'Précisez le lieu.' },
          ],
        },
      ]),
    )
    openAsOrganizer()

    expect(await findRow(HUNTS[0].title)).toHaveTextContent(
      "À compléter : au moins 2 étapes, type de l'étape 1, réponse attendue de l'étape 3, précisez le lieu",
    )
  })

  it('mène chaque chasse à son éditeur et ne propose pas de clôturer', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsOrganizer()

    expect(await screen.findByRole('link', { name: 'La ronde des fontaines' })).toHaveAttribute(
      'href',
      `/organisateur/chasses/${HUNTS[1].id}`,
    )
    expect(screen.getByRole('link', { name: 'Modifier La ronde des fontaines' })).toHaveAttribute(
      'href',
      `/organisateur/chasses/${HUNTS[1].id}`,
    )
    expect(
      screen.getByRole('link', { name: 'Modifier Les secrets de la halle aux grains' }),
    ).toBeVisible()
    // Une chasse clôturée ne se modifie plus : seul son titre mène à l'éditeur (lecture seule).
    expect(
      screen.queryByRole('link', { name: 'Modifier Noël au Vieux-Bourg' }),
    ).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Clôturer/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Créer une chasse' })).toHaveAttribute(
      'href',
      '/organisateur/chasses/nouvelle',
    )
  })

  it('sans chasse, l’état vide propose de créer une chasse', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]))
    openAsOrganizer()

    expect(await screen.findByText("Vous n'avez pas encore créé de chasse")).toBeVisible()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    // Un seul bouton principal : celui de l'état vide.
    const create = screen.getAllByRole('link', { name: 'Créer une chasse' })
    expect(create).toHaveLength(1)
    expect(create[0]).toHaveAttribute('href', '/organisateur/chasses/nouvelle')
  })

  it('pendant le chargement, annonce le chargement et garde le bouton de création', () => {
    fetchMock.mockImplementationOnce(() => new Promise<Response>(() => {}))
    openAsOrganizer()

    expect(screen.getByRole('status')).toHaveTextContent('Chargement de vos chasses…')
    expect(screen.getByRole('link', { name: 'Créer une chasse' })).toBeVisible()
    // Le tableau squelette est masqué aux lecteurs d'écran.
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('sur une coupure réseau, affiche le message générique et relance la requête avec « Réessayer »', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsOrganizer()

    // Une coupure réseau est retentée une fois (environ 1 s) avant d'afficher l'erreur.
    const alert = await screen.findByRole('alert', {}, { timeout: 3000 })
    expect(alert).toHaveTextContent(NETWORK_MESSAGE)
    expect(huntsCalls()).toHaveLength(2)

    await userEvent.click(within(alert).getByRole('button', { name: 'Réessayer' }))

    expect(await waitForList()).toBeVisible()
    expect(huntsCalls()).toHaveLength(3)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    // Le focus n'est pas renvoyé en haut de la page quand le bouton disparaît.
    expect(document.activeElement).not.toBe(document.body)
  })

  it('sur une erreur du serveur, affiche un message sans détail technique', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ type: '/errors/internal', status: 500, detail: 'NullPointerException' }, 500),
    )
    openAsOrganizer()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/^Une erreur est survenue, réessayez plus tard/)
    expect(alert).not.toHaveTextContent('NullPointerException')
    expect(within(alert).getByRole('button', { name: 'Réessayer' })).toBeVisible()
  })

  it('si l’API refuse l’accès (403), le dit sans proposer de réessayer', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ type: '/errors/forbidden', status: 403, detail: 'Rôle JOUEUR' }, 403),
    )
    openAsOrganizer()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent("Vous n'avez pas accès à cette page")
    expect(alert).not.toHaveTextContent('Rôle JOUEUR')
    expect(within(alert).queryByRole('button')).not.toBeInTheDocument()
  })

  it('redemande la liste à l’API à chaque ouverture (RG-12)', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse(HUNTS))
      .mockResolvedValueOnce(jsonResponse([HUNTS[1]]))
    openAsOrganizer()
    await screen.findByRole('link', { name: 'Noël au Vieux-Bourg' })

    const header = screen.getByRole('banner')
    await userEvent.click(within(header).getByRole('link', { name: 'Profil' }))
    await screen.findByRole('heading', { level: 1, name: 'Mon profil' })
    await userEvent.click(within(header).getByRole('link', { name: 'Mes chasses' }))

    // La réponse précédente peut s'afficher le temps du nouvel appel, puis la réponse fraîche la remplace.
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Noël au Vieux-Bourg' })).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('link', { name: 'La ronde des fontaines' })).toBeVisible()
    expect(huntsCalls()).toHaveLength(2)
  })

  it('se parcourt au clavier dans un ordre logique (ENF-006)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsOrganizer()
    await waitForList()

    // Point de départ : le contenu principal, comme après le lien d'évitement.
    screen.getByRole('main').focus()
    const expected = [
      'Créer une chasse',
      'Les secrets de la halle aux grains',
      'Modifier Les secrets de la halle aux grains',
      'La ronde des fontaines',
      'Modifier La ronde des fontaines',
      'Noël au Vieux-Bourg',
    ]
    for (const name of expected) {
      await userEvent.tab()
      expect(screen.getByRole('link', { name })).toHaveFocus()
    }
  })
})

describe('E-08 pour un Joueur', () => {
  it('affiche « Vous n’avez pas accès à cette page » sans appeler l’API', () => {
    signIn('JOUEUR')
    renderRoute('/organisateur/chasses')

    expect(screen.getByRole('heading', { level: 1, name: 'Accès refusé' })).toBeVisible()
    expect(screen.getByText("Vous n'avez pas accès à cette page")).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Mes chasses' })).not.toBeInTheDocument()
    expect(huntsCalls()).toHaveLength(0)
  })
})
