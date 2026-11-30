import axios, { AxiosError, type AxiosResponse } from 'axios'
import { appConfig } from '@/shared/config/env'

export type ApiProblem = {
  title?: string
  detail?: string
  status?: number
  traceId?: string
}

export class ApiRequestError extends Error {
  readonly status: number | undefined
  readonly traceId: string | undefined
  readonly code: string | undefined

  constructor(message: string, options: { status?: number; traceId?: string; code?: string }) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = options.status
    this.traceId = options.traceId
    this.code = options.code
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readProblem(response: AxiosResponse<unknown> | undefined): ApiProblem | undefined {
  const data: unknown = response?.data
  if (!isRecord(data)) return undefined

  return {
    title: typeof data['title'] === 'string' ? data['title'] : undefined,
    detail: typeof data['detail'] === 'string' ? data['detail'] : undefined,
    status: typeof data['status'] === 'number' ? data['status'] : response?.status,
    traceId: typeof data['traceId'] === 'string' ? data['traceId'] : undefined,
  }
}

export function normalizeApiError(error: unknown): ApiRequestError {
  if (axios.isAxiosError<unknown>(error)) {
    const problem = readProblem(error.response)
    return new ApiRequestError(
      problem?.detail ?? problem?.title ?? error.message ?? 'The request could not be completed.',
      { status: problem?.status, traceId: problem?.traceId, code: error.code },
    )
  }

  return new ApiRequestError(
    error instanceof Error ? error.message : 'The request could not be completed.',
    {},
  )
}

export const http = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: appConfig.requestTimeoutMs,
  withCredentials: true,
  headers: { Accept: 'application/json' },
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof AxiosError && error.code === AxiosError.ERR_CANCELED) {
      return Promise.reject(error)
    }
    return Promise.reject(normalizeApiError(error))
  },
)
