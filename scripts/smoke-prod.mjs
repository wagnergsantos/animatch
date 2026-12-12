import { pathToFileURL } from 'node:url'
import { DEFAULT_SITE_URL, normalizeOrigin } from '../shared/siteConfig.js'

export const SMOKE_ROUTES = [
  '/',
  '/sobre.html',
  '/termos.html',
  '/privacidade.html',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.json',
  '/og-image.jpg',
  '/sw.js',
  '/legal-lang.js',
  '/theme-init.js',
]

const REQUIRED_ROOT_HEADERS = [
  { name: 'content-security-policy', contains: "default-src 'self'" },
  { name: 'x-content-type-options', contains: 'nosniff' },
  { name: 'x-frame-options', contains: 'deny' },
  { name: 'strict-transport-security', contains: 'max-age=' },
]

export function parseCliArgs(argv) {
  let url = ''
  let skipHeaders = false
  let checkWaf = false
  let wafRequests = 35
  let timeoutMs = 10000

  for (const arg of argv) {
    if (arg === '--skip-headers') {
      skipHeaders = true
    } else if (arg === '--check-waf') {
      checkWaf = true
    } else if (arg.startsWith('--waf-requests=')) {
      const parsed = Number.parseInt(arg.slice('--waf-requests='.length), 10)
      if (Number.isInteger(parsed) && parsed > 0) wafRequests = parsed
    } else if (arg.startsWith('--timeout=')) {
      const parsed = Number.parseInt(arg.slice('--timeout='.length), 10)
      if (Number.isInteger(parsed) && parsed > 0) timeoutMs = parsed
    } else if (!arg.startsWith('--') && !url) {
      url = arg
    }
  }

  return { url, skipHeaders, checkWaf, wafRequests, timeoutMs }
}

function isLocalhost(origin) {
  try {
    const { hostname } = new URL(origin)
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'
  } catch {
    return false
  }
}

async function fetchWithTimeout(fetchImpl, url, options, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchImpl(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

export async function runSmoke(rawUrl, options = {}) {
  const origin = normalizeOrigin(rawUrl)
  if (!origin || !/^https?:\/\/[^/\s]+/i.test(origin)) {
    throw new Error(`URL inválida: "${rawUrl}". Exemplo: https://seudominio.com`)
  }

  const {
    skipHeaders = false,
    checkWaf = false,
    wafRequests = 35,
    timeoutMs = 10000,
    fetchImpl = globalThis.fetch,
  } = options

  const results = []
  const bodies = new Map()
  const headersByRoute = new Map()

  for (const route of SMOKE_ROUTES) {
    const fullUrl = `${origin}${route}`
    try {
      const res = await fetchWithTimeout(fetchImpl, fullUrl, { redirect: 'follow' }, timeoutMs)
      const buf = await res.arrayBuffer()
      const size = buf.byteLength
      const ok = res.status === 200 && size > 0

      results.push({
        group: 'routes',
        name: `GET ${route}`,
        ok,
        detail: `HTTP ${res.status} (${size}B)`,
      })

      headersByRoute.set(route, res.headers)
      if (route === '/' || route === '/robots.txt' || route === '/sitemap.xml' || route === '/sw.js') {
        bodies.set(route, new TextDecoder('utf-8').decode(buf))
      }
    } catch (err) {
      results.push({
        group: 'routes',
        name: `GET ${route}`,
        ok: false,
        detail: err?.message || String(err),
      })
    }
  }

  // Validação de headers de segurança (produção / Cloudflare Pages)
  if (!skipHeaders) {
    const rootHeaders = headersByRoute.get('/')
    for (const rule of REQUIRED_ROOT_HEADERS) {
      const actual = rootHeaders?.get(rule.name) || ''
      const ok = actual.toLowerCase().includes(rule.contains.toLowerCase())
      results.push({
        group: 'headers',
        name: `/ ${rule.name}`,
        ok,
        detail: actual ? actual.slice(0, 80) : 'ausente',
      })
    }

    const swCacheControl = headersByRoute.get('/sw.js')?.get('cache-control') || ''
    results.push({
      group: 'headers',
      name: '/sw.js cache-control',
      ok: swCacheControl.toLowerCase().includes('no-cache'),
      detail: swCacheControl || 'ausente',
    })
  }

  // Validação de SW versionado e ausência de placeholder
  const swText = bodies.get('/sw.js') || ''
  results.push({
    group: 'content',
    name: '/sw.js CACHE_NAME versionado',
    ok: swText.length > 0 && !swText.includes('__CACHE_NAME__'),
    detail: swText.includes('__CACHE_NAME__') ? 'placeholder __CACHE_NAME__ encontrado' : 'ok',
  })

  const indexHtml = bodies.get('/') || ''
  results.push({
    group: 'content',
    name: '/ sem literal %VITE_SITE_URL%',
    ok: indexHtml.length > 0 && !indexHtml.includes('%VITE_SITE_URL%'),
    detail: indexHtml.includes('%VITE_SITE_URL%') ? 'placeholder não substituído' : 'ok',
  })

  // Validação de domínio próprio (quando não é localhost)
  if (!isLocalhost(origin)) {
    const robotsTxt = bodies.get('/robots.txt') || ''
    const sitemapXml = bodies.get('/sitemap.xml') || ''
    const isCustomDomain = origin !== DEFAULT_SITE_URL

    results.push({
      group: 'domain',
      name: '/ canonical aponta para o domínio',
      ok: indexHtml.includes(`href="${origin}/"`),
      detail: `esperado ${origin}/`,
    })
    results.push({
      group: 'domain',
      name: '/robots.txt aponta para sitemap do domínio',
      ok: robotsTxt.includes(`${origin}/sitemap.xml`),
      detail: `esperado ${origin}/sitemap.xml`,
    })
    results.push({
      group: 'domain',
      name: '/sitemap.xml usa URLs do domínio',
      ok: sitemapXml.includes(`<loc>${origin}/</loc>`),
      detail: `esperado <loc>${origin}/</loc>`,
    })

    if (isCustomDomain) {
      const combined = `${indexHtml}\n${robotsTxt}\n${sitemapXml}`
      const hasLegacy = combined.includes(DEFAULT_SITE_URL)
      results.push({
        group: 'domain',
        name: 'Zero referências residuais a pages.dev',
        ok: !hasLegacy,
        detail: hasLegacy ? `encontrado ${DEFAULT_SITE_URL}` : 'ok',
      })
    }
  }

  // Validação opcional de WAF Rate Limiting (HTTP 429)
  if (checkWaf) {
    const target = `${origin}/api/mal-proxy?username=__smoke_waf_check__`
    let status429Count = 0
    const statusCounts = new Map()

    for (let i = 0; i < wafRequests; i += 1) {
      try {
        const res = await fetchWithTimeout(
          fetchImpl,
          target,
          { headers: { Origin: origin } },
          timeoutMs
        )
        statusCounts.set(res.status, (statusCounts.get(res.status) || 0) + 1)
        if (res.status === 429) {
          status429Count += 1
          break
        }
      } catch (err) {
        statusCounts.set('ERR', (statusCounts.get('ERR') || 0) + 1)
        if (i === wafRequests - 1) {
          results.push({
            group: 'waf',
            name: 'WAF Rate Limiting (/api/mal-proxy)',
            ok: false,
            detail: err?.message || String(err),
          })
        }
      }
    }

    if (!results.some((r) => r.group === 'waf')) {
      const summary = [...statusCounts.entries()].map(([k, v]) => `${k}×${v}`).join(', ')
      results.push({
        group: 'waf',
        name: 'WAF Rate Limiting (/api/mal-proxy → 429)',
        ok: status429Count > 0,
        detail: status429Count > 0 ? `HTTP 429 acionado (${summary})` : `nenhum 429 em ${wafRequests} reqs (${summary})`,
      })
    }
  }

  const failed = results.filter((r) => !r.ok)
  return {
    origin,
    passed: failed.length === 0,
    total: results.length,
    failedCount: failed.length,
    results,
  }
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2))
  if (!args.url) {
    console.error('Uso: npm run smoke:prod -- <URL> [--skip-headers] [--check-waf] [--waf-requests=35]')
    process.exit(1)
  }

  console.log(`\n🔥 Smoke test em ${args.url}...\n`)
  const report = await runSmoke(args.url, args)

  for (const r of report.results) {
    const icon = r.ok ? '✅' : '❌'
    console.log(`${icon} [${r.group}] ${r.name} — ${r.detail}`)
  }

  console.log(
    `\nResultado: ${report.total - report.failedCount}/${report.total} checks OK.`
  )
  process.exit(report.passed ? 0 : 1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`❌ Erro fatal no smoke test: ${err.message}`)
    process.exit(1)
  })
}
