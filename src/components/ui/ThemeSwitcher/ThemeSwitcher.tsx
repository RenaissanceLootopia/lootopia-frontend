import Monitor from 'lucide-react/icons/monitor'
import Moon from 'lucide-react/icons/moon'
import Sun from 'lucide-react/icons/sun'
import { useId } from 'react'
import type { ThemePreference } from '../../../theme/themeStore'
import { useTheme } from '../../../theme/useTheme'
import { SegmentedControl, type SegmentOption } from '../SegmentedControl/SegmentedControl'

const OPTIONS: SegmentOption<ThemePreference>[] = [
  { value: 'system', label: 'Système', icon: Monitor },
  { value: 'light', label: 'Clair', icon: Sun },
  { value: 'dark', label: 'Sombre', icon: Moon },
]

const HELP =
  '«\u00a0Système\u00a0» suit le réglage de votre appareil. Votre choix est mémorisé sur ce navigateur.'

/** Choix du thème (E-11) : mémorisé sur ce navigateur, « Système » par défaut. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme()
  // Nom propre à chaque instance : deux sélecteurs sur une page ne forment pas un seul groupe.
  const name = `theme-${useId()}`
  return (
    <SegmentedControl
      className={className}
      legend="Thème d'affichage"
      name={name}
      options={OPTIONS}
      value={preference}
      onChange={setPreference}
      help={HELP}
    />
  )
}
