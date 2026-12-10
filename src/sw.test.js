import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { describe, it, expect, vi } from 'vitest'

function loadServiceWorker(mocks = {}) {
  const listeners = {}
  const cacheStore = new Map()

  const cacheObj = {
    addAll: vi.fn().mockResolvedValue(undefined),
    put: vi.fn(async (req, res) => {
      const key = typeof req === 'string' ? req : req.url
      cacheStore.set(key, res)
    }),
  }

  const cachesMock = {
    open: vi.fn().mockResolvedValue(cacheObj),
    keys: vi.fn().mockResolvedValue([]),
    delete: vi.fn().mockResolvedValue(true),
    match: vi.fn(async (req) => {
      const key = typeof req === 'string' ? req : req.url
      return cacheStore.get(key)
    }),
  }

  const selfObj = {
    location: { origin: 'https://animatch-app.pages.dev' },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
    addEventListener: (type, fn) => {
      listeners[type] = fn
    },
  }

  const swCode = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf-8')
  const context = vm.createContext({
    self: selfObj,
    caches: cachesMock,
    fetch: mocks.fetch ?? vi.fn(),
    URL,
    Response,
    Request,
  })
  vm.runInContext(swCode, context)

  return { listeners, cachesMock, cacheObj, cacheStore, selfObj }
}

describe('public/sw.js', () => {
  it('ignora requisições cross-origin', () => {
    const { listeners } = loadServiceWorker()
    const respondWith = vi.fn()
    listeners.fetch({
      request: { method: 'GET', url: 'https://graphql.anilist.co/', mode: 'cors' },
      respondWith,
    })
    expect(respondWith).not.toHaveBeenCalled()
  })

  it('ignora requisições /api/*', () => {
    const { listeners } = loadServiceWorker()
    const respondWith = vi.fn()
    listeners.fetch({
      request: { method: 'GET', url: 'https://animatch-app.pages.dev/api/mal-proxy', mode: 'cors' },
      respondWith,
    })
    expect(respondWith).not.toHaveBeenCalled()
  })

  it('usa network-first na navegação e faz fallback para /index.html quando offline (inclusive com query string)', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'))
    const { listeners, cacheStore } = loadServiceWorker({ fetch: fetchMock })
    const fallbackHtml = new Response('<html>app</html>', { status: 200 })
    cacheStore.set('/index.html', fallbackHtml)

    let responsePromise
    listeners.fetch({
      request: {
        method: 'GET',
        url: 'https://animatch-app.pages.dev/?user=foo&provider=anilist',
        mode: 'navigate',
      },
      respondWith: (p) => {
        responsePromise = p
      },
    })

    const res = await responsePromise
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(res).toBe(fallbackHtml)
  })

  it('usa cache-first para assets estáticos same-origin', async () => {
    const fetchMock = vi.fn()
    const { listeners, cacheStore } = loadServiceWorker({ fetch: fetchMock })
    const cachedAsset = new Response('body{}', { status: 200 })
    cacheStore.set('https://animatch-app.pages.dev/assets/app.css', cachedAsset)

    let responsePromise
    listeners.fetch({
      request: {
        method: 'GET',
        url: 'https://animatch-app.pages.dev/assets/app.css',
        mode: 'no-cors',
      },
      respondWith: (p) => {
        responsePromise = p
      },
    })

    const res = await responsePromise
    expect(res).toBe(cachedAsset)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
