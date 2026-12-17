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

/** Garde la réponse à « MÉTHODE /chemin » jusqu'à l'appel de la fonction rendue. */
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

function bodyOf(call: Parameters<typeof fetch>) {
  return JSON.parse(String(call[1]?.body))
}

beforeEach(() => {
  responses.clear()
  held.clear()
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (input, init) => {
    const path = String(input).replace(/^.*\/api/, '')
    const key = `${init?.method ?? 'GET'} ${path}`
    const wait = held.get(key)
    if (wait) return wait
    const reply = responses.get(key)?.shift()
    if (!reply) throw new Error(`Appel imprévu : ${key}`)
    return reply
  })
  vi.stubGlobal('fetch', fetchMock)
})

const HUNT_ID = '6f1c2a9e-0b7d-4c1e-9a52-1d3e5f7a9b01'
const HUNT_PATH = `/organizer/hunts/${HUNT_ID}`
const STEPS_PATH = `${HUNT_PATH}/steps`

interface RawStep {
  id: string
  position: number
  title: string
  hint: string | null
  type: 'ENIGME' | 'CODE_LIEU' | null
  expectedAnswer: string | null
}

// Réponses brutes de l'API (LOOT-357) : hint, type et expectedAnswer valent null sur un brouillon
// incomplet, même si le contrat les déclare non nuls.
const PORTAIL: RawStep = {
  id: 'a1000000-0000-4000-8000-000000000001',
  position: 1,
  title: 'Le portail nord',
  hint: 'Comptez les lions sur le fronton.',
  type: 'ENIGME',
  expectedAnswer: 'Sept',
}
const HORLOGE: RawStep = {
  id: 'a1000000-0000-4000-8000-000000000002',
  position: 2,
  title: "L'horloge de la halle",
  hint: null,
  type: null,
  expectedAnswer: null,
}
const GRENIER: RawStep = {
  id: 'a1000000-0000-4000-8000-000000000003',
  position: 3,
  title: 'Le grenier à blé',
  hint: 'Sous la poutre maîtresse.',
  type: 'CODE_LIEU',
  expectedAnswer: 'GR-12',
}

function at(step: RawStep, position: number): RawStep {
  return { ...step, position }
}

function huntWith(steps: RawStep[], extra: Record<string, unknown> = {}) {
  return {
    id: HUNT_ID,
    title: 'Les secrets de la halle aux grains',
    description: 'Une enquête au marché.',
    location: null,
    badgeLabel: 'Mesureur de grain',
    status: 'BROUILLON',
    createdAt: '2026-11-24T12:00:00Z',
    updatedAt: `2026-11-24T12:${String(steps.length).padStart(2, '0')}:00Z`,
    publishedAt: null,
    closedAt: null,
    steps,
    missing: [],
    ...extra,
  }
}

function manySteps(count: number): RawStep[] {
  return Array.from({ length: count }, (_, index) => ({
    ...PORTAIL,
    id: `b2000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    position: index + 1,
    title: `Étape numéro ${index + 1}`,
  }))
}

const stepsSection = () => screen.getByRole('region', { name: 'Étapes' })
const stepItems = () => within(stepsSection()).getAllByRole('listitem')
const button = (name: string) => screen.getByRole('button', { name })
const addButton = () => button('Ajouter une étape')
const form = (name: string) => screen.getByRole('form', { name })
/** Formulaires d'étape ouverts (celui des informations est hors de la section). */
const stepForms = () => within(stepsSection()).queryAllByRole('form')
const stepTitle = () => screen.getByLabelText(/^Titre de l'étape/)
const hintField = () => screen.getByLabelText(/^Indice/)
const answerField = () => screen.getByLabelText(/^Réponse attendue/)

async function openEditor(hunt: ReturnType<typeof huntWith>) {
  on('GET', HUNT_PATH, jsonResponse(hunt))
  signIn('ORGANISATEUR')
  renderRoute(`/organisateur/chasses/${HUNT_ID}`)
  await screen.findByRole('heading', { level: 1, name: hunt.title })
}

describe('E-09 ajout des étapes (EF-013)', () => {
  it('ajoute une énigme puis un code de lieu, affichés Étape 1 et Étape 2 (RG-19)', async () => {
    const codeLieu: RawStep = { ...GRENIER, position: 2 }
    await openEditor(huntWith([]))
    expect(within(stepsSection()).getByText("Aucune étape pour l'instant.")).toBeVisible()
    expect(within(stepsSection()).getByText('0 sur 20 au maximum')).toBeVisible()

    on('POST', STEPS_PATH, jsonResponse(PORTAIL, 201))
    on('GET', HUNT_PATH, jsonResponse(huntWith([PORTAIL])))
    await userEvent.click(addButton())
    expect(form('Ajouter une étape')).toBeVisible()
    expect(stepTitle()).toHaveFocus()
    // RG-19 : le type se choisit dans un groupe nommé par sa légende.
    const typeGroup = screen.getByRole('group', { name: "Type d'étape" })
    expect(within(typeGroup).getAllByRole('radio')).toHaveLength(2)
    await userEvent.keyboard(PORTAIL.title)
    await userEvent.type(hintField(), PORTAIL.hint ?? '')
    await userEvent.click(within(typeGroup).getByRole('radio', { name: /^Énigme/ }))
    await userEvent.type(answerField(), PORTAIL.expectedAnswer ?? '')
    await userEvent.click(button("Ajouter l'étape"))

    await waitFor(() => expect(stepItems()).toHaveLength(1))
    expect(bodyOf(calls('POST', STEPS_PATH)[0])).toEqual({
      title: PORTAIL.title,
      hint: PORTAIL.hint,
      type: 'ENIGME',
      expectedAnswer: PORTAIL.expectedAnswer,
    })
    expect(stepItems()[0]).toHaveTextContent(/^1Étape 1 : Le portail nordÉnigmeObjectif final/)
    expect(stepForms()).toHaveLength(0)
    expect(screen.getByText('Étape 1 ajoutée')).toBeInTheDocument()
    await waitFor(() => expect(addButton()).toHaveFocus())

    on('POST', STEPS_PATH, jsonResponse(codeLieu, 201))
    on('GET', HUNT_PATH, jsonResponse(huntWith([PORTAIL, codeLieu])))
    await userEvent.click(addButton())
    await userEvent.type(stepTitle(), codeLieu.title)
    await userEvent.click(screen.getByRole('radio', { name: /^Code de lieu/ }))
    await userEvent.type(answerField(), codeLieu.expectedAnswer ?? '')
    await userEvent.click(button("Ajouter l'étape"))

    await waitFor(() => expect(stepItems()).toHaveLength(2))
    // Indice vide : il n'est pas envoyé, l'étape reste un brouillon incomplet.
    expect(bodyOf(calls('POST', STEPS_PATH)[1])).toEqual({
      title: codeLieu.title,
      type: 'CODE_LIEU',
      expectedAnswer: 'GR-12',
    })
    const [first, second] = stepItems()
    expect(first).toHaveTextContent('Étape 1 : Le portail nord')
    expect(first).not.toHaveTextContent('Objectif final')
    expect(second).toHaveTextContent('Étape 2 : Le grenier à bléCode de lieuObjectif final')
    expect(within(stepsSection()).getByText('2 sur 20 au maximum')).toBeVisible()
    expect(calls('GET', HUNT_PATH)).toHaveLength(3)
  })

  it('envoie la réponse attendue telle que saisie, sans changer la casse ni les accents', async () => {
    const saved = { ...PORTAIL, expectedAnswer: 'Halle-1854 Élan' }
    await openEditor(huntWith([]))
    on('POST', STEPS_PATH, jsonResponse(saved, 201))
    on('GET', HUNT_PATH, jsonResponse(huntWith([saved])))

    await userEvent.click(addButton())
    await userEvent.type(stepTitle(), PORTAIL.title)
    await userEvent.type(answerField(), 'Halle-1854 Élan')
    await userEvent.click(button("Ajouter l'étape"))

    await waitFor(() => expect(stepItems()).toHaveLength(1))
    expect(bodyOf(calls('POST', STEPS_PATH)[0]).expectedAnswer).toBe('Halle-1854 Élan')
    await userEvent.click(button("Modifier l'étape 1"))
    expect(answerField()).toHaveValue('Halle-1854 Élan')
  })

  it('signale titre vide et longueurs dépassées avant l’envoi, sous le bon champ (RG-26)', async () => {
    await openEditor(huntWith([]))
    await userEvent.click(addButton())
    await userEvent.click(button("Ajouter l'étape"))

    expect(stepTitle()).toHaveFocus()
    expect(stepTitle()).toHaveAccessibleDescription(
      expect.stringContaining("Saisissez le titre de l'étape"),
    )

    await userEvent.paste('T'.repeat(101))
    await userEvent.click(hintField())
    await userEvent.paste('I'.repeat(501))
    await userEvent.click(answerField())
    await userEvent.paste('R'.repeat(101))
    await userEvent.click(button("Ajouter l'étape"))

    expect(stepTitle()).toHaveFocus()
    expect(stepTitle()).toHaveAccessibleDescription(
      '100 caractères au maximum 101 / 100 caractères, limite dépassée',
    )
    expect(hintField()).toHaveAttribute('aria-invalid', 'true')
    expect(hintField()).toHaveAccessibleDescription(
      expect.stringContaining('500 caractères au maximum 501 / 500 caractères, limite dépassée'),
    )
    expect(answerField()).toHaveAccessibleDescription(
      expect.stringContaining('100 caractères au maximum 101 / 100 caractères, limite dépassée'),
    )
    expect(calls('POST', STEPS_PATH)).toHaveLength(0)
  })

  it('affiche une erreur 400 de l’API sous le bon champ (RG-26)', async () => {
    await openEditor(huntWith([]))
    on(
      'POST',
      STEPS_PATH,
      jsonResponse(
        {
          type: '/errors/validation',
          status: 400,
          detail: 'Requête invalide',
          errors: [{ field: 'type', message: 'Le type doit être ENIGME ou CODE_LIEU.' }],
        },
        400,
      ),
    )
    await userEvent.click(addButton())
    await userEvent.type(stepTitle(), PORTAIL.title)
    await userEvent.click(screen.getByRole('radio', { name: /^Énigme/ }))
    await userEvent.click(button("Ajouter l'étape"))

    const form = screen.getByRole('form', { name: 'Ajouter une étape' })
    expect(await within(form).findByRole('alert')).toHaveTextContent(
      'Certains champs ne sont pas valides, corrigez-les puis réessayez.',
    )
    const typeGroup = screen.getByRole('group', { name: "Type d'étape" })
    expect(typeGroup).toHaveAttribute('aria-invalid', 'true')
    expect(typeGroup).toHaveAccessibleDescription(
      expect.stringContaining('Le type doit être ENIGME ou CODE_LIEU.'),
    )
    // Le focus va sur l'option cochée du groupe en erreur ; la saisie est conservée.
    expect(screen.getByRole('radio', { name: /^Énigme/ })).toHaveFocus()
    expect(stepTitle()).toHaveValue(PORTAIL.title)
    expect(stepTitle()).not.toHaveAttribute('aria-invalid')
  })

  it('refuse une 21e étape : bouton d’ajout inactif et message (RG-26)', async () => {
    await openEditor(huntWith(manySteps(20)))

    expect(stepItems()).toHaveLength(20)
    expect(within(stepsSection()).getByText('20 sur 20 au maximum')).toBeVisible()
    expect(addButton()).toBeDisabled()
    expect(addButton()).toHaveAccessibleDescription('Une chasse compte au plus 20 étapes')
  })

  it('affiche la limite quand l’API refuse l’étape par un 400 sur steps (RG-26)', async () => {
    await openEditor(huntWith(manySteps(19)))
    on(
      'POST',
      STEPS_PATH,
      jsonResponse(
        {
          type: '/errors/validation',
          status: 400,
          detail: 'Requête invalide',
          errors: [{ field: 'steps', message: 'Une chasse ne peut pas avoir plus de 20 étapes.' }],
        },
        400,
      ),
    )
    // Une étape a été ajoutée ailleurs entre-temps : la chasse relue en compte 20.
    on('GET', HUNT_PATH, jsonResponse(huntWith(manySteps(20))))

    await userEvent.click(addButton())
    await userEvent.type(stepTitle(), 'La vingt et unième')
    await userEvent.click(button("Ajouter l'étape"))

    const alert = await within(form('Ajouter une étape')).findByRole('alert')
    expect(alert).toHaveTextContent('Une chasse compte au plus 20 étapes')
    expect(alert.parentElement).toHaveFocus()
    await waitFor(() => expect(stepItems()).toHaveLength(20))
    expect(calls('GET', HUNT_PATH)).toHaveLength(2)
  })

  it('Annuler referme le formulaire d’ajout et rend le focus au bouton Ajouter (ENF-006)', async () => {
    await openEditor(huntWith([PORTAIL, at(HORLOGE, 2)]))

    await userEvent.click(addButton())
    expect(stepForms()).toHaveLength(1)
    expect(stepTitle()).toHaveFocus()
    await userEvent.click(button('Annuler'))
    expect(stepForms()).toHaveLength(0)
    await waitFor(() => expect(addButton()).toHaveFocus())

    await userEvent.click(button("Modifier l'étape 2"))
    expect(form("Modifier l'étape 2")).toBeVisible()
    expect(button("Modifier l'étape 2")).toHaveAttribute('aria-expanded', 'true')
    expect(stepItems()[1]).toHaveClass('step-row--open')
    expect(stepTitle()).toHaveValue(HORLOGE.title)
    await userEvent.click(button('Annuler'))
    expect(stepForms()).toHaveLength(0)
    await waitFor(() => expect(button("Modifier l'étape 2")).toHaveFocus())
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('désactive les autres actions tant qu’un formulaire d’étape est ouvert (ENF-006)', async () => {
    await openEditor(huntWith([PORTAIL, at(HORLOGE, 2), GRENIER]))
    const help = "Enregistrez ou annulez l'étape en cours avant d'en modifier une autre."

    await userEvent.click(button("Modifier l'étape 2"))
    await userEvent.type(stepTitle(), ' saisie en cours')
    for (const name of [
      "Modifier l'étape 1",
      "Monter l'étape 2",
      "Descendre l'étape 2",
      "Supprimer l'étape 2",
      "Supprimer l'étape 1",
      'Ajouter une étape',
    ]) {
      expect(button(name)).toBeDisabled()
      expect(button(name)).toHaveAccessibleDescription(help)
    }
    // La saisie n'est jamais perdue en silence ; Annuler reste la sortie.
    expect(stepTitle()).toHaveValue(`${HORLOGE.title} saisie en cours`)
    expect(button("Modifier l'étape 2")).toBeEnabled()
    await userEvent.click(button('Annuler'))
    expect(button("Modifier l'étape 1")).toBeEnabled()
    expect(addButton()).toBeEnabled()
    expect(screen.queryByText(help)).not.toBeInTheDocument()

    await userEvent.click(addButton())
    expect(button("Modifier l'étape 1")).toBeDisabled()
    expect(button("Supprimer l'étape 3")).toBeDisabled()
  })

  it('ignore Monter et les autres actions pendant l’enregistrement d’une étape (RG-09)', async () => {
    await openEditor(huntWith([PORTAIL, at(HORLOGE, 2)]))
    const release = hold('POST', STEPS_PATH)

    await userEvent.click(addButton())
    await userEvent.type(stepTitle(), 'La fontaine')
    await userEvent.click(button("Ajouter l'étape"))
    // Pendant l'envoi, Annuler et les actions de liste sont inactifs : aucun PUT order ne part.
    await waitFor(() => expect(calls('POST', STEPS_PATH)).toHaveLength(1))
    expect(button('Annuler')).toBeDisabled()
    button("Monter l'étape 2").focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.click(button("Monter l'étape 2"))
    expect(calls('PUT', `${STEPS_PATH}/order`)).toHaveLength(0)

    on('GET', HUNT_PATH, jsonResponse(huntWith([PORTAIL, at(HORLOGE, 2), GRENIER])))
    release(jsonResponse(GRENIER, 201))
    await waitFor(() => expect(stepItems()).toHaveLength(3))
    expect(calls('PUT', `${STEPS_PATH}/order`)).toHaveLength(0)
  })

  it('rend le focus au bouton actif, sinon à la dernière étape, après un refus de la 21e (ENF-006)', async () => {
    await openEditor(huntWith(manySteps(19)))
    on(
      'POST',
      STEPS_PATH,
      jsonResponse(
        {
          type: '/errors/validation',
          status: 400,
          detail: 'Requête invalide',
          errors: [{ field: 'steps', message: 'Une chasse ne peut pas avoir plus de 20 étapes.' }],
        },
        400,
      ),
    )
    on('GET', HUNT_PATH, jsonResponse(huntWith(manySteps(20))))
    await userEvent.click(addButton())
    await userEvent.type(stepTitle(), 'La vingt et unième')
    await userEvent.click(button("Ajouter l'étape"))
    await within(form('Ajouter une étape')).findByRole('alert')
    await waitFor(() => expect(calls('GET', HUNT_PATH)).toHaveLength(2))
    await waitFor(() => expect(stepItems()).toHaveLength(20))

    await userEvent.click(button('Annuler'))
    expect(addButton()).toBeDisabled()
    await waitFor(() => expect(button("Modifier l'étape 20")).toHaveFocus())
  })
})

describe('E-09 modification, suppression et ordre des étapes (EF-014)', () => {
  it('modifie une étape, conservée après rechargement, et met à jour ce qui manque', async () => {
    const edited = { ...HORLOGE, hint: 'Regardez le cadran côté rue.', type: 'CODE_LIEU' as const }
    await openEditor(
      huntWith([PORTAIL, HORLOGE], {
        missing: [
          { code: 'STEP_HINT_MISSING', message: "Ajoutez l'indice de l'étape 2.", position: 2 },
          { code: 'STEP_ANSWER_MISSING', message: 'Ajoutez la réponse.', position: 2 },
        ],
      }),
    )
    const missing = { missing: [{ code: 'STEP_ANSWER_MISSING', message: 'x', position: 2 }] }
    expect(stepItems()[1]).toHaveTextContent('Indice manquant')
    expect(stepItems()[1]).toHaveTextContent('Réponse attendue manquante')
    expect(stepItems()[0]).not.toHaveTextContent('manquant')

    on('PUT', `${STEPS_PATH}/${HORLOGE.id}`, jsonResponse(edited))
    on('GET', HUNT_PATH, jsonResponse(huntWith([PORTAIL, edited], missing)))
    await userEvent.click(button("Modifier l'étape 2"))
    // Champs à null dans la réponse : formulaire vide, sans plantage.
    expect(hintField()).toHaveValue('')
    expect(answerField()).toHaveValue('')
    await userEvent.type(hintField(), edited.hint)
    await userEvent.click(screen.getByRole('radio', { name: /^Code de lieu/ }))
    await userEvent.click(button("Enregistrer l'étape"))

    await waitFor(() => expect(stepItems()[1]).not.toHaveTextContent('Indice manquant'))
    // Corps complet : la réponse vide est omise, donc effacée.
    expect(bodyOf(calls('PUT', `${STEPS_PATH}/${HORLOGE.id}`)[0])).toEqual({
      title: HORLOGE.title,
      hint: edited.hint,
      type: 'CODE_LIEU',
    })
    expect(stepItems()[1]).toHaveTextContent("Étape 2 : L'horloge de la halleCode de lieu")
    expect(stepItems()[1]).toHaveTextContent('Réponse attendue manquante')
    expect(stepForms()).toHaveLength(0)
    expect(screen.getByText('Étape 2 enregistrée')).toBeInTheDocument()
    await waitFor(() => expect(button("Modifier l'étape 2")).toHaveFocus())

    // Rechargement : la page relit la chasse à l'API (RG-12).
    cleanup()
    await openEditor(huntWith([PORTAIL, edited], missing))
    await userEvent.click(button("Modifier l'étape 2"))
    expect(hintField()).toHaveValue(edited.hint)
    expect(screen.getByRole('radio', { name: /^Code de lieu/ })).toBeChecked()
  })

  it('supprime une étape après confirmation et renumérote les suivantes (EF-014, RG-09)', async () => {
    await openEditor(huntWith([PORTAIL, at(HORLOGE, 2), GRENIER]))

    await userEvent.click(button("Supprimer l'étape 1"))
    let dialog = screen.getByRole('dialog', { name: /^Supprimer l'étape 1\s\?$/ })
    expect(dialog).toHaveTextContent(/«\sLe portail nord\s» sera supprimée/)
    expect(within(dialog).getByRole('button', { name: 'Annuler' })).toHaveFocus()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button("Supprimer l'étape 1")).toHaveFocus()
    expect(calls('DELETE', `${STEPS_PATH}/${PORTAIL.id}`)).toHaveLength(0)

    on('DELETE', `${STEPS_PATH}/${PORTAIL.id}`, new Response(null, { status: 204 }))
    on('GET', HUNT_PATH, jsonResponse(huntWith([at(HORLOGE, 1), at(GRENIER, 2)])))
    await userEvent.click(button("Supprimer l'étape 1"))
    dialog = screen.getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: "Supprimer l'étape" }))

    await waitFor(() => expect(stepItems()).toHaveLength(2))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(stepItems()[0]).toHaveTextContent("Étape 1 : L'horloge de la halle")
    expect(stepItems()[1]).toHaveTextContent('Étape 2 : Le grenier à blé')
    const notice = within(stepsSection()).getByRole('status')
    expect(notice).toHaveTextContent('Étape 1 supprimée')
    expect(notice).toHaveTextContent('Les étapes suivantes ont été renumérotées.')
    await waitFor(() => expect(notice.parentElement).toHaveFocus())
    expect(calls('DELETE', `${STEPS_PATH}/${PORTAIL.id}`)).toHaveLength(1)
  })

  it('réordonne au clavier avec Monter et Descendre, focus conservé et annonce (RG-09, ENF-006)', async () => {
    const order = `${STEPS_PATH}/order`
    await openEditor(huntWith([PORTAIL, at(HORLOGE, 2), GRENIER]))

    // Aux extrémités, le bouton qui sortirait de la liste est inactif.
    expect(button("Monter l'étape 1")).toBeDisabled()
    expect(button("Descendre l'étape 3")).toBeDisabled()
    expect(button("Descendre l'étape 1")).toBeEnabled()
    expect(button("Monter l'étape 3")).toBeEnabled()

    const afterFirstMove = [at(HORLOGE, 1), at(PORTAIL, 2), GRENIER]
    on('PUT', order, jsonResponse(afterFirstMove))
    on('GET', HUNT_PATH, jsonResponse(huntWith(afterFirstMove)))
    button("Descendre l'étape 1").focus()
    await userEvent.keyboard('{Enter}')

    await waitFor(() => expect(stepItems()[1]).toHaveTextContent('Étape 2 : Le portail nord'))
    expect(bodyOf(calls('PUT', order)[0])).toEqual({
      stepIds: [HORLOGE.id, PORTAIL.id, GRENIER.id],
    })
    // Le focus suit l'étape déplacée, dont le bouton porte maintenant son nouveau numéro.
    await waitFor(() => expect(button("Descendre l'étape 2")).toHaveFocus())
    expect(screen.getByText('Étape « Le portail nord » déplacée en position 2')).toBeInTheDocument()

    // En dernière position, Descendre devient inactif : le focus passe sur Monter.
    const afterSecondMove = [at(HORLOGE, 1), at(GRENIER, 2), at(PORTAIL, 3)]
    on('PUT', order, jsonResponse(afterSecondMove))
    on('GET', HUNT_PATH, jsonResponse(huntWith(afterSecondMove)))
    await userEvent.keyboard(' ')

    await waitFor(() => expect(stepItems()[2]).toHaveTextContent('Étape 3 : Le portail nord'))
    expect(bodyOf(calls('PUT', order)[1])).toEqual({
      stepIds: [HORLOGE.id, GRENIER.id, PORTAIL.id],
    })
    expect(button("Descendre l'étape 3")).toBeDisabled()
    await waitFor(() => expect(button("Monter l'étape 3")).toHaveFocus())
    expect(screen.getByText('Étape « Le portail nord » déplacée en position 3')).toBeInTheDocument()
    expect(stepItems()[2]).toHaveTextContent('Objectif final')
    expect(stepItems()[1]).not.toHaveTextContent('Objectif final')
  })
})

describe('E-09 étapes hors brouillon (RG-06)', () => {
  it('sur un 409, affiche le message de l’API, relit la chasse et passe en lecture seule', async () => {
    const steps = [PORTAIL, at(HORLOGE, 2)]
    await openEditor(huntWith(steps))
    on(
      'PUT',
      `${STEPS_PATH}/${PORTAIL.id}`,
      jsonResponse(
        {
          type: '/errors/conflict',
          status: 409,
          detail: 'Les étapes ne sont modifiables que sur une chasse en brouillon.',
        },
        409,
      ),
    )
    // Même relue encore en brouillon, la liste reste en lecture seule jusqu'au rechargement.
    on('GET', HUNT_PATH, jsonResponse(huntWith(steps)))

    await userEvent.click(button("Modifier l'étape 1"))
    await userEvent.type(stepTitle(), ' modifié')
    await userEvent.click(button("Enregistrer l'étape"))

    const alert = await within(stepsSection()).findByRole('alert')
    expect(alert).toHaveTextContent(
      'Les étapes ne sont modifiables que sur une chasse en brouillon.',
    )
    await waitFor(() => expect(alert.parentElement).toHaveFocus())
    expect(document.body).not.toHaveFocus()
    await waitFor(() => expect(calls('GET', HUNT_PATH)).toHaveLength(2))
    expect(stepForms()).toHaveLength(0)
    expect(within(stepsSection()).queryAllByRole('button')).toHaveLength(0)
    expect(within(stepsSection()).getByText(/^Lecture seule\./)).toBeVisible()
    expect(stepItems()).toHaveLength(2)
  })

  it('présente les étapes d’une chasse publiée sans aucun bouton', async () => {
    await openEditor(
      huntWith([PORTAIL, at(HORLOGE, 2), GRENIER], {
        status: 'PUBLIEE',
        publishedAt: '2026-11-03T12:00:00Z',
      }),
    )

    expect(stepItems()).toHaveLength(3)
    expect(stepItems()[0]).toHaveTextContent('Étape 1 : Le portail nordÉnigme')
    expect(within(stepsSection()).getByText(/^Lecture seule\./)).toBeVisible()
    expect(within(stepsSection()).queryAllByRole('button')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: 'Ajouter une étape' })).not.toBeInTheDocument()
  })
})

const CONFLICT = {
  type: '/errors/conflict',
  status: 409,
  detail: 'Les étapes ne sont modifiables que sur une chasse en brouillon.',
}
const apiError = (status: number, type: string, errors?: { field: string; message: string }[]) =>
  jsonResponse({ type, status, detail: 'x', ...(errors && { errors }) }, status)

describe('E-09 erreurs d’écriture des étapes (RG-06, RG-09)', () => {
  const order = `${STEPS_PATH}/order`
  const steps = [PORTAIL, at(HORLOGE, 2)]

  async function expectReadOnly(message: string) {
    const alert = await within(stepsSection()).findByRole('alert')
    expect(alert).toHaveTextContent(message)
    await waitFor(() => expect(alert.parentElement).toHaveFocus())
    expect(within(stepsSection()).queryAllByRole('button')).toHaveLength(0)
    expect(within(stepsSection()).getByText(/^Lecture seule\./)).toBeVisible()
  }

  it('sur un 409 de Monter, passe en lecture seule avec le message de l’API (RG-06)', async () => {
    await openEditor(huntWith(steps))
    on('PUT', order, jsonResponse(CONFLICT, 409))
    on('GET', HUNT_PATH, jsonResponse(huntWith(steps)))
    await userEvent.click(button("Monter l'étape 2"))
    await expectReadOnly(CONFLICT.detail)
  })

  it('sur un 409 de Supprimer, passe en lecture seule avec le message de l’API (RG-06)', async () => {
    await openEditor(huntWith(steps))
    on('DELETE', `${STEPS_PATH}/${HORLOGE.id}`, jsonResponse(CONFLICT, 409))
    on('GET', HUNT_PATH, jsonResponse(huntWith(steps)))
    await userEvent.click(button("Supprimer l'étape 2"))
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: "Supprimer l'étape" }),
    )
    await expectReadOnly(CONFLICT.detail)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('sur un 400 portant sur stepIds, dit que l’ordre a changé et relit la chasse (RG-09)', async () => {
    await openEditor(huntWith(steps))
    on(
      'PUT',
      order,
      apiError(400, '/errors/validation', [{ field: 'stepIds', message: 'Liste périmée' }]),
    )
    on('GET', HUNT_PATH, jsonResponse(huntWith([at(HORLOGE, 1), at(PORTAIL, 2)])))
    await userEvent.click(button("Monter l'étape 2"))

    const alert = await within(stepsSection()).findByRole('alert')
    expect(alert).toHaveTextContent("L'ordre des étapes a changé entre-temps")
    await waitFor(() => expect(calls('GET', HUNT_PATH)).toHaveLength(2))
    expect(stepItems()[0]).toHaveTextContent("Étape 1 : L'horloge de la halle")
  })

  it('sur un 400 sans stepIds, affiche le message standard sans relire (RG-09)', async () => {
    await openEditor(huntWith(steps))
    on('PUT', order, apiError(400, '/errors/validation', [{ field: 'autre', message: 'x' }]))
    await userEvent.click(button("Monter l'étape 2"))

    const alert = await within(stepsSection()).findByRole('alert')
    expect(alert).toHaveTextContent('Certains champs ne sont pas valides')
    expect(alert).not.toHaveTextContent("L'ordre des étapes a changé")
    expect(calls('GET', HUNT_PATH)).toHaveLength(1)
  })

  it('sur un 404 d’étape, affiche un message neutre et relit la chasse (EF-014)', async () => {
    await openEditor(huntWith(steps))
    on('PUT', `${STEPS_PATH}/${HORLOGE.id}`, apiError(404, '/errors/not-found'))
    on('GET', HUNT_PATH, jsonResponse(huntWith([PORTAIL])))
    await userEvent.click(button("Modifier l'étape 2"))
    await userEvent.click(button("Enregistrer l'étape"))

    const alert = await within(stepsSection()).findByRole('alert')
    expect(alert).toHaveTextContent(
      "Cette étape ou cette chasse n'existe plus. La page a été rechargée.",
    )
    await waitFor(() => expect(stepItems()).toHaveLength(1))
    expect(stepForms()).toHaveLength(0)
  })

  it('un Entrée répété sur Monter n’envoie qu’un seul PUT order (RG-09)', async () => {
    await openEditor(huntWith(steps))
    const release = hold('PUT', order)
    const moved = [at(HORLOGE, 1), at(PORTAIL, 2)]
    button("Monter l'étape 2").focus()
    await userEvent.keyboard('{Enter}{Enter}{Enter}')
    expect(calls('PUT', order)).toHaveLength(1)

    on('GET', HUNT_PATH, jsonResponse(huntWith(moved)))
    release(jsonResponse(moved))
    await waitFor(() => expect(stepItems()[0]).toHaveTextContent("L'horloge de la halle"))
    expect(calls('PUT', order)).toHaveLength(1)
  })

  it('ne vole pas le focus pendant une saisie quand la cible n’apparaît jamais (ENF-006)', async () => {
    await openEditor(huntWith([]))
    on('POST', STEPS_PATH, jsonResponse(PORTAIL, 201))
    // La relecture ne contient pas l'étape créée (supprimée ailleurs) : le focus attendu n'arrive pas.
    on('GET', HUNT_PATH, jsonResponse(huntWith([])))
    await userEvent.click(addButton())
    await userEvent.type(stepTitle(), PORTAIL.title)
    await userEvent.click(button("Ajouter l'étape"))
    await waitFor(() => expect(stepForms()).toHaveLength(0))

    // Les informations sont enregistrées plus tard : la chasse renvoyée contient maintenant l'étape.
    on('PUT', HUNT_PATH, jsonResponse(huntWith([PORTAIL])))
    const location = screen.getByLabelText(/^Lieu/)
    await userEvent.type(location, 'Valmont')
    await userEvent.click(button('Enregistrer les informations'))
    await waitFor(() => expect(stepItems()).toHaveLength(1))
    expect(addButton()).not.toHaveFocus()
  })
})

describe('E-09 étapes et reste de l’écran', () => {
  it('n’affiche pas le testeur de réponse dans le formulaire d’étape (EF-013)', async () => {
    await openEditor(huntWith([PORTAIL]))
    await userEvent.click(button("Modifier l'étape 1"))

    expect(form("Modifier l'étape 1")).toBeVisible()
    expect(screen.queryByLabelText('Tester une réponse')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Tester' })).not.toBeInTheDocument()
  })

  it('garde la saisie des informations en cours quand une étape est ajoutée (EF-012)', async () => {
    await openEditor(huntWith([]))
    on('POST', STEPS_PATH, jsonResponse(PORTAIL, 201))
    on('GET', HUNT_PATH, jsonResponse(huntWith([PORTAIL])))
    const location = screen.getByLabelText(/^Lieu/)

    await userEvent.type(location, 'Valmont')
    await userEvent.click(addButton())
    await userEvent.type(stepTitle(), PORTAIL.title)
    await userEvent.click(button("Ajouter l'étape"))

    await waitFor(() => expect(stepItems()).toHaveLength(1))
    expect(screen.getByLabelText(/^Lieu/)).toHaveValue('Valmont')
  })
})
