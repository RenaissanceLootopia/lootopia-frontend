import { describe, expect, it } from 'vitest'
import { ApiError } from '../../api/errors'
import type { OrganizerHunt } from '../../api/organizerHunts'
import {
  isDescriptionConflict,
  mapApiFieldErrors,
  toRequest,
  toValues,
  validate,
  type FormValues,
} from './huntForm'

const DRAFT_RULES = { badgeLocked: false, descriptionRequired: false }
const PUBLISHED_RULES = { badgeLocked: true, descriptionRequired: true }

// L'API renvoie null pour un texte facultatif vide, malgré le contrat : d'où la conversion.
const PUBLISHED = {
  id: 'h1',
  title: 'La ronde des fontaines',
  description: 'Onze fontaines, onze histoires.',
  location: null,
  badgeLabel: 'Gardien des fontaines',
  status: 'PUBLIEE',
  createdAt: '2026-11-01T12:00:00Z',
  updatedAt: '2026-11-03T12:00:00Z',
  publishedAt: '2026-11-03T12:00:00Z',
  closedAt: null,
  steps: [],
  missing: [],
} as unknown as OrganizerHunt

const values = (overrides: Partial<FormValues> = {}): FormValues => ({
  title: 'La ronde des fontaines',
  description: '',
  location: '',
  badgeLabel: 'Gardien des fontaines',
  ...overrides,
})

describe('toValues', () => {
  it('donne un formulaire vide sans chasse et des chaînes vides pour les textes à null', () => {
    expect(toValues()).toEqual({ title: '', description: '', location: '', badgeLabel: '' })
    expect(toValues(PUBLISHED).location).toBe('')
    expect(toValues(PUBLISHED).description).toBe(PUBLISHED.description)
  })
})

describe('validate (RG-26, RG-05, RG-20)', () => {
  it('exige le titre et le badge', () => {
    expect(validate(values({ title: ' ', badgeLabel: '' }), DRAFT_RULES)).toEqual({
      title: 'Saisissez un titre',
      badgeLabel: 'Saisissez le libellé du badge',
    })
  })

  it('compte la longueur brute, espaces compris, comme le compteur', () => {
    expect(validate(values({ location: `${'L'.repeat(99)}  ` }), DRAFT_RULES)).toEqual({
      location: '100 caractères au maximum',
    })
    expect(validate(values({ location: 'L'.repeat(100) }), DRAFT_RULES)).toEqual({})
  })

  it('ne contrôle plus le badge figé et exige la description d’une chasse publiée', () => {
    expect(validate(values({ badgeLabel: 'B'.repeat(61) }), PUBLISHED_RULES)).toEqual({
      description: 'Saisissez une description, une chasse publiée en a besoin',
    })
  })
})

describe('toRequest', () => {
  it('nettoie les textes et omet les champs facultatifs vides', () => {
    expect(
      toRequest(values({ title: '  Titre ', location: '   ', badgeLabel: ' Badge ' })),
    ).toEqual({ title: 'Titre', badgeLabel: 'Badge' })
  })

  it('renvoie le badge enregistré pour une chasse publiée (RG-20)', () => {
    const body = toRequest(values({ badgeLabel: 'Badge modifié' }), PUBLISHED)
    expect(body.badgeLabel).toBe(PUBLISHED.badgeLabel)
  })
})

describe('mapApiFieldErrors', () => {
  it('ne garde que les champs du formulaire', () => {
    const error = new ApiError('http', 400, {
      status: 400,
      type: '/errors/validation',
      errors: [
        { field: 'title', message: 'Trop long' },
        { field: 'steps', message: 'Inconnu du formulaire' },
      ],
    })
    expect(mapApiFieldErrors(error)).toEqual({ title: 'Trop long' })
    expect(mapApiFieldErrors(new ApiError('network'))).toEqual({})
  })
})

describe('isDescriptionConflict', () => {
  it('reconnaît un 409 RG-05 d’après la chasse relue et le corps envoyé', () => {
    const sent = { title: 'Titre', badgeLabel: PUBLISHED.badgeLabel }
    expect(isDescriptionConflict(PUBLISHED, sent)).toBe(true)
    expect(isDescriptionConflict(PUBLISHED, { ...sent, description: 'Texte' })).toBe(false)
    // Badge différent : l'API refuse d'abord pour RG-20.
    expect(isDescriptionConflict(PUBLISHED, { ...sent, badgeLabel: 'Autre' })).toBe(false)
    expect(isDescriptionConflict({ ...PUBLISHED, status: 'CLOTUREE' } as OrganizerHunt, sent)).toBe(
      false,
    )
  })
})
