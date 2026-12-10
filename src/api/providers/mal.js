import { UserNotFoundError, RetryableError, NonRetryableError, RateLimitError } from '../errors.js'
import { readCache, writeCache, clearCache, DEFAULT_CACHE_TTL, fetchWithSingleFlight } from '../../cache/apiCache.js'
import { CACHE_PREFIXES } from '../../lib/storageKeys.js'

const CACHE_PREFIX = CACHE_PREFIXES.MAL
const CACHE_TTL = DEFAULT_CACHE_TTL // 6 horas

export function clearMalCache(username) {
  clearCache(CACHE_PREFIX + username.toLowerCase())
}

function handleProxyResponse(data) {
  if (data?.error) {
    const errMsg = data.error
    if (errMsg.toLowerCase().includes('not found') || errMsg.toLowerCase().includes('não encontrado')) {
      throw new UserNotFoundError('MyAnimeList')
    }
    if (errMsg.includes('429') || errMsg.toLowerCase().includes('muitas requisições') || errMsg.includes('bloqueou')) {
      const retryAfterSec = Number.parseInt(data.retryAfter, 10)
      const retryMinutes =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0 ? Math.max(1, Math.ceil(retryAfterSec / 60)) : 1
      throw new RateLimitError('MyAnimeList', retryMinutes, { statusCode: 429, isRetryable: false })
    }
    throw new NonRetryableError(errMsg)
  }
  return data?.data ?? []
}

async function invokeProxy(username, status) {
  let res
  try {
    res = await fetch('/api/mal-proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, status }),
    })
  } catch (err) {
    throw new RetryableError(err?.message ?? 'Erro ao conectar com o MyAnimeList.')
  }

  const data = await res.json().catch(() => null)

  if (res.status === 504 || res.status >= 500) {
    throw new RetryableError(data?.error || `MyAnimeList proxy HTTP ${res.status}`)
  }

  if (data) {
    return handleProxyResponse(data)
  }

  if (!res.ok) {
    throw new NonRetryableError(`MyAnimeList proxy HTTP ${res.status}`)
  }

  throw new NonRetryableError('Resposta vazia do proxy MAL')
}

export async function malFetchAll(username, options = {}) {
  const { forceRefresh = false } = options
  const cacheKey = CACHE_PREFIX + username.toLowerCase()

  if (!forceRefresh) {
    const cached = readCache(cacheKey, CACHE_TTL)
    if (Array.isArray(cached)) return cached
  }

  return fetchWithSingleFlight(cacheKey, async () => {
    if (!forceRefresh) {
      const cached = readCache(cacheKey, CACHE_TTL)
      if (Array.isArray(cached)) return cached
    }

    // Busca todos os status em paralelo
    const [completedEntries, planningEntries, watchingEntries, onHoldEntries, droppedEntries] = await Promise.all([
      invokeProxy(username, 'completed'),
      invokeProxy(username, 'plan_to_watch'),
      invokeProxy(username, 'watching'),
      invokeProxy(username, 'on_hold'),
      invokeProxy(username, 'dropped'),
    ])

    const all = [...completedEntries, ...planningEntries, ...watchingEntries, ...onHoldEntries, ...droppedEntries]

    // Deduplicar por media.id e filtrar conteúdo adulto (+18)
    const seen = new Set()
    const entries = all.filter((entry) => {
      const media = entry?.media
      const id = media?.id
      if (!id || seen.has(id)) return false
      if (media?.isAdult === true || media?.nsfw === 'black') return false
      if (Array.isArray(media?.genres) && media.genres.some((g) => g === 'Hentai' || g === 'Erotica')) {
        return false
      }
      seen.add(id)
      return true
    })

    writeCache(cacheKey, entries)

    return entries
  })
}
