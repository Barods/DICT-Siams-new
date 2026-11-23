type Tokens = {
  access: string
  refresh: string
}

type ApiOptions = {
  method?: string
  body?: unknown
  token?: string | null
  retryUnauthorized?: boolean
}

const accessTokenKey = 'siams-access-token'
const refreshTokenKey = 'siams-refresh-token'
const configuredApiBase = (import.meta as ImportMeta & {
  env?: { VITE_API_BASE_URL?: string }
}).env?.VITE_API_BASE_URL
const apiRoot = `${(configuredApiBase || 'http://localhost:8000').replace(/\/+$/, '')}/api/v1`

let refreshInFlight: Promise<string | null> | null = null

function messageFromPayload(payload: unknown): string {
  if (typeof payload === 'string') return payload
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    const detail = record.detail ?? record.non_field_errors
    if (typeof detail === 'string') return detail
    const messages = Object.entries(record).flatMap(([field, value]) => {
      const entries = Array.isArray(value) ? value : [value]
      return entries.map((entry) => `${field}: ${String(entry)}`)
    })
    if (messages.length) return messages.join(' ')
  }
  return 'The server returned an unexpected response.'
}

async function responsePayload(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) return response.json()
  const payload = await response.text()
  if (contentType.includes('text/html') || /^\s*<!doctype html|^\s*<html/i.test(payload)) {
    return { detail: `The server returned an unexpected HTML response (HTTP ${response.status}). Please try again later.` }
  }
  return payload
}

function tokensFromPayload(payload: unknown): Tokens {
  if (
    !payload
    || typeof payload !== 'object'
    || !('access' in payload)
    || !('refresh' in payload)
    || typeof payload.access !== 'string'
    || typeof payload.refresh !== 'string'
  ) {
    throw new Error('The server returned an invalid sign-in response.')
  }
  return { access: payload.access, refresh: payload.refresh }
}

function saveTokens(tokens: Tokens) {
  localStorage.setItem(accessTokenKey, tokens.access)
  localStorage.setItem(refreshTokenKey, tokens.refresh)
}

export function getAccessToken(): string | null {
  return localStorage.getItem(accessTokenKey)
}

export function clearTokens() {
  localStorage.removeItem(accessTokenKey)
  localStorage.removeItem(refreshTokenKey)
}

export async function signIn(email: string, password: string): Promise<string> {
  const response = await fetch(`${apiRoot}/auth/jwt/create/`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const payload = await responsePayload(response)
  if (!response.ok) throw new Error(messageFromPayload(payload))
  const tokens = tokensFromPayload(payload)
  saveTokens(tokens)
  return tokens.access
}

export type AccountDetails = {
  email: string
  first_name: string
  last_name: string
  position: string
  office: number
}

export async function createAccount(account: AccountDetails & { password: string }): Promise<void> {
  await apiRequest('/users/signup/', {
    method: 'POST',
    body: account,
    token: null,
  })
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight
  const refresh = localStorage.getItem(refreshTokenKey)
  if (!refresh) {
    clearTokens()
    return null
  }

  refreshInFlight = (async () => {
    const response = await fetch(`${apiRoot}/auth/jwt/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
    const payload = await responsePayload(response)
    if (!response.ok) {
      clearTokens()
      return null
    }

    if (!payload || typeof payload !== 'object' || !('access' in payload) || typeof payload.access !== 'string') {
      clearTokens()
      throw new Error('The server returned an invalid token refresh response.')
    }
    const tokens: { access: string; refresh?: string } = {
      access: payload.access,
      refresh: 'refresh' in payload && typeof payload.refresh === 'string' ? payload.refresh : undefined,
    }
    localStorage.setItem(accessTokenKey, tokens.access)
    if (tokens.refresh) localStorage.setItem(refreshTokenKey, tokens.refresh)
    return tokens.access
  })()

  try {
    return await refreshInFlight
  } finally {
    refreshInFlight = null
  }
}

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const token = options.token === undefined ? getAccessToken() : options.token
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${apiRoot}${path}`, {
    method: options.method || (options.body === undefined ? 'GET' : 'POST'),
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })

  if (response.status === 401 && token && options.retryUnauthorized !== false) {
    const refreshedToken = await refreshAccessToken()
    if (!refreshedToken) throw new Error('Your session has expired. Sign in again.')
    return apiRequest<T>(path, { ...options, token: refreshedToken, retryUnauthorized: false })
  }
  if (response.status === 401 && !token) {
    throw new Error('Sign in to SIAMS before accessing this feature.')
  }

  if (response.status === 204) return undefined as T
  const payload = await responsePayload(response)
  if (!response.ok) throw new Error(messageFromPayload(payload))
  return payload as T
}
