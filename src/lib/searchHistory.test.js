import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  MAX_SEARCH_HISTORY,
  MAX_SEARCH_TERM_LENGTH,
  normalizeSearchTerm,
  readSearchHistory,
  recordSearchTerm,
  removeSearchTerm,
  clearSearchHistory,
} from './searchHistory.js'
import { STORAGE_KEYS } from './storageKeys.js'
import { clearAllLocalData } from '../cache/idbCache.js'

describe('searchHistory', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('normalizeSearchTerm handles non-strings, whitespace, min length and max length', () => {
    expect(normalizeSearchTerm(null)).toBe('')
    expect(normalizeSearchTerm(123)).toBe('')
    expect(normalizeSearchTerm('   a   ')).toBe('')
    expect(normalizeSearchTerm('  Frieren   Beyond  ')).toBe('Frieren Beyond')
    expect(normalizeSearchTerm('x'.repeat(150)).length).toBe(MAX_SEARCH_TERM_LENGTH)
  })

  it('records terms most-recent-first with case-insensitive deduplication and limit 10', () => {
    for (let i = 1; i <= 12; i++) {
      recordSearchTerm(`Anime ${i}`)
    }
    const list = readSearchHistory()
    expect(list).toHaveLength(MAX_SEARCH_HISTORY)
    expect(list[0]).toBe('Anime 12')
    expect(list[9]).toBe('Anime 3')

    const updated = recordSearchTerm('anime 5')
    expect(updated[0]).toBe('anime 5')
    expect(updated.filter((item) => item.toLowerCase() === 'anime 5')).toHaveLength(1)
    expect(updated).toHaveLength(MAX_SEARCH_HISTORY)
  })

  it('ignores terms shorter than 2 characters when recording', () => {
    recordSearchTerm('Frieren')
    expect(recordSearchTerm('a')).toEqual(['Frieren'])
    expect(recordSearchTerm('   ')).toEqual(['Frieren'])
  })

  it('removes individual terms case-insensitively and clears full history', () => {
    recordSearchTerm('Frieren')
    recordSearchTerm('Vivy')

    expect(removeSearchTerm('frieren')).toEqual(['Vivy'])
    expect(readSearchHistory()).toEqual(['Vivy'])

    expect(clearSearchHistory()).toEqual([])
    expect(window.localStorage.getItem(STORAGE_KEYS.SEARCH_HISTORY)).toBeNull()
  })

  it('recovers gracefully from corrupted JSON, mixed entries and blocked storage', () => {
    window.localStorage.setItem(STORAGE_KEYS.SEARCH_HISTORY, '{invalid-json')
    expect(readSearchHistory()).toEqual([])

    window.localStorage.setItem(
      STORAGE_KEYS.SEARCH_HISTORY,
      JSON.stringify(['Frieren', 123, '', 'a', 'frieren', 'Vivy']),
    )
    expect(readSearchHistory()).toEqual(['Frieren', 'Vivy'])

    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    vi.spyOn(window.localStorage, 'removeItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    expect(readSearchHistory()).toEqual([])
    expect(() => recordSearchTerm('Vivy')).not.toThrow()
    expect(() => removeSearchTerm('Vivy')).not.toThrow()
    expect(() => clearSearchHistory()).not.toThrow()
  })

  it('is cleared by clearAllLocalData() for LGPD compliance', async () => {
    recordSearchTerm('Frieren')
    expect(readSearchHistory()).toEqual(['Frieren'])

    await clearAllLocalData()

    expect(window.localStorage.getItem(STORAGE_KEYS.SEARCH_HISTORY)).toBeNull()
    expect(readSearchHistory()).toEqual([])
  })
})
