import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cx } from '../cx'
import './Modal.css'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

export interface ModalProps {
  open: boolean
  /** Appelé par Échap et par le bouton Annuler. */
  onClose: () => void
  title: ReactNode
  children?: ReactNode
  /** Boutons alignés à droite : Annuler d'abord, puis l'action. */
  actions: ReactNode
  className?: string
}

/**
 * Fenêtre modale : focus placé sur le premier bouton (Annuler pour une action risquée), piégé
 * dans la fenêtre, Échap ferme, le focus revient ensuite sur l'élément qui l'a ouverte (ou sur
 * #contenu s'il a disparu). Le reste de la page devient inerte tant qu'elle est ouverte.
 *
 * Limites connues : les éléments rendus inertes sont ceux présents sous <body> à l'ouverture.
 * Un portail ajouté ensuite (autre fenêtre, bulle) reste actif, et deux modales imbriquées ne sont
 * pas prises en charge : la seconde rendrait la première inerte et la fermeture de la première
 * réactiverait la page sous la seconde. Une seule modale à la fois.
 */
export function Modal({ open, onClose, title, children, actions, className }: ModalProps) {
  if (!open) return null
  return createPortal(
    <ModalContent {...{ onClose, title, actions, className }}>{children}</ModalContent>,
    document.body,
  )
}

function ModalContent({ onClose, title, children, actions, className }: Omit<ModalProps, 'open'>) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const overlay = dialog.parentElement
    const inerted = [...document.body.children].filter(
      (element) => element !== overlay && !element.hasAttribute('inert'),
    )
    for (const element of inerted) element.setAttribute('inert', '')
    document.body.classList.add('has-modal')

    const first = dialog.querySelector<HTMLElement>(FOCUSABLE)
    ;(first ?? dialog).focus()

    return () => {
      for (const element of inerted) element.removeAttribute('inert')
      document.body.classList.remove('has-modal')
      if (opener?.isConnected) {
        opener.focus()
        return
      }
      // L'ouvreur a disparu (ligne supprimée, écran changé) : le focus repart du contenu principal
      // plutôt que du haut du document.
      const main = document.getElementById('contenu')
      if (main) {
        if (!main.hasAttribute('tabindex')) main.tabIndex = -1
        main.focus()
      }
    }
  }, [])

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab') return
    const focusables = [...(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    if (focusables.length === 0) {
      event.preventDefault()
      return
    }
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (
      event.shiftKey &&
      (document.activeElement === first || document.activeElement === dialogRef.current)
    ) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return (
    <div className="modal-overlay">
      <div
        ref={dialogRef}
        className={cx('modal', className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <h2 id={titleId} className="modal__title">
          {title}
        </h2>
        {children && <div className="modal__body">{children}</div>}
        <div className="modal__actions">{actions}</div>
      </div>
    </div>
  )
}
