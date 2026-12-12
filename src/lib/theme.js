import { STORAGE_KEYS } from './storageKeys.js'

export const THEMES = {
  'nautical-dark': { kind: 'dark', themeColor: '#0e1a2b' },
  'abyss-dark': { kind: 'dark', themeColor: '#020202' },
  'nautical-light': { kind: 'light', themeColor: '#e9f1f5' },
}

export const DEFAULT_THEME = 'nautical-dark'

const LEGACY_THEME_MAP = {
  dark: 'nautical-dark',
  light: 'nautical-light',
}

export function getSystemDefaultTheme() {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: light)').matches
      ? 'nautical-light'
      : 'nautical-dark'
  }
  return DEFAULT_THEME
}

export function isKnownThemeId(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(THEMES, value)
}

export function isKnownOrLegacyTheme(value) {
  if (isKnownThemeId(value)) return true
  return value === 'dark' || value === 'light' || value === 'system'
}

export function resolveThemeId(value) {
  if (isKnownThemeId(value)) {
    return value
  }
  if (typeof value === 'string' && Object.prototype.hasOwnProperty.call(LEGACY_THEME_MAP, value)) {
    return LEGACY_THEME_MAP[value]
  }
  if (value === 'system') {
    return getSystemDefaultTheme()
  }
  return DEFAULT_THEME
}

export function writeThemeMirror(themeId) {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(STORAGE_KEYS.THEME, resolveThemeId(themeId))
  } catch {
    // ignore storage errors
  }
}

export function applyThemeToDocument(themeId) {
  const resolvedId = resolveThemeId(themeId)
  if (typeof document === 'undefined') return resolvedId

  const theme = THEMES[resolvedId]
  document.documentElement.setAttribute('data-palette', resolvedId)
  document.documentElement.setAttribute('data-theme', theme.kind)

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', theme.themeColor)
  }

  return resolvedId
}
