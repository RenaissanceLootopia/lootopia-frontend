/** Assemble des noms de classe en ignorant les valeurs vides. */
export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(' ')
}
