import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '../test/renderRoute'
import { API_URL } from './config'
import { ApiError } from './errors'
import { apiRequest, setSessionExpiredHandler } from './httpClient'
import { session } from './session'

const fetchMock = vi.fn<typeof fetch>()

function authorizationOf(call: number) {
  const init = fetchMock.mock.calls[call][1]
  return (init?.headers as Record<string, string>).Authorization
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
})

describe('apiRequest', () => {
  it("ajoute le jeton d'accès à chaque appel", async () => {
    session.setTokens({ accessToken: 'acces-1', refreshToken: 'refresh-1' })
    fetchMock.mockResolvedValueOnce(jsonResponse({ ok: true }))

    await expect(apiRequest('/me')).resolves.toEqual({ ok: true })
    expect(fetchMock.mock.calls[0][0]).toBe(`${API_URL}/me`)
    expect(authorizationOf(0)).toBe('Bearer acces-1')
  })

  it('sur un 401, rafraîchit la session une fois puis rejoue la requête', async () => {
    session.setTokens({ accessToken: 'acces-1', refreshToken: 'refresh-1' })
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ type: '/errors/unauthenticated' }, 401))
      .mockResolvedValueOnce(jsonResponse({ accessToken: 'acces-2', refreshToken: 'refresh-2' }))
      .mockResolvedValueOnce(jsonResponse({ pseudo: 'alice' }))

    await expect(apiRequest('/me')).resolves.toEqual({ pseudo: 'alice' })
    expect(fetchMock.mock.calls[1][0]).toBe(`${API_URL}/auth/refresh`)
    expect(authorizationOf(2)).toBe('Bearer acces-2')
    expect(session.getRefreshToken()).toBe('refresh-2')
  })

  it('partage un seul refresh entre des appels simultanés', async () => {
    session.setTokens({ accessToken: 'acces-1', refreshToken: 'refresh-1' })
    fetchMock.mockImplementation(async (input, init) => {
      const url = String(input)
      if (url.endsWith('/auth/refresh')) {
        return jsonResponse({ accessToken: 'acces-2', refreshToken: 'refresh-2' })
      }
      const auth = (init?.headers as Record<string, string>).Authorization
      return auth === 'Bearer acces-2' ? jsonResponse({}) : jsonResponse({}, 401)
    })

    await Promise.all([apiRequest('/a'), apiRequest('/b')])
    const refreshCalls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/refresh'))
    expect(refreshCalls).toHaveLength(1)
  })

  it('si le refresh échoue, vide la session et renvoie vers la connexion', async () => {
    const onExpired = vi.fn()
    setSessionExpiredHandler(onExpired)
    session.setTokens({ accessToken: 'acces-1', refreshToken: 'refresh-1' })
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ type: '/errors/unauthenticated' }, 401))
      .mockResolvedValueOnce(jsonResponse({ type: '/errors/unauthenticated' }, 401))

    await expect(apiRequest('/me')).rejects.toMatchObject({ status: 401 })
    expect(session.getAccessToken()).toBeNull()
    expect(session.getRefreshToken()).toBeNull()
    expect(onExpired).toHaveBeenCalledOnce()
  })

  it("transforme l'absence de réponse en erreur réseau", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    const error = await apiRequest('/hunts').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).kind).toBe('network')
  })

  it('lit le corps RFC 9457 des erreurs', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ type: '/errors/forbidden', status: 403, title: 'Accès refusé' }, 403),
    )

    await expect(apiRequest('/organizer/hunts')).rejects.toMatchObject({
      status: 403,
      problem: { type: '/errors/forbidden' },
    })
  })
})
