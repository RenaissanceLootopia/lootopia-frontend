import ChevronRight from 'lucide-react/icons/chevron-right'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from '../cx'
import './Card.css'

export interface CardProps {
  as?: 'section' | 'article' | 'div' | 'li'
  children: ReactNode
  className?: string
  /** Pour une section : id du titre qui la nomme. */
  'aria-labelledby'?: string
}

/** Carte : surface, contour discret, rayon 16 px, ombre légère. */
export function Card({ as: Element = 'div', children, className, ...rest }: CardProps) {
  return (
    <Element className={cx('card', className)} {...rest}>
      {children}
    </Element>
  )
}

export interface LinkCardProps {
  to: string
  title: ReactNode
  headingLevel?: 2 | 3
  /** Contenu sous le titre (métadonnées, pastille) ; il ne doit pas contenir d'autre lien. */
  children?: ReactNode
  as?: 'article' | 'li' | 'div'
  className?: string
}

/**
 * Carte entièrement cliquable : le lien est sur le titre et sa zone s'étend à toute la carte,
 * ce qui garde un nom de lien court pour les lecteurs d'écran.
 */
export function LinkCard({
  to,
  title,
  headingLevel = 2,
  children,
  as: Element = 'article',
  className,
}: LinkCardProps) {
  const Heading = `h${headingLevel}` as const
  return (
    <Element className={cx('card', 'card--link', className)}>
      <div className="card__header">
        <Heading className="card__title">
          <Link className="card__link" to={to}>
            {title}
          </Link>
        </Heading>
        <ChevronRight className="card__chevron" size={24} aria-hidden="true" />
      </div>
      {children}
    </Element>
  )
}
