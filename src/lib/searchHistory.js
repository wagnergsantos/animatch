import { STORAGE_KEYS } from './storageKeys.js'

export const MAX_SEARCH_HISTORY = 10
export const MIN_SEARCH_TERM_LENGTH = 2
export const MAX_SEARCH_TERM_LENGTH = 100

/**
 * Normaliza termo de busca (função pura):
 * remove espaços nas pontas, colapsa espaços internos, aplica teto de 100 chars
 * e descarta valores não-string ou menores que 2 caracteres.
 */
export function normalizeSearchTerm(raw) {
  if (typeof raw !== 'string') return ''
  const collapsed = raw.trim().replace(/\s+/g, ' ').slice(0, MAX_SEARCH_TERM_LENGTH).trim()
  if (collapsed.length < MIN_SEARCH_TERM_LENGTH) return ''
  return collapsed
}

function writeSearchHistory(list) {
  try {
    window.localStorage.setItem(STORAGE_KEYS.SEARCH_HISTORY, JSON.stringify(list))
  } catch {
    // Storage indisponível ou cota excedida
  }
}

export function readSearchHistory() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.SEARCH_HISTORY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    const seen = new Set()
    const clean = []
    for (const item of parsed) {
      const normalized = normalizeSearchTerm(item)
      if (!normalized) continue
      const key = normalized.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      clean.push(normalized)
      if (clean.length >= MAX_SEARCH_HISTORY) break
    }
    return clean
  } catch {
    return []
  }
}

export function recordSearchTerm(term) {
  const normalized = normalizeSearchTerm(term)
  const current = readSearchHistory()
  if (!normalized) return current

  const targetKey = normalized.toLowerCase()
  const filtered = current.filter((item) => item.toLowerCase() !== targetKey)
  const next = [normalized, ...filtered].slice(0, MAX_SEARCH_HISTORY)
  writeSearchHistory(next)
  return next
}

export function removeSearchTerm(term) {
  const normalized = normalizeSearchTerm(term)
  const current = readSearchHistory()
  if (!normalized) return current

  const targetKey = normalized.toLowerCase()
  const next = current.filter((item) => item.toLowerCase() !== targetKey)
  writeSearchHistory(next)
  return next
}

export function clearSearchHistory() {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.SEARCH_HISTORY)
  } catch {
    // Storage indisponível
  }
  return []
}
