const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export const INVALID_EMAIL = 'Saisissez une adresse e-mail valide, par exemple nom@exemple.fr'

/** Même règle que l'API (RG-01), pour éviter un aller-retour inutile. */
export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value)
}
