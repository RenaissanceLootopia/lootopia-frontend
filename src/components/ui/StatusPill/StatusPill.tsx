import CircleCheck from 'lucide-react/icons/circle-check'
import Globe from 'lucide-react/icons/globe'
import Lock from 'lucide-react/icons/lock'
import Pencil from 'lucide-react/icons/pencil'
import Route from 'lucide-react/icons/route'
import type { ReactNode } from 'react'
import { cx } from '../cx'
import type { Icon } from '../types'
import './StatusPill.css'

export type HuntStatus = 'in-progress' | 'completed' | 'draft' | 'published' | 'closed'

const STATUSES: Record<HuntStatus, { label: string; icon: Icon }> = {
  'in-progress': { label: 'En cours', icon: Route },
  completed: { label: 'Terminée', icon: CircleCheck },
  draft: { label: 'Brouillon', icon: Pencil },
  published: { label: 'Publiée', icon: Globe },
  closed: { label: 'Clôturée', icon: Lock },
}

export interface StatusPillProps {
  status: HuntStatus
  /** Libellé à la place du libellé par défaut. */
  children?: ReactNode
  className?: string
}

/** Pastille de statut d'une chasse : icône, texte et contour, jamais la couleur seule. */
export function StatusPill({ status, children, className }: StatusPillProps) {
  const { label, icon: StatusIcon } = STATUSES[status]
  return (
    <span className={cx('status-pill', `status-pill--${status}`, className)}>
      <StatusIcon size={16} aria-hidden="true" />
      <span>{children ?? label}</span>
    </span>
  )
}

export interface TagProps {
  icon?: Icon
  /** « brand » pour l'objectif final (fond léger de marque). */
  tone?: 'neutral' | 'brand'
  children: ReactNode
  className?: string
}

/** Étiquette (type d'étape : Énigme, Code de lieu, Objectif final). */
export function Tag({ icon: TagIcon, tone = 'neutral', children, className }: TagProps) {
  return (
    <span className={cx('tag', tone === 'brand' && 'tag--brand', className)}>
      {TagIcon && <TagIcon size={16} aria-hidden="true" />}
      <span>{children}</span>
    </span>
  )
}
