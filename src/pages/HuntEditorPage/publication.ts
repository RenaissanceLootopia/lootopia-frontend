import { missingLabel, type MissingItem, type OrganizerHunt } from '../../api/organizerHunts'

/** Champ Description de l'éditeur, cible du manque DESCRIPTION_MISSING. */
export const DESCRIPTION_FIELD_ID = 'hunt-description'

/** Titre de la zone Étapes, cible de repli des manques d'étapes. */
export const STEPS_TITLE_ID = 'hunt-steps-title'

/** Une ligne de la liste « Pour publier, la chasse doit avoir » (maquette E-09, `liste-controle`). */
export interface ChecklistLine {
  key: string
  label: string
  /** Manque à corriger ; absent quand le point est fait. */
  missing?: MissingItem
}

const STEP_LINES: Partial<Record<string, (position: number) => string>> = {
  STEP_HINT_MISSING: (position) => `un indice à l'étape ${position}`,
  STEP_TYPE_MISSING: (position) => `un type à l'étape ${position}`,
  STEP_ANSWER_MISSING: (position) => `une réponse attendue à l'étape ${position}`,
}

function stepLine(item: MissingItem): string {
  const line = STEP_LINES[item.code]
  return line && item.position !== undefined ? line(item.position) : missingLabel(item)
}

/**
 * RG-05 : ce qu'il faut pour publier, d'après la liste missing de l'API (lecture de la chasse ou
 * 409 de publication). Le titre est obligatoire à chaque enregistrement : il ne manque jamais.
 */
export function publicationChecklist(hunt: OrganizerHunt): ChecklistLine[] {
  const find = (code: string) => hunt.missing.find((item) => item.code === code)
  const others = hunt.missing.filter(
    (item) => item.code !== 'DESCRIPTION_MISSING' && item.code !== 'NOT_ENOUGH_STEPS',
  )
  const lines: ChecklistLine[] = [
    { key: 'title', label: 'un titre' },
    { key: 'description', label: 'une description', missing: find('DESCRIPTION_MISSING') },
    { key: 'steps', label: 'au moins 2 étapes', missing: find('NOT_ENOUGH_STEPS') },
    ...others.map((item) => ({
      key: `${item.code}-${item.position ?? ''}`,
      label: stepLine(item),
      missing: item,
    })),
  ]
  // Sans étape, « toutes les étapes complètes » serait vrai sans rien dire : la ligne n'apparaît pas.
  if (others.length === 0 && hunt.steps.length > 0) {
    lines.push({ key: 'complete', label: 'toutes les étapes complètes' })
  }
  return lines
}

/** Aide reliée au bouton Publier : ce qui reste à faire, ou que tout est prêt. */
export function publicationHelp(missingCount: number): string {
  if (missingCount === 0) return 'Tout est prêt pour la publication.'
  return missingCount === 1
    ? 'Complétez le point manquant pour publier.'
    : `Complétez les ${missingCount} points manquants pour publier.`
}

/** Ancre du lien d'un manque : le champ Description, ou la zone Étapes pour tout le reste. */
export function missingHref(item: MissingItem): string {
  return `#${item.code === 'DESCRIPTION_MISSING' ? DESCRIPTION_FIELD_ID : STEPS_TITLE_ID}`
}

/**
 * Élément où corriger un manque : le champ Description, le bouton « Ajouter une étape » ou le
 * bouton « Modifier » de l'étape concernée. Null s'il n'existe pas ou s'il est désactivé.
 */
function missingTarget(hunt: OrganizerHunt, item: MissingItem): HTMLElement | null {
  let target: HTMLElement | null
  if (item.code === 'DESCRIPTION_MISSING') {
    target = document.getElementById(DESCRIPTION_FIELD_ID)
  } else if (item.code === 'NOT_ENOUGH_STEPS') {
    target = document.querySelector<HTMLElement>('[data-action="add"]')
  } else {
    const step = hunt.steps.find((candidate) => candidate.position === item.position)
    target = step
      ? document.querySelector<HTMLElement>(`[data-step-id="${step.id}"] [data-action="edit"]`)
      : null
  }
  return target instanceof HTMLButtonElement && target.disabled ? null : target
}

/**
 * Place le focus là où le manque se corrige. Si le bouton visé est désactivé (un formulaire
 * d'étape est ouvert), le focus va au titre de l'ancre, qui l'accepte par programme.
 */
export function focusMissing(hunt: OrganizerHunt, item: MissingItem) {
  const target = missingTarget(hunt, item) ?? document.getElementById(missingHref(item).slice(1))
  if (!target) return
  if (
    !target.matches('a[href], button, input, textarea, select') &&
    !target.hasAttribute('tabindex')
  ) {
    target.tabIndex = -1
  }
  target.focus()
}
