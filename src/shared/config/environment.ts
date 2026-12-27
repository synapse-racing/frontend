import { z } from 'zod'

const localHosts = new Set(['localhost', '127.0.0.1', '[::1]'])

export function resolveApiUrl(value: string, page: URL): URL {
  const api = new URL(value, page)
  const isLocalHttp = page.protocol === 'http:' && api.protocol === 'http:' &&
    localHosts.has(page.hostname) && localHosts.has(api.hostname)

  if (!isLocalHttp && (page.protocol !== 'https:' || api.protocol !== 'https:')) {
    throw new Error('Secure connection required')
  }

  return api
}

const urlOrRootRelative = (value: string) => {
  if (!/^(?:\/(?![\\/])|https?:\/\/)/i.test(value)) return false
  const url = URL.parse(value, 'https://localhost')
  return !!url && !url.username && !url.password && !url.search && !url.hash
}

const environmentSchema = z.object({
  VITE_API_URL: z.string().refine(
    urlOrRootRelative,
    'VITE_API_URL must be an HTTP(S) URL or root-relative path without credentials, query or fragment',
  ),
  VITE_WS_URL: z.string().optional().refine(
    (value) => value === undefined || value === '' || urlOrRootRelative(value),
    'VITE_WS_URL must be an HTTP(S) URL or root-relative path without credentials, query or fragment',
  ),
})

const parsedEnvironment = environmentSchema.parse({
  VITE_API_URL: import.meta.env.VITE_API_URL ?? '/api',
  VITE_WS_URL: import.meta.env.VITE_WS_URL,
})

export const environment: { apiUrl: string; wsUrl?: string } = {
  apiUrl: parsedEnvironment.VITE_API_URL.replace(/\/+$/, ''),
  wsUrl: parsedEnvironment.VITE_WS_URL
    ? parsedEnvironment.VITE_WS_URL.replace(/\/+$/, '')
    : undefined,
}
