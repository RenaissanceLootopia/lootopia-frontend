import { describe, expect, it } from 'vitest'
import { ApiError } from './errors'
import { publicationMissing } from './organizerHunts'

const NOT_ENOUGH_STEPS = { code: 'NOT_ENOUGH_STEPS', message: 'Ajoutez au moins 2 étapes.' }
const STEP_HINT_MISSING = {
  code: 'STEP_HINT_MISSING',
  message: "Ajoutez l'indice de l'étape 2.",
  position: 2,
}

function conflict(extra: Record<string, unknown>) {
  return new ApiError('http', 409, {
    type: '/errors/conflict',
    status: 409,
    detail: 'La chasse ne peut pas être publiée : complétez les points manquants.',
    ...extra,
  })
}

describe('publicationMissing (RG-05)', () => {
  it('lit la liste des manques du 409 de publication, au format de la lecture d’une chasse', () => {
    expect(
      publicationMissing(conflict({ missing: [NOT_ENOUGH_STEPS, STEP_HINT_MISSING] })),
    ).toEqual([NOT_ENOUGH_STEPS, STEP_HINT_MISSING])
  })

  it('ignore les éléments sans code ni message, comme les chaînes que déclare le contrat', () => {
    expect(
      publicationMissing(conflict({ missing: ['NOT_ENOUGH_STEPS', null, NOT_ENOUGH_STEPS] })),
    ).toEqual([NOT_ENOUGH_STEPS])
  })

  it('ne renvoie rien pour un 409 sans liste ou pour une autre erreur', () => {
    expect(
      publicationMissing(conflict({ detail: 'Cette chasse est déjà publiée.' })),
    ).toBeUndefined()
    expect(
      publicationMissing(new ApiError('http', 400, { missing: [NOT_ENOUGH_STEPS] } as never)),
    ).toBeUndefined()
    expect(publicationMissing(new ApiError('network'))).toBeUndefined()
    expect(publicationMissing(new Error('panne'))).toBeUndefined()
  })
})
