import { useEffect, useState, useContext, useRef, Suspense, lazy } from 'react'
import { useTranslation } from 'react-i18next'
import { fetchUserEntries, isValidUsername } from './api/index.js'
import useLocalStorage from './hooks/useLocalStorage.js'
import { useAsyncAction } from './hooks/useAsyncAction.js'
import { AuthContext, AuthProvider, useAuth } from './auth/AuthContext.jsx'
import useUserSettings from './hooks/useUserSettings.js'
import { STORAGE_KEYS } from './lib/storageKeys.js'
import { DEMO_ENTRIES, DEMO_USERNAME } from './data/demoDataset.js'
import { applyThemeToDocument, writeThemeMirror } from './lib/theme.js'
import ErrorBoundary from './components/ErrorBoundary.jsx'

// Lazy-loaded components (code-split)
const LoginScreen = lazy(() => import('./components/LoginScreen.jsx'))
const Dashboard = lazy(() => import('./components/Dashboard.jsx'))
const AuthModal = lazy(() => import('./components/AuthModal.jsx'))
const LegalModal = lazy(() => import('./components/LegalModal.jsx'))

// Fallback loading component for Suspense
function LoadingFallback() {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', flexDirection: 'column', gap: '1rem', color: 'var(--color-ink)' }}
    >
      <div
        aria-hidden="true"
        style={{ width: '40px', height: '40px', border: '4px solid var(--color-border)', borderTopColor: 'var(--color-primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}
      />
      <p>{t('login.loading')}</p>
    </div>
  )
}

export function AppContent() {
  const { user, signOut, deleteAccount } = useAuth()
  const { settings, updateSetting, resetSettings, syncStatus } = useUserSettings()
  const { i18n } = useTranslation()
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [isLegalModalOpen, setIsLegalModalOpen] = useState(false)
  const [legalModalTab, setLegalModalTab] = useState('about')

  const handleOpenLegalModal = (tab = 'about') => {
    setLegalModalTab(tab || 'about')
    setIsLegalModalOpen(true)
  }

  const [screen, setScreen] = useState(() => {
    if (typeof window === 'undefined') return 'login'
    const params = new URLSearchParams(window.location.search)
    const urlUser = params.get('user')
    const urlProvider = params.get('provider')
    const validProviders = ['anilist', 'kitsu', 'mal']
    const hasUrlAuth = isValidUsername(urlUser) && urlProvider && validProviders.includes(urlProvider.toLowerCase())

    let localUser = null
    try {
      const item = window.localStorage.getItem(STORAGE_KEYS.USERNAME)
      localUser = item ? JSON.parse(item) : null
    } catch {
      localUser = null
    }

    return (hasUrlAuth || localUser) ? 'loading' : 'login'
  })
  const [storedUsername, setStoredUsername] = useLocalStorage(STORAGE_KEYS.USERNAME, null)
  const [username, setUsername] = useState('')
  const [provider, setProvider] = useLocalStorage(STORAGE_KEYS.PROVIDER, settings?.default_provider || 'anilist')
  const [allEntries, setAllEntries] = useState([])
  const [isDemoMode, setIsDemoMode] = useState(false)
  const [recentUsers, setRecentUsers] = useLocalStorage(STORAGE_KEYS.RECENT_USERS, [])

  // Sync theme to DOM
  useEffect(() => {
    if (settings?.theme) {
      const resolved = applyThemeToDocument(settings.theme)
      writeThemeMirror(resolved)
    }
  }, [settings?.theme])

  // Sync language to i18n
  useEffect(() => {
    if (settings?.language && i18n.language !== settings.language) {
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.LANG)
        if (stored && stored !== settings.language) {
          updateSetting('language', stored)
          if (i18n.language !== stored) {
            i18n.changeLanguage(stored)
          }
          return
        }
      } catch {}
      i18n.changeLanguage(settings.language)
      try {
        localStorage.setItem(STORAGE_KEYS.LANG, settings.language)
      } catch {}
    }
  }, [settings?.language, i18n, updateSetting])

  // Normalizar recentUsers de arrays legados
  const normalizedRecentUsers = (recentUsers || []).map((item) =>
    typeof item === 'string' ? { username: item, provider: 'anilist' } : item
  )

  function addRecentUser(user, prov) {
    setRecentUsers((prev) => {
      const current = (prev || []).map((item) =>
        typeof item === 'string' ? { username: item, provider: 'anilist' } : item
      )
      const filtered = current.filter(
        (u) => !(u.username.toLowerCase() === user.toLowerCase() && u.provider === prov)
      )
      return [{ username: user, provider: prov }, ...filtered].slice(0, 5)
    })
  }

  // isLoading/error ficam encapsulados no hook useAsyncAction (src/hooks/useAsyncAction.js).
  const {
    execute: handleLogin,
    isLoading,
    error,
    setError,
  } = useAsyncAction(async (inputUsername, inputProvider = 'anilist', options = {}) => {
    try {
      const entries = await fetchUserEntries(inputUsername, inputProvider, options)

      const planning = entries.filter((e) => e.status === 'PLANNING')
      if (planning.length === 0) {
        const providerNames = { anilist: 'AniList', kitsu: 'Kitsu', mal: 'MyAnimeList' }
        const providerName = providerNames[inputProvider] ?? inputProvider
        throw new Error(`Adicione animes à sua lista 'Plan to Watch' no ${providerName}.`)
      }

      setIsDemoMode(false)
      setUsername(inputUsername)
      setProvider(inputProvider)
      setStoredUsername(inputUsername)
      setAllEntries(entries)
      setScreen('dashboard')
      addRecentUser(inputUsername, inputProvider)

      if (!user) {
        const cleanUser = inputUsername.trim()
        const existingForProvider = (settings?.linked_usernames?.[inputProvider] || '').trim().toLowerCase()
        if (existingForProvider !== cleanUser.toLowerCase()) {
          updateSetting('linked_usernames', {
            [inputProvider]: cleanUser,
          })
        }
      }

      if (typeof window !== 'undefined') {
        window.scrollTo(0, 0)
      }

      // Update URL with ?user=username&provider=provider
      if (typeof window !== 'undefined' && window.history && window.history.replaceState) {
        const url = new URL(window.location.href)
        url.searchParams.set('user', inputUsername)
        url.searchParams.set('provider', inputProvider)
        window.history.replaceState({}, '', url.toString())
      }
    } catch (err) {
      setStoredUsername(null)
      setScreen('login')
      throw err
    }
  })

  useEffect(() => {
    // Check URL parameters for ?user=username&provider=provider
    const params = new URLSearchParams(window.location.search)
    const urlUser = params.get('user')
    const urlProvider = params.get('provider')
    const validProviders = ['anilist', 'kitsu', 'mal']

    if (urlUser && isValidUsername(urlUser)) {
      if (urlProvider && validProviders.includes(urlProvider.toLowerCase())) {
        handleLogin(urlUser, urlProvider.toLowerCase())
      } else {
        setUsername(urlUser)
        setScreen('login')
      }
    } else if (storedUsername && isValidUsername(storedUsername)) {
      handleLogin(storedUsername, provider || 'anilist')
    } else {
      setScreen('login')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Reset scroll on screen transition
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0)
    }
  }, [screen])

  const hasAttemptedCloudLoginRef = useRef(false)

  // Auto-login to dashboard if user authenticates and has saved anime account
  useEffect(() => {
    if (!user) {
      hasAttemptedCloudLoginRef.current = false
      return
    }

    if (screen === 'dashboard' || hasAttemptedCloudLoginRef.current) return

    const targetProv = settings?.default_provider || provider || 'anilist'
    const savedUser =
      settings?.linked_usernames?.[targetProv] ||
      settings?.linked_usernames?.anilist ||
      settings?.linked_usernames?.kitsu ||
      settings?.linked_usernames?.mal ||
      storedUsername ||
      username

    if (savedUser && isValidUsername(savedUser)) {
      hasAttemptedCloudLoginRef.current = true
      const effectiveProv =
        settings?.linked_usernames?.[targetProv] ? targetProv :
        settings?.linked_usernames?.anilist ? 'anilist' :
        settings?.linked_usernames?.kitsu ? 'kitsu' :
        settings?.linked_usernames?.mal ? 'mal' :
        targetProv
      handleLogin(savedUser, effectiveProv).catch(() => {
        hasAttemptedCloudLoginRef.current = false
      })
    }
  }, [user, settings?.linked_usernames, settings?.default_provider, screen, provider, storedUsername, username, handleLogin])

  function handleStartDemo() {
    setIsDemoMode(true)
    setUsername(DEMO_USERNAME)
    setAllEntries(DEMO_ENTRIES)
    setError(null)
    setScreen('dashboard')
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0)
    }
  }

  function handleExitDemo() {
    setIsDemoMode(false)
    setScreen('login')
    setUsername('')
    setAllEntries([])
    setError(null)
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0)
    }
  }

  function handleRefresh() {
    if (isDemoMode) return
    handleLogin(username, provider, { forceRefresh: true })
  }

  function handleLogout() {
    setIsDemoMode(false)
    setScreen('login')
    setUsername('')
    setStoredUsername(null)
    setAllEntries([])
    setError(null)
    if (!user) {
      resetSettings()
    }

    if (typeof window !== 'undefined' && window.history && window.history.replaceState) {
      const url = new URL(window.location.href)
      url.searchParams.delete('user')
      url.searchParams.delete('provider')
      window.history.replaceState({}, '', url.toString())
    }

    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0)
    }
  }

  async function handleSignOut() {
    hasAttemptedCloudLoginRef.current = true
    await signOut()
    resetSettings()
    setRecentUsers([])
    handleLogout()
  }

  function handleClearLocalData() {
    resetSettings()
    setRecentUsers([])
    handleLogout()
  }

  const handleAuthSuccess = () => {
    setIsAuthModalOpen(false)
    const targetProv = settings?.default_provider || provider || 'anilist'
    const savedUser =
      settings?.linked_usernames?.[targetProv] ||
      settings?.linked_usernames?.anilist ||
      settings?.linked_usernames?.kitsu ||
      settings?.linked_usernames?.mal ||
      storedUsername ||
      username

    if (savedUser && isValidUsername(savedUser)) {
      const effectiveProv =
        settings?.linked_usernames?.[targetProv] ? targetProv :
        settings?.linked_usernames?.anilist ? 'anilist' :
        settings?.linked_usernames?.kitsu ? 'kitsu' :
        settings?.linked_usernames?.mal ? 'mal' :
        targetProv
      handleLogin(savedUser, effectiveProv)
    }
  }

  return (
    <ErrorBoundary>
      <>
        {isAuthModalOpen && (
          <Suspense fallback={null}>
            <AuthModal
              isOpen={isAuthModalOpen}
              onClose={() => setIsAuthModalOpen(false)}
              onOpenLegalModal={handleOpenLegalModal}
              onSuccess={handleAuthSuccess}
            />
          </Suspense>
        )}

        {isLegalModalOpen && (
          <Suspense fallback={null}>
            <LegalModal
              isOpen={isLegalModalOpen}
              onClose={() => setIsLegalModalOpen(false)}
              initialTab={legalModalTab}
            />
          </Suspense>
        )}

        {screen === 'loading' && <LoadingFallback />}

        {screen === 'login' && (
          <Suspense fallback={<LoadingFallback />}>
            <LoginScreen
              onSubmit={(user, prov) => handleLogin(user, prov)}
              isLoading={isLoading}
              error={error}
              recentUsers={normalizedRecentUsers}
              onClearRecentUsers={() => setRecentUsers([])}
              initialUsername={username || settings?.linked_usernames?.[provider] || ''}
              user={user}
              syncStatus={syncStatus}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onOpenLegalModal={handleOpenLegalModal}
              onSignOut={handleSignOut}
              linkedUsernames={settings?.linked_usernames}
              onLanguageChange={(newLang) => updateSetting('language', newLang)}
              theme={settings?.theme}
              onThemeChange={(newTheme) => updateSetting('theme', newTheme)}
              onStartDemo={handleStartDemo}
            />
          </Suspense>
        )}

        {screen === 'dashboard' && (
          <Suspense fallback={<LoadingFallback />}>
            <Dashboard
              allEntries={allEntries}
              username={username}
              provider={isDemoMode ? 'anilist' : provider}
              titlePref={settings.title_pref}
              onTitlePrefChange={(newPref) => updateSetting('title_pref', newPref)}
              subscriptions={settings.subscriptions}
              onSubscriptionsChange={(newSubs) => updateSetting('subscriptions', newSubs)}
              streamingBoost={settings.streaming_boost}
              onStreamingBoostChange={(newBoost) => updateSetting('streaming_boost', newBoost)}
              viewMode={settings.view_mode}
              onViewModeChange={(newMode) => updateSetting('view_mode', newMode)}
              user={user}
              syncStatus={syncStatus}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              onOpenLegalModal={handleOpenLegalModal}
              onSignOut={handleSignOut}
              onDeleteAccount={deleteAccount}
              linkedUsernames={isDemoMode ? { anilist: '', kitsu: '', mal: '' } : settings.linked_usernames}
              onLinkedUsernamesChange={isDemoMode ? undefined : (newUsernames) => updateSetting('linked_usernames', newUsernames)}
              theme={settings.theme}
              onThemeChange={(newTheme) => updateSetting('theme', newTheme)}
              isDemoMode={isDemoMode}
              onExitDemo={handleExitDemo}
              onLogout={isDemoMode ? handleExitDemo : handleLogout}
              onClearLocalData={handleClearLocalData}
              onRefresh={handleRefresh}
              onSwitchAccount={(nextUser, nextProvider) => handleLogin(nextUser, nextProvider)}
              isLoading={isLoading}
            />
          </Suspense>
        )}
      </>
    </ErrorBoundary>
  )
}

export default function App() {
  const existingAuth = useContext(AuthContext)
  if (existingAuth) {
    return <AppContent />
  }
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}


