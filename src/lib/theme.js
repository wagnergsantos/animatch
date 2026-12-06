export const THEME_COLORS = {
  dark: '#0e1a2b',
  light: '#e9f1f5',
}

export function resolveTheme(mode) {
  if (mode === 'light' || mode === 'dark') {
    return mode
  }
  if (
    mode === 'system' &&
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
  ) {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  }
  return 'dark'
}

export function applyThemeToDocument(mode) {
  if (typeof document === 'undefined') return 'dark'
  const resolved = resolveTheme(mode)
  document.documentElement.setAttribute('data-theme', resolved)

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', THEME_COLORS[resolved])
  }

  return resolved
}
