/**
 * À la soumission d'un formulaire refusé, place le focus sur le premier champ en erreur (dans
 * l'ordre du document). Les messages d'erreur ne sont pas des alertes : reliés par
 * aria-describedby, ils sont lus quand le champ reçoit le focus, sans rafale d'annonces.
 * Pour un groupe (fieldset marqué aria-invalid), le focus va sur l'option cochée ou la première.
 * Renvoie false si aucun champ n'est en erreur.
 */
export function focusFirstInvalid(form: HTMLElement | null): boolean {
  const target = form?.querySelector<HTMLElement>('[aria-invalid="true"]')
  if (!target) return false
  const focusable =
    target instanceof HTMLFieldSetElement
      ? (target.querySelector<HTMLElement>('input:checked:not(:disabled)') ??
        target.querySelector<HTMLElement>(
          'input:not(:disabled), select:not(:disabled), textarea:not(:disabled)',
        ))
      : target
  if (!focusable) return false
  focusable.focus()
  return true
}
