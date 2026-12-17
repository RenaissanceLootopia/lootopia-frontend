import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, renderRoute, signIn } from '../../test/renderRoute'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
})

const NETWORK_MESSAGE = 'Connexion impossible, vérifiez votre réseau ou réessayez dans une minute'

// Réponse brute de GET /api/hunts (LOOT-360), triée par publishedAt décroissant. Pas typée
// Schema<'CatalogHuntResponse'> : le contrat déclare location en chaîne, l'API renvoie null.
const HUNTS = [
  {
    id: 'a3d2c1b0-9e8f-4a7b-8c6d-5e4f3a2b1c0d',
    title: 'La ronde des fontaines',
    location: 'Centre historique, Saint-Aurèle',
    stepCount: 5,
  },
  {
    id: '4c5d6e7f-8091-4a2b-9c3d-4e5f60718293',
    title: 'Énigmes au jardin botanique',
    location: null,
    stepCount: 2,
  },
]

function catalogCalls() {
  return fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/hunts'))
}

function openAsPlayer() {
  signIn('JOUEUR')
  return renderRoute('/catalogue')
}

/** Attend la liste réelle des cartes, pas les squelettes du chargement. */
async function waitForList() {
  const link = await screen.findByRole('link', { name: HUNTS[0].title })
  return link.closest('ul') as HTMLUListElement
}

async function findCard(title: string) {
  const link = await screen.findByRole('link', { name: title })
  return link.closest('li') as HTMLLIElement
}

describe('E-03 catalogue des chasses (EF-020)', () => {
  it('liste les chasses publiées avec titre, lieu et nombre d’étapes, dans l’ordre de l’API', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsPlayer()

    expect(screen.getByRole('heading', { level: 1, name: 'Catalogue des chasses' })).toBeVisible()
    const list = await waitForList()
    const titles = within(list)
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent)
    expect(titles).toEqual(HUNTS.map((hunt) => hunt.title))

    const fountains = await findCard('La ronde des fontaines')
    expect(fountains).toHaveTextContent('Centre historique, Saint-Aurèle')
    expect(fountains).toHaveTextContent('5 étapes')
  })

  it('appelle GET /hunts avec le jeton du Joueur', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsPlayer()

    await waitForList()
    expect(catalogCalls()).toHaveLength(1)
    const [, init] = catalogCalls()[0]
    expect(init?.method).toBe('GET')
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer acces-1')
  })

  it('affiche une chasse sans lieu sans ligne vide, avec son seul nombre d’étapes', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([HUNTS[1], { ...HUNTS[0], location: '', stepCount: 1 }]),
    )
    openAsPlayer()

    // Lieu à null ou vide : la carte ne contient que le titre et la ligne des étapes, et ses seules
    // icônes sont le chevron et celle des étapes (pas de ligne de lieu réduite à son icône).
    const withoutLocation = await findCard('Énigmes au jardin botanique')
    expect(withoutLocation.textContent).toBe('Énigmes au jardin botanique2 étapes')
    expect(withoutLocation.querySelectorAll('svg')).toHaveLength(2)
    const emptyLocation = await findCard('La ronde des fontaines')
    expect(emptyLocation.textContent).toBe('La ronde des fontaines1 étape')
    expect(emptyLocation.querySelectorAll('svg')).toHaveLength(2)
  })

  it('mène chaque carte au détail de la chasse, sous l’onglet Catalogue', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsPlayer()

    const link = await screen.findByRole('link', { name: 'La ronde des fontaines' })
    expect(link).toHaveAttribute('href', `/catalogue/${HUNTS[0].id}`)

    await userEvent.click(link)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Détail de la chasse' }),
    ).toBeVisible()
    const header = screen.getByRole('banner')
    expect(within(header).getByRole('link', { name: 'Catalogue' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('sans chasse publiée, affiche l’état vide', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]))
    openAsPlayer()

    expect(await screen.findByText('Aucune chasse disponible pour le moment')).toBeVisible()
    expect(
      screen.getByText('De nouvelles chasses sont publiées régulièrement. Revenez bientôt.'),
    ).toBeVisible()
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
  })

  it('pendant le chargement, annonce le chargement sans exposer les cartes squelettes', () => {
    fetchMock.mockImplementationOnce(() => new Promise<Response>(() => {}))
    openAsPlayer()

    expect(screen.getByRole('status')).toHaveTextContent('Chargement des chasses…')
    // Les cartes squelettes sont masquées aux lecteurs d'écran.
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
  })

  it('sur une coupure réseau, affiche le message générique et relance la requête avec « Réessayer »', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsPlayer()

    // Une coupure réseau est retentée une fois (environ 1 s) avant d'afficher l'erreur.
    const alert = await screen.findByRole('alert', {}, { timeout: 3000 })
    expect(alert).toHaveTextContent(NETWORK_MESSAGE)
    expect(catalogCalls()).toHaveLength(2)

    await userEvent.click(within(alert).getByRole('button', { name: 'Réessayer' }))

    expect(await screen.findByRole('link', { name: 'La ronde des fontaines' })).toBeVisible()
    expect(catalogCalls()).toHaveLength(3)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    // Le focus n'est pas renvoyé en haut de la page quand le bouton disparaît.
    expect(document.activeElement).not.toBe(document.body)
  })

  it('sur une erreur du serveur, affiche un message sans détail technique', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ type: '/errors/internal', status: 500, detail: 'NullPointerException' }, 500),
    )
    openAsPlayer()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/^Une erreur est survenue, réessayez plus tard/)
    expect(alert).not.toHaveTextContent('NullPointerException')
    expect(within(alert).getByRole('button', { name: 'Réessayer' })).toBeVisible()
  })

  it('se parcourt au clavier, une carte après l’autre (ENF-006)', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(HUNTS))
    openAsPlayer()
    await waitForList()

    // Point de départ : le contenu principal, comme après le lien d'évitement.
    screen.getByRole('main').focus()
    for (const hunt of HUNTS) {
      await userEvent.tab()
      expect(screen.getByRole('link', { name: hunt.title })).toHaveFocus()
    }
  })
})

describe('E-03 pour un Organisateur', () => {
  it('affiche « Vous n’avez pas accès à cette page » sans appeler l’API', () => {
    signIn('ORGANISATEUR')
    renderRoute('/catalogue')

    expect(screen.getByRole('heading', { level: 1, name: 'Accès refusé' })).toBeVisible()
    expect(screen.getByText("Vous n'avez pas accès à cette page")).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Catalogue des chasses' })).not.toBeInTheDocument()
    expect(catalogCalls()).toHaveLength(0)
  })
})
