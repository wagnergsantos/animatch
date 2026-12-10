import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../supabase.js', () => ({
  supabaseClient: {
    functions: {
      invoke: vi.fn(),
    },
  },
}))

import { malFetchAll, clearMalCache } from './mal.js'
import { UserNotFoundError, RetryableError, RateLimitError } from '../errors.js'

const CACHE_PREFIX = 'animatch_mal_cache_'

function makeEntry(overrides = {}) {
  return {
    status: 'COMPLETED',
    score: 8,
    media: {
      id: 1,
      provider: 'mal',
      title: { romaji: 'Test Anime', english: 'Test Anime' },
      genres: ['Action', 'Adventure'],
      averageScore: 85,
      episodes: 12,
      status: 'FINISHED',
      format: 'TV',
      seasonYear: 2020,
      startDate: { year: 2020, month: 4, day: 1 },
      coverImage: { large: 'https://cdn.mal.co/img.jpg' },
      siteUrl: 'https://myanimelist.net/anime/1',
      description: 'Test',
      streamingLinks: [],
    },
    ...overrides,
  }
}

function mockFetch(responses) {
  let index = 0
  global.fetch = vi.fn(() => {
    const response = responses[index] || responses[responses.length - 1]
    index++
    return Promise.resolve(response.clone())
  })
}

beforeEach(() => {
  localStorage.clear()
  vi.clearAllMocks()
  global.fetch = vi.fn()
})

describe('malFetchAll', () => {
  it('retorna entries normalizadas do Cloudflare Pages Function', async () => {
    const mockEntries = [makeEntry(), makeEntry({ status: 'PLANNING', media: { ...makeEntry().media, id: 2 } })]
    mockFetch([
      new Response(JSON.stringify({ data: mockEntries.filter((e) => e.status === 'COMPLETED') }), { status: 200 }),
      new Response(JSON.stringify({ data: mockEntries.filter((e) => e.status === 'PLANNING') }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    ])

    const result = await malFetchAll('testuser')

    expect(result).toHaveLength(2)
    expect(result[0].media.provider).toBe('mal')
    expect(global.fetch).toHaveBeenCalledTimes(5)
    expect(global.fetch).toHaveBeenCalledWith('/api/mal-proxy', expect.objectContaining({ method: 'POST' }))
  })

  it('retorna cache quando TTL não expirou', async () => {
    const cached = [makeEntry()]
    localStorage.setItem(
      CACHE_PREFIX + 'testuser',
      JSON.stringify({ timestamp: Date.now(), value: cached })
    )

    const result = await malFetchAll('testuser')

    expect(result).toEqual(cached)
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('ignora cache expirado e busca novamente', async () => {
    const cached = [makeEntry()]
    localStorage.setItem(
      CACHE_PREFIX + 'testuser',
      JSON.stringify({ timestamp: Date.now() - 7 * 60 * 60 * 1000, value: cached })
    )

    const fresh = [makeEntry(), makeEntry({ media: { ...makeEntry().media, id: 99 } })]
    mockFetch([
      new Response(JSON.stringify({ data: fresh.slice(0, 1) }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    ])

    const result = await malFetchAll('testuser')
    expect(result).toHaveLength(1)
    expect(global.fetch).toHaveBeenCalled()
  })

  it('força refresh com forceRefresh: true', async () => {
    const cached = [makeEntry()]
    localStorage.setItem(
      CACHE_PREFIX + 'testuser',
      JSON.stringify({ timestamp: Date.now(), value: cached })
    )

    mockFetch([
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    ])

    await malFetchAll('testuser', { forceRefresh: true })
    expect(global.fetch).toHaveBeenCalled()
  })

  it('lança UserNotFoundError quando proxy retorna erro no data', async () => {
    mockFetch([new Response(JSON.stringify({ error: 'User not found' }), { status: 200 })])

    await expect(malFetchAll('noexist')).rejects.toThrow(UserNotFoundError)
  })

  it('lança RateLimitError quando proxy retorna erro 429', async () => {
    mockFetch([
      new Response(JSON.stringify({ error: 'O MyAnimeList bloqueou temporariamente a requisição (429).', retryAfter: '120' }), { status: 200 }),
    ])

    await expect(malFetchAll('ratelimited')).rejects.toThrow(RateLimitError)
  })

  it('lança RetryableError quando proxy retorna HTTP 504', async () => {
    mockFetch([new Response(JSON.stringify({ error: 'timeout' }), { status: 504 })])

    await expect(malFetchAll('privateuser')).rejects.toThrow(RetryableError)
  })

  it('deduplica entries com mesmo id', async () => {
    const dup = [makeEntry(), makeEntry()] // mesmo id=1
    mockFetch([
      new Response(JSON.stringify({ data: dup }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    ])

    const result = await malFetchAll('testuser')
    expect(result).toHaveLength(1)
  })

  it('filtra entradas adultas (nsfw === "black", isAdult === true ou gênero Hentai/Erotica)', async () => {
    const entries = [
      makeEntry({ media: { ...makeEntry().media, id: 1, title: { romaji: 'Safe', english: 'Safe' } } }),
      makeEntry({ media: { ...makeEntry().media, id: 2, nsfw: 'black' } }),
      makeEntry({ media: { ...makeEntry().media, id: 3, isAdult: true } }),
      makeEntry({ media: { ...makeEntry().media, id: 4, genres: ['Hentai'] } }),
    ]
    mockFetch([
      new Response(JSON.stringify({ data: entries }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    ])

    const result = await malFetchAll('testuser')
    expect(result).toHaveLength(1)
    expect(result[0].media.id).toBe(1)
  })
})

describe('clearMalCache', () => {
  it('remove cache do localStorage', () => {
    localStorage.setItem(CACHE_PREFIX + 'testuser', 'x')
    clearMalCache('testuser')
    expect(localStorage.getItem(CACHE_PREFIX + 'testuser')).toBeNull()
  })
})
