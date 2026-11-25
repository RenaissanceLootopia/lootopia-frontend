import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import initScript from '../../public/theme-init.js?raw'
import { ThemeSwitcher } from '../components/ui/ThemeSwitcher/ThemeSwitcher'
import { THEME_STORAGE_KEY, themeStore } from './themeStore'
import { useTheme } from './useTheme'

const root = document.documentElement

function addThemeColorMetas() {
  document.head.innerHTML = `
    <meta name="theme-color" content="#F4EEE4" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#1A1412" media="(prefers-color-scheme: dark)" />`
}

function themeColors() {
  return [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map(
    (meta) => meta.content,
  )
}

function breakStorage() {
  const error = new DOMException('Stockage refusé', 'SecurityError')
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw error
  })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw error
  })
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
    throw error
  })
}

/** Faux réglage du système : une seule liste de requête, dont on peut changer la valeur. */
function stubSystemTheme(dark: boolean) {
  const listeners = new Set<() => void>()
  const query = {
    matches: dark,
    media: '(prefers-color-scheme: dark)',
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }
  vi.stubGlobal('matchMedia', () => query)
  return (nextDark: boolean) => {
    query.matches = nextDark
    for (const listener of listeners) listener()
  }
}

function ResolvedTheme() {
  return <p>Thème affiché : {useTheme().resolvedTheme}</p>
}

beforeEach(() => {
  addThemeColorMetas()
  root.removeAttribute('data-theme')
  themeStore.reload()
})

describe('choix du thème', () => {
  it('suit le système par défaut', () => {
    render(<ThemeSwitcher />)
    expect(screen.getByRole('radio', { name: 'Système' })).toBeChecked()
    expect(root).not.toHaveAttribute('data-theme')
    expect(themeColors()).toEqual(['#F4EEE4', '#1A1412'])
  })

  it('applique et mémorise un choix manuel, puis revient au système', async () => {
    render(<ThemeSwitcher />)
    expect(screen.getByRole('group', { name: "Thème d'affichage" })).toBeVisible()

    await userEvent.click(screen.getByRole('radio', { name: 'Sombre' }))
    expect(root).toHaveAttribute('data-theme', 'dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(themeColors()).toEqual(['#1A1412', '#1A1412'])

    await userEvent.click(screen.getByRole('radio', { name: 'Clair' }))
    expect(root).toHaveAttribute('data-theme', 'light')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')

    await userEvent.click(screen.getByRole('radio', { name: 'Système' }))
    expect(root).not.toHaveAttribute('data-theme')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull()
  })

  it('reprend au chargement le choix mémorisé', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    themeStore.reload()
    render(<ThemeSwitcher />)
    expect(root).toHaveAttribute('data-theme', 'dark')
    expect(screen.getByRole('radio', { name: 'Sombre' })).toBeChecked()
  })

  it('ignore une valeur mémorisée inconnue', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'violet')
    themeStore.reload()
    expect(themeStore.getPreference()).toBe('system')
    expect(root).not.toHaveAttribute('data-theme')
  })

  it('fonctionne sans stockage disponible, le temps de la visite', async () => {
    breakStorage()
    expect(() => themeStore.reload()).not.toThrow()
    render(<ThemeSwitcher />)
    expect(screen.getByRole('radio', { name: 'Système' })).toBeChecked()

    await userEvent.click(screen.getByRole('radio', { name: 'Sombre' }))
    expect(root).toHaveAttribute('data-theme', 'dark')
    expect(screen.getByRole('radio', { name: 'Sombre' })).toBeChecked()
  })
})

describe('changements venus de l’extérieur', () => {
  it('suit en direct un changement du réglage du système', () => {
    const setSystemDark = stubSystemTheme(false)
    render(<ResolvedTheme />)
    expect(screen.getByText('Thème affiché : light')).toBeVisible()

    act(() => setSystemDark(true))
    expect(screen.getByText('Thème affiché : dark')).toBeVisible()
  })

  it('ignore le réglage du système quand un thème est choisi', () => {
    const setSystemDark = stubSystemTheme(false)
    themeStore.setPreference('light')
    render(<ResolvedTheme />)
    act(() => setSystemDark(true))
    expect(screen.getByText('Thème affiché : light')).toBeVisible()
  })

  it('reprend le choix fait dans un autre onglet (événement storage)', () => {
    render(<ThemeSwitcher />)
    expect(screen.getByRole('radio', { name: 'Système' })).toBeChecked()

    act(() => {
      localStorage.setItem(THEME_STORAGE_KEY, 'dark')
      window.dispatchEvent(
        new StorageEvent('storage', { key: THEME_STORAGE_KEY, newValue: 'dark' }),
      )
    })
    expect(screen.getByRole('radio', { name: 'Sombre' })).toBeChecked()
    expect(root).toHaveAttribute('data-theme', 'dark')

    act(() => {
      localStorage.removeItem(THEME_STORAGE_KEY)
      window.dispatchEvent(new StorageEvent('storage', { key: THEME_STORAGE_KEY, newValue: null }))
    })
    expect(screen.getByRole('radio', { name: 'Système' })).toBeChecked()
    expect(root).not.toHaveAttribute('data-theme')
  })
})

describe('public/theme-init.js (avant le premier rendu)', () => {
  const runInitScript = () => new Function(initScript)()

  it('pose le thème mémorisé sur <html>', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    runInitScript()
    expect(root).toHaveAttribute('data-theme', 'dark')
  })

  it('ne pose rien pour le réglage du système ou une valeur inconnue', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'violet')
    runInitScript()
    expect(root).not.toHaveAttribute('data-theme')
  })

  it('ne casse pas la page si le stockage est indisponible', () => {
    breakStorage()
    expect(runInitScript).not.toThrow()
    expect(root).not.toHaveAttribute('data-theme')
  })
})
