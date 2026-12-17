import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, renderRoute, signIn } from '../../test/renderRoute'

const fetchMock = vi.fn<typeof fetch>()

/** Réponses en file par « MÉTHODE /chemin » ; un appel imprévu fait échouer la requête (réseau). */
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

/** Garde la prochaine réponse à « MÉTHODE /chemin » jusqu'à l'appel de la fonction rendue. */
const held = new Map<string, Promise<Response>>()
function hold(method: string, path: string) {
  let release: (reply: Response) => void = () => undefined
  held.set(
    `${method} ${path}`,
    new Promise<Response>((resolve) => {
      release = resolve
    }),
  )
  return release
}

beforeEach(() => {
  responses.clear()
  held.clear()
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (input, init) => {
    const path = String(input).replace(/^.*\/api/, '')
    const key = `${init?.method ?? 'GET'} ${path}`
    const wait = held.get(key)
    if (wait) {
      held.delete(key)
      return wait
    }
    const reply = responses.get(key)?.shift()
    if (!reply) throw new Error(`Appel imprévu : ${key}`)
    return reply
  })
  vi.stubGlobal('fetch', fetchMock)
})

const HUNT_ID = '6f1c2a9e-0b7d-4c1e-9a52-1d3e5f7a9b01'
const HUNT_PATH = `/organizer/hunts/${HUNT_ID}`
const PUBLISH_PATH = `${HUNT_PATH}/publish`
const NBSP = ' '

// Réponses brutes de l'API (LOOT-358, LOOT-359) : hint, type et expectedAnswer valent null sur un
// brouillon incomplet, et position est absente d'un manque qui ne vise pas une étape.
const PORTAIL = {
  id: 'a1000000-0000-4000-8000-000000000001',
  position: 1,
  title: 'Le portail nord',
  hint: 'Comptez les lions sur le fronton.',
  type: 'ENIGME',
  expectedAnswer: 'Sept',
}
const GRENIER = {
  id: 'a1000000-0000-4000-8000-000000000003',
  position: 2,
  title: 'Le grenier à blé',
  hint: 'Sous la poutre maîtresse.',
  type: 'CODE_LIEU',
  expectedAnswer: 'GR-12',
}
const HORLOGE_INCOMPLETE = {
  id: 'a1000000-0000-4000-8000-000000000002',
  position: 2,
  title: "L'horloge de la halle",
  hint: null,
  type: null,
  expectedAnswer: null,
}

const DESCRIPTION_MISSING = { code: 'DESCRIPTION_MISSING', message: 'Ajoutez une description.' }
const NOT_ENOUGH_STEPS = { code: 'NOT_ENOUGH_STEPS', message: 'Ajoutez au moins 2 étapes.' }
const STEP_2_MISSING = [
  { code: 'STEP_HINT_MISSING', message: "Ajoutez l'indice de l'étape 2.", position: 2 },
  { code: 'STEP_TYPE_MISSING', message: "Choisissez le type de l'étape 2.", position: 2 },
  {
    code: 'STEP_ANSWER_MISSING',
    message: "Ajoutez la réponse attendue de l'étape 2.",
    position: 2,
  },
]

function huntWith(extra: Record<string, unknown> = {}) {
  return {
    id: HUNT_ID,
    title: 'Les secrets de la halle aux grains',
    description: 'Une enquête au marché.',
    location: null,
    badgeLabel: 'Mesureur de grain',
    status: 'BROUILLON',
    createdAt: '2026-11-24T12:00:00Z',
    updatedAt: '2026-11-24T12:30:00Z',
    publishedAt: null,
    closedAt: null,
    steps: [PORTAIL, GRENIER],
    missing: [],
    ...extra,
  }
}

const READY = huntWith()
const PUBLISHED = huntWith({
  status: 'PUBLIEE',
  updatedAt: '2026-12-03T09:00:00Z',
  publishedAt: '2026-12-03T09:00:00Z',
})

const publication = () => screen.getByRole('region', { name: 'Publication' })
const publishButton = () => within(publication()).getByRole('button', { name: 'Publier' })
const checklist = () =>
  within(publication())
    .getAllByRole('listitem')
    .map((item) => item.textContent)
/** Lien d'un manque, par son libellé suivi du texte caché « : manquant ». */
const missingLink = (label: string) =>
  within(publication()).getByRole('link', { name: new RegExp(`^${label}\\s?: manquant$`) })
const dialog = () => screen.getByRole('dialog')
const stepItems = () =>
  within(screen.getByRole('region', { name: 'Étapes' })).getAllByRole('listitem')
const confirmTitle = (title: string) => `Publier «${NBSP}${title}${NBSP}»${NBSP}?`

async function openEditor(hunt: ReturnType<typeof huntWith>) {
  on('GET', HUNT_PATH, jsonResponse(hunt))
  signIn('ORGANISATEUR')
  const router = renderRoute(`/organisateur/chasses/${HUNT_ID}`)
  await screen.findByRole('heading', { level: 1, name: hunt.title })
  return router
}

describe('E-09 publication d’une chasse (EF-016)', () => {
  it('liste ce qui manque et garde Publier inactif tant que la chasse est incomplète (RG-05)', async () => {
    await openEditor(
      huntWith({
        description: null,
        steps: [PORTAIL, HORLOGE_INCOMPLETE],
        missing: [DESCRIPTION_MISSING, ...STEP_2_MISSING],
      }),
    )

    expect(within(publication()).getByText('Pour publier, la chasse doit avoir :')).toBeVisible()
    expect(checklist()).toEqual([
      'un titre : fait',
      'une description : manquant',
      'au moins 2 étapes : fait',
      "un indice à l'étape 2 : manquant",
      "un type à l'étape 2 : manquant",
      "une réponse attendue à l'étape 2 : manquant",
    ])
    // Seuls les manques sont des liens : ils mènent à ce qu'il faut corriger.
    expect(within(publication()).getAllByRole('link')).toHaveLength(4)
    expect(publishButton()).toBeDisabled()
    expect(publishButton()).toHaveAccessibleDescription(
      'Complétez les 4 points manquants pour publier.',
    )
    expect(
      within(publication()).getByText('Après publication, le badge ne sera plus modifiable.'),
    ).toBeVisible()
    expect(calls('POST', PUBLISH_PATH)).toHaveLength(0)
  })

  it('scénario DOC-02 §9.1 : avec une seule étape, la liste demande au moins 2 étapes et Publier reste inactif (RG-05)', async () => {
    await openEditor(huntWith({ steps: [PORTAIL], missing: [NOT_ENOUGH_STEPS] }))

    expect(checklist()).toEqual([
      'un titre : fait',
      'une description : fait',
      'au moins 2 étapes : manquant',
      'toutes les étapes complètes : fait',
    ])
    expect(publishButton()).toBeDisabled()
    expect(publishButton()).toHaveAccessibleDescription('Complétez le point manquant pour publier.')
  })

  it('mène au clavier depuis la liste vers le champ ou le bouton qui corrige chaque manque (RG-05, ENF-006)', async () => {
    await openEditor(
      huntWith({
        description: null,
        steps: [{ ...HORLOGE_INCOMPLETE, position: 1 }],
        missing: [
          DESCRIPTION_MISSING,
          NOT_ENOUGH_STEPS,
          { code: 'STEP_HINT_MISSING', message: "Ajoutez l'indice de l'étape 1.", position: 1 },
        ],
      }),
    )

    // Description vide : le lien de la liste mène au champ, prêt pour la saisie.
    missingLink('une description').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByLabelText(/^Description/)).toHaveFocus()

    missingLink('au moins 2 étapes').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Ajouter une étape' })).toHaveFocus()

    missingLink("un indice à l'étape 1").focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: "Modifier l'étape 1" })).toHaveFocus()

    // Formulaire d'étape ouvert, « Ajouter une étape » est inactif : le focus va à la zone Étapes.
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('button', { name: 'Ajouter une étape' })).toBeDisabled()
    missingLink('au moins 2 étapes').focus()
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('heading', { level: 2, name: 'Étapes' })).toHaveFocus()
  })

  it('publie une chasse complète après confirmation : statut « publiée » dans le tableau de bord puis dans l’éditeur (RG-20)', async () => {
    const router = await openEditor(READY)

    expect(checklist()).toEqual([
      'un titre : fait',
      'une description : fait',
      'au moins 2 étapes : fait',
      'toutes les étapes complètes : fait',
    ])
    expect(publishButton()).toBeEnabled()
    expect(publishButton()).toHaveAccessibleDescription('Tout est prêt pour la publication.')

    await userEvent.click(publishButton())
    expect(dialog()).toHaveAccessibleName(confirmTitle(READY.title))
    // RG-20 : la fenêtre rappelle que le libellé du badge sera figé.
    expect(
      within(dialog()).getByText(
        'Après publication, le libellé du badge et les étapes ne seront plus modifiables.',
      ),
    ).toBeVisible()
    expect(
      within(dialog()).getByText('La chasse apparaîtra dans le catalogue des joueurs.'),
    ).toBeVisible()

    on('POST', PUBLISH_PATH, jsonResponse(PUBLISHED))
    on('GET', '/organizer/hunts', jsonResponse([{ ...PUBLISHED, stepCount: 2 }]))
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Publier la chasse' }))

    // Maquette E-08 (P-13 étape 4) : retour au tableau de bord, qui annonce la publication.
    expect(await screen.findByRole('heading', { level: 1, name: 'Mes chasses' })).toBeVisible()
    expect(router.state.location.pathname).toBe('/organisateur/chasses')
    expect(calls('POST', PUBLISH_PATH)).toHaveLength(1)
    const notice = screen.getByText('Chasse publiée.').closest('[role="status"]')
    // toHaveTextContent ramène les espaces insécables à des espaces simples.
    expect(notice).toHaveTextContent(
      `Chasse publiée.« ${READY.title} » apparaît maintenant dans le catalogue.`,
    )
    expect(notice?.parentElement).toHaveFocus()
    // Le message ne reviendrait pas au rechargement : l'état de navigation est effacé.
    expect(router.state.location.state).toBeNull()
    const row = (await screen.findByRole('link', { name: READY.title })).closest('tr')
    expect(row).not.toBeNull()
    expect(within(row as HTMLElement).getByText('Publiée')).toBeVisible()

    // RG-12 : la chasse est relue à l'ouverture de l'éditeur, son statut y est « publiée ».
    on('GET', HUNT_PATH, jsonResponse(PUBLISHED))
    await userEvent.click(screen.getByRole('link', { name: READY.title }))
    await screen.findByRole('heading', { level: 1, name: READY.title })
    expect(within(publication()).getByText('Publiée')).toBeVisible()
    expect(within(publication()).getByText('3 déc. 2026')).toBeVisible()
    expect(
      within(publication()).getByText('La chasse apparaît dans le catalogue des joueurs.'),
    ).toBeVisible()
    expect(within(publication()).queryByRole('button')).toBeNull()
    expect(screen.getByLabelText(/^Libellé du badge/)).toHaveAttribute('readonly')
  })

  it('ouvre une fenêtre accessible : dialogue modal, focus piégé, Échap ferme sans publier (ENF-006)', async () => {
    await openEditor(READY)

    await userEvent.click(publishButton())
    expect(dialog()).toHaveAttribute('aria-modal', 'true')
    const cancel = within(dialog()).getByRole('button', { name: 'Annuler' })
    const confirm = within(dialog()).getByRole('button', { name: 'Publier la chasse' })
    expect(cancel).toHaveFocus()
    await userEvent.tab()
    expect(confirm).toHaveFocus()
    await userEvent.tab()
    expect(cancel).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(confirm).toHaveFocus()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(publishButton()).toHaveFocus()
    expect(calls('POST', PUBLISH_PATH)).toHaveLength(0)
  })

  it('Annuler ferme la fenêtre sans rien publier et rend le focus au bouton Publier (ENF-006)', async () => {
    await openEditor(READY)

    await userEvent.click(publishButton())
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Annuler' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(publishButton()).toHaveFocus()
    expect(screen.getByText('Brouillon')).toBeVisible()
    expect(calls('POST', PUBLISH_PATH)).toHaveLength(0)
  })

  it('sur un refus 409 d’une chasse incomplète, affiche la liste renvoyée par l’API puis relit la chasse (RG-05)', async () => {
    // Une étape a été supprimée ailleurs : l'éditeur montrait une chasse prête.
    await openEditor(READY)
    on(
      'POST',
      PUBLISH_PATH,
      jsonResponse(
        {
          type: '/errors/conflict',
          title: 'Conflit',
          status: 409,
          detail: 'La chasse ne peut pas être publiée : complétez les points manquants.',
          missing: [NOT_ENOUGH_STEPS],
        },
        409,
      ),
    )
    const releaseReload = hold('GET', HUNT_PATH)

    await userEvent.click(publishButton())
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Publier la chasse' }))

    // La liste du 409 s'affiche avant même la relecture de la chasse.
    const alert = await within(publication()).findByRole('alert')
    expect(alert).toHaveTextContent(
      'La chasse ne peut pas être publiée : complétez les points manquants.',
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    await waitFor(() => expect(alert.parentElement).toHaveFocus())
    expect(checklist()).toContain('au moins 2 étapes : manquant')
    expect(publishButton()).toBeDisabled()
    expect(publishButton()).toHaveAccessibleDescription('Complétez le point manquant pour publier.')

    releaseReload(jsonResponse(huntWith({ steps: [PORTAIL], missing: [NOT_ENOUGH_STEPS] })))
    await waitFor(() => expect(stepItems()).toHaveLength(1))
    expect(calls('GET', HUNT_PATH)).toHaveLength(2)
    expect(screen.getByText('Brouillon')).toBeVisible()
    expect(alert).toBeVisible()

    // Une fois la deuxième étape ajoutée, le refus n'a plus lieu d'être : Publier redevient actif.
    on('POST', `${HUNT_PATH}/steps`, jsonResponse(GRENIER, 201))
    on('GET', HUNT_PATH, jsonResponse(huntWith({ updatedAt: '2026-11-24T13:00:00Z' })))
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter une étape' }))
    await userEvent.type(screen.getByLabelText(/^Titre de l'étape/), GRENIER.title)
    await userEvent.type(screen.getByLabelText(/^Indice/), GRENIER.hint)
    await userEvent.click(screen.getByRole('radio', { name: /^Code de lieu/ }))
    await userEvent.type(screen.getByLabelText(/^Réponse attendue/), GRENIER.expectedAnswer)
    await userEvent.click(screen.getByRole('button', { name: "Ajouter l'étape" }))

    await waitFor(() => expect(stepItems()).toHaveLength(2))
    expect(within(publication()).queryByRole('alert')).toBeNull()
    expect(publishButton()).toBeEnabled()
  })

  it('sur un 409 sans liste (chasse déjà publiée), affiche le détail de l’erreur et le statut relu', async () => {
    await openEditor(READY)
    on(
      'POST',
      PUBLISH_PATH,
      jsonResponse(
        {
          type: '/errors/conflict',
          title: 'Conflit',
          status: 409,
          detail: 'Cette chasse est déjà publiée.',
        },
        409,
      ),
    )
    on('GET', HUNT_PATH, jsonResponse(PUBLISHED))

    await userEvent.click(publishButton())
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Publier la chasse' }))

    const alert = await within(publication()).findByRole('alert')
    expect(alert).toHaveTextContent('Cette chasse est déjà publiée.')
    await waitFor(() => expect(within(publication()).getByText('Publiée')).toBeVisible())
    expect(within(publication()).queryByRole('button', { name: 'Publier' })).toBeNull()
    expect(alert).toBeVisible()
  })

  it('garde la chasse en brouillon sur une coupure réseau, sans relecture', async () => {
    await openEditor(READY)

    await userEvent.click(publishButton())
    await userEvent.click(within(dialog()).getByRole('button', { name: 'Publier la chasse' }))

    expect(await within(publication()).findByRole('alert')).toHaveTextContent(
      'Connexion impossible, vérifiez votre réseau ou réessayez dans une minute',
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(publishButton()).toBeEnabled()
    expect(calls('GET', HUNT_PATH)).toHaveLength(1)

    // Un nouvel essai efface le message.
    await userEvent.click(publishButton())
    expect(within(publication()).queryByRole('alert')).toBeNull()
  })

  it('montre le statut d’une chasse clôturée à la place du bouton Publier', async () => {
    await openEditor(
      huntWith({
        status: 'CLOTUREE',
        publishedAt: '2026-11-03T12:00:00Z',
        closedAt: '2026-12-06T12:00:00Z',
      }),
    )

    expect(within(publication()).getByText('Clôturée')).toBeVisible()
    expect(within(publication()).getByText('6 déc. 2026')).toBeVisible()
    expect(
      within(publication()).getByText("La chasse n'apparaît plus dans le catalogue des joueurs."),
    ).toBeVisible()
    expect(within(publication()).queryByRole('button')).toBeNull()
  })
})
