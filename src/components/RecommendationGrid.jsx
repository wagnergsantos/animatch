import { Fragment, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import AnimeCard from './AnimeCard.jsx'
import AnimeRow from './AnimeRow.jsx'
import RowCarousel from './RowCarousel.jsx'
import { resolveYear, groupRecommendationsByFranchise } from '../logic/recommender.js'
import { applyMMRDiversity } from '../logic/diversity.js'
import styles from './RecommendationGrid.module.css'
import cardStyles from './AnimeCard.module.css'

export const INITIAL_BATCH_SIZE = 24
const BATCH_STEP = 24

function SkeletonCard({ variant = 'portrait' }) {
  const isLandscape = variant === 'landscape'
  const cardClasses = `${cardStyles['anime-card']} ${isLandscape ? cardStyles['anime-card--landscape'] : ''} anime-card--skeleton`
  const imageWrapperClasses = `${cardStyles['anime-card__image-wrapper']} ${isLandscape ? cardStyles['anime-card__image-wrapper--landscape'] : cardStyles['anime-card__image-wrapper--portrait']} skeleton`

  return (
    <div className={cardClasses} data-testid="skeleton" data-variant={variant}>
      <div className={imageWrapperClasses} />
      <div className={cardStyles['anime-card__body']}>
        <div className="skeleton" style={{ height: '1.2rem', width: '80%', marginBottom: 'var(--space-2)' }} />
        <div className="skeleton" style={{ height: '1rem', width: '50%', marginBottom: 'var(--space-1)' }} />
        <div className="skeleton" style={{ height: '0.8rem', width: '40%' }} />
      </div>
    </div>
  )
}

export default function RecommendationGrid({ 
  recommendations = [], 
  isLoading = false, 
  sortBy = 'predicted', 
  provider = 'anilist', 
  titlePref = 'english', 
  subscriptions = [],
  viewMode = 'grid', 
  feedMode = null,
  onFeedModeChange = null,
  headerActions = null, 
  isLoadingMore = false,
  totalCount = 0,
  initialBatchSize = INITIAL_BATCH_SIZE,
  isFiltered = false,
  isGroupFranchisesEnabled = true,
  onFilterSimilar = null,
  onCardClick = null,
  isSimilarActive = false,
  similarTargetAnime = null,
  enableDiversity = false,
  onDidReorder = null
}) {
  const { t } = useTranslation()

  const similarTargetTitle = useMemo(() => {
    if (!similarTargetAnime) return ''
    const raw = similarTargetAnime?.title
    if (typeof raw === 'object' && raw !== null) {
      return raw.english || raw.romaji || raw.userPreferred || ''
    }
    return String(raw || similarTargetAnime?.name || '')
  }, [similarTargetAnime])

  // Estado para franquias expandidas inline
  const [expandedFranchises, setExpandedFranchises] = useState(() => new Set())

  const toggleFranchise = (id, e) => {
    if (e && typeof e.stopPropagation === 'function') {
      e.stopPropagation()
    }
    setExpandedFranchises((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // Garantir que sempre temos um array
  const safeRecommendations = useMemo(
    () => (Array.isArray(recommendations) ? recommendations : []),
    [recommendations]
  )

  // Lote visível controlado por botão ou observador opcional
  const [visibleCount, setVisibleCount] = useState(initialBatchSize)

  const listKey = `${provider}|${viewMode}|${feedMode}|${sortBy}|${safeRecommendations.length}:${safeRecommendations[0]?.id ?? ''}`

  useEffect(() => {
    setVisibleCount(initialBatchSize)
  }, [listKey, initialBatchSize])

  const handleLoadMore = () => {
    setVisibleCount((prev) => (Number.isFinite(prev) ? prev + BATCH_STEP : prev))
  }

  const shouldGroupFranchises = isGroupFranchisesEnabled && sortBy === 'predicted' && !isFiltered && !isSimilarActive

  // Pre-diversity sorted/grouped list (for didReorder comparison)
  const preDiversityRecommendations = useMemo(() => {
    if (!safeRecommendations || safeRecommendations.length === 0) return []

    if (isSimilarActive) {
      return safeRecommendations
    }

    const sorted = [...safeRecommendations].sort((a, b) => {
      if (sortBy === 'year_desc') {
        const yA = resolveYear(a)
        const yB = resolveYear(b)
        if (yA != null && yB != null) {
          if (yA !== yB) return yB - yA
          return (b.predictedScore || 0) - (a.predictedScore || 0)
        }
        if (yA != null) return -1
        if (yB != null) return 1
        return (b.predictedScore || 0) - (a.predictedScore || 0)
      }
      if (sortBy === 'year_asc') {
        const yA = resolveYear(a)
        const yB = resolveYear(b)
        if (yA != null && yB != null) {
          if (yA !== yB) return yA - yB
          return (b.predictedScore || 0) - (a.predictedScore || 0)
        }
        if (yA != null) return -1
        if (yB != null) return 1
        return (b.predictedScore || 0) - (a.predictedScore || 0)
      }
      if (sortBy === 'community') {
        if (b.communityScore !== a.communityScore) {
          return (b.communityScore || 0) - (a.communityScore || 0)
        }
        return (b.predictedScore || 0) - (a.predictedScore || 0)
      }
      if (sortBy === 'title') {
        return (a.title || '').localeCompare(b.title || '')
      }
      // default: predicted score
      if (b.predictedScore !== a.predictedScore) {
        return (b.predictedScore || 0) - (a.predictedScore || 0)
      }
      return (b.communityScore || 0) - (a.communityScore || 0)
    })

    return shouldGroupFranchises ? groupRecommendationsByFranchise(sorted, true) : sorted
  }, [safeRecommendations, sortBy, shouldGroupFranchises, isSimilarActive])

  const { items: baseRecommendations, didReorder: computedDidReorder } = useMemo(() => {
    if (!preDiversityRecommendations || preDiversityRecommendations.length === 0) {
      return { items: [], didReorder: false }
    }

    if (!enableDiversity || sortBy !== 'predicted' || isFiltered) {
      return { items: preDiversityRecommendations, didReorder: false }
    }

    const diversified = applyMMRDiversity(preDiversityRecommendations, { lambda: 0.85, windowSize: 3 })

    // Compare order by ID to detect reordering
    const preIds = preDiversityRecommendations.map((r) => r.id)
    const postIds = diversified.map((r) => r.id)
    const reordered = preIds.length === postIds.length && preIds.some((id, i) => id !== postIds[i])

    return { items: diversified, didReorder: reordered }
  }, [preDiversityRecommendations, enableDiversity, sortBy, isFiltered])

  // Notify parent when reorder state changes
  useEffect(() => {
    if (onDidReorder) {
      onDidReorder(computedDidReorder)
    }
  }, [computedDidReorder, onDidReorder])

  const isForYouCurated = feedMode === 'foryou' && sortBy === 'predicted' && viewMode === 'grid' && !isFiltered && !isSimilarActive

  const topPicks = useMemo(() => {
    if (!isForYouCurated) return []
    return baseRecommendations.slice(0, 3)
  }, [isForYouCurated, baseRecommendations])

  const remainingRecommendations = useMemo(() => {
    if (!isForYouCurated) return []
    return baseRecommendations.slice(3)
  }, [isForYouCurated, baseRecommendations])

  const visibleRemaining = useMemo(() => {
    return remainingRecommendations.slice(0, visibleCount)
  }, [remainingRecommendations, visibleCount])

  const hasMoreRemaining = remainingRecommendations.length > visibleCount

  const anchorShelves = useMemo(() => {
    if (!isForYouCurated) return []

    const anchorMap = new Map()
    const pool = remainingRecommendations.length > 0 ? remainingRecommendations : []

    pool.forEach((rec) => {
      const primary = rec.anchorAnimes?.[0]
      if (!primary) return
      const title = typeof primary.title === 'object'
        ? (primary.title.english || primary.title.romaji || primary.title.userPreferred)
        : (primary.title || primary.name)
      if (!title) return
      const key = primary.id || title
      if (!anchorMap.has(key)) {
        anchorMap.set(key, {
          id: key,
          title,
          score: typeof primary.score === 'number' && primary.score > 0 ? primary.score : null,
          items: [],
        })
      }
      anchorMap.get(key).items.push(rec)
    })

    return Array.from(anchorMap.values())
      .filter((group) => group.items.length >= 2)
      .sort((a, b) => b.items.length - a.items.length)
      .slice(0, 4)
  }, [isForYouCurated, remainingRecommendations])

  const visibleRoots = useMemo(
    () => baseRecommendations.slice(0, visibleCount),
    [baseRecommendations, visibleCount]
  )
  const hasMore = baseRecommendations.length > visibleCount
  const deferredCount = useDeferredValue(baseRecommendations.length)

  const renderSegmentedControl = () => (
    <div className={styles['views-bar']} data-testid="feed-views-bar">
      <div className={styles['seg']} role="tablist" aria-label={t('dashboard.viewModes', 'Modos de visualização')}>
        <button
          type="button"
          role="tab"
          aria-selected={feedMode === 'foryou'}
          className={`${styles['seg-btn']} ${feedMode === 'foryou' ? styles.active : ''}`}
          onClick={() => onFeedModeChange?.('foryou')}
          title={t('dashboard.views.foryouTitle', 'Feed curado estilo streaming com Destaques e Carrosséis')}
          data-testid="feed-mode-foryou"
        >
          <span>{t('dashboard.views.foryou', 'Destaques')}</span>
          <small>{t('dashboard.views.foryouSub', 'Carrosséis')}</small>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={feedMode === 'pure'}
          className={`${styles['seg-btn']} ${feedMode === 'pure' ? styles.active : ''}`}
          onClick={() => onFeedModeChange?.('pure')}
          title={t('dashboard.views.pureTitle', 'Ordenação direta e estrita por afinidade (ranking)')}
          data-testid="feed-mode-pure"
        >
          <span>{t('dashboard.views.pure', 'Mais afins')}</span>
          <small>{t('dashboard.views.pureSub', 'Ranking')}</small>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={feedMode === 'season'}
          className={`${styles['seg-btn']} ${feedMode === 'season' ? styles.active : ''}`}
          onClick={() => onFeedModeChange?.('season')}
          title={t('dashboard.views.seasonTitle', 'Títulos da sua lista em exibição na temporada atual')}
          data-testid="feed-mode-season"
        >
          <span>{t('dashboard.views.season', 'Da temporada')}</span>
        </button>
      </div>
    </div>
  )

  if (isLoading) {
    return (
      <section className="recommendation-grid" data-testid="recommendation-grid">
        {renderSegmentedControl()}
        <h2 className={styles['recommendation-grid__title']}>{t('recommendationGrid.calculating')}</h2>
        {feedMode === 'foryou' ? (
          <>
            <div className={styles['recommendation-grid__grid-top']} data-testid="skeleton-top-picks">
              {[1, 2, 3].map((i) => (
                <SkeletonCard key={`top-skel-${i}`} variant="landscape" />
              ))}
            </div>
            <div className={styles['recommendation-grid__grid']} data-testid="skeleton-grid">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <SkeletonCard key={`skel-${i}`} variant="portrait" />
              ))}
            </div>
          </>
        ) : (
          <div className={styles['recommendation-grid__grid']} data-testid="skeleton-grid">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <SkeletonCard key={i} variant="portrait" />
            ))}
          </div>
        )}
      </section>
    )
  }

  const providerLabel = t(`providers.${provider}`, provider === 'mal' ? 'MyAnimeList' : provider === 'kitsu' ? 'Kitsu' : 'AniList')

  if (!recommendations || recommendations.length === 0) {
    return (
      <section className="recommendation-grid" data-testid="recommendation-grid">
        {renderSegmentedControl()}
        <h2 className={styles['recommendation-grid__title']}>
          {feedMode === 'season'
            ? t('recommendationGrid.noneSeason', 'Nenhum anime da sua lista de interesse está em exibição nesta temporada.')
            : t('recommendationGrid.none')}
        </h2>
        <p>
          {feedMode === 'season'
            ? t('recommendationGrid.seasonNotice', 'Títulos da sua lista de interesse (PTW) em exibição na temporada atual.')
            : t('recommendationGrid.planToWatchPrompt', { provider: providerLabel })}
        </p>
      </section>
    )
  }

  const getHeaderTitle = () => {
    if (feedMode === 'pure') {
      return `${t('recommendationGrid.pureTitle', 'Todos os títulos por afinidade prevista')} (${baseRecommendations.length})`
    }
    if (feedMode === 'season') {
      return `${t('recommendationGrid.seasonTitle', 'Da sua lista em exibição na temporada')} (${baseRecommendations.length})`
    }
    if (shouldGroupFranchises && baseRecommendations.length < safeRecommendations.length) {
      return t('recommendationGrid.headerWithGroups', {
        groupsCount: baseRecommendations.length,
        totalCount: safeRecommendations.length,
        defaultValue: `Recomendações — O Que Assistir Agora (${baseRecommendations.length} recomendações, ${safeRecommendations.length} animes no total)`,
      })
    }
    return t('recommendationGrid.header', { count: baseRecommendations.length })
  }

  return (
    <section className="recommendation-grid" data-testid="recommendation-grid">
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {isLoadingMore
          ? t('recommendationGrid.srLoading')
          : t('recommendationGrid.srCount', { count: deferredCount })}
      </p>

      {renderSegmentedControl()}

      {isForYouCurated ? (
        <>
          {/* Header com ações de visualização/exportação */}
          <div className={styles['recommendation-grid__header']}>
            <div className={styles['section-header-group']}>
              <h2 className={styles['section-title']} style={{ margin: 0 }}>
                {t('recommendationGrid.forYouTopTitle', 'Recomendações em Destaque')}
                <small>{t('recommendationGrid.forYouTopSubtitle', 'principais apostas para o seu perfil')}</small>
              </h2>
            </div>
            {headerActions}
          </div>

          {/* Top Picks 16:10 landscape */}
          <div className={styles['recommendation-grid__grid-top']} data-testid="top-picks-grid">
            {topPicks.map((rec, index) => {
              const isExpanded = expandedFranchises.has(rec.id)
              const hasChildren = shouldGroupFranchises && Array.isArray(rec.franchiseChildren) && rec.franchiseChildren.length > 0
              return (
                <Fragment key={`top-${rec.id}`}>
                  <AnimeCard
                    anime={rec}
                    variant="landscape"
                    titlePref={titlePref}
                    subscriptions={subscriptions}
                    priority={index < 3}
                    isFranchiseExpanded={isExpanded}
                    onToggleFranchise={(e) => toggleFranchise(rec.id, e)}
                    onFilterSimilar={onFilterSimilar}
                    onCardClick={onCardClick}
                    similarTargetTitle={similarTargetTitle}
                  />
                  {isExpanded && hasChildren && (
                    <div id={`franchise-children-${rec.id}`} style={{ display: 'contents' }}>
                      {rec.franchiseChildren.map((child) => (
                        <AnimeCard
                          key={`${child.id}-franchise-child`}
                          anime={{
                            ...child,
                            _isFranchiseChild: true,
                            _parentFranchiseTitle: rec.title,
                          }}
                          variant="landscape"
                          titlePref={titlePref}
                          subscriptions={subscriptions}
                          priority={false}
                          isFranchiseExpanded={false}
                          onFilterSimilar={onFilterSimilar}
                          onCardClick={onCardClick}
                          similarTargetTitle={similarTargetTitle}
                        />
                      ))}
                    </div>
                  )}
                </Fragment>
              )
            })}
          </div>

          {/* Prateleiras horizontais por anime âncora */}
          {anchorShelves.map((shelf) => {
            const formattedScore = shelf.score != null
              ? (shelf.score <= 10 ? shelf.score.toFixed(1) : (shelf.score / 10).toFixed(1))
              : null
            const subtitle = formattedScore != null
              ? t('recommendationGrid.anchorRatingSubtitle', {
                  score: formattedScore,
                  defaultValue: `★ ${formattedScore} no seu histórico`,
                })
              : t('recommendationGrid.anchorHistorySubtitle', 'no seu histórico')

            return (
              <RowCarousel
                key={`shelf-${shelf.id}`}
                title={t('recommendationGrid.anchorShelfTitle', {
                  anchor: shelf.title,
                  defaultValue: `Porque você amou ${shelf.title}`,
                })}
                subtitle={subtitle}
                ariaLabel={`Porque você amou ${shelf.title}`}
              >
                {shelf.items.map((rec) => {
                  const isExpanded = expandedFranchises.has(rec.id)
                  const hasChildren = shouldGroupFranchises && Array.isArray(rec.franchiseChildren) && rec.franchiseChildren.length > 0
                  return (
                    <Fragment key={`shelf-${shelf.id}-${rec.id}`}>
                      <AnimeCard
                        anime={rec}
                        variant="portrait"
                        titlePref={titlePref}
                        subscriptions={subscriptions}
                        priority={false}
                        isFranchiseExpanded={isExpanded}
                        onToggleFranchise={(e) => toggleFranchise(rec.id, e)}
                        onFilterSimilar={onFilterSimilar}
                        onCardClick={onCardClick}
                        similarTargetTitle={similarTargetTitle}
                      />
                      {isExpanded && hasChildren && (
                        <div id={`franchise-children-${rec.id}`} style={{ display: 'contents' }}>
                          {rec.franchiseChildren.map((child) => (
                            <AnimeCard
                              key={`${child.id}-franchise-child`}
                              anime={{
                                ...child,
                                _isFranchiseChild: true,
                                _parentFranchiseTitle: rec.title,
                              }}
                              variant="portrait"
                              titlePref={titlePref}
                              subscriptions={subscriptions}
                              priority={false}
                              isFranchiseExpanded={false}
                              onFilterSimilar={onFilterSimilar}
                              onCardClick={onCardClick}
                              similarTargetTitle={similarTargetTitle}
                            />
                          ))}
                        </div>
                      )}
                    </Fragment>
                  )
                })}
              </RowCarousel>
            )
          })}

          {/* Explorar todos os títulos da lista planejada */}
          {remainingRecommendations.length > 0 && (
            <>
              <h2 className={styles['section-title']}>
                {t('recommendationGrid.exploreAllTitle', 'Explorar todos da lista planejada')}
                <small>
                  {t('recommendationGrid.titlesCount', {
                    count: remainingRecommendations.length,
                    defaultValue: `${remainingRecommendations.length} títulos`,
                  })}
                </small>
              </h2>
              <div className={styles['recommendation-grid__grid']}>
                {visibleRemaining.map((rec, index) => {
                  const isExpanded = expandedFranchises.has(rec.id)
                  const hasChildren = shouldGroupFranchises && Array.isArray(rec.franchiseChildren) && rec.franchiseChildren.length > 0
                  return (
                    <Fragment key={rec.id}>
                      <AnimeCard
                        anime={rec}
                        variant="portrait"
                        titlePref={titlePref}
                        subscriptions={subscriptions}
                        priority={index < 4}
                        isFranchiseExpanded={isExpanded}
                        onToggleFranchise={(e) => toggleFranchise(rec.id, e)}
                        onFilterSimilar={onFilterSimilar}
                        onCardClick={onCardClick}
                        similarTargetTitle={similarTargetTitle}
                      />
                      {isExpanded && hasChildren && (
                        <div id={`franchise-children-${rec.id}`} style={{ display: 'contents' }}>
                          {rec.franchiseChildren.map((child) => (
                            <AnimeCard
                              key={`${child.id}-franchise-child`}
                              anime={{
                                ...child,
                                _isFranchiseChild: true,
                                _parentFranchiseTitle: rec.title,
                              }}
                              variant="portrait"
                              titlePref={titlePref}
                              subscriptions={subscriptions}
                              priority={false}
                              isFranchiseExpanded={false}
                              onFilterSimilar={onFilterSimilar}
                              onCardClick={onCardClick}
                              similarTargetTitle={similarTargetTitle}
                            />
                          ))}
                        </div>
                      )}
                    </Fragment>
                  )
                })}
              </div>
              {hasMoreRemaining && (
                <div className={styles['load-more-container']}>
                  <button
                    type="button"
                    className={styles['load-more-btn']}
                    onClick={handleLoadMore}
                    data-testid="load-more-btn"
                  >
                    {t('recommendationGrid.loadMoreBatch', {
                      count: Math.min(BATCH_STEP, remainingRecommendations.length - visibleCount),
                      defaultValue: `Mostrar mais ${Math.min(BATCH_STEP, remainingRecommendations.length - visibleCount)}`,
                    })}
                  </button>
                </div>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <div className={styles['recommendation-grid__header']}>
            <div>
              <h2 className={styles['recommendation-grid__title']} style={{ marginBottom: 0 }}>
                {getHeaderTitle()}
              </h2>
              {feedMode === 'season' && (
                <p className={styles['season-notice']}>
                  {t('recommendationGrid.seasonNotice', 'Títulos da sua lista de interesse (PTW) em exibição na temporada atual.')}
                </p>
              )}
            </div>
            {headerActions}
          </div>

          {viewMode === 'list' ? (
            <div className={styles['recommendation-grid__list']}>
              {visibleRoots.map((rec, index) => {
                const isExpanded = expandedFranchises.has(rec.id)
                const hasChildren = shouldGroupFranchises && Array.isArray(rec.franchiseChildren) && rec.franchiseChildren.length > 0
                return (
                  <Fragment key={rec.id}>
                    <AnimeRow
                      anime={rec}
                      titlePref={titlePref}
                      subscriptions={subscriptions}
                      priority={index < 8}
                      isFranchiseExpanded={isExpanded}
                      onToggleFranchise={(e) => toggleFranchise(rec.id, e)}
                      onFilterSimilar={onFilterSimilar}
                    />
                    {isExpanded && hasChildren && (
                      <div id={`franchise-children-${rec.id}`} style={{ display: 'contents' }}>
                        {rec.franchiseChildren.map((child) => (
                          <AnimeRow
                            key={`${child.id}-franchise-child`}
                            anime={{
                              ...child,
                              _isFranchiseChild: true,
                              _parentFranchiseTitle: rec.title,
                            }}
                            titlePref={titlePref}
                            subscriptions={subscriptions}
                            priority={false}
                            isFranchiseExpanded={false}
                            onFilterSimilar={onFilterSimilar}
                          />
                        ))}
                      </div>
                    )}
                  </Fragment>
                )
              })}
            </div>
          ) : (
            <div className={styles['recommendation-grid__grid']}>
              {visibleRoots.map((rec, index) => {
                const isExpanded = expandedFranchises.has(rec.id)
                const hasChildren = shouldGroupFranchises && Array.isArray(rec.franchiseChildren) && rec.franchiseChildren.length > 0
                return (
                  <Fragment key={rec.id}>
                    <AnimeCard
                      anime={rec}
                      variant="portrait"
                      titlePref={titlePref}
                      subscriptions={subscriptions}
                      priority={index < 8}
                      isFranchiseExpanded={isExpanded}
                      onToggleFranchise={(e) => toggleFranchise(rec.id, e)}
                      onFilterSimilar={onFilterSimilar}
                      onCardClick={onCardClick}
                      similarTargetTitle={similarTargetTitle}
                    />
                    {isExpanded && hasChildren && (
                      <div id={`franchise-children-${rec.id}`} style={{ display: 'contents' }}>
                        {rec.franchiseChildren.map((child) => (
                          <AnimeCard
                            key={`${child.id}-franchise-child`}
                            anime={{
                              ...child,
                              _isFranchiseChild: true,
                              _parentFranchiseTitle: rec.title,
                            }}
                            variant="portrait"
                            titlePref={titlePref}
                            subscriptions={subscriptions}
                            priority={false}
                            isFranchiseExpanded={false}
                            onFilterSimilar={onFilterSimilar}
                            onCardClick={onCardClick}
                            similarTargetTitle={similarTargetTitle}
                          />
                        ))}
                      </div>
                    )}
                  </Fragment>
                )
              })}
            </div>
          )}

          {hasMore && (
            <div className={styles['load-more-container']}>
              <button
                type="button"
                className={styles['load-more-btn']}
                onClick={handleLoadMore}
                data-testid="load-more-btn"
              >
                {t('recommendationGrid.loadMoreBatch', {
                  count: Math.min(BATCH_STEP, baseRecommendations.length - visibleCount),
                  defaultValue: `Mostrar mais ${Math.min(BATCH_STEP, baseRecommendations.length - visibleCount)}`,
                })}
              </button>
            </div>
          )}
        </>
      )}

      {isLoadingMore && (
        <div className={styles['loading-footer']}>
          <div className="skeleton" style={{ height: '1.5rem', width: '60%', margin: 'var(--space-4) auto' }} />
          <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>
            {t('recommendationGrid.loadingMore', {
              count: Math.max(0, (totalCount > 0 ? totalCount : baseRecommendations.length) - visibleRoots.length),
            })}
          </p>
        </div>
      )}
    </section>
  )
}
