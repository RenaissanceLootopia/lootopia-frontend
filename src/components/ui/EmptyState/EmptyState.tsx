import type { ReactNode } from 'react'
import { cx } from '../cx'
import type { Icon } from '../types'
import './EmptyState.css'

export interface EmptyStateProps {
  icon: Icon
  title: ReactNode
  /** Niveau de titre si l'état vide ouvre une section ; sinon un simple paragraphe. */
  headingLevel?: 2 | 3 | 4
  children?: ReactNode
  /** Une seule action principale, facultative. */
  action?: ReactNode
  className?: string
}

/** Liste vide : icône dans un disque, titre, texte et action, dans un cadre pointillé. */
export function EmptyState({
  icon: StateIcon,
  title,
  headingLevel,
  children,
  action,
  className,
}: EmptyStateProps) {
  const Title = headingLevel ? (`h${headingLevel}` as const) : 'p'
  return (
    <div className={cx('empty-state', className)}>
      <span className="empty-state__icon" aria-hidden="true">
        <StateIcon size={32} />
      </span>
      <Title className="empty-state__title">{title}</Title>
      {children && <div className="empty-state__text">{children}</div>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  )
}

export interface StatusPageProps {
  icon: Icon
  tone?: 'error' | 'neutral'
  /** Titre de la page (« Accès refusé », « Page introuvable »). */
  title: ReactNode
  /** Niveau du titre : 1 dans un écran (par défaut), plus bas s'il est inclus dans une page. */
  headingLevel?: 1 | 2 | 3 | 4
  /** Phrase principale, en texte d'introduction. */
  lead?: ReactNode
  children?: ReactNode
  action?: ReactNode
  className?: string
}

/** Page d'état (403, 404, erreur) : icône dans un disque, titre, message et bouton. */
export function StatusPage({
  icon: StateIcon,
  tone = 'neutral',
  title,
  headingLevel = 1,
  lead,
  children,
  action,
  className,
}: StatusPageProps) {
  const Title = `h${headingLevel}` as const
  return (
    <div className={cx('status-page', className)}>
      <span className={`status-page__icon status-page__icon--${tone}`} aria-hidden="true">
        <StateIcon size={32} />
      </span>
      <Title className="status-page__title">{title}</Title>
      {lead && <p className="text-intro">{lead}</p>}
      {children && <div className="text-muted">{children}</div>}
      {action}
    </div>
  )
}
