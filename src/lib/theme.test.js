import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import {
  THEMES,
  DEFAULT_THEME,
  resolveThemeId,
  applyThemeToDocument,
  writeThemeMirror,
} from './theme.js'
import { STORAGE_KEYS } from './storageKeys.js'

const THEME_INIT_PATH = path.resolve(process.cwd(), 'public/theme-init.js')

describe('theme.js', () => {
  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.removeAttribute('data-palette')
    document.documentElement.removeAttribute('data-theme')
    document.head.innerHTML = '<meta name="theme-color" content="#0e1a2b" />'
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('resolves known theme ids directly', () => {
    expect(resolveThemeId('nautical-dark')).toBe('nautical-dark')
    expect(resolveThemeId('nautical-light')).toBe('nautical-light')
  })

  it('migrates legacy dark and light values', () => {
    expect(resolveThemeId('dark')).toBe('nautical-dark')
    expect(resolveThemeId('light')).toBe('nautical-light')
  })

  it('resolves legacy system value using prefers-color-scheme', () => {
    const matchMediaMock = vi.fn().mockReturnValue({ matches: true })
    vi.stubGlobal('matchMedia', matchMediaMock)
    expect(resolveThemeId('system')).toBe('nautical-light')

    matchMediaMock.mockReturnValue({ matches: false })
    expect(resolveThemeId('system')).toBe('nautical-dark')
  })

  it('falls back to DEFAULT_THEME for unknown or missing values', () => {
    expect(resolveThemeId(undefined)).toBe(DEFAULT_THEME)
    expect(resolveThemeId(null)).toBe(DEFAULT_THEME)
    expect(resolveThemeId('non-existent')).toBe(DEFAULT_THEME)
  })

  it('applies data-palette, derived data-theme and meta theme-color', () => {
    const applied = applyThemeToDocument('nautical-light')
    expect(applied).toBe('nautical-light')
    expect(document.documentElement.getAttribute('data-palette')).toBe('nautical-light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(document.querySelector('meta[name="theme-color"]').getAttribute('content')).toBe('#e9f1f5')
  })

  it('writes canonical id to STORAGE_KEYS.THEME mirror', () => {
    writeThemeMirror('light')
    expect(window.localStorage.getItem(STORAGE_KEYS.THEME)).toBe('nautical-light')
  })
})

describe('public/theme-init.js sync & runtime', () => {
  const scriptSource = fs.readFileSync(THEME_INIT_PATH, 'utf8')

  beforeEach(() => {
    window.localStorage.clear()
    document.documentElement.removeAttribute('data-palette')
    document.documentElement.removeAttribute('data-theme')
    document.head.innerHTML = '<meta name="theme-color" content="#0e1a2b" />'
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('keeps THEMES map in sync between src/lib/theme.js and public/theme-init.js', () => {
    const match = scriptSource.match(/var THEMES = (\{[\s\S]*?\n    \})/)
    expect(match).not.toBeNull()
    const initThemes = vm.runInNewContext(`(${match[1]})`)
    expect(initThemes).toEqual(THEMES)
  })

  it('applies saved light theme synchronously without flash', () => {
    window.localStorage.setItem(STORAGE_KEYS.THEME, 'nautical-light')
    vm.runInNewContext(scriptSource, { window, document })

    expect(document.documentElement.getAttribute('data-palette')).toBe('nautical-light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(document.querySelector('meta[name="theme-color"]').getAttribute('content')).toBe('#e9f1f5')
  })

  it('migrates legacy values (light, dark, system) in theme-init.js', () => {
    window.localStorage.setItem(STORAGE_KEYS.THEME, 'light')
    vm.runInNewContext(scriptSource, { window, document })
    expect(document.documentElement.getAttribute('data-palette')).toBe('nautical-light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')

    window.localStorage.setItem(STORAGE_KEYS.THEME, 'dark')
    vm.runInNewContext(scriptSource, { window, document })
    expect(document.documentElement.getAttribute('data-palette')).toBe('nautical-dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')

    window.localStorage.setItem(STORAGE_KEYS.THEME, 'system')
    const fakeWindow = {
      localStorage: window.localStorage,
      matchMedia: () => ({ matches: true }),
    }
    vm.runInNewContext(scriptSource, { window: fakeWindow, document })
    expect(document.documentElement.getAttribute('data-palette')).toBe('nautical-light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })

  it('does not throw if localStorage throws SecurityError', () => {
    const blockedWindow = {
      get localStorage() {
        throw new Error('SecurityError')
      },
    }
    expect(() => vm.runInNewContext(scriptSource, { window: blockedWindow, document })).not.toThrow()
  })
})
