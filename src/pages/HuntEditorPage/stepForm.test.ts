import { describe, expect, it } from 'vitest'
import { ApiError } from '../../api/errors'
import type { OrganizerStep } from '../../api/organizerSteps'
import {
  isStepsLimitError,
  mapStepFieldErrors,
  stepMissingLabel,
  toStepRequest,
  toStepValues,
  validateStep,
  type StepFormValues,
} from './stepForm'

const EMPTY: StepFormValues = { title: '', hint: '', type: '', expectedAnswer: '' }

function validation(errors: { field: string; message: string }[]) {
  return new ApiError('http', 400, { type: '/errors/validation', status: 400, errors })
}

describe('toStepValues', () => {
  it('lit une étape de brouillon dont l’indice, le type et la réponse valent null', () => {
    // Forme réelle de l'API sur un brouillon incomplet, malgré le contrat.
    const step = {
      id: 's1',
      position: 1,
      title: 'Le portail nord',
      hint: null,
      type: null,
      expectedAnswer: null,
    } as unknown as OrganizerStep
    expect(toStepValues(step)).toEqual({ ...EMPTY, title: 'Le portail nord' })
    expect(toStepValues()).toEqual(EMPTY)
  })
})

describe('validateStep (RG-26)', () => {
  it('exige un titre et contrôle les longueurs brutes, espaces compris', () => {
    expect(validateStep({ ...EMPTY, title: '   ' })).toEqual({
      title: "Saisissez le titre de l'étape",
    })
    expect(
      validateStep({
        title: 'T'.repeat(100),
        hint: 'I'.repeat(500),
        type: 'ENIGME',
        expectedAnswer: 'R'.repeat(100),
      }),
    ).toEqual({})
    expect(
      validateStep({
        title: 'T'.repeat(101),
        hint: 'I'.repeat(501),
        type: '',
        expectedAnswer: ' '.repeat(101),
      }),
    ).toEqual({
      title: '100 caractères au maximum',
      hint: '500 caractères au maximum',
      expectedAnswer: '100 caractères au maximum',
    })
  })
})

describe('toStepRequest (EF-013)', () => {
  it('omet les champs facultatifs vides et garde la réponse telle que saisie', () => {
    expect(toStepRequest({ ...EMPTY, title: '  Le portail nord ', hint: '   ' })).toEqual({
      title: 'Le portail nord',
    })
    expect(
      toStepRequest({
        title: 'Le grenier',
        hint: ' Sous la poutre ',
        type: 'CODE_LIEU',
        expectedAnswer: 'Grenier-É 12',
      }),
    ).toEqual({
      title: 'Le grenier',
      hint: 'Sous la poutre',
      type: 'CODE_LIEU',
      expectedAnswer: 'Grenier-É 12',
    })
  })
})

describe('erreurs de l’API (RG-26)', () => {
  it('range les erreurs 400 sous les champs de l’étape et repère la limite de 20 étapes', () => {
    const error = validation([
      { field: 'hint', message: "L'indice ne doit pas dépasser 500 caractères." },
      { field: 'inconnu', message: 'Ignoré' },
    ])
    expect(mapStepFieldErrors(error)).toEqual({
      hint: "L'indice ne doit pas dépasser 500 caractères.",
    })
    expect(isStepsLimitError(error)).toBe(false)
    expect(isStepsLimitError(validation([{ field: 'steps', message: 'Plus de 20 étapes.' }]))).toBe(
      true,
    )
    expect(isStepsLimitError(new ApiError('network'))).toBe(false)
  })
})

describe('stepMissingLabel', () => {
  it('donne un libellé court par manque, ou le message de l’API pour un code inconnu', () => {
    expect(stepMissingLabel({ code: 'STEP_HINT_MISSING', message: 'x', position: 2 })).toBe(
      'Indice manquant',
    )
    expect(stepMissingLabel({ code: 'STEP_TYPE_MISSING', message: 'x', position: 2 })).toBe(
      'Type manquant',
    )
    expect(stepMissingLabel({ code: 'STEP_ANSWER_MISSING', message: 'x', position: 2 })).toBe(
      'Réponse attendue manquante',
    )
    expect(
      stepMissingLabel({ code: 'STEP_OTHER', message: 'Vérifiez cette étape.', position: 2 }),
    ).toBe('Vérifiez cette étape')
  })
})
