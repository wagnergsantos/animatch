import { useState, useMemo, useCallback, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocalStorage } from '../hooks/useLocalStorage.js'
import { useEnsembleData } from '../hooks/useEnsembleData.js'
import { useProgressiveRecommendationPipeline } from '../hooks/useProgressiveRecommendationPipeline.js'
import { STORAGE_KEYS } from '../lib/storageKeys.js'
import {
  readSearchHistory,
  recordSearchTerm,
  removeSearchTerm,
  clearSearchHistory,
} from '../lib/searchHistory.js'
import { fetchUserEntries } from '../api/index.js'
import { scheduleCloudAnimeListSync } from '../cache/cloudListSync.js'
import { rankAnimesBySimilarity } from '../logic/similarity.js'
import { groupRecommendationsByFranchise } from '../logic/recommender.js'
import ProviderTabs from './ProviderTabs.jsx'
import RecommendationGrid from './RecommendationGrid.jsx'
import FilterBar from './FilterBar.jsx'
import ResultsActions from './ResultsActions.jsx'
import StatisticsPage from './StatisticsPage.jsx'
import GenreRecommendationModal from './GenreRecommendationModal.jsx'
import SettingsPage from './SettingsPage.jsx'
import AnimeDetailDrawer from './AnimeDetailDrawer.jsx'
import GenrePillsBar from './GenrePillsBar.jsx'
import AssistantBox from './AssistantBox.jsx'
import WrappedModal from './WrappedModal.jsx'
import InstitutionalFooter from './InstitutionalFooter.jsx'
import styles from './Dashboard.module.css'

function exportRecommendationsToCSV(recommendations, t, prefix) {
  if (!recommendations || recommendations.length === 0) return

  const headers = [t('labels.title'), t('labels.predictedScore'), t('labels.community'), t('labels.format'), t('labels.year'), t('labels.genres')]
  const rows = recommendations.map((r) => [
    `"${(r.title || '').replace(/"/g, '""')}"`,
    r.predictedScore != null ? r.predictedScore.toFixed(1) : 'N/A',
    r.communityScore != null ? r.communityScore : 'N/A',
    r.format || 'N/A',
    r.year || 'N/A',
    `"${(r.genres || []).join(' | ')}"`,
  ])

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', `${prefix}-${Date.now()}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export default function Dashboard({
  allEntries = [],
  username,
  provider = 'anilist',
  titlePref = 'english',
  onTitlePrefChange,
  onLogout,
  onClearLocalData,
  onRefresh,
  onSwitchAccount,
  isLoading,
  subscriptions: propsSubscriptions,
  onSubscriptionsChange: propsOnSubscriptionsChange,
  streamingBoost: propsStreamingBoost,
  onStreamingBoostChange: propsOnStreamingBoostChange,
  viewMode: propsViewMode,
  onViewModeChange: propsOnViewModeChange,
  feedMode: propsFeedMode,
  onFeedModeChange: propsOnFeedModeChange,
  user = null,
  syncStatus = 'idle',
  onOpenAuthModal,
  onOpenLegalModal,
  onSignOut,
  onDeleteAccount,
  linkedUsernames = { anilist: '', kitsu: '', mal: '' },
  onLinkedUsernamesChange,
  theme,
  onThemeChange,
  isDemoMode = false,
  onExitDemo,
}) {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState('recommendations')
  const [selectedFilterGenre, setSelectedFilterGenre] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchHistory, setSearchHistory] = useState(() => readSearchHistory())

  const handleRecordSearch = useCallback((term) => {
    setSearchHistory(recordSearchTerm(term))
  }, [])

  const handleRemoveSearchHistory = useCallback((term) => {
    setSearchHistory(removeSearchTerm(term))
  }, [])

  const handleClearSearchHistory = useCallback(() => {
    setSearchHistory(clearSearchHistory())
  }, [])
  const [selectedFormat, setSelectedFormat] = useState('ALL')
  const [selectedYear, setSelectedYear] = useState('ALL')
  const [selectedBadge, setSelectedBadge] = useState('ALL')
  const [sortBy, setSortBy] = useState('predicted')

  const [localViewMode, setLocalViewMode] = useLocalStorage(STORAGE_KEYS.VIEW_MODE, 'grid')
  const [localFeedMode, setLocalFeedMode] = useLocalStorage(STORAGE_KEYS.RECOMMENDATION_VIEW, 'foryou')
  const [localSubscriptions, setLocalSubscriptions] = useLocalStorage(STORAGE_KEYS.SUBSCRIPTIONS, ['Crunchyroll', 'Netflix'])
  const [localStreamingBoost, setLocalStreamingBoost] = useLocalStorage(STORAGE_KEYS.STREAMING_BOOST, false)

  const viewMode = propsViewMode !== undefined ? propsViewMode : localViewMode
  const setViewMode = propsOnViewModeChange || setLocalViewMode

  const rawFeedMode = propsFeedMode !== undefined ? propsFeedMode : localFeedMode
  const feedMode = ['foryou', 'pure', 'season'].includes(rawFeedMode) ? rawFeedMode : 'foryou'
  const setFeedMode = propsOnFeedModeChange || setLocalFeedMode

  const subscriptions = propsSubscriptions !== undefined ? propsSubscriptions : localSubscriptions
  const setSubscriptions = propsOnSubscriptionsChange || setLocalSubscriptions

  const streamingBoost = propsStreamingBoost !== undefined ? propsStreamingBoost : localStreamingBoost
  const setStreamingBoost = propsOnStreamingBoostChange || setLocalStreamingBoost

  const [isStreamingOnly, setIsStreamingOnly] = useState(false)
  const [isDiversityEnabled, setIsDiversityEnabled] = useState(false)
    const [didReorder, setDidReorder] = useState(false)
  const [similarTargetAnime, setSimilarTargetAnime] = useState(null)
  const [selectedAnimeDetail, setSelectedAnimeDetail] = useState(null)
  const [selectedTriggerRef, setSelectedTriggerRef] = useState(null)
  const [modalGenre, setModalGenre] = useState(null)
  const [isWrappedModalOpen, setIsWrappedModalOpen] = useState(false)
  const [isSeasonOnly, setIsSeasonOnly] = useState(false)
  const [genreSortMode, setGenreSortMode] = useLocalStorage(STORAGE_KEYS.GENRE_SORT_MODE, 'score')
  const [isAssistantOpen, setIsAssistantOpen] = useState(false)
  const [assistantTime, setAssistantTime] = useState('all')
  const [assistantMood, setAssistantMood] = useState('all')
  const currentYear = new Date().getFullYear()
  const gridRef = useRef(null)

  const activeAccountsCount = useMemo(() => {
    return Object.values(linkedUsernames || {}).filter(
      (name) => typeof name === 'string' && name.trim().length > 0
    ).length
  }, [linkedUsernames])

  const isCurrentUserInLinked = useMemo(() => {
    const current = (username || '').trim().toLowerCase()
    if (!current) return false
    const linkedForProvider = (linkedUsernames?.[provider] || '').trim().toLowerCase()
    return linkedForProvider === current
  }, [username, provider, linkedUsernames])

  const hasMultiAccounts = activeAccountsCount >= 2 && isCurrentUserInLinked

  const {
    entriesByProvider,
    consolidatedEntries,
    failedProviders,
    isLoading: isEnsembleLoading,
    loadingProviders = [],
    isStale: isEnsembleStale = false,
    refetch: refetchEnsemble,
  } = useEnsembleData(linkedUsernames, { enabled: Boolean(hasMultiAccounts) })

  const [isBrowserOffline, setIsBrowserOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleOnline = () => setIsBrowserOffline(false)
    const handleOffline = () => setIsBrowserOffline(true)
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const isOfflineOrStale = Boolean(
    isBrowserOffline ||
      allEntries?._cacheMeta?.isStale ||
      (hasMultiAccounts && isEnsembleStale)
  )

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0)
    }
  }, [activeTab])

  const [activeScope, setActiveScope] = useState(() => (hasMultiAccounts ? 'ensemble' : provider))
  const prevHasMultiRef = useRef(hasMultiAccounts)

  useEffect(() => {
    if (!prevHasMultiRef.current && hasMultiAccounts) {
      setActiveScope('ensemble')
    } else if (!hasMultiAccounts && activeScope !== provider) {
      setActiveScope(provider)
    } else if (hasMultiAccounts) {
      const validProviders = Object.entries(linkedUsernames || {})
        .filter(([, name]) => typeof name === 'string' && name.trim().length > 0)
        .map(([p]) => p)
      if (activeScope !== 'ensemble' && !validProviders.includes(activeScope)) {
        setActiveScope('ensemble')
      }
    }
    prevHasMultiRef.current = hasMultiAccounts
  }, [hasMultiAccounts, activeScope, linkedUsernames, provider])

  const currentEntries = useMemo(() => {
    if (hasMultiAccounts) {
      if (activeScope === 'ensemble') {
        return consolidatedEntries
      }
      return entriesByProvider[activeScope] || (activeScope === provider ? allEntries : [])
    }
    return allEntries
  }, [hasMultiAccounts, activeScope, consolidatedEntries, entriesByProvider, allEntries, provider])

  // Use progressive hook (both hooks always called to avoid conditional hook issue)
  const progressiveHookResult = useProgressiveRecommendationPipeline({
    entries: currentEntries,
    activeScope,
    selectedFilterGenre,
    searchQuery,
    selectedFormat,
    selectedYear,
    selectedBadge,
    streamingBoost,
    subscriptions,
    isStreamingOnly,
    isSeasonOnly: isSeasonOnly || feedMode === 'season',
    currentYear,
  })

  const {
    tasteProfile,
    planningEntries,
    availableGenres,
    availableYears,
    recommendations,
    isLoadingMore,
    totalCount,
  } = progressiveHookResult

  const currentScopedProvider = activeScope !== 'ensemble' ? activeScope : provider
  const currentScopedUsername =
    hasMultiAccounts && activeScope !== 'ensemble' && linkedUsernames[activeScope]?.trim()
      ? linkedUsernames[activeScope].trim()
      : username || linkedUsernames?.[currentScopedProvider]?.trim() || ''

  const scopedProviderLabel = t(
    `providers.${currentScopedProvider}`,
    currentScopedProvider === 'mal' ? 'MyAnimeList' : currentScopedProvider === 'kitsu' ? 'Kitsu' : 'AniList'
  )

  const scopedProfileUrl =
    currentScopedProvider === 'kitsu'
      ? `https://kitsu.app/users/${currentScopedUsername}`
      : currentScopedProvider === 'mal'
      ? `https://myanimelist.net/profile/${currentScopedUsername}`
      : `https://anilist.co/user/${currentScopedUsername}`

  const [singleSyncingProviders, setSingleSyncingProviders] = useState([])

  const effectiveLoadingProviders = useMemo(
    () => Array.from(new Set([...loadingProviders, ...singleSyncingProviders])),
    [loadingProviders, singleSyncingProviders]
  )

  const handleRefresh = useCallback(() => {
    if (activeScope === 'ensemble') {
      return refetchEnsemble()
    }
    return onRefresh?.()
  }, [activeScope, refetchEnsemble, onRefresh])

  const handleRefreshProvider = useCallback(
    async (targetProvider) => {
      if (hasMultiAccounts) {
        return refetchEnsemble(targetProvider)
      }
      if (targetProvider === provider) {
        return handleRefresh()
      }
      const targetUsername = linkedUsernames?.[targetProvider]?.trim()
      if (!targetUsername) return
      setSingleSyncingProviders((prev) => Array.from(new Set([...prev, targetProvider])))
      try {
        await fetchUserEntries(targetUsername, targetProvider, { forceRefresh: true })
      } catch {
        // Falha silenciosa na atualização isolada; timestamp de cache permanece inalterado
      } finally {
        setSingleSyncingProviders((prev) => prev.filter((p) => p !== targetProvider))
      }
    },
    [hasMultiAccounts, refetchEnsemble, provider, handleRefresh, linkedUsernames]
  )

  const isGridLoading = Boolean(
    isLoading || (hasMultiAccounts && isEnsembleLoading && currentEntries.length === 0)
  )

  const isAssistantFiltering = isAssistantOpen && (assistantTime !== 'all' || assistantMood !== 'all')

  const isFiltered = Boolean(
    (searchQuery && searchQuery.trim().length > 0) ||
      selectedFilterGenre !== 'ALL' ||
      selectedYear !== 'ALL' ||
      selectedFormat !== 'ALL' ||
      selectedBadge !== 'ALL' ||
      isSeasonOnly ||
      isStreamingOnly ||
      Boolean(similarTargetAnime) ||
      isAssistantFiltering
  )

  const filterItemByAssistant = useCallback((item) => {
    if (assistantTime === 'night') {
      const eps = Number(item.episodes)
      const isShortFormat = ['MOVIE', 'OVA', 'SPECIAL'].includes(item.format)
      if (!isShortFormat && (!eps || eps > 6)) return false
    } else if (assistantTime === 'week') {
      const eps = Number(item.episodes)
      if (!eps || eps > 13) return false
    } else if (assistantTime === 'binge') {
      const eps = Number(item.episodes)
      if (eps && eps <= 13) return false
    }

    const genres = (item.genres || []).map((g) => g.toLowerCase())
    if (assistantMood === 'light') {
      const lightGenres = ['comedy', 'slice of life', 'romance', 'music', 'animation']
      if (!genres.some((g) => lightGenres.includes(g))) return false
    } else if (assistantMood === 'intense') {
      const intenseGenres = ['action', 'thriller', 'horror', 'mystery', 'psychological', 'supernatural']
      if (!genres.some((g) => intenseGenres.includes(g))) return false
    } else if (assistantMood === 'epic') {
      const epicGenres = ['adventure', 'fantasy', 'sci-fi', 'drama', 'mecha']
      if (!genres.some((g) => epicGenres.includes(g))) return false
    }

    return true
  }, [assistantTime, assistantMood])

  const effectiveRecommendations = useMemo(() => {
    let recs = recommendations
    if (similarTargetAnime) {
      recs = rankAnimesBySimilarity(similarTargetAnime, recommendations)
    }
    if (isAssistantFiltering) {
      recs = recs.filter(filterItemByAssistant)
    }
    return recs
  }, [similarTargetAnime, recommendations, isAssistantFiltering, filterItemByAssistant])

  const assistantMatchCount = useMemo(() => {
    if (assistantTime === 'all' && assistantMood === 'all') return recommendations.length
    return recommendations.filter(filterItemByAssistant).length
  }, [recommendations, assistantTime, assistantMood, filterItemByAssistant])

  const displayedPlanningCount = useMemo(() => {
    if (!effectiveRecommendations || effectiveRecommendations.length === 0) {
      return planningEntries.length
    }
    const shouldGroup = !isFiltered && !similarTargetAnime && sortBy === 'predicted'
    if (shouldGroup) {
      return groupRecommendationsByFranchise(effectiveRecommendations, true).length
    }
    return effectiveRecommendations.length
  }, [effectiveRecommendations, planningEntries.length, isFiltered, similarTargetAnime, sortBy])

  const activeProviderLabels = useMemo(() => {
    return Object.entries(linkedUsernames || {})
      .filter(([, name]) => typeof name === 'string' && name.trim().length > 0)
      .map(([p]) =>
        t(`providers.${p}`, p === 'mal' ? 'MyAnimeList' : p === 'kitsu' ? 'Kitsu' : 'AniList')
      )
  }, [linkedUsernames, t])

  const isUnlinkedCurrentAccount = useMemo(() => {
    if (!user || !username || !username.trim()) return false
    const savedForProvider = String(linkedUsernames?.[provider] || '').trim().toLowerCase()
    return savedForProvider !== username.trim().toLowerCase()
  }, [user, username, linkedUsernames, provider])

  const handleConfirmLinkCurrentAccount = () => {
    if (!username || !username.trim()) return
    const cleanUsername = username.trim()
    onLinkedUsernamesChange?.({
      ...(linkedUsernames || {}),
      [provider]: cleanUsername,
    })
    if (user?.id && Array.isArray(allEntries) && allEntries.length > 0) {
      scheduleCloudAnimeListSync(user.id, provider, cleanUsername, allEntries)
    }
  }

  return (
    <div className={styles.dashboard}>
      {isDemoMode && (
        <div
          data-testid="demo-mode-banner"
          className={styles['dashboard__demo-banner']}
          role="status"
        >
          <span className={styles['dashboard__demo-banner-text']}>
            <span aria-hidden="true">🧪</span>{' '}
            {t('demo.bannerText', 'Modo demonstração — explorando com uma lista de exemplo.')}
          </span>
          <button
            type="button"
            data-testid="exit-demo-btn"
            className={styles['dashboard__demo-banner-btn']}
            onClick={() => (onExitDemo ? onExitDemo() : onLogout?.())}
          >
            {t('demo.useMyAccount', 'Usar minha conta')}
          </button>
        </div>
      )}
      <header className={styles.dashboard__header}>
        <div className={styles['dashboard__header-left']}>
          <a
            href="/"
            onClick={(e) => {
              if (onLogout) {
                e.preventDefault()
                onLogout()
              }
            }}
            className={styles['dashboard__brand']}
            title={t('dashboard.backToHome', 'Voltar ao início')}
          >
            <img src="/favicon.svg" alt="AniMatch Logo" className={styles['dashboard__brand-icon']} />
            <span className={styles['dashboard__brand-text']}>AniMatch</span>
          </a>

          <div className={styles['dashboard__brand-divider']} aria-hidden="true" />

          {isDemoMode ? (
            <span className={styles['dashboard__demo-badge']} data-testid="demo-header-badge">
              {t('demo.headerBadge', 'Demo')}
            </span>
          ) : hasMultiAccounts && activeScope === 'ensemble' ? (
            <span
              className={styles['dashboard__username-link']}
              title={t('ensemble.accounts_active', {
                count: activeAccountsCount,
                defaultValue: `${activeAccountsCount} contas ativas`,
              })}
            >
              <span className={styles.dashboard__username}>
                {username}
              </span>
            </span>
          ) : (
            <a
              href={scopedProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles['dashboard__username-link']}
              title={`Abrir perfil no ${scopedProviderLabel}`}
            >
              <span className={styles.dashboard__username}>
                {currentScopedUsername}{' '}
                <span className="dashboard__provider-badge">({scopedProviderLabel})</span>
              </span>
            </a>
          )}
          <nav className={styles.dashboard__nav}>
            <button
              className={activeTab === 'recommendations' ? styles.active : ''}
              onClick={() => setActiveTab('recommendations')}
            >
              {t('dashboard.recommendationsTab')}
            </button>
            <button
              className={activeTab === 'statistics' ? styles.active : ''}
              onClick={() => setActiveTab('statistics')}
            >
              {t('dashboard.statisticsTab')}
            </button>
            <button
              className={activeTab === 'settings' ? styles.active : ''}
              onClick={() => setActiveTab('settings')}
            >
              {t('dashboard.settingsTab', 'Configurações')}
            </button>
          </nav>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          {!isDemoMode && isUnlinkedCurrentAccount && (
            <div
              data-testid="link-account-banner"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'rgba(99, 102, 241, 0.12)',
                border: '1px solid rgba(99, 102, 241, 0.35)',
                color: 'var(--text-1)',
                padding: 'var(--space-1) var(--space-3)',
                borderRadius: 'var(--radius-full)',
                fontSize: 'var(--text-xs)',
              }}
            >
              <span>
                {t('dashboard.unlinkedAccountPrompt', {
                  username: username.trim(),
                  defaultValue: `Esta conta (@${username.trim()}) é sua?`,
                })}
              </span>
              <button
                type="button"
                data-testid="confirm-link-account-btn"
                onClick={handleConfirmLinkCurrentAccount}
                style={{
                  background: 'var(--color-primary)',
                  border: 'none',
                  color: 'var(--color-primary-ink)',
                  padding: '0.2rem 0.55rem',
                  borderRadius: 'var(--radius-full)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {t('dashboard.confirmLinkAccount', 'Vincular e salvar na minha nuvem')}
              </button>
            </div>
          )}
          {isOfflineOrStale && (
            <button
              type="button"
              data-testid="offline-mode-badge"
              onClick={handleRefresh}
              style={{
                background: 'var(--match-tier-mid-bg)',
                border: '1px solid var(--match-tier-mid-border)',
                color: 'var(--color-warning)',
                padding: 'var(--space-1) var(--space-3)',
                borderRadius: 'var(--radius-full)',
                fontSize: 'var(--text-xs)',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
              title={t(
                'offline.retryTitle',
                'Sem conexão ou exibindo cache salvo localmente. Clique para tentar sincronizar agora.'
              )}
            >
              <span>{t('offline.badge', '📴 Modo Offline · dados locais')}</span>
              <span aria-hidden="true">↻</span>
            </button>
          )}
          <button
            type="button"
            data-testid="dashboard-wrapped-btn"
            onClick={() => setIsWrappedModalOpen(true)}
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--color-border)',
              color: 'var(--text-1)',
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              cursor: 'pointer',
            }}
            title={t('wrapped.buttonTitle', 'Gerar card visual Wrapped e compartilhar perfil')}
          >
            {t('wrapped.button', '✨ Compartilhar Wrapped')}
          </button>
        </div>
      </header>

      <main className={styles.dashboard__main}>
        {(activeTab === 'recommendations' || activeTab === 'statistics') && hasMultiAccounts && (
          <ProviderTabs
            linkedUsernames={linkedUsernames}
            activeScope={activeScope}
            onScopeChange={setActiveScope}
            failedProviders={failedProviders}
            onRetryProvider={(p) => refetchEnsemble(p)}
            onSyncProvider={(scope) => (scope === 'ensemble' ? refetchEnsemble() : refetchEnsemble(scope))}
            loadingProviders={loadingProviders}
            isEnsembleLoading={isEnsembleLoading}
          />
        )}
        {activeTab === 'recommendations' ? (
          <>
            <FilterBar
              selectedGenre={selectedFilterGenre}
              onSelectGenre={(genre) => {
                setSelectedFilterGenre(genre)
                setActiveTab('recommendations')
                gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              genreSortMode={genreSortMode}
              onGenreSortModeChange={setGenreSortMode}
              availableGenres={availableGenres}
              totalPlanningCount={displayedPlanningCount}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchHistory={searchHistory}
              onRecordSearch={handleRecordSearch}
              onRemoveSearchHistory={handleRemoveSearchHistory}
              onClearSearchHistory={handleClearSearchHistory}
              selectedFormat={selectedFormat}
              onSelectFormat={setSelectedFormat}
              availableYears={availableYears}
              selectedYear={selectedYear}
              onSelectYear={setSelectedYear}
              selectedBadge={selectedBadge}
              onSelectBadge={setSelectedBadge}
              sortBy={sortBy}
              onSortChange={setSortBy}
              isSeasonOnly={isSeasonOnly}
              onSeasonOnlyChange={setIsSeasonOnly}
              isStreamingOnly={isStreamingOnly}
              onStreamingOnlyChange={setIsStreamingOnly}
              isDiversityEnabled={isDiversityEnabled}
              onDiversityChange={setIsDiversityEnabled}
              isAssistantOpen={isAssistantOpen}
              onToggleAssistant={() => setIsAssistantOpen((v) => !v)}
            />

            <AssistantBox
              isOpen={isAssistantOpen}
              activeTime={assistantTime}
              onTimeChange={setAssistantTime}
              activeMood={assistantMood}
              onMoodChange={setAssistantMood}
              matchingCount={assistantMatchCount}
              onReset={() => {
                setAssistantTime('all')
                setAssistantMood('all')
              }}
            />

            {feedMode === 'pure' && (
              <GenrePillsBar
                selectedGenre={selectedFilterGenre}
                onSelectGenre={(genre) => {
                  setSelectedFilterGenre(genre)
                  gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
                availableGenres={availableGenres}
                totalPlanningCount={displayedPlanningCount}
                totalRawPlanningCount={planningEntries.length}
              />
            )}
            <div ref={gridRef}>
              {similarTargetAnime && (
                <div
                  data-testid="similar-active-banner"
                  className={styles['dashboard__similar-banner']}
                  role="status"
                >
                  <div className={styles['dashboard__similar-banner-info']}>
                    <span className={styles['dashboard__similar-banner-icon']} aria-hidden="true">✨</span>
                    <span>
                      {t('recommendationGrid.similarBannerTitle')} <strong>{similarTargetAnime.title}</strong>
                      {Array.isArray(similarTargetAnime.genres) && similarTargetAnime.genres.length > 0 && (
                        <span className={styles['dashboard__similar-banner-genres']}>
                          {' '}({similarTargetAnime.genres.slice(0, 3).join(', ')})
                        </span>
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={styles['dashboard__similar-banner-clear']}
                    onClick={() => setSimilarTargetAnime(null)}
                    data-testid="clear-similar-btn"
                  >
                    ✕ {t('recommendationGrid.clearSimilar')}
                  </button>
                </div>
              )}
              {tasteProfile?.isLowConfidence && recommendations.length > 0 && (
                <div
                  data-testid="low-confidence-banner"
                  className={styles['dashboard__low-confidence-banner']}
                  role="status"
                >
                  <span className={styles['dashboard__low-confidence-icon']} aria-hidden="true">ℹ️</span>
                  <span>{t('labels.lowConfidenceBanner', 'Poucas notas: usando seu histórico de status. Avalie mais animes para recomendações mais precisas.')}</span>
                </div>
              )}
                            {didReorder && isDiversityEnabled && (
                              <div
                                data-testid="diversity-banner"
                                className={styles['dashboard__diversity-banner']}
                                role="status"
                              >
                                <span className={styles['dashboard__diversity-icon']} aria-hidden="true">🔀</span>
                                <span>{t('filter.diversityBanner')}</span>
                              </div>
                            )}
              <RecommendationGrid
                recommendations={effectiveRecommendations}
                isLoading={isGridLoading}
                isLoadingMore={isLoadingMore}
                totalCount={totalCount}
                sortBy={sortBy}
                isFiltered={isFiltered}
                isSimilarActive={Boolean(similarTargetAnime)}
                similarTargetAnime={similarTargetAnime}
                enableDiversity={isDiversityEnabled}
                                onDidReorder={setDidReorder}
                onCardClick={(anime, triggerRef) => {
                  if (searchQuery && searchQuery.trim().length >= 2) {
                    handleRecordSearch(searchQuery)
                  }
                  setSelectedTriggerRef(triggerRef || null)
                  setSelectedAnimeDetail(anime)
                }}
                onFilterSimilar={(anime) => {
                  setSimilarTargetAnime(anime)
                  gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
                provider={currentScopedProvider}
                titlePref={titlePref}
                subscriptions={subscriptions}
                viewMode={viewMode}
                feedMode={feedMode}
                onFeedModeChange={setFeedMode}
                headerActions={
                  <ResultsActions
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    onExportCSV={() => exportRecommendationsToCSV(effectiveRecommendations, t, t('dashboard.exportFilenamePrefix'))}
                  />
                }
              />
            </div>
          </>
        ) : activeTab === 'statistics' ? (
          <StatisticsPage
            entries={currentEntries}
            user={
              hasMultiAccounts && activeScope === 'ensemble'
                ? t('ensemble.tab_consolidated', 'Consolidado')
                : currentScopedUsername || username
            }
            onSelectGenre={setModalGenre}
            onOpenWrapped={() => setIsWrappedModalOpen(true)}
          />
        ) : (
          <SettingsPage
            username={username}
            provider={provider}
            titlePref={titlePref}
            onTitlePrefChange={onTitlePrefChange}
            onRefresh={handleRefresh}
            onRefreshProvider={handleRefreshProvider}
            onSwitchAccount={onSwitchAccount}
            hasMultiAccounts={hasMultiAccounts}
            isLoading={Boolean(isLoading || (hasMultiAccounts && isEnsembleLoading) || singleSyncingProviders.length > 0)}
            loadingProviders={effectiveLoadingProviders}
            onLogout={onLogout}
            onClearLocalData={onClearLocalData}
            subscriptions={subscriptions}
            onSubscriptionsChange={setSubscriptions}
            streamingBoost={streamingBoost}
            onStreamingBoostChange={setStreamingBoost}
            user={user}
            syncStatus={syncStatus}
            onOpenAuthModal={onOpenAuthModal}
            onSignOut={onSignOut}
            onDeleteAccount={onDeleteAccount}
            linkedUsernames={linkedUsernames}
            onLinkedUsernamesChange={onLinkedUsernamesChange}
            isDemoMode={isDemoMode}
            theme={theme}
            onThemeChange={onThemeChange}
          />
        )}
      </main>

      <InstitutionalFooter onOpenLegalModal={onOpenLegalModal} />

      {selectedAnimeDetail && (
        <AnimeDetailDrawer
          anime={selectedAnimeDetail}
          titlePref={titlePref}
          subscriptions={subscriptions}
          provider={currentScopedProvider}
          triggerRef={selectedTriggerRef}
          onFilterSimilar={(anime) => {
            setSimilarTargetAnime(anime)
            setSelectedAnimeDetail(null)
            setSelectedTriggerRef(null)
            gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}
          onClose={() => {
            setSelectedAnimeDetail(null)
            setSelectedTriggerRef(null)
          }}
        />
      )}

      <GenreRecommendationModal
        genre={modalGenre}
        planningEntries={planningEntries}
        tasteProfile={tasteProfile}
        provider={currentScopedProvider}
        titlePref={titlePref}
        onClose={() => setModalGenre(null)}
      />

      <WrappedModal
        isOpen={isWrappedModalOpen}
        onClose={() => setIsWrappedModalOpen(false)}
        username={
          hasMultiAccounts && activeScope === 'ensemble'
            ? t('ensemble.tab_consolidated', 'Consolidado')
            : currentScopedUsername || username
        }
        providerLabel={scopedProviderLabel}
        isEnsemble={Boolean(hasMultiAccounts && activeScope === 'ensemble')}
        activeProviders={activeProviderLabels}
        entries={currentEntries}
        tasteProfile={tasteProfile}
        recommendations={recommendations}
        titlePref={titlePref}
      />
    </div>
  )
}
