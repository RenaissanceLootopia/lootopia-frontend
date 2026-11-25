import LoaderCircle from 'lucide-react/icons/loader-circle'
import { cx } from '../cx'
import './Loading.css'

export interface LoadingProps {
  label?: string
  className?: string
}

/** Indicateur de chargement : icône et texte, annoncé par role="status". */
export function Loading({ label = 'Chargement…', className }: LoadingProps) {
  return (
    <p className={cx('loading', className)} role="status">
      <LoaderCircle className="loading__icon" size={20} aria-hidden="true" />
      <span>{label}</span>
    </p>
  )
}

export type SkeletonShape = 'title' | 'line' | 'medium' | 'short' | 'block' | 'field'

/** Forme grise qui réserve la place d'un contenu en chargement ; masquée aux lecteurs d'écran. */
export function Skeleton({
  shape = 'line',
  className,
}: {
  shape?: SkeletonShape
  className?: string
}) {
  return <span className={cx('skeleton', `skeleton--${shape}`, className)} aria-hidden="true" />
}

/** Carte squelette : titre et deux lignes, à côté d'un indicateur Loading. */
export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cx('skeleton-card', className)} aria-hidden="true">
      <Skeleton shape="title" />
      <Skeleton shape="medium" />
      <Skeleton shape="short" />
    </div>
  )
}
