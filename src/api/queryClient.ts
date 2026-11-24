import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './errors'

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Une seule nouvelle tentative, et seulement pour une coupure réseau : un 4xx ne changera pas.
        retry: (failureCount, error) =>
          failureCount < 1 && error instanceof ApiError && error.kind === 'network',
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  })
}
