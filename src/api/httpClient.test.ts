import { beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '../test/renderRoute'
import { API_URL } from './config'
import { ApiError } from './errors'
import { apiRequest, refreshSession, setSessionExpiredHandler } from './httpClient'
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
    expect(session.isExpired()).toBe(true)
    expect(onExpired).toHaveBeenCalledOnce()
  })

  it.each([
    ['une panne du serveur', () => Promise.resolve(jsonResponse({ status: 503 }, 503))],
    ['une coupure réseau', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('garde la session quand le refresh échoue sur %s', async (_, refreshAnswer) => {
    const onExpired = vi.fn()
    setSessionExpiredHandler(onExpired)
    session.setTokens({ accessToken: 'acces-1', refreshToken: 'refresh-1' })
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ type: '/errors/unauthenticated' }, 401))
      .mockImplementationOnce(refreshAnswer)

    await expect(apiRequest('/me')).rejects.toBeInstanceOf(ApiError)
    expect(session.getRefreshToken()).toBe('refresh-1')
    expect(onExpired).not.toHaveBeenCalled()
  })

  it("ne rouvre pas une session fermée pendant l'appel de refresh (EF-004)", async () => {
    session.setTokens({ accessToken: 'acces-1', refreshToken: 'refresh-1' })
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ type: '/errors/unauthenticated' }, 401))
      .mockImplementationOnce(() => {
        session.clear()
        return Promise.resolve(jsonResponse({ accessToken: 'acces-2', refreshToken: 'refresh-2' }))
      })

    await expect(apiRequest('/me')).rejects.toMatchObject({ status: 401 })
    expect(session.getAccessToken()).toBeNull()
    expect(session.getRefreshToken()).toBeNull()
    expect(session.isExpired()).toBe(false)
  })

  it('attend le verrou des autres onglets puis échange le jeton le plus récent (RG-24)', async () => {
    const request = vi.fn((_name: string, task: () => Promise<boolean>) => {
      // Un autre onglet tenait le verrou et vient d'échanger refresh-1.
      localStorage.setItem('lootopia.refreshToken', 'refresh-2')
      return task()
    })
    vi.stubGlobal('navigator', { locks: { request } })
    session.setTokens({ accessToken: 'acces-1', refreshToken: 'refresh-1' })
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ accessToken: 'acces-3', refreshToken: 'refresh-3' }),
    )

    await expect(refreshSession()).resolves.toBe(true)
    expect(request).toHaveBeenCalledOnce()
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual({
      refreshToken: 'refresh-2',
    })
    expect(session.getRefreshToken()).toBe('refresh-3')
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
