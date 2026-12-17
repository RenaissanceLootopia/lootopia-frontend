import { describe, expect, it } from 'vitest'
import {
  ApiError,
  canRetry,
  getErrorMessage,
  getFieldErrors,
  MESSAGES,
  pickFieldErrors,
} from './errors'

const http = (status: number, problem: object = {}) =>
  new ApiError('http', status, { status, ...problem })

describe('getErrorMessage (DOC-02 §8)', () => {
  it('affiche le message réseau quand le serveur ne répond pas', () => {
    expect(getErrorMessage(new ApiError('network'))).toBe(
      'Connexion impossible, vérifiez votre réseau ou réessayez dans une minute',
    )
  })

  it.each([
    [403, '/errors/forbidden', MESSAGES.forbidden],
    [404, '/errors/not-found', MESSAGES.notFound],
    [400, '/errors/validation', MESSAGES.validation],
    [500, '/errors/internal', MESSAGES.internal],
  ])('traduit un %i (%s)', (status, type, message) => {
    expect(getErrorMessage(http(status, { type }))).toBe(message)
  })

  it('distingue identifiants faux et session expirée pour un 401', () => {
    const error = http(401, { type: '/errors/unauthenticated' })
    expect(getErrorMessage(error, { context: 'login' })).toBe('E-mail ou mot de passe incorrect')
    expect(getErrorMessage(error)).toBe(MESSAGES.sessionExpired)
  })

  it('affiche le détail en français des 409', () => {
    const error = http(409, { type: '/errors/conflict', detail: 'Ce pseudo est déjà pris.' })
    expect(getErrorMessage(error)).toBe('Ce pseudo est déjà pris.')
  })

  it('indique le délai d’attente des 429', () => {
    const error = http(429, { type: '/errors/too-many-attempts', retryAfterSeconds: 60 })
    expect(getErrorMessage(error)).toBe('Trop de tentatives, réessayez dans 1 minute.')
  })

  it('sans délai connu, annonce quelques minutes à la connexion (RG-23)', () => {
    const error = http(429, { type: '/errors/too-many-attempts' })
    expect(getErrorMessage(error, { context: 'login' })).toBe(
      'Trop de tentatives, réessayez dans quelques minutes',
    )
    expect(getErrorMessage(error)).toBe(MESSAGES.tooManyAttempts)
  })

  it('se rabat sur le code HTTP quand le type manque', () => {
    expect(getErrorMessage(new ApiError('http', 403))).toBe(MESSAGES.forbidden)
  })

  it("n'affiche jamais le détail technique d'une erreur inattendue", () => {
    const error = http(500, { type: '/errors/internal', detail: 'NullPointerException at ...' })
    expect(getErrorMessage(error)).toBe(MESSAGES.internal)
    expect(getErrorMessage(new TypeError('x is undefined'))).toBe(MESSAGES.internal)
  })

  it('donne le message de chaque champ d’un 400', () => {
    const error = http(400, {
      type: '/errors/validation',
      errors: [{ field: 'email', message: "L'e-mail est invalide" }],
    })
    expect(getFieldErrors(error)).toEqual({ email: "L'e-mail est invalide" })
  })
})

describe('pickFieldErrors', () => {
  it('ne garde que les champs nommés d’un 400 et ignore les autres erreurs', () => {
    const error = http(400, {
      type: '/errors/validation',
      errors: [
        { field: 'title', message: 'Trop long' },
        { field: 'steps', message: 'Limite atteinte' },
      ],
    })
    expect(pickFieldErrors(error, ['title', 'hint'])).toEqual({ title: 'Trop long' })
    expect(pickFieldErrors(new ApiError('network'), ['title'])).toEqual({})
  })
})

describe('canRetry', () => {
  it('propose de réessayer après une coupure réseau ou une panne du serveur, pas après un 4xx', () => {
    expect(canRetry(new ApiError('network'))).toBe(true)
    expect(canRetry(http(503))).toBe(true)
    expect(canRetry(http(404))).toBe(false)
    expect(canRetry(http(409))).toBe(false)
    expect(canRetry(new Error('inattendue'))).toBe(false)
  })
})
