/**
 * lib.ts
 * booking-web 專用的共享單例：ApiClient、QueryClient。
 * ApiClient 會：
 *  - 帶上 customer auth token（若已登入）
 *  - 只有在 VITE_USE_MOCK=true 時，改走 mock/handlers
 */
import { QueryClient } from '@tanstack/react-query'
import { createApiClient, ApiError, type ApiQuery } from '@studio/shared'
import { authStorage } from './auth/storage'
import { handleMock, MockHttpError } from './mock/handlers'
import { beginNetworkActivity } from './networkActivity'

const useMock = import.meta.env.VITE_USE_MOCK === 'true'
const apiEnv = import.meta.env.VITE_API_ENV?.trim() || 'dev'

/** 建立預約使用的 CGA workflow；dev / prod 由各自的建置環境提供不同 ID。 */
export const bookingWorkflowId = import.meta.env.VITE_BOOKING_WORKFLOW_ID?.trim() || ''

/** 瀏覽器以外也能連到的 CGA API 網址，供綠界 callback 與付款頁使用。 */
export const publicApiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? 'https://nokfrdht.cgapps.dev/api').replace(/\/$/, '')
export const ecpayReturnUrl = import.meta.env.VITE_ECPAY_RETURN_URL?.trim()
  || `${publicApiBaseUrl}/workflow/ecpay-webhook`

const apiBaseUrl = import.meta.env.DEV
  ? `${window.location.origin}/api`
  : publicApiBaseUrl

/** 真實 ApiClient：從環境變數讀 baseUrl，token 由 authStorage 動態提供 */
const realApi = createApiClient({
  baseUrl: apiBaseUrl,
  getToken: () => authStorage.getToken(),
  onUnauthorized: () => {
    authStorage.clearAll()
    if (!window.location.pathname.startsWith('/login')) {
      const next = encodeURIComponent(window.location.pathname + window.location.search)
      window.location.assign(`/login?next=${next}`)
    }
  },
  apiKey: import.meta.env.VITE_API_KEY,
  apiEnv,
  onRequestStart: beginNetworkActivity,
})

/** Mock ApiClient：與 realApi 同介面，但走 handlers 而非 fetch */
const mockApi = {
  get: <T,>(path: string, query?: ApiQuery) => call<T>('GET', path, undefined, query),
  post: <T,>(path: string, body?: unknown) => call<T>('POST', path, body),
  put: <T,>(path: string, body?: unknown) => call<T>('PUT', path, body),
  patch: <T,>(path: string, body?: unknown) => call<T>('PATCH', path, body),
  delete: <T,>(path: string) => call<T>('DELETE', path),
}

async function call<T>(
  method: string,
  path: string,
  body?: unknown,
  query?: ApiQuery,
): Promise<T> {
  const finish = beginNetworkActivity()
  const mockBody = appendApiEnvToBody(body)
  const requestQuery = mockBody === body ? { ...query, apienv: apiEnv } : query
  const q = requestQuery
    ? '?' + new URLSearchParams(
        Object.entries(requestQuery)
          .filter(([, v]) => v !== undefined)
          .flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map((item) => [k, String(item)])),
      ).toString()
    : ''
  try {
    return (await handleMock(method, path + q, mockBody)) as T
  } catch (e) {
    if (e instanceof MockHttpError) throw new ApiError(e.status, e.message)
    throw e
  } finally {
    finish()
  }
}

function appendApiEnvToBody(body: unknown): unknown {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return body
  return { ...(body as Record<string, unknown>), apienv: apiEnv }
}

export const api = useMock ? mockApi : realApi

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true,
      staleTime: 15_000,
      gcTime: 5 * 60_000,
    },
  },
})
