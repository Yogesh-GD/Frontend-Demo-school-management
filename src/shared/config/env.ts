const configuredDataMode = import.meta.env.VITE_DATA_MODE

if (configuredDataMode && configuredDataMode !== 'mock' && configuredDataMode !== 'api') {
  throw new Error('VITE_DATA_MODE must be either "mock" or "api".')
}

export const appConfig = {
  dataMode: configuredDataMode ?? 'mock',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  requestTimeoutMs: 15_000,
} as const
