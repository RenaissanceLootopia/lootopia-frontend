import CircleCheck from 'lucide-react/icons/circle-check'
import CircleX from 'lucide-react/icons/circle-x'
import Info from 'lucide-react/icons/info'
import TriangleAlert from 'lucide-react/icons/triangle-alert'
import type { ReactNode } from 'react'
import { cx } from '../cx'
import type { Icon } from '../types'
import './Message.css'

export type MessageTone = 'error' | 'success' | 'warning' | 'info'

const ICONS: Record<MessageTone, Icon> = {
  error: CircleX,
  success: CircleCheck,
  warning: TriangleAlert,
  info: Info,
}

export interface MessageProps {
  tone: MessageTone
  title: ReactNode
  /** Texte sous le titre, facultatif. */
  children?: ReactNode
  /** Boutons d'action (Réessayer…), placés sous le texte. */
  actions?: ReactNode
  className?: string
}

/** Message d'état : icône, titre et texte ; une erreur est une alerte, le reste un statut. */
export function Message({ tone, title, children, actions, className }: MessageProps) {
  const ToneIcon = ICONS[tone]
  return (
    <div
      className={cx('message', `message--${tone}`, className)}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <ToneIcon className="message__icon" size={20} aria-hidden="true" />
      <div className="message__body">
        <p className="message__title">{title}</p>
        {children && <div className="message__text">{children}</div>}
        {actions && <div className="message__actions">{actions}</div>}
      </div>
    </div>
  )
}
