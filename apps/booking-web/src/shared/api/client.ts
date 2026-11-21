/**
 * client.ts
 * 極簡的 typed fetch 包裝。
 * 設計重點：
 * - shared 不直接讀 import.meta.env，由各 app 以 createApiClient({ baseUrl }) 注入，
 *   避免 shared 綁死於 Vite 環境。
 * - 統一錯誤型別 ApiError，讓 TanStack Query 的 onError 能安全 narrow。
 */

export interface ApiClientOptions {
  /** 例如 http://localhost:3000/api */
  baseUrl: string
  /** 取得 auth token（後台使用）；回傳 null 表示未登入 */
  getToken?: () => string | null
  /** token 過期或無權限時的全域處理 */
  onUnauthorized?: () => void
  /** scaffold auth endpoints require X-API-KEY */
  apiKey?: string
  /** CGA workflow/API environment marker; sent as `apienv`. */
  apiEnv?: string
  /** 全域 request loading 狀態；每次 request 保證成對呼叫。 */
  onRequestStart?: () => void | (() => void)
  onRequestEnd?: () => void
}

export type ApiQueryValue = string | number | boolean | undefined
export type ApiQuery = Record<string, ApiQueryValue | ApiQueryValue[]>

/** API 錯誤：帶 HTTP status 與後端錯誤訊息 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export interface ApiClient {
  get: <T>(path: string, query?: ApiQuery) => Promise<T>
  post: <T>(path: string, body?: unknown) => Promise<T>
  put: <T>(path: string, body?: unknown) => Promise<T>
  patch: <T>(path: string, body?: unknown) => Promise<T>
  delete: <T>(path: string) => Promise<T>
}

/** 建立 API client 實例（每個 app 各建一個） */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const { baseUrl, getToken, onUnauthorized, apiKey, apiEnv, onRequestStart, onRequestEnd } = options

  /** 核心 request：組 URL、帶 token、統一 JSON 與錯誤處理 */
  async function request<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: ApiQuery,
  ): Promise<T> {
    const finishRequest = onRequestStart?.()
    try {
      const url = new URL(baseUrl.replace(/\/$/, '') + path)
      if (query) {
        for (const [key, value] of Object.entries(query)) {
          const values = Array.isArray(value) ? value : [value]
          for (const item of values) {
            if (item !== undefined) url.searchParams.append(key, String(item))
          }
        }
      }

      const requestBody = appendApiEnvToBody(body, apiEnv)
      // GET/DELETE 沒有 request body；陣列等固定格式也不能改變結構，
      // 這些情況改以 query parameter 傳遞同一個環境標記。
      if (apiEnv && requestBody === body) url.searchParams.set('apienv', apiEnv)

      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      const token = getToken?.()
      const isPublicPath = path.startsWith('/public/')
      if (token && !isPublicPath) headers.Authorization = `Bearer ${token}`
      if (apiKey) headers['X-API-KEY'] = apiKey

      const res = await fetch(url, {
        method,
        headers,
        body: requestBody === undefined ? undefined : JSON.stringify(requestBody),
      })

      if (!res.ok) {
        if (res.status === 401 && token) onUnauthorized?.()
        // 嘗試讀後端錯誤訊息，失敗則用 statusText
        const message = await res
          .json()
          .then((data: { message?: string }) => data.message ?? res.statusText)
          .catch(() => res.statusText)
        throw new ApiError(res.status, message)
      }

      // 204 No Content 直接回傳 undefined
      if (res.status === 204) return undefined as T
      return (await res.json()) as T
    } finally {
      if (typeof finishRequest === 'function') finishRequest()
      else onRequestEnd?.()
    }
  }

  return {
    get: (path, query) => request('GET', path, undefined, query),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: (path) => request('DELETE', path),
  }
}

function appendApiEnvToBody(body: unknown, apiEnv?: string): unknown {
  if (!apiEnv || !isPlainRecord(body)) return body
  return { ...body, apienv: apiEnv }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}
