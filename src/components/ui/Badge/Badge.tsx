import { useTheme } from '../../../theme/useTheme'
import { cx } from '../cx'
import './Badge.css'

export interface BadgeProps {
  name: string
  /** Date d'obtention ; sans date, le badge est « À débloquer ». */
  earnedAt?: Date
  /** 96 px en fin de chasse, 64 px dans Mon espace, 48 px au minimum dans une liste. */
  size?: 96 | 64 | 48
  /** Agrandissement de 0,9 à 1 à l'obtention (supprimé si le mouvement est réduit). */
  animate?: boolean
  className?: string
}

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

/**
 * Badge de récompense (charte §8) : gabarit clair ou sombre selon le thème affiché, nom et état
 * écrits en HTML sous l'image (l'image a donc un texte de remplacement vide).
 */
export function Badge({ name, earnedAt, size = 64, animate = false, className }: BadgeProps) {
  const { resolvedTheme } = useTheme()
  const variant = earnedAt ? 'obtenu' : 'a-debloquer'
  const theme = resolvedTheme === 'dark' ? 'sombre' : 'clair'
  return (
    <div className={cx('badge', animate && 'badge--animate', className)}>
      <img
        className="badge__image"
        src={`/badges/badge-${variant}-${theme}.svg`}
        alt=""
        width={size}
        height={size}
      />
      <p className="badge__name">{name}</p>
      <p className="badge__state">
        {earnedAt ? `Obtenu le ${dateFormat.format(earnedAt)}` : 'À débloquer'}
      </p>
    </div>
  )
}
