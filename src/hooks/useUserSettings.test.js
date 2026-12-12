import React from 'react'
import { renderHook, act, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useUserSettings, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from './useUserSettings'
import { STORAGE_KEYS } from '../lib/storageKeys.js'
import * as authModule from '../auth/AuthContext'
import { supabaseClient } from '../supabase'

vi.mock('../auth/AuthContext', () => ({
  useAuth: vi.fn(),
}))

vi.mock('../supabase', () => ({
  supabaseClient: {
    from: vi.fn(),
  },
}))

describe('useUserSettings', () => {
  let mockAuthUser = null
  let mockSupabaseSelect
  let mockSupabaseUpsert

  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    mockAuthUser = null

    authModule.useAuth.mockImplementation(() => ({
      user: mockAuthUser,
      isLoading: false,
    }))

    mockSupabaseSelect = vi.fn()
    mockSupabaseUpsert = vi.fn()

    supabaseClient.from.mockImplementation((table) => {
      if (table === 'user_settings') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              single: mockSupabaseSelect,
            }),
          }),
          upsert: mockSupabaseUpsert,
        }
      }
      return {}
    })
  })

  describe('Anonymous mode (logged out)', () => {
    it('returns DEFAULT_SETTINGS when localStorage is empty', () => {
      const { result } = renderHook(() => useUserSettings())

      expect(result.current.settings).toEqual(DEFAULT_SETTINGS)
      expect(result.current.isLoggedIn).toBe(false)
      expect(result.current.user).toBeNull()
      expect(result.current.syncStatus).toBe('idle')
    })

    it('loads saved settings from localStorage', () => {
      const customSettings = {
        default_provider: 'kitsu',
        theme: 'light',
        linked_usernames: { kitsu: 'kitsuUser' },
      }
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(customSettings))

      const { result } = renderHook(() => useUserSettings())

      expect(result.current.settings.default_provider).toBe('kitsu')
      expect(result.current.settings.theme).toBe('nautical-light')
      expect(result.current.settings.linked_usernames.kitsu).toBe('kitsuUser')
      expect(result.current.settings.linked_usernames.anilist).toBe('')
      expect(result.current.settings.language).toBe('pt-BR')
    })

    it('migrates legacy dark, light and system themes and persists canonical id', () => {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ theme: 'dark' }))
      const { result: darkRes } = renderHook(() => useUserSettings())
      expect(darkRes.current.settings.theme).toBe('nautical-dark')
      expect(window.localStorage.getItem(STORAGE_KEYS.THEME)).toBe('nautical-dark')

      window.localStorage.clear()
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ theme: 'light' }))
      const { result: lightRes } = renderHook(() => useUserSettings())
      expect(lightRes.current.settings.theme).toBe('nautical-light')
      expect(window.localStorage.getItem(STORAGE_KEYS.THEME)).toBe('nautical-light')

      window.localStorage.clear()
      const origMatchMedia = window.matchMedia
      window.matchMedia = vi.fn().mockReturnValue({ matches: true })
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ theme: 'system' }))
      const { result: sysRes } = renderHook(() => useUserSettings())
      expect(sysRes.current.settings.theme).toBe('nautical-light')
      expect(window.localStorage.getItem(STORAGE_KEYS.THEME)).toBe('nautical-light')
      window.matchMedia = origMatchMedia
    })

    it('gives precedence to animatch_theme for visitors who only have legacy mirror saved', () => {
      window.localStorage.setItem(STORAGE_KEYS.THEME, 'light')
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ theme: 'dark' }))

      const { result } = renderHook(() => useUserSettings())
      expect(result.current.settings.theme).toBe('nautical-light')
      const stored = JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY))
      expect(stored.theme).toBe('nautical-light')
      expect(window.localStorage.getItem(STORAGE_KEYS.THEME)).toBe('nautical-light')
    })

    it('updates single setting and persists immediately to localStorage', () => {
      const { result } = renderHook(() => useUserSettings())

      act(() => {
        result.current.updateSetting('theme', 'nautical-light')
      })

      expect(result.current.settings.theme).toBe('nautical-light')
      const stored = JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY))
      expect(stored.theme).toBe('nautical-light')
      expect(result.current.syncStatus).toBe('idle')
      expect(supabaseClient.from).not.toHaveBeenCalled()
    })

    it('updates multiple settings via updateSettings and merges linked_usernames', () => {
      const { result } = renderHook(() => useUserSettings())

      act(() => {
        result.current.updateSettings({
          language: 'en',
          linked_usernames: { mal: 'myMalUser' },
        })
      })

      expect(result.current.settings.language).toBe('en')
      expect(result.current.settings.linked_usernames.mal).toBe('myMalUser')
      expect(result.current.settings.linked_usernames.anilist).toBe('')
      const stored = JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY))
      expect(stored.language).toBe('en')
      expect(stored.linked_usernames.mal).toBe('myMalUser')
    })
  })

  describe('Logged in mode (cloud sync on login)', () => {
    it('fetches cloud settings and merges into local state & localStorage', async () => {
      mockAuthUser = { id: 'user-123', email: 'user@test.com' }
      const cloudSettings = {
        default_provider: 'mal',
        theme: 'light',
        linked_usernames: { mal: 'malMaster' },
      }
      mockSupabaseSelect.mockResolvedValue({
        data: { settings: cloudSettings },
        error: null,
      })

      const { result } = renderHook(() => useUserSettings())

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('synced')
      })

      expect(result.current.settings.default_provider).toBe('mal')
      expect(result.current.settings.theme).toBe('nautical-light')
      expect(result.current.settings.linked_usernames.mal).toBe('malMaster')
      expect(result.current.isLoggedIn).toBe(true)

      const stored = JSON.parse(window.localStorage.getItem(SETTINGS_STORAGE_KEY))
      expect(stored.default_provider).toBe('mal')
    })

    it('upserts local settings if cloud record does not exist (PGRST116)', async () => {
      mockAuthUser = { id: 'user-new', email: 'new@test.com' }
      mockSupabaseSelect.mockResolvedValue({
        data: null,
        error: { code: 'PGRST116', message: 'Row not found' },
      })
      mockSupabaseUpsert.mockResolvedValue({ error: null })

      const { result } = renderHook(() => useUserSettings())

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('synced')
      })

      expect(mockSupabaseUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: 'user-new',
          settings: expect.objectContaining({ default_provider: 'anilist' }),
        })
      )
    })

    it('sets syncStatus to error if cloud fetch fails with other error', async () => {
      mockAuthUser = { id: 'user-err', email: 'err@test.com' }
      mockSupabaseSelect.mockResolvedValue({
        data: null,
        error: { code: '500', message: 'Internal Server Error' },
      })

      const { result } = renderHook(() => useUserSettings())

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('error')
      })

      // Local state is preserved
      expect(result.current.settings).toEqual(DEFAULT_SETTINGS)
    })
  })

  describe('Logged in mode (debounced updates)', () => {
    it('debounces cloud upsert when updating settings while logged in', async () => {
      mockAuthUser = { id: 'user-debounce', email: 'deb@test.com' }
      mockSupabaseSelect.mockResolvedValue({
        data: { settings: DEFAULT_SETTINGS },
        error: null,
      })
      mockSupabaseUpsert.mockResolvedValue({ error: null })

      const { result } = renderHook(() => useUserSettings({ debounceMs: 50 }))

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('synced')
      })

      act(() => {
        result.current.updateSetting('theme', 'nautical-light')
      })

      expect(result.current.settings.theme).toBe('nautical-light')
      expect(result.current.syncStatus).toBe('syncing')
      expect(mockSupabaseUpsert).not.toHaveBeenCalled()

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('synced')
      })

      expect(mockSupabaseUpsert).toHaveBeenCalledTimes(1)
      expect(mockSupabaseUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: 'user-debounce',
          settings: expect.objectContaining({ theme: 'nautical-light' }),
        })
      )
    })

    it('batches rapid updates into a single cloud save with latest values', async () => {
      mockAuthUser = { id: 'user-rapid', email: 'rapid@test.com' }
      mockSupabaseSelect.mockResolvedValue({
        data: { settings: DEFAULT_SETTINGS },
        error: null,
      })
      mockSupabaseUpsert.mockResolvedValue({ error: null })

      const { result } = renderHook(() => useUserSettings({ debounceMs: 50 }))

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('synced')
      })

      act(() => {
        result.current.updateSetting('theme', 'nautical-light')
        result.current.updateSetting('language', 'ja')
        result.current.updateSetting('streaming_boost', true)
      })

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('synced')
      })

      expect(mockSupabaseUpsert).toHaveBeenCalledTimes(1)
      expect(mockSupabaseUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: 'user-rapid',
          settings: expect.objectContaining({
            theme: 'nautical-light',
            language: 'ja',
            streaming_boost: true,
          }),
        })
      )
    })

    it('sets syncStatus to error if cloud save fails', async () => {
      mockAuthUser = { id: 'user-fail', email: 'fail@test.com' }
      mockSupabaseSelect.mockResolvedValue({
        data: { settings: DEFAULT_SETTINGS },
        error: null,
      })
      mockSupabaseUpsert.mockResolvedValue({ error: { message: 'Network error' } })

      const { result } = renderHook(() => useUserSettings({ debounceMs: 50 }))

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('synced')
      })

      act(() => {
        result.current.updateSetting('theme', 'nautical-light')
      })

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('error')
      })

      // Local state is preserved
      expect(result.current.settings.theme).toBe('nautical-light')
    })

    it('sets syncStatus to offline if navigator is offline', async () => {
      const originalOnLine = navigator.onLine
      Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })

      mockAuthUser = { id: 'user-offline', email: 'off@test.com' }

      const { result } = renderHook(() => useUserSettings({ debounceMs: 50 }))

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('offline')
      })

      act(() => {
        result.current.updateSetting('theme', 'nautical-light')
      })

      expect(result.current.syncStatus).toBe('offline')
      expect(result.current.settings.theme).toBe('nautical-light')

      Object.defineProperty(navigator, 'onLine', { value: originalOnLine, configurable: true })
    })

    it('sets syncStatus to error if settings exceed 64 KB', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      mockAuthUser = { id: 'user-big', email: 'big@test.com' }
      mockSupabaseSelect.mockResolvedValueOnce({
        data: { settings: DEFAULT_SETTINGS },
        error: null,
      })

      const { result } = renderHook(() => useUserSettings({ debounceMs: 50 }))

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('synced')
      })

      act(() => {
        result.current.updateSetting('huge_field', 'x'.repeat(65537))
      })

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('error')
      })

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('64 KB'))
      warnSpy.mockRestore()
    })

    it('resets settings (including linked_usernames) to defaults when user signs out', async () => {
      mockAuthUser = { id: 'user-logout', email: 'out@test.com' }
      mockSupabaseSelect.mockResolvedValueOnce({
        data: {
          settings: {
            ...DEFAULT_SETTINGS,
            linked_usernames: { anilist: 'aniUser', kitsu: 'kitsuUser', mal: 'malUser' },
          },
        },
        error: null,
      })

      const { result, rerender } = renderHook(() => useUserSettings({ debounceMs: 50 }))

      await waitFor(() => {
        expect(result.current.settings.linked_usernames.anilist).toBe('aniUser')
      })

      mockAuthUser = null
      rerender()

      await waitFor(() => {
        expect(result.current.syncStatus).toBe('idle')
        expect(result.current.settings.linked_usernames).toEqual(DEFAULT_SETTINGS.linked_usernames)
      })
    })

    it('resetSettings clears linked_usernames in memory and localStorage even when logged out', () => {
      mockAuthUser = null
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          ...DEFAULT_SETTINGS,
          linked_usernames: { anilist: 'u1', kitsu: 'u2', mal: 'u3' },
        })
      )

      const { result } = renderHook(() => useUserSettings({ debounceMs: 50 }))
      expect(result.current.settings.linked_usernames).toEqual({ anilist: 'u1', kitsu: 'u2', mal: 'u3' })

      act(() => {
        result.current.resetSettings()
      })

      expect(result.current.settings.linked_usernames).toEqual(DEFAULT_SETTINGS.linked_usernames)
      expect(localStorage.getItem(SETTINGS_STORAGE_KEY)).toBeNull()
    })
  })
})
