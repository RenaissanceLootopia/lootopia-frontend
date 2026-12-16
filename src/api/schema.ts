import type { components } from './schema.gen'

/**
 * Type d'un schéma du contrat OpenAPI du backend, par exemple `Schema<'LoginResponse'>`.
 * schema.gen.ts est généré par `npm run api:sync` : ne pas le modifier ni recopier ses types à la main.
 */
export type Schema<Name extends keyof components['schemas']> = components['schemas'][Name]
