import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

// Les routes sont rechargées après avoir fixé import.meta.env.DEV, comme le fait le build.
async function renderWithEnv(dev: boolean, path: string) {
  vi.stubEnv('DEV', dev)
  vi.resetModules()
  const { renderRoute } = await import('./test/renderRoute')
  return renderRoute(path)
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('page de démonstration /demo', () => {
  it('existe en développement', async () => {
    await renderWithEnv(true, '/demo')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Démonstration du thème' }),
    ).toBeVisible()
  })

  it("n'existe pas en production", async () => {
    await renderWithEnv(false, '/demo')
    expect(await screen.findByRole('heading', { level: 1, name: 'Page introuvable' })).toBeVisible()
    expect(screen.queryByText('Démonstration du thème')).not.toBeInTheDocument()
  })
})
