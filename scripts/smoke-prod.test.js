import { describe, it, expect } from 'vitest'
import { parseCliArgs, runSmoke, SMOKE_ROUTES } from './smoke-prod.mjs'

function makeResponse(body, { status = 200, headers = {} } = {}) {
  const bytes = new TextEncoder().encode(body)
  const h = new Headers(headers)
  return {
    status,
    headers: h,
    async arrayBuffer() {
      return bytes.buffer
    },
  }
}

function createMockFetch(origin, overrides = {}) {
  return async (url) => {
    const pathname = new URL(url).pathname
    if (overrides[pathname]) {
      return overrides[pathname](url)
    }

    const baseHeaders = {
      'content-security-policy': "default-src 'self'; script-src 'self'",
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'strict-transport-security': 'max-age=31536000; includeSubDomains; preload',
    }

    if (pathname === '/') {
      return makeResponse(
        `<!doctype html><head><link rel="canonical" href="${origin}/" /></head>`,
        { headers: baseHeaders }
      )
    }
    if (pathname === '/robots.txt') {
      return makeResponse(`User-agent: *\nSitemap: ${origin}/sitemap.xml\n`)
    }
    if (pathname === '/sitemap.xml') {
      return makeResponse(`<urlset><url><loc>${origin}/</loc></url></urlset>`)
    }
    if (pathname === '/sw.js') {
      return makeResponse(`const CACHE_NAME = 'animatch-123456'`, {
        headers: { 'cache-control': 'no-cache' },
      })
    }
    return makeResponse('ok')
  }
}

describe('smoke-prod', () => {
  it('parseCliArgs extrai URL e flags corretamente', () => {
    const parsed = parseCliArgs([
      'https://animatch.example/',
      '--skip-headers',
      '--check-waf',
      '--waf-requests=40',
      '--timeout=5000',
    ])
    expect(parsed).toEqual({
      url: 'https://animatch.example/',
      skipHeaders: true,
      checkWaf: true,
      wafRequests: 40,
      timeoutMs: 5000,
    })
  })

  it('aprova domínio próprio completo (rotas, headers, SW e domínio)', async () => {
    const origin = 'https://animatch.example'
    const report = await runSmoke(origin, {
      fetchImpl: createMockFetch(origin),
    })

    expect(report.passed).toBe(true)
    expect(report.failedCount).toBe(0)
    expect(report.results.filter((r) => r.group === 'routes')).toHaveLength(SMOKE_ROUTES.length)
  })

  it('falha quando domínio próprio ainda contém referência residual a pages.dev ou header faltando', async () => {
    const origin = 'https://animatch.example'
    const report = await runSmoke(origin, {
      fetchImpl: createMockFetch(origin, {
        '/': () =>
          makeResponse(
            `<!doctype html><head><link rel="canonical" href="${origin}/" /></head>`,
            { headers: { 'x-content-type-options': 'nosniff' } }
          ),
        '/robots.txt': () =>
          makeResponse('User-agent: *\nSitemap: https://animatch-app.pages.dev/sitemap.xml\n'),
      }),
    })

    expect(report.passed).toBe(false)
    expect(report.results.find((r) => r.name === '/ content-security-policy')?.ok).toBe(false)
    expect(report.results.find((r) => r.name === 'Zero referências residuais a pages.dev')?.ok).toBe(false)
  })

  it('valida WAF Rate Limiting com --check-waf quando recebe HTTP 429', async () => {
    const origin = 'https://animatch.example'
    let calls = 0
    const report = await runSmoke(origin, {
      checkWaf: true,
      wafRequests: 10,
      fetchImpl: createMockFetch(origin, {
        '/api/mal-proxy': () => {
          calls += 1
          return makeResponse(calls >= 3 ? 'Too Many Requests' : 'Not Found', {
            status: calls >= 3 ? 429 : 404,
          })
        },
      }),
    })

    expect(report.passed).toBe(true)
    expect(calls).toBe(3)
    expect(report.results.find((r) => r.group === 'waf')?.ok).toBe(true)
  })

  it('falha --check-waf quando nenhuma requisição retorna 429', async () => {
    const origin = 'https://animatch.example'
    const report = await runSmoke(origin, {
      checkWaf: true,
      wafRequests: 5,
      fetchImpl: createMockFetch(origin, {
        '/api/mal-proxy': () => makeResponse('Not Found', { status: 404 }),
      }),
    })

    expect(report.passed).toBe(false)
    expect(report.results.find((r) => r.group === 'waf')?.ok).toBe(false)
  })

  it('em localhost com skipHeaders valida apenas rotas e conteúdo', async () => {
    const origin = 'http://localhost:4173'
    const report = await runSmoke(origin, {
      skipHeaders: true,
      fetchImpl: createMockFetch(origin),
    })

    expect(report.passed).toBe(true)
    expect(report.results.some((r) => r.group === 'headers')).toBe(false)
    expect(report.results.some((r) => r.group === 'domain')).toBe(false)
  })
})
