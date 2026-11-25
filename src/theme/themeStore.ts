import { colors, type ThemeName } from './tokens'

/** « system » suit le réglage de l'appareil ; « light » et « dark » sont un choix manuel. */
export type ThemePreference = 'system' | ThemeName

/** Clé partagée avec public/theme-init.js, qui pose le thème avant le premier rendu. */
export const THEME_STORAGE_KEY = 'lootopia.theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

function isManualTheme(value: unknown): value is ThemeName {
  return value === 'light' || value === 'dark'
}

function readStoredPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return isManualTheme(value) ? value : 'system'
  } catch {
    // Stockage indisponible (navigation privée stricte, cookies bloqués) : on suit le système.
    return 'system'
  }
}

function writeStoredPreference(preference: ThemePreference) {
  try {
    if (preference === 'system') localStorage.removeItem(THEME_STORAGE_KEY)
    else localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Le choix s'applique quand même, il ne sera simplement pas retenu au prochain chargement.
  }
}

/** Pose data-theme sur <html> et accorde la couleur de la barre du navigateur au thème choisi. */
function applyPreference(preference: ThemePreference) {
  const root = document.documentElement
  if (preference === 'system') root.removeAttribute('data-theme')
  else root.setAttribute('data-theme', preference)

  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const scheme: ThemeName = meta.getAttribute('media')?.includes('dark') ? 'dark' : 'light'
    meta.content = colors[preference === 'system' ? scheme : preference].bg
  }
}

let current: ThemePreference = readStoredPreference()
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) listener()
}

function handleStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== THEME_STORAGE_KEY) return
  themeStore.reload()
}

export const themeStore = {
  getPreference: (): ThemePreference => current,

  setPreference(preference: ThemePreference) {
    current = preference
    writeStoredPreference(preference)
    applyPreference(preference)
    notify()
  },

  /** Relit le choix mémorisé et l'applique : au démarrage, ou quand un autre onglet le change. */
  reload() {
    current = readStoredPreference()
    applyPreference(current)
    notify()
  },

  subscribe(listener: () => void) {
    if (listeners.size === 0) window.addEventListener('storage', handleStorage)
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) window.removeEventListener('storage', handleStorage)
    }
  },
}

function darkQuery(): MediaQueryList | null {
  return typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null
}

export const systemTheme = {
  get: (): ThemeName => (darkQuery()?.matches ? 'dark' : 'light'),
  subscribe(listener: () => void) {
    const query = darkQuery()
    query?.addEventListener('change', listener)
    return () => query?.removeEventListener('change', listener)
  },
}
