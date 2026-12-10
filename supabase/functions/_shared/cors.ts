const DEFAULT_SITE_URL = 'https://animatch-app.pages.dev'

const DEFAULT_ALLOWED_ORIGINS = [DEFAULT_SITE_URL]

function readAllowedOrigins(): string[] {
  const envOrigins = Deno.env.get('ALLOWED_ORIGINS')
  if (envOrigins) {
    return envOrigins.split(',').map((s) => s.trim()).filter(Boolean)
  }
  return DEFAULT_ALLOWED_ORIGINS
}

function readSiteUrl(): string {
  return Deno.env.get('SITE_URL') || DEFAULT_SITE_URL
}

export const ALLOWED_ORIGINS = readAllowedOrigins()

export const DEFAULT_ALLOWED_ORIGIN = readSiteUrl()

export function getCorsHeaders(req?: Request): Record<string, string> {
  const origin = req?.headers.get('origin')?.trim() ?? ''
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : DEFAULT_ALLOWED_ORIGIN

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  }
}

export const corsHeaders = getCorsHeaders()
