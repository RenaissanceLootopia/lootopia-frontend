import { useTheme } from '../../../theme/useTheme'

// Proportions du logo horizontal (viewBox 938 × 256).
const RATIO = 256 / 938

export interface LogoProps {
  /** 140 px au minimum (charte §2.2) : en dessous, utiliser le symbole seul. */
  width: 140 | 160 | 220
  alt?: string
  className?: string
}

/** Logo horizontal, version claire ou sombre selon le thème affiché. */
export function Logo({ width, alt = 'Lootopia', className }: LogoProps) {
  const { resolvedTheme } = useTheme()
  const version = resolvedTheme === 'dark' ? 'sombre' : 'clair'
  return (
    <img
      className={className}
      src={`/marque/lootopia-horizontal-${version}.svg`}
      alt={alt}
      width={width}
      height={Math.round(width * RATIO)}
    />
  )
}
