import { useSyncExternalStore } from 'react'
import { systemTheme, themeStore, type ThemePreference } from './themeStore'
import type { ThemeName } from './tokens'

export interface ThemeState {
  /** Choix de l'utilisateur, « system » par défaut. */
  preference: ThemePreference
  /** Thème réellement affiché, pour choisir une image claire ou sombre. */
  resolvedTheme: ThemeName
  setPreference: (preference: ThemePreference) => void
}

export function useTheme(): ThemeState {
  const preference = useSyncExternalStore(themeStore.subscribe, themeStore.getPreference)
  const system = useSyncExternalStore(systemTheme.subscribe, systemTheme.get)
  return {
    preference,
    resolvedTheme: preference === 'system' ? system : preference,
    setPreference: themeStore.setPreference,
  }
}
