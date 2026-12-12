import { useState, useEffect, useCallback, useRef } from 'react'
import { useAuth } from '../auth/AuthContext'
import { supabaseClient } from '../supabase'
import { STORAGE_KEYS } from '../lib/storageKeys.js'
import {
  DEFAULT_THEME,
  getSystemDefaultTheme,
  isKnownOrLegacyTheme,
  resolveThemeId,
  writeThemeMirror,
} from '../lib/theme.js'

export const DEFAULT_SETTINGS = {
  default_provider: 'anilist',
  linked_usernames: {
    anilist: '',
    kitsu: '',
    mal: '',
  },
  language: 'pt-BR',
  theme: DEFAULT_THEME,
  title_pref: 'english',
  subscriptions: ['Crunchyroll', 'Netflix'],
  streaming_boost: false,
  view_mode: 'grid',
}

export const SETTINGS_STORAGE_KEY = STORAGE_KEYS.SETTINGS
export const MAX_SETTINGS_PAYLOAD_BYTES = 65536 // 64 KB

function mergeSettings(base, incoming) {
  if (!incoming) return { ...base }
  const normalizedIncoming =
    Object.prototype.hasOwnProperty.call(incoming, 'theme')
      ? { ...incoming, theme: resolveThemeId(incoming.theme) }
      : incoming
  return {
    ...base,
    ...normalizedIncoming,
    linked_usernames: {
      ...(base?.linked_usernames || {}),
      ...(incoming?.linked_usernames || {}),
    },
    subscriptions: incoming?.subscriptions ?? base?.subscriptions ?? ['Crunchyroll', 'Netflix'],
  }
}

function loadInitialSettings() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_SETTINGS
  }
  try {
    const rawSettings = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
    const rawThemeMirror = window.localStorage.getItem(STORAGE_KEYS.THEME)
    const parsed = rawSettings ? JSON.parse(rawSettings) : null

    let resolvedTheme
    if (isKnownOrLegacyTheme(rawThemeMirror)) {
      resolvedTheme = resolveThemeId(rawThemeMirror)
    } else if (isKnownOrLegacyTheme(parsed?.theme)) {
      resolvedTheme = resolveThemeId(parsed.theme)
    } else {
      resolvedTheme = getSystemDefaultTheme()
    }

    const merged = {
      ...mergeSettings(DEFAULT_SETTINGS, parsed),
      theme: resolvedTheme,
    }

    const needsPersist =
      !parsed ||
      parsed.theme !== resolvedTheme ||
      rawThemeMirror !== resolvedTheme

    if (needsPersist) {
      saveToLocalStorage(merged)
      writeThemeMirror(resolvedTheme)
    }

    return merged
  } catch (err) {
    console.warn('[useUserSettings] Error loading settings from localStorage:', err)
  }
  return DEFAULT_SETTINGS
}

function saveToLocalStorage(settings) {
  if (typeof window === 'undefined' || !window.localStorage) return
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch (err) {
    console.warn('[useUserSettings] Error saving settings to localStorage:', err)
  }
}

export function useUserSettings({ debounceMs = 400 } = {}) {
  const { user } = useAuth()
  const isLoggedIn = Boolean(user)

  const [settings, setSettings] = useState(loadInitialSettings)
  const [syncStatus, setSyncStatus] = useState(isLoggedIn ? 'syncing' : 'idle')

  const debounceTimerRef = useRef(null)
  const settingsRef = useRef(settings)
  const isMountedRef = useRef(true)
  const prevUserIdRef = useRef(user?.id ?? null)

  // Keep settingsRef in sync
  useEffect(() => {
    settingsRef.current = settings
  }, [settings])

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  // Sync on auth state changes (login / logout)
  useEffect(() => {
    const prevUserId = prevUserIdRef.current
    const currentUserId = user?.id ?? null
    prevUserIdRef.current = currentUserId

    if (!user) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
        debounceTimerRef.current = null
      }
      if (prevUserId) {
        setSettings(DEFAULT_SETTINGS)
        settingsRef.current = DEFAULT_SETTINGS
      }
      setSyncStatus('idle')
      return
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setSyncStatus('offline')
      return
    }

    let isSubscribed = true
    setSyncStatus('syncing')

    async function fetchCloudSettings() {
      try {
        const { data, error } = await supabaseClient
          .from('user_settings')
          .select('settings')
          .eq('user_id', user.id)
          .single()

        if (!isSubscribed || !isMountedRef.current) return

        if (error) {
          const isNotFound =
            error.code === 'PGRST116' ||
            error.message?.includes('PGRST116') ||
            error.message?.includes('JSON object requested')

          if (isNotFound) {
            // First time user: push initial local settings to cloud
            const current = settingsRef.current
            const { error: upsertError } = await supabaseClient
              .from('user_settings')
              .upsert({
                user_id: user.id,
                settings: current,
                updated_at: new Date().toISOString(),
              })

            if (!isSubscribed || !isMountedRef.current) return

            if (upsertError) {
              setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error')
            } else {
              setSyncStatus('synced')
            }
          } else {
            setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error')
          }
          return
        }

        // Cloud settings exist: merge cloud settings into local state & storage
        const cloudSettings = data?.settings || {}
        const merged = mergeSettings(settingsRef.current, cloudSettings)
        setSettings(merged)
        settingsRef.current = merged
        saveToLocalStorage(merged)
        setSyncStatus('synced')
      } catch {
        if (isSubscribed && isMountedRef.current) {
          setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error')
        }
      }
    }

    fetchCloudSettings()

    return () => {
      isSubscribed = false
    }
  }, [user])

  const updateSettings = useCallback(
    (partial) => {
      const next = mergeSettings(settingsRef.current, partial)
      settingsRef.current = next
      setSettings(next)
      saveToLocalStorage(next)

      if (user) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          setSyncStatus('offline')
          return
        }

        setSyncStatus('syncing')
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current)
        }

        debounceTimerRef.current = setTimeout(async () => {
          try {
            if (typeof navigator !== 'undefined' && navigator.onLine === false) {
              if (isMountedRef.current) setSyncStatus('offline')
              return
            }

            const payloadStr = JSON.stringify(settingsRef.current)
            if (payloadStr.length > MAX_SETTINGS_PAYLOAD_BYTES) {
              console.warn('[useUserSettings] Settings excedem o limite de 64 KB.')
              if (isMountedRef.current) setSyncStatus('error')
              return
            }

            const { error } = await supabaseClient
              .from('user_settings')
              .upsert({
                user_id: user.id,
                settings: settingsRef.current,
                updated_at: new Date().toISOString(),
              })

            if (!isMountedRef.current) return

            if (error) {
              setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error')
            } else {
              setSyncStatus('synced')
            }
          } catch {
            if (isMountedRef.current) {
              setSyncStatus(typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'error')
            }
          }
        }, debounceMs)
      }
    },
    [user, debounceMs]
  )

  const updateSetting = useCallback(
    (key, value) => {
      updateSettings({ [key]: value })
    },
    [updateSettings]
  )

  const resetSettings = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    settingsRef.current = DEFAULT_SETTINGS
    setSettings(DEFAULT_SETTINGS)
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(SETTINGS_STORAGE_KEY)
      } catch {
        // ignore storage errors
      }
    }
    if (!user) {
      setSyncStatus('idle')
    }
  }, [user])

  return {
    settings,
    updateSetting,
    updateSettings,
    resetSettings,
    syncStatus,
    isLoggedIn,
    user,
  }
}

export default useUserSettings
