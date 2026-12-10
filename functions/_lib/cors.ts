import { getAllowedOrigins, getSiteUrl } from '../../shared/siteConfig.js'

export interface CorsEnv {
  SITE_URL?: string
  VITE_SITE_URL?: string
  ALLOWED_ORIGINS?: string
}

export interface CorsOptions {
  methods?: string
  headers?: string
}

export function extractOrigin(value: string): string {
  if (!value) return ''
  try {
    return new URL(value).origin
  } catch {
    return ''
  }
}

export function isAllowedOrigin(originOrReferer: string, env?: CorsEnv): boolean {
  const origin = extractOrigin(originOrReferer)
  if (!origin) return false
  const allowed = getAllowedOrigins(env)
  return allowed.includes(origin)
}

export function validateRequestOrigin(
  request: Request,
  env?: CorsEnv
): { allowed: boolean; reason?: string } {
  const origin = request.headers.get('Origin')?.trim() || ''
  const referer = request.headers.get('Referer')?.trim() || ''
  const secFetchSite = request.headers.get('Sec-Fetch-Site')?.trim() || ''

  if ((origin && !isAllowedOrigin(origin, env)) || (referer && !isAllowedOrigin(referer, env))) {
    return { allowed: false, reason: 'Acesso negado: origem não autorizada.' }
  }

  if (
    secFetchSite &&
    secFetchSite !== 'same-origin' &&
    secFetchSite !== 'same-site' &&
    secFetchSite !== 'none'
  ) {
    return { allowed: false, reason: 'Acesso negado: requisições cross-origin não são permitidas.' }
  }

  return { allowed: true }
}

export function getCorsHeaders(
  request: Request,
  env?: CorsEnv,
  options: CorsOptions = {}
): Record<string, string> {
  const origin = request.headers.get('Origin')?.trim() || ''
  const allowOrigin =
    origin && isAllowedOrigin(origin, env) ? extractOrigin(origin) : getSiteUrl(env)

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': options.methods ?? 'POST, OPTIONS',
    'Access-Control-Allow-Headers': options.headers ?? 'Content-Type',
    Vary: 'Origin',
  }
}
