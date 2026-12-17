import { describe, expect, it } from 'vitest'
import type { OrganizerHunt } from '../../api/organizerHunts'
import { publicationChecklist, publicationHelp } from './publication'

function hunt(missing: unknown[], stepCount: number): OrganizerHunt {
  return {
    missing,
    steps: Array.from({ length: stepCount }, (_, index) => ({ position: index + 1 })),
  } as unknown as OrganizerHunt
}

/** Libellé de chaque ligne, suivi de « (manque) » quand il reste à faire. */
function lines(value: OrganizerHunt) {
  return publicationChecklist(value).map((line) =>
    line.missing ? `${line.label} (manque)` : line.label,
  )
}

describe('publicationChecklist (RG-05)', () => {
  it('reprend chaque manque de l’API, dans l’ordre du contrat', () => {
    expect(
      lines(
        hunt(
          [
            { code: 'DESCRIPTION_MISSING', message: 'Ajoutez une description.' },
            { code: 'STEP_HINT_MISSING', message: "Ajoutez l'indice de l'étape 2.", position: 2 },
            { code: 'STEP_TYPE_MISSING', message: "Choisissez le type de l'étape 2.", position: 2 },
            {
              code: 'STEP_ANSWER_MISSING',
              message: "Ajoutez la réponse attendue de l'étape 3.",
              position: 3,
            },
          ],
          3,
        ),
      ),
    ).toEqual([
      'un titre',
      'une description (manque)',
      'au moins 2 étapes',
      "un indice à l'étape 2 (manque)",
      "un type à l'étape 2 (manque)",
      "une réponse attendue à l'étape 3 (manque)",
    ])
  })

  it('ne dit pas « toutes les étapes complètes » d’une chasse sans étape', () => {
    expect(
      lines(hunt([{ code: 'NOT_ENOUGH_STEPS', message: 'Ajoutez au moins 2 étapes.' }], 0)),
    ).toEqual(['un titre', 'une description', 'au moins 2 étapes (manque)'])
  })

  it('marque tout comme fait quand la liste de l’API est vide', () => {
    expect(lines(hunt([], 2))).toEqual([
      'un titre',
      'une description',
      'au moins 2 étapes',
      'toutes les étapes complètes',
    ])
  })

  it('reprend le message de l’API pour un code inconnu', () => {
    expect(
      lines(hunt([{ code: 'BADGE_IMAGE_MISSING', message: 'Ajoutez une image.' }], 2)),
    ).toEqual(['un titre', 'une description', 'au moins 2 étapes', 'ajoutez une image (manque)'])
  })
})

describe('publicationHelp', () => {
  it('compte les points manquants, au singulier comme au pluriel', () => {
    expect(publicationHelp(0)).toBe('Tout est prêt pour la publication.')
    expect(publicationHelp(1)).toBe('Complétez le point manquant pour publier.')
    expect(publicationHelp(3)).toBe('Complétez les 3 points manquants pour publier.')
  })
})
