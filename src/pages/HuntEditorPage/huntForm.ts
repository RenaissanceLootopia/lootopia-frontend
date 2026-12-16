import { getFieldErrors } from '../../api/errors'
import { optionalText, type HuntRequest, type OrganizerHunt } from '../../api/organizerHunts'

/** Saisie du formulaire E-09, champ par champ, telle que l'Organisateur la tape. */
export interface FormValues {
  title: string
  description: string
  location: string
  badgeLabel: string
}

export type FieldName = keyof FormValues
export type FieldErrors = Partial<Record<FieldName, string>>

const FIELD_NAMES: FieldName[] = ['title', 'description', 'location', 'badgeLabel']

// RG-26 : longueurs maximales des informations d'une chasse.
export const MAX_LENGTHS: Record<FieldName, number> = {
  title: 100,
  description: 2000,
  location: 100,
  badgeLabel: 60,
}

export const DESCRIPTION_REQUIRED_MESSAGE =
  'Saisissez une description, une chasse publiée en a besoin'

export function toValues(hunt?: OrganizerHunt): FormValues {
  return {
    title: hunt?.title ?? '',
    description: optionalText(hunt?.description),
    location: optionalText(hunt?.location),
    badgeLabel: hunt?.badgeLabel ?? '',
  }
}

export interface ValidationRules {
  /** RG-20 : badge figé après la publication, il n'est plus contrôlé. */
  badgeLocked: boolean
  /** RG-05 : une chasse publiée garde sa description. */
  descriptionRequired: boolean
}

// RG-26 : contrôles avant l'envoi pour éviter un aller-retour inutile, l'API reste l'arbitre final.
export function validate(values: FormValues, rules: ValidationRules): FieldErrors {
  const errors: FieldErrors = {}
  for (const name of FIELD_NAMES) {
    // Longueur de la valeur brute, espaces compris, comme le compteur affiché sous le champ.
    if (values[name].length > MAX_LENGTHS[name]) {
      errors[name] = `${MAX_LENGTHS[name]} caractères au maximum`
    }
  }
  if (!values.title.trim()) errors.title = 'Saisissez un titre'
  if (rules.badgeLocked) delete errors.badgeLabel
  else if (!values.badgeLabel.trim()) errors.badgeLabel = 'Saisissez le libellé du badge'
  if (rules.descriptionRequired && !values.description.trim()) {
    errors.description = DESCRIPTION_REQUIRED_MESSAGE
  }
  return errors
}

/**
 * Corps envoyé à l'API, textes nettoyés. Un champ facultatif vide est omis, car le contrat dit
 * qu'« un champ facultatif absent vaut null ». Sur une chasse publiée, on renvoie le badge tel
 * qu'enregistré (RG-20).
 */
export function toRequest(values: FormValues, hunt?: OrganizerHunt): HuntRequest {
  const description = values.description.trim()
  const location = values.location.trim()
  return {
    title: values.title.trim(),
    ...(description && { description }),
    ...(location && { location }),
    badgeLabel: hunt?.status === 'PUBLIEE' ? hunt.badgeLabel : values.badgeLabel.trim(),
  }
}

/** Erreurs 400 de l'API rangées sous les champs du formulaire (même nom que dans HuntRequest). */
export function mapApiFieldErrors(error: unknown): FieldErrors {
  const fields = getFieldErrors(error)
  const mapped: FieldErrors = {}
  for (const name of FIELD_NAMES) {
    if (fields[name]) mapped[name] = fields[name]
  }
  return mapped
}

/**
 * Après un 409, d'après la chasse relue : vrai si le refus vient de la description vidée (RG-05).
 * L'API contrôle dans l'ordre clôture, badge (RG-20) puis description ; c'est donc le cas quand la
 * chasse est publiée, que le badge envoyé est le sien et qu'aucune description n'a été envoyée.
 */
export function isDescriptionConflict(hunt: OrganizerHunt, sent: HuntRequest): boolean {
  return hunt.status === 'PUBLIEE' && hunt.badgeLabel === sent.badgeLabel && !sent.description
}
