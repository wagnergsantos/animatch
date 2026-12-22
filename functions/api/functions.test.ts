import { describe, it, expect, vi, beforeEach } from 'vitest'
import { isAllowedOrigin, getCorsHeaders, validateRequestOrigin } from '../_lib/cors.ts'
import { onRequestOptions as malOptions, onRequestPost as malPost } from './mal-proxy.ts'
import { onRequestOptions as translateOptions, onRequestPost as translatePost } from './translate.ts'

describe('functions/_lib/cors', () => {
  it('permite apenas a URL padrão de produção quando ALLOWED_ORIGINS não está definido', () => {
    expect(isAllowedOrigin('https://animatch-app.pages.dev')).toBe(true)
    expect(isAllowedOrigin('https://animatch-app.pages.dev/path')).toBe(true)
    expect(isAllowedOrigin('http://localhost:5173')).toBe(false)
    expect(isAllowedOrigin('http://127.0.0.1:5173')).toBe(false)
    expect(isAllowedOrigin('https://evil.pages.dev')).toBe(false)
    expect(isAllowedOrigin('https://evil.com')).toBe(false)
  })

  it('respeita SITE_URL e ALLOWED_ORIGINS via env', () => {
    const env = { ALLOWED_ORIGINS: 'https://animatch.app, https://www.animatch.app' }
    expect(isAllowedOrigin('https://animatch.app', env)).toBe(true)
    expect(isAllowedOrigin('https://www.animatch.app', env)).toBe(true)
    expect(isAllowedOrigin('https://animatch-app.pages.dev', env)).toBe(false)
  })

  it('inclui Vary: Origin nos headers CORS', () => {
    const req = new Request('https://animatch-app.pages.dev/api/mal-proxy', {
      headers: { Origin: 'https://animatch-app.pages.dev' },
    })
    const headers = getCorsHeaders(req)
    expect(headers['Access-Control-Allow-Origin']).toBe('https://animatch-app.pages.dev')
    expect(headers.Vary).toBe('Origin')
  })

  it('rejeita cross-site em Sec-Fetch-Site', () => {
    const req = new Request('https://animatch-app.pages.dev/api/mal-proxy', {
      headers: { 'Sec-Fetch-Site': 'cross-site' },
    })
    expect(validateRequestOrigin(req).allowed).toBe(false)
  })
})

describe('functions/api/mal-proxy', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('OPTIONS retorna 204 com allowlist e Vary: Origin (sem wildcard *)', async () => {
    const req = new Request('https://animatch-app.pages.dev/api/mal-proxy', {
      method: 'OPTIONS',
      headers: { Origin: 'https://animatch-app.pages.dev' },
    })
    const res = await malOptions({ request: req, env: { MAL_CLIENT_ID: 'test' } })
    expect(res.status).toBe(204)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://animatch-app.pages.dev')
    expect(res.headers.get('Vary')).toBe('Origin')
  })

  it('bloqueia origem não autorizada (incluindo localhost) com HTTP 403', async () => {
    const req = new Request('https://animatch-app.pages.dev/api/mal-proxy', {
      method: 'POST',
      headers: {
        Origin: 'http://localhost:5173',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username: 'testuser', status: 'completed' }),
    })
    const res = await malPost({ request: req, env: { MAL_CLIENT_ID: 'test' } })
    expect(res.status).toBe(403)
  })

  it('retorna HTTP 504 em JSON quando fetch do MAL dá timeout', async () => {
    const timeoutErr = new DOMException('The operation was aborted due to timeout', 'TimeoutError')
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(timeoutErr)

    const req = new Request('https://animatch-app.pages.dev/api/mal-proxy', {
      method: 'POST',
      headers: {
        Origin: 'https://animatch-app.pages.dev',
        'Content-Type': 'application/json',
        'cf-connecting-ip': '10.0.0.1',
      },
      body: JSON.stringify({ username: 'slowuser', status: 'completed' }),
    })

    const res = await malPost({ request: req, env: { MAL_CLIENT_ID: 'test-client' } })
    expect(res.status).toBe(504)
    const body = await res.json()
    expect(body.error).toMatch(/tempo limite/i)
  })

  it('filtra demografias e metadados editoriais (Shounen, Seinen, Award Winning) dos gêneros do MAL', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [
            {
              node: {
                id: 263,
                title: 'Hajime no Ippo',
                genres: [
                  { id: 30, name: 'Sports' },
                  { id: 54, name: 'Combat Sports' },
                  { id: 27, name: 'Shounen' },
                  { id: 46, name: 'Award Winning' },
                ],
                mean: 8.78,
                status: 'finished_airing',
                media_type: 'tv',
              },
              list_status: { status: 'plan_to_watch', score: 0, updated_at: '2026-01-01T00:00:00Z' },
            },
          ],
          paging: {},
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    )

    const req = new Request('https://animatch-app.pages.dev/api/mal-proxy', {
      method: 'POST',
      headers: {
        Origin: 'https://animatch-app.pages.dev',
        'Content-Type': 'application/json',
        'cf-connecting-ip': '10.0.0.2',
      },
      body: JSON.stringify({ username: 'ippofan', status: 'plan_to_watch' }),
    })

    const res = await malPost({ request: req, env: { MAL_CLIENT_ID: 'test-client' } })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data).toHaveLength(1)
    expect(body.data[0].media.genres).toEqual(['Sports', 'Combat Sports'])
  })
})

describe('functions/api/translate', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('OPTIONS retorna Vary: Origin sem wildcard', async () => {
    const req = new Request('https://animatch-app.pages.dev/api/translate', {
      method: 'OPTIONS',
      headers: { Origin: 'https://animatch-app.pages.dev' },
    })
    const res = await translateOptions({ request: req, env: {} } as any)
    expect(res.status).toBe(204)
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://animatch-app.pages.dev')
    expect(res.headers.get('Vary')).toBe('Origin')
  })

  it('rejeita localhost e preview *.pages.dev com HTTP 403', async () => {
    for (const badOrigin of ['http://localhost:5173', 'https://preview.pages.dev']) {
      const req = new Request('https://animatch-app.pages.dev/api/translate', {
        method: 'POST',
        headers: {
          Origin: badOrigin,
          'Content-Type': 'application/json',
          'X-Requested-With': 'Animatch-Client',
        },
        body: JSON.stringify({ text: 'A boy becomes a pirate.', animeId: 1, title: 'One Piece' }),
      })
      const res = await translatePost({ request: req, env: {} } as any)
      expect(res.status).toBe(403)
    }
  })

  it('não envenena Edge Cache com Access-Control-Allow-Origin e aplica CORS da origem atual no cache hit', async () => {
    const store = new Map<string, Response>()
    const mockCaches = {
      default: {
        match: vi.fn(async (req: Request) => {
          const hit = store.get(req.url)
          return hit ? hit.clone() : undefined
        }),
        put: vi.fn(async (req: Request, res: Response) => {
          store.set(req.url, res)
        }),
      },
    }
    vi.stubGlobal('caches', mockCaches)

    const env = {
      ALLOWED_ORIGINS: 'https://animatch.app,https://www.animatch.app',
      AI: {
        run: vi.fn().mockResolvedValue({ response: 'Um garoto se torna pirata.' }),
      },
    }

    const waitUntilPromises: Promise<any>[] = []
    const waitUntil = (p: Promise<any>) => {
      waitUntilPromises.push(p)
    }

    // 1. Primeira chamada de https://animatch.app (cache miss -> grava no Edge Cache)
    const req1 = new Request('https://animatch.app/api/translate', {
      method: 'POST',
      headers: {
        Origin: 'https://animatch.app',
        'Content-Type': 'application/json',
        'X-Requested-With': 'Animatch-Client',
        'CF-Connecting-IP': '10.0.0.2',
      },
      body: JSON.stringify({ text: 'A boy becomes a pirate.', animeId: 21, title: 'One Piece' }),
    })

    const res1 = await translatePost({ request: req1, env, waitUntil } as any)
    await Promise.all(waitUntilPromises)

    expect(res1.status).toBe(200)
    expect(res1.headers.get('Access-Control-Allow-Origin')).toBe('https://animatch.app')
    expect(res1.headers.get('Vary')).toBe('Origin')

    // Verificar que a resposta salva no cache NÃO contém Access-Control-Allow-Origin
    expect(store.size).toBe(1)
    const cachedEntry = Array.from(store.values())[0]
    expect(cachedEntry.headers.get('Access-Control-Allow-Origin')).toBeNull()

    // 2. Segunda chamada de outra origem autorizada (https://www.animatch.app) -> cache hit
    const req2 = new Request('https://animatch.app/api/translate', {
      method: 'POST',
      headers: {
        Origin: 'https://www.animatch.app',
        'Content-Type': 'application/json',
        'X-Requested-With': 'Animatch-Client',
        'CF-Connecting-IP': '10.0.0.3',
      },
      body: JSON.stringify({ text: 'A boy becomes a pirate.', animeId: 21, title: 'One Piece' }),
    })

    const res2 = await translatePost({ request: req2, env, waitUntil } as any)
    expect(res2.status).toBe(200)
    expect(res2.headers.get('Access-Control-Allow-Origin')).toBe('https://www.animatch.app')
    expect(res2.headers.get('Vary')).toBe('Origin')
    expect(env.AI.run).toHaveBeenCalledTimes(1)

    vi.unstubAllGlobals()
  })

  it('rejeita targetLang diferente de pt-BR (ex.: ja, en) com HTTP 400 sem consultar KV ou IA', async () => {
    const env = {
      AI: { run: vi.fn() },
      TRANSLATE_KV: { get: vi.fn(), put: vi.fn() },
    }

    const cases = [
      { targetLang: 'ja', ip: '10.0.0.10' },
      { targetLang: 'en', ip: '10.0.0.11' },
    ]

    for (const { targetLang, ip } of cases) {
      const req = new Request('https://animatch-app.pages.dev/api/translate', {
        method: 'POST',
        headers: {
          Origin: 'https://animatch-app.pages.dev',
          'Content-Type': 'application/json',
          'X-Requested-With': 'Animatch-Client',
          'CF-Connecting-IP': ip,
        },
        body: JSON.stringify({
          text: 'A boy becomes a pirate.',
          targetLang,
          animeId: 21,
          title: 'One Piece',
        }),
      })

      const res = await translatePost({ request: req, env } as any)
      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.error).toMatch(/não suportado/i)
      expect(body.error).toMatch(/pt-BR/)
    }

    expect(env.TRANSLATE_KV.get).not.toHaveBeenCalled()
    expect(env.AI.run).not.toHaveBeenCalled()
  })

  it('aceita targetLang pt-BR explícito e segue o fluxo normal', async () => {
    vi.stubGlobal('caches', {
      default: {
        match: vi.fn().mockResolvedValue(undefined),
        put: vi.fn().mockResolvedValue(undefined),
      },
    })

    const env = {
      AI: {
        run: vi.fn().mockResolvedValue({ response: 'Um garoto se torna pirata.' }),
      },
    }

    const req = new Request('https://animatch-app.pages.dev/api/translate', {
      method: 'POST',
      headers: {
        Origin: 'https://animatch-app.pages.dev',
        'Content-Type': 'application/json',
        'X-Requested-With': 'Animatch-Client',
        'CF-Connecting-IP': '10.0.0.12',
      },
      body: JSON.stringify({
        text: 'A boy becomes a pirate.',
        targetLang: 'pt-BR',
        animeId: 21,
        title: 'One Piece',
      }),
    })

    try {
      const res = await translatePost({ request: req, env } as any)
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body).toEqual({
        translatedText: 'Um garoto se torna pirata.',
        targetLang: 'pt-BR',
        source: 'workers-ai',
      })
      expect(env.AI.run).toHaveBeenCalledTimes(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
