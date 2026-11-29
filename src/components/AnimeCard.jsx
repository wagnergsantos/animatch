import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import AnimeDetailDrawer from './AnimeDetailDrawer.jsx'
import BadgeIcon from './BadgeIcon.jsx'
import { translateGenre, sortGenresBySpecificity } from '../lib/genreTranslations.js'
import { sanitizeSynopsis } from '../lib/synopsisSanitizer.js'
import { isSafeExternalUrl, matchesUserSubscriptions } from '../logic/streaming.js'
import { dedupeAnchorsByFranchise, extractBaseFranchiseTitle } from '../logic/recommender.js'
import { useImageFallback } from '../hooks/useImageFallback.js'
import styles from './AnimeCard.module.css'

const PROVIDER_SHORT_LABELS = {
  mal: 'MAL',
  kitsu: 'Kitsu',
  anilist: 'AniList',
}

const PROVIDER_FULL_LABELS = {
  mal: 'MyAnimeList',
  kitsu: 'Kitsu',
  anilist: 'AniList',
}

export default function AnimeCard({
  anime,
  titlePref = 'english',
  variant = 'portrait',
  priority = false,
  subscriptions = [],
  onCardClick,
  isFranchiseExpanded = false,
  onToggleFranchise,
  onFilterSimilar = null,
  similarTargetTitle = '',
}) {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [expandedBadge, setExpandedBadge] = useState(null)
  const cardRef = useRef(null)
  const { t } = useTranslation()

  const sortedGenres = sortGenresBySpecificity(anime?.genres)
  const planningProviders = Array.isArray(anime?.planningProviders) ? anime.planningProviders : []
  const sourceProviders = Array.isArray(anime?.sourceProviders) ? anime.sourceProviders : []
  const hasMultiProviders = planningProviders.length > 1

  const toggleBadge = (badgeKey) => {
    setExpandedBadge((prev) => (prev === badgeKey ? null : badgeKey))
  }

  // Determina provedores a exibir no card
  const activeProviders = planningProviders.length > 0
    ? planningProviders
    : (sourceProviders.length > 0 ? sourceProviders : (anime?.provider ? [anime.provider] : ['anilist']))

  const getProviderUrl = (providerKey) => {
    const safeSiteUrl = isSafeExternalUrl(anime?.siteUrl) ? anime.siteUrl : '#'
    if (anime?.providerUrls && isSafeExternalUrl(anime.providerUrls[providerKey])) {
      return anime.providerUrls[providerKey]
    }
    if (anime?.provider === providerKey && isSafeExternalUrl(anime?.siteUrl)) {
      return anime.siteUrl
    }
    if (providerKey === 'anilist') {
      const id = (anime?.provider === 'anilist' ? anime?.id : null) || anime?.media?.id || anime?.id
      return id ? `https://anilist.co/anime/${id}` : safeSiteUrl
    }
    if (providerKey === 'mal') {
      const malId = anime?.idMal || anime?.media?.idMal || (anime?.provider === 'mal' ? (anime?.id || anime?.media?.id) : null)
      return malId ? `https://myanimelist.net/anime/${malId}` : safeSiteUrl
    }
    if (providerKey === 'kitsu') {
      const kitsuId = (anime?.provider === 'kitsu' ? (anime?.id || anime?.media?.id) : null)
      return kitsuId ? `https://kitsu.io/anime/${kitsuId}` : safeSiteUrl
    }
    return safeSiteUrl
  }

  // Extrai titulo principal e secundario
  const rawTitleObj = anime?.titleObj || (typeof anime?.title === 'object' ? anime?.title : null) || anime?.media?.title || {}
  const englishTitle = rawTitleObj.english && typeof rawTitleObj.english === 'string' ? rawTitleObj.english : ''
  const romajiTitle = rawTitleObj.romaji && typeof rawTitleObj.romaji === 'string' ? rawTitleObj.romaji : (typeof anime?.title === 'string' ? anime.title : '')

  let mainTitle = ''
  let subTitle = ''

  if (titlePref === 'romaji') {
    mainTitle = romajiTitle || englishTitle || (typeof anime?.title === 'string' ? anime.title : '') || t('labels.untitled')
    subTitle = englishTitle && englishTitle !== mainTitle ? englishTitle : ''
  } else {
    // default: english
    mainTitle = englishTitle || romajiTitle || (typeof anime?.title === 'string' ? anime.title : '') || t('labels.untitled')
    subTitle = romajiTitle && romajiTitle !== mainTitle ? romajiTitle : ''
  }

  // Omitir subtítulo quando for variação trivial ou prefixo do título principal
  if (subTitle) {
    const norm = (s) => (typeof s === 'string' ? s.toLowerCase().replace(/[^a-z0-9]/g, '') : '')
    const nMain = norm(mainTitle)
    const nSub = norm(subTitle)
    if (nSub && (nMain === nSub || nSub.startsWith(nMain) || nMain.startsWith(nSub))) {
      subTitle = ''
    }
  }

  const title = mainTitle

  const {
    currentSrc,
    isLoading: isImgLoading,
    isError: isImgError,
    handleImageLoad,
    handleImageError,
  } = useImageFallback(anime, { title })

  // Check subscription match
  const isInSubscription = matchesUserSubscriptions(anime, subscriptions)

  // Scores calculation & tier classification
  const rawMatch = typeof anime?.matchPct === 'number' && !isNaN(anime.matchPct)
    ? anime.matchPct
    : (typeof anime?.predictedScore === 'number' && !isNaN(anime.predictedScore)
        ? (anime.predictedScore <= 10 ? anime.predictedScore * 10 : anime.predictedScore)
        : null)
  const hasMatchScore = rawMatch !== null
  const clampedMatchPct = hasMatchScore ? Math.max(0, Math.min(100, Math.round(rawMatch))) : null

  let matchTier = 'mid'
  if (clampedMatchPct !== null) {
    if (clampedMatchPct >= 90) {
      matchTier = 'top'
    } else if (clampedMatchPct >= 80) {
      matchTier = 'high'
    } else {
      matchTier = 'mid'
    }
  }

  const effectiveCommunityScore = typeof anime?.communityScore === 'number' && anime.communityScore != null && !isNaN(anime.communityScore)
    ? anime.communityScore
    : (typeof anime?.averageScore === 'number' && !isNaN(anime.averageScore)
        ? (anime.averageScore > 10 ? anime.averageScore / 10 : anime.averageScore)
        : null)
  const hasCommunityScore = typeof effectiveCommunityScore === 'number' && !isNaN(effectiveCommunityScore)
  const hasSimilarityScore = typeof anime?.similarityScore === 'number' && !isNaN(anime.similarityScore)

  const handleCardClick = (_e) => {
    // If selecting text, don't open modal
    const selection = window.getSelection()
    if (selection && selection.toString().length > 0) return

    cardRef.current?.focus()
    if (onCardClick) {
      onCardClick(anime, cardRef)
    } else {
      setIsModalOpen(true)
    }
  }

  const handleKeyDown = (e) => {
    if (e.target !== e.currentTarget) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleCardClick(e)
    }
  }

  const handleProviderLinkClick = (e, providerKey) => {
    e.stopPropagation()
    const url = getProviderUrl(providerKey)
    if (isSafeExternalUrl(url)) {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  }

  const isLandscape = variant === 'landscape'
  const cardClasses = [
    styles['anime-card'],
    isLandscape ? styles['anime-card--landscape'] : '',
    anime?._isFranchiseChild ? styles['anime-card--franchise-child'] : '',
    anime?._isFranchiseChild ? 'franchise-child' : '',
  ].filter(Boolean).join(' ')

  const imageWrapperClasses = [
    styles['anime-card__image-wrapper'],
    isLandscape ? styles['anime-card__image-wrapper--landscape'] : styles['anime-card__image-wrapper--portrait'],
  ].filter(Boolean).join(' ')

  const hasQuickActions = Boolean(onFilterSimilar || (Array.isArray(anime?.franchiseChildren) && anime.franchiseChildren.length > 0))

  return (
    <>
      <article
        ref={cardRef}
        className={cardClasses}
        onClick={handleCardClick}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="link"
        style={{ cursor: 'pointer' }}
      >
        <div className={imageWrapperClasses}>
          {isImgError || !currentSrc ? (
            <div className={styles['anime-card__image-fallback']} data-testid="cover-fallback">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
                <line x1="7" y1="2" x2="7" y2="22" />
                <line x1="17" y1="2" x2="17" y2="22" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <line x1="2" y1="7" x2="7" y2="7" />
                <line x1="2" y1="17" x2="7" y2="17" />
                <line x1="17" y1="17" x2="22" y2="17" />
                <line x1="17" y1="7" x2="22" y2="7" />
              </svg>
              <span className={styles['anime-card__image-fallback-title']} aria-hidden="true">{mainTitle}</span>
            </div>
          ) : (
            <>
              {isImgLoading && <div className={styles['anime-card__image-skeleton']} aria-hidden="true" />}
              <img
                className={`${styles['anime-card__image']} ${!isImgLoading ? styles['anime-card__image--loaded'] : styles['anime-card__image--loading']}`}
                src={currentSrc}
                alt={t('labels.coverAlt', { title })}
                width={isLandscape ? 320 : 230}
                height={isLandscape ? 200 : 325}
                decoding="async"
                loading={priority ? 'eager' : 'lazy'}
                fetchPriority={priority ? 'high' : 'auto'}
                onLoad={handleImageLoad}
                onError={handleImageError}
              />
            </>
          )}

          <div className={styles['anime-card__badges-overlay']}>
            {(() => {
              const badgesToRender = []
              if (isInSubscription) {
                badgesToRender.push(
                  <span
                    key="sub"
                    className={`${styles['anime-card__badge-floating']} ${styles['anime-card__badge-floating--subscription']}`}
                    title={t('labels.inYourSubscription', 'Na sua assinatura')}
                    tabIndex={0}
                    role="status"
                    aria-label={t('labels.inYourSubscription', 'Na sua assinatura')}
                    data-expanded={expandedBadge === 'subscription'}
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleBadge('subscription')
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        e.stopPropagation()
                        toggleBadge('subscription')
                      }
                    }}
                  >
                    <BadgeIcon type="subscription" className={styles['anime-card__badge-icon']} size={12} />
                    <span className={styles['anime-card__badge-label']}>{t('labels.inYourSubscription', 'Na sua assinatura')}</span>
                  </span>
                )
              }

              if (anime?.predictionSource === 'community' && badgesToRender.length < 2) {
                badgesToRender.push(
                  <span
                    key="comm"
                    className={`${styles['anime-card__badge-floating']} ${styles['anime-card__badge-floating--community']}`}
                    title={t('labels.fallbackTooltip')}
                    tabIndex={0}
                    role="status"
                    aria-label={t('labels.fallbackBadge')}
                    data-expanded={expandedBadge === 'community'}
                    onClick={(e) => {
                      e.stopPropagation()
                      toggleBadge('community')
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        e.stopPropagation()
                        toggleBadge('community')
                      }
                    }}
                  >
                    <span className={styles['anime-card__badge-icon']}>
                      <BadgeIcon type="COMMUNITY" size={13} />
                    </span>
                    <span className={styles['anime-card__badge-label']}>{t('labels.fallbackBadge')}</span>
                  </span>
                )
              }

              if (Array.isArray(anime?.badges)) {
                for (const badgeKey of anime.badges) {
                  if (badgesToRender.length >= 2) break
                  const labelText = t(`labels.badge_${badgeKey}`).replace(/^[^\w\s\u00C0-\u00FF]+/u, '').trim()
                  const modifierClass = styles[`anime-card__badge-floating--${badgeKey.toLowerCase()}`] || ''
                  badgesToRender.push(
                    <span
                      key={badgeKey}
                      className={`${styles['anime-card__badge-floating']} ${modifierClass}`}
                      title={t(`labels.badge_${badgeKey}`)}
                      tabIndex={0}
                      role="status"
                      aria-label={labelText}
                      data-expanded={expandedBadge === badgeKey}
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleBadge(badgeKey)
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          e.stopPropagation()
                          toggleBadge(badgeKey)
                        }
                      }}
                    >
                      <span className={styles['anime-card__badge-icon']}>
                        <BadgeIcon type={badgeKey} size={13} />
                      </span>
                      <span className={styles['anime-card__badge-label']}>{labelText}</span>
                    </span>
                  )
                }
              }

              return badgesToRender
            })()}
          </div>

          <div
            className={styles['card-provider-actions']}
            {...(hasMultiProviders ? { 'data-testid': 'card-provider-badges' } : {})}
            title={hasMultiProviders ? t('ensemble.presence_badge_tooltip', {
              providers: planningProviders
                .map((p) => t(`providers.${p}`, { defaultValue: PROVIDER_FULL_LABELS[p] || p }))
                .join(', '),
              defaultValue: `Presente no seu Planning em: ${planningProviders.map((p) => PROVIDER_FULL_LABELS[p] || p).join(', ')}`,
            }) : undefined}
          >
            {activeProviders.map((p) => {
              const fullLabel = t(`providers.${p}`, { defaultValue: PROVIDER_FULL_LABELS[p] || p })
              const shortLabel = PROVIDER_SHORT_LABELS[p] || p
              return (
                <button
                  key={p}
                  type="button"
                  className={`${styles['provider-pill-btn']} ${styles[`provider-pill-btn--${p}`] || ''}`}
                  onClick={(e) => handleProviderLinkClick(e, p)}
                  title={t('labels.openProvider', { provider: fullLabel })}
                  aria-label={t('labels.openProvider', { provider: fullLabel })}
                  data-testid="anime-card-quick-link"
                >
                  <span className={styles['provider-pill-btn__label']}>{shortLabel}</span>
                  <span className={styles['provider-pill-btn__icon']}>↗</span>
                </button>
              )
            })}
          </div>

          {hasQuickActions && (
            <div className={styles['anime-card__quick-actions']}>
              {onFilterSimilar && (
                <button
                  type="button"
                  className={styles['anime-card__quick-action-btn']}
                  onClick={(e) => {
                    e.stopPropagation()
                    onFilterSimilar(anime)
                  }}
                  title={t('recommendationGrid.viewSimilar', 'Ver animes similares no planejamento')}
                  aria-label={t('recommendationGrid.viewSimilar', 'Ver animes similares no planejamento')}
                  data-testid="anime-card-similar-btn"
                >
                  <span aria-hidden="true">✨</span>
                  <span>{t('recommendationGrid.similarBtn', 'Similares')}</span>
                </button>
              )}

              {Array.isArray(anime?.franchiseChildren) && anime.franchiseChildren.length > 0 && (
                <button
                  type="button"
                  className={`${styles['anime-card__quick-action-btn']} ${styles['anime-card__quick-action-btn--franchise']}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    onToggleFranchise?.(e)
                  }}
                  data-testid="franchise-toggle-btn"
                  aria-expanded={isFranchiseExpanded}
                  aria-controls={`franchise-children-${anime.id}`}
                  title={
                    isFranchiseExpanded
                      ? t('labels.franchiseCollapse', { count: anime.franchiseChildren.length, defaultValue: `Ocultar ${anime.franchiseChildren.length} da franquia` })
                      : t('labels.franchiseCount', { count: anime.franchiseChildren.length, defaultValue: `+${anime.franchiseChildren.length} na franquia` })
                  }
                >
                  <span aria-hidden="true">{isFranchiseExpanded ? '▲' : '▼'}</span>
                  <span>
                    {isFranchiseExpanded
                      ? t('labels.franchiseCollapse', { count: anime.franchiseChildren.length, defaultValue: `Ocultar ${anime.franchiseChildren.length} da franquia` })
                      : t('labels.franchiseCount', { count: anime.franchiseChildren.length, defaultValue: `+${anime.franchiseChildren.length} na franquia` })}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className={styles['anime-card__body']}>
          {anime?._isFranchiseChild && (
            <div
              className={styles['franchise-child-badge']}
              title={
                anime._isAlternativeAdaptation
                  ? (anime._childYear
                      ? t('recommendationGrid.alternativeAdaptation', { year: anime._childYear })
                      : t('recommendationGrid.alternativeAdaptationNoYear', 'Adaptação alternativa'))
                  : t('labels.franchiseBadge', 'Franquia')
              }
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                style={{ display: 'inline-block', verticalAlign: '-1px', marginRight: '4px' }}
              >
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
              {anime._isAlternativeAdaptation
                ? (anime._childYear
                    ? t('recommendationGrid.alternativeAdaptation', { year: anime._childYear })
                    : t('recommendationGrid.alternativeAdaptationNoYear', 'Adaptação alternativa'))
                : t('labels.franchiseBadge', 'Franquia')}
            </div>
          )}

          {(hasMatchScore || hasCommunityScore || hasSimilarityScore) && (
            <div className={styles['anime-card__score-row']}>
              {hasMatchScore && clampedMatchPct !== null && (
                <span
                  className={`${styles['match-badge']} ${styles[`tier-${matchTier}`] || ''} tier-${matchTier}`}
                  data-tier={matchTier}
                  data-testid="match-badge"
                >
                  {t('labels.match')} {clampedMatchPct}%
                </span>
              )}
              {hasSimilarityScore && (
                <span className={styles['anime-card__similarity-badge']} data-testid="similarity-badge">
                  ✨ {similarTargetTitle
                    ? t('recommendationGrid.percentSimilarTo', {
                        percent: Math.round(anime.similarityScore * 100),
                        title: similarTargetTitle,
                        defaultValue: `Similar a ${similarTargetTitle}: ${Math.round(anime.similarityScore * 100)}%`,
                      })
                    : t('recommendationGrid.percentSimilar', {
                        percent: Math.round(anime.similarityScore * 100),
                        defaultValue: `${Math.round(anime.similarityScore * 100)}% similar`,
                      })}
                </span>
              )}
              {hasCommunityScore && (
                <span className={styles['anime-card__community-score']} data-testid="community-score">
                  {t('labels.communityGeneral', {
                    score: effectiveCommunityScore.toFixed(1),
                    defaultValue: `★ ${effectiveCommunityScore.toFixed(1)} geral`,
                  })}
                </span>
              )}
            </div>
          )}

          {(() => {
            let reasonText = null
            if (anime?.predictionSource === 'community') {
              reasonText = t('labels.cardReasonFallback')
            } else if (anime?.anchorAnimes && anime.anchorAnimes.length > 0) {
              const dedupedAnchors = dedupeAnchorsByFranchise(anime.anchorAnimes)
              const primaryItem = dedupedAnchors[0]
              const primaryAnchor = primaryItem?.anime || anime.anchorAnimes[0]
              const rawAnchorTitle = typeof primaryAnchor?.title === 'object'
                ? (primaryAnchor.title.english || primaryAnchor.title.romaji || primaryAnchor.title.userPreferred)
                : (primaryAnchor?.title || primaryAnchor?.name)
              if (rawAnchorTitle || primaryItem?.displayTitle) {
                const anchorTitle = primaryItem?.displayTitle || extractBaseFranchiseTitle(rawAnchorTitle) || rawAnchorTitle
                const scoreVal = primaryItem?.maxScore ?? primaryAnchor?.score
                const anchorScore = typeof scoreVal === 'number' && scoreVal > 0
                  ? `\u00A0(★\u00A0${(scoreVal <= 10 ? scoreVal : scoreVal / 10).toFixed(1)})`
                  : ''
                const countBadge = primaryItem?.count > 1
                  ? `\u00A0·\u00A0${t('drawer.anchorSeasonCount', { count: primaryItem.count, defaultValue: `${primaryItem.count} obras` })}`
                  : ''
                reasonText = `${t('labels.cardReasonAnchor', { title: anchorTitle })}${anchorScore}${countBadge}`
              }
            } else if (anime?.topContributingGenres && anime.topContributingGenres.length > 0) {
              const gList = anime.topContributingGenres.slice(0, 2).map((g) => translateGenre(g.genre, t)).join(', ')
              reasonText = t('labels.cardReasonTaste', { genres: gList })
            }
            if (!reasonText) return null

            return (
              <div className={styles['anime-card__reason']} title={reasonText}>
                <svg
                  className={styles['anime-card__reason-icon']}
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-1 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
                  <path d="M9 18h6" />
                  <path d="M10 22h4" />
                </svg>
                <span className={styles['anime-card__reason-text']}>{reasonText}</span>
              </div>
            )
          })()}

          <h3 className={styles['anime-card__title']} title={mainTitle}>{mainTitle}</h3>
          {subTitle && <div className={styles['anime-card__subtitle']}>{subTitle}</div>}
          {(() => {
            const parts = []
            const year = anime?.year ?? anime?.seasonYear ?? anime?.startDate?.year
            if (year) parts.push(year)

            if (anime?.episodes) {
              parts.push(`${anime.episodes} ${anime.episodes === 1 ? t('labels.ep') : t('labels.eps')}`)
            }

            if (anime?.status) {
              const statusMap = {
                FINISHED: t('status.FINISHED'),
                RELEASING: t('status.RELEASING'),
                NOT_YET_RELEASED: t('status.NOT_YET_RELEASED'),
                CANCELLED: t('status.CANCELLED'),
                HIATUS: t('status.HIATUS'),
              }
              parts.push(statusMap[anime.status] || anime.status)
            }

            if (parts.length === 0) return null
            return <div className={styles['anime-card__meta']}>{parts.join(' • ')}</div>
          })()}



          {sortedGenres.length > 0 && (
            <div className={styles['anime-card__genres']}>
              {sortedGenres.slice(0, 2).map((genre) => (
                <span
                  key={genre}
                  className={styles['anime-card__genre-pill']}
                >
                  {translateGenre(genre, t)}
                </span>
              ))}
            </div>
          )}

          {isLandscape && (() => {
            const cleanSynopsis = sanitizeSynopsis(anime?.synopsis || anime?.description).text
            if (!cleanSynopsis) return null
            return (
              <p className={styles['anime-card__synopsis']}>
                {cleanSynopsis}
              </p>
            )
          })()}
        </div>
      </article>

      {isModalOpen && (
        <AnimeDetailDrawer
          anime={anime}
          titlePref={titlePref}
          subscriptions={subscriptions}
          provider={anime?.provider || 'anilist'}
          onFilterSimilar={onFilterSimilar}
          onClose={() => {
            setIsModalOpen(false)
            cardRef.current?.focus()
          }}
          triggerRef={cardRef}
        />
      )}
    </>
  )
}
