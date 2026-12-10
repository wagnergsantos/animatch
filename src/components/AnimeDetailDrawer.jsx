import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useModalFocusTrap } from '../hooks/useModalFocusTrap.js'
import { isSafeExternalUrl, filterRegionalStreamingLinks, normalizeServiceName } from '../logic/streaming.js'
import { translateGenre, sortGenresBySpecificity } from '../lib/genreTranslations.js'
import { sanitizeSynopsis } from '../lib/synopsisSanitizer.js'
import { useTranslatedSynopsis } from '../hooks/useTranslatedSynopsis.js'
import { DEFAULT_TASTE_WEIGHT, DEFAULT_COMMUNITY_WEIGHT, dedupeAnchorsByFranchise, filterRecommendationGenres } from '../logic/recommender.js'
import { STORAGE_KEYS } from '../lib/storageKeys.js'
import styles from './AnimeDetailDrawer.module.css'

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

export default function AnimeDetailDrawer({
  anime,
  titlePref = 'english',
  subscriptions: propSubscriptions = null,
  provider = 'anilist',
  onClose,
  triggerRef,
  onFilterSimilar = null,
}) {
  const { t, i18n } = useTranslation()
  const drawerRef = useRef(null)
  const [isSynopsisExpanded, setIsSynopsisExpanded] = useState(false)
  const [showAllStreams, setShowAllStreams] = useState(false)

  const subscriptions = propSubscriptions ?? (() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS))
        if (Array.isArray(saved)) return saved
      } catch {
        // ignore
      }
    }
    return []
  })()

  useModalFocusTrap(Boolean(anime), drawerRef, onClose, triggerRef)

  const currentLang = i18n.language || 'pt-BR'
  const {
    synopsis: activeSynopsis,
    source: synopsisSource,
    isEnglish: isEnglishSynopsis,
    hasTranslation,
    isTranslating,
    showOriginal,
    toggleShowOriginal,
  } = useTranslatedSynopsis(anime, currentLang)

  if (!anime) return null

  // Title resolution
  const rawTitleObj = anime?.titleObj || (typeof anime?.title === 'object' ? anime?.title : null) || anime?.media?.title || {}
  const englishTitle = rawTitleObj.english && typeof rawTitleObj.english === 'string' ? rawTitleObj.english : ''
  const romajiTitle = rawTitleObj.romaji && typeof rawTitleObj.romaji === 'string'
    ? rawTitleObj.romaji
    : (typeof anime?.title === 'string' ? anime.title : '')

  let mainTitle = ''
  let subTitle = ''

  if (titlePref === 'romaji') {
    mainTitle = romajiTitle || englishTitle || (typeof anime?.title === 'string' ? anime.title : '') || t('labels.untitled', 'Sem título')
    subTitle = englishTitle && englishTitle !== mainTitle ? englishTitle : ''
  } else {
    mainTitle = englishTitle || romajiTitle || (typeof anime?.title === 'string' ? anime.title : '') || t('labels.untitled', 'Sem título')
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

  // Scores & Tier calculations
  const rawMatch = typeof anime?.matchPct === 'number' && !isNaN(anime.matchPct)
    ? anime.matchPct
    : (typeof anime?.predictedScore === 'number' && !isNaN(anime.predictedScore)
        ? (anime.predictedScore <= 10 ? anime.predictedScore * 10 : anime.predictedScore)
        : null)

  const clampedMatchPct = rawMatch != null ? Math.max(0, Math.min(100, Math.round(rawMatch))) : null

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

  const communityScoreStr = effectiveCommunityScore != null ? effectiveCommunityScore.toFixed(1) : null

  // Weights calculation for Match breakdown
  const tasteWeight = typeof anime?.tasteWeight === 'number' && !isNaN(anime.tasteWeight) ? anime.tasteWeight : DEFAULT_TASTE_WEIGHT
  const communityWeight = typeof anime?.communityWeight === 'number' && !isNaN(anime.communityWeight) ? anime.communityWeight : DEFAULT_COMMUNITY_WEIGHT
  const tastePct = Math.round(tasteWeight * 100)
  const communityPct = Math.round(communityWeight * 100)

  // Providers & links
  const planningProviders = Array.isArray(anime?.planningProviders) ? anime.planningProviders : []
  const hasMultiProviders = planningProviders.length > 1

  const getProviderUrl = (providerKey) => {
    if (anime?.providerUrls && isSafeExternalUrl(anime.providerUrls[providerKey])) {
      return anime.providerUrls[providerKey]
    }
    if (anime?.provider === providerKey && isSafeExternalUrl(anime?.siteUrl)) {
      return anime.siteUrl
    }
    if (providerKey === 'anilist') {
      const id = (anime?.provider === 'anilist' ? anime?.id : null) || anime?.media?.id || anime?.id
      return id ? `https://anilist.co/anime/${id}` : (isSafeExternalUrl(anime?.siteUrl) ? anime.siteUrl : null)
    }
    if (providerKey === 'mal') {
      const malId = anime?.idMal || anime?.media?.idMal || (anime?.provider === 'mal' ? (anime?.id || anime?.media?.id) : null)
      return malId ? `https://myanimelist.net/anime/${malId}` : null
    }
    if (providerKey === 'kitsu') {
      const kitsuId = (anime?.provider === 'kitsu' ? (anime?.id || anime?.media?.id) : null) || anime?.kitsuId || anime?.media?.kitsuId
      return kitsuId ? `https://kitsu.io/anime/${kitsuId}` : null
    }
    return null
  }

  const activeProviderKey = anime?.provider || provider || 'anilist'
  const primaryProviderUrl = getProviderUrl(activeProviderKey) || getProviderUrl('anilist') || (isSafeExternalUrl(anime?.siteUrl) ? anime.siteUrl : null)
  const primaryProviderName = PROVIDER_FULL_LABELS[activeProviderKey] || t(`providers.${activeProviderKey}`, { defaultValue: activeProviderKey })

  // Meta pills
  const year = anime?.year ?? anime?.seasonYear ?? anime?.startDate?.year
  const statusMap = {
    FINISHED: t('status.FINISHED', 'Finalizado'),
    RELEASING: t('status.RELEASING', 'Em lançamento'),
    NOT_YET_RELEASED: t('status.NOT_YET_RELEASED', 'Não lançado'),
    CANCELLED: t('status.CANCELLED', 'Cancelado'),
    HIATUS: t('status.HIATUS', 'Hiato'),
  }
  const statusLabel = anime?.status ? (statusMap[anime.status] || anime.status) : null

  // Synopsis
  const fallbackSynopsis = sanitizeSynopsis(anime?.description || anime?.synopsis).text
  const cleanDescription = activeSynopsis || fallbackSynopsis || t('labels.noDescription', 'Sem descrição disponível.')

  const synopsisTitle = (() => {
    if (hasTranslation && !showOriginal) {
      return t('labels.synopsis', { defaultValue: 'Sinopse' })
    }
    if (isEnglishSynopsis && currentLang.startsWith('pt')) {
      return t('labels.synopsisEnglish', { defaultValue: 'Sinopse (em inglês)' })
    }
    return t('labels.synopsis', { defaultValue: 'Sinopse' })
  })()

  // 3 Explainability Bars
  // Bar 1: Gêneros
  const sortedGenres = sortGenresBySpecificity(filterRecommendationGenres(anime?.genres))
  const displayGenres = sortedGenres.slice(0, 3).map((g) => translateGenre(g, t))

  const genreAffinityScore = typeof anime?.baseTasteScore === 'number' && !isNaN(anime.baseTasteScore)
    ? Math.max(0, Math.min(100, Math.round(anime.baseTasteScore <= 10 ? anime.baseTasteScore * 10 : anime.baseTasteScore)))
    : (typeof anime?.genreAffinity === 'number' && !isNaN(anime.genreAffinity)
        ? Math.max(0, Math.min(100, Math.round(anime.genreAffinity)))
        : (clampedMatchPct != null ? clampedMatchPct : 75))

  // Âncoras associadas (deduplicadas por franquia para exibição limpa)
  const displayAnchors = dedupeAnchorsByFranchise(anime?.anchorAnimes)

  // Bar 2: Comunidade
  const commAffinityScore = effectiveCommunityScore != null
    ? Math.max(0, Math.min(100, Math.round(effectiveCommunityScore <= 10 ? effectiveCommunityScore * 10 : effectiveCommunityScore)))
    : (typeof anime?.communityAffinity === 'number' && !isNaN(anime.communityAffinity)
        ? Math.max(0, Math.min(100, Math.round(anime.communityAffinity)))
        : (clampedMatchPct != null ? clampedMatchPct : 75))

  // Streaming availability
  const region = currentLang.startsWith('pt') ? 'BR' : 'ALL'
  const rawLinks = anime?.streamingLinks ?? anime?.media?.streamingLinks ?? []
  const regionalLinks = filterRegionalStreamingLinks(rawLinks, region)
  const userSubSet = new Set(
    (Array.isArray(subscriptions) ? subscriptions : []).map((s) => normalizeServiceName(s).toLowerCase())
  )

  const streamingItems = []
  const seenSites = new Set()

  for (const link of regionalLinks) {
    if (link?.site && isSafeExternalUrl(link?.url) && !seenSites.has(link.site)) {
      seenSites.add(link.site)
      const normalized = normalizeServiceName(link.site)
      const isSubscribed = userSubSet.has(normalized.toLowerCase())
      streamingItems.push({
        site: link.site,
        url: link.url,
        isSubscribed,
      })
    }
  }

  // Support array of strings in anime.streaming
  if (Array.isArray(anime?.streaming)) {
    for (const siteName of anime.streaming) {
      if (typeof siteName === 'string' && !seenSites.has(siteName)) {
        seenSites.add(siteName)
        const normalized = normalizeServiceName(siteName)
        const isSubscribed = userSubSet.has(normalized.toLowerCase())
        streamingItems.push({
          site: siteName,
          url: null,
          isSubscribed,
        })
      }
    }
  }

  streamingItems.sort((a, b) => {
    if (a.isSubscribed && !b.isSubscribed) return -1
    if (!a.isSubscribed && b.isSubscribed) return 1
    return 0
  })

  return (
    <>
      <div
        className={styles['drawer-dim']}
        onClick={onClose}
        data-testid="anime-detail-drawer-overlay"
      />
      <div
        ref={drawerRef}
        className={styles['drawer-panel']}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        data-testid="anime-detail-drawer"
      >
        <div className={styles['drawer-body']}>
          <button
            className={styles['drawer-close']}
            onClick={onClose}
            aria-label={t('drawer.close', 'Fechar painel')}
            data-testid="drawer-close-btn"
          >
            ✕
          </button>

        <div className={styles['drawer-header']}>
          <h2 id="drawer-title" className={styles['drawer-title']}>{title}</h2>
          {subTitle && <div className={styles['drawer-subtitle']}>{subTitle}</div>}
          <div className={styles['drawer-meta']}>
            {year && <span>{year}</span>}
            {year && (anime?.episodes || statusLabel || anime?.format) && <span>·</span>}
            {anime?.episodes && (
              <span>
                {anime.episodes} {anime.episodes === 1 ? t('labels.ep', 'ep') : t('labels.eps', 'eps')}
              </span>
            )}
            {anime?.episodes && (statusLabel || anime?.format) && <span>·</span>}
            {statusLabel && <span>{statusLabel}</span>}
            {statusLabel && anime?.format && <span>·</span>}
            {anime?.format && <span>{anime.format}</span>}
          </div>
        </div>

        {/* Multi-presence badges */}
        {hasMultiProviders && (
          <div
            className={styles['drawer-presence']}
            data-testid="modal-provider-badges"
            title={t('ensemble.presence_badge_tooltip', {
              providers: planningProviders
                .map((p) => t(`providers.${p}`, { defaultValue: PROVIDER_FULL_LABELS[p] || p }))
                .join(', '),
              defaultValue: `Presente no seu Planning em: ${planningProviders.map((p) => PROVIDER_FULL_LABELS[p] || p).join(', ')}`,
            })}
          >
            <div className={styles['drawer-presence-pills']}>
              {planningProviders.map((p) => {
                const url = getProviderUrl(p)
                const pillClass = `${styles['provider-pill']} ${styles[`provider-pill--${p}`] || ''}`
                if (url) {
                  return (
                    <a
                      key={p}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${pillClass} ${styles['provider-pill--link']}`}
                      title={PROVIDER_FULL_LABELS[p] || p}
                    >
                      <span>{PROVIDER_SHORT_LABELS[p] || p}</span>
                      <span className={styles['provider-pill__icon']}> ↗</span>
                    </a>
                  )
                }
                return (
                  <span key={p} className={pillClass}>
                    {PROVIDER_SHORT_LABELS[p] || p}
                  </span>
                )
              })}
            </div>
          </div>
        )}

        {/* Match Hero Box com pesos dinâmicos */}
        {clampedMatchPct != null && (
          <div
            className={`${styles['drawer-match-box']} ${styles[`tier-${matchTier}`]}`}
            data-testid="drawer-match-score"
          >
            <div>
              <div className={styles['drawer-match-pct']}>
                {t('labels.match', 'Match')} {clampedMatchPct}%
              </div>
              <div
                className={styles['drawer-match-sub']}
                title={t('drawer.matchWeightsTooltip', 'O peso do seu perfil cresce conforme seu histórico amadurece (até 85%).')}
              >
                {t('drawer.matchWeightsSub', {
                  userWeight: tastePct,
                  commWeight: communityPct,
                  defaultValue: `${tastePct}% seu perfil · ${communityPct}% comunidade`,
                })}
              </div>
            </div>
            <span className={`${styles['drawer-tier-pill']} ${styles[`tier-${matchTier}`]}`}>
              {matchTier === 'top'
                ? t('drawer.matchTierTop', 'Afinidade máxima')
                : matchTier === 'high'
                ? t('drawer.matchTierHigh', 'Alta afinidade')
                : t('drawer.matchTierMid', 'Média afinidade')}
            </span>
          </div>
        )}

        {/* Gráfico Agrupado de Explicabilidade (Perfil vs Comunidade) */}
        <div className={styles['stat-breakdown-box']} data-testid="stat-breakdown-box">
          <div className={styles['stat-breakdown-title']}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
            <span>{t('drawer.whyMatched', 'Por que deu Match?')}</span>
          </div>

          {/* Grupo 1: Seu perfil */}
          <div className={styles['stat-group']}>
            <div className={styles['stat-group-header']}>
              <span className={styles['stat-group-title']}>
                {t('drawer.groupProfile', { weight: tastePct, defaultValue: `Seu perfil (${tastePct}%)` })}
              </span>
            </div>

            {/* Barra 1: Afinidade de Gêneros */}
            <div className={styles['bar-row']} data-testid="bar-row-genres">
              <div className={styles['bar-header']}>
                <span className={styles['bar-label']}>
                  {t('drawer.genreAffinity', 'Afinidade de Gêneros')}
                </span>
                <span className={styles['bar-val']}>{genreAffinityScore}%</span>
              </div>
              <div className={styles['bar-track']}>
                <div className={styles['bar-fill']} style={{ width: `${genreAffinityScore}%` }} />
              </div>
              {displayGenres.length > 0 && (
                <div className={styles['genre-chips']}>
                  {displayGenres.map((g) => (
                    <span key={g} className={styles['genre-chip']}>{g}</span>
                  ))}
                </div>
              )}
              <div className={styles['bar-note']}>
                {t('drawer.genreAffinityNote', 'Você costuma dar notas altas para estes gêneros no seu histórico.')}
              </div>
            </div>

            {/* Obras Associadas do Histórico (sem barra de percentual falso) */}
            {displayAnchors.length > 0 && (
              <div className={styles['anchor-list']} data-testid="anchor-animes-list">
                <span className={styles['anchor-list-label']}>
                  {t('drawer.relatedAnchors', 'Suas obras bem avaliadas com esses gêneros')}:
                </span>
                <div className={styles['anchor-chips']}>
                  {displayAnchors.map((item, idx) => {
                    const anchor = item.anime || item
                    const score = typeof item.maxScore === 'number' && item.maxScore > 0
                      ? item.maxScore.toFixed(1)
                      : (typeof anchor.score === 'number' && anchor.score > 0 ? anchor.score.toFixed(1) : null)
                    const countLabel = item.count > 1 ? ` (${t('drawer.anchorSeasonCount', { count: item.count, defaultValue: `${item.count} obras` })})` : ''
                    return (
                      <span key={anchor.id || idx} className={styles['anchor-chip']}>
                        {item.displayTitle || anchor.title} {score ? `★ ${score}` : ''}{countLabel}
                      </span>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Grupo 2: Comunidade */}
          <div className={styles['stat-group']}>
            <div className={styles['stat-group-header']}>
              <span className={styles['stat-group-title']}>
                {t('drawer.groupCommunity', { weight: communityPct, defaultValue: `Comunidade (${communityPct}%)` })}
              </span>
            </div>

            {/* Barra 2: Consenso da Comunidade */}
            <div className={styles['bar-row']} data-testid="bar-row-community">
              <div className={styles['bar-header']}>
                <span className={styles['bar-label']}>
                  {t('drawer.communityConsensusLabel', 'Consenso da Comunidade')}
                </span>
                <span className={styles['bar-val']}>{commAffinityScore}%</span>
              </div>
              <div className={styles['bar-track']}>
                <div className={styles['bar-fill']} style={{ width: `${commAffinityScore}%` }} />
              </div>
              <div className={styles['bar-note']}>
                {t('drawer.communityConsensusNote', {
                  score: communityScoreStr || (commAffinityScore / 10).toFixed(1),
                  provider: primaryProviderName,
                  defaultValue: `Nota média de ${communityScoreStr || (commAffinityScore / 10).toFixed(1)}/10 entre os usuários do ${primaryProviderName}.`,
                })}
              </div>
            </div>
          </div>

          {/* Drop Warning */}
          {anime?.dropWarning && (
            <div className={styles['drop-warning']}>
              ⚠ {t('drawer.dropWarning', {
                title: anime.dropWarning,
                defaultValue: `Atenção: Possui similaridades com ${anime.dropWarning}, que você largou.`,
              })}
            </div>
          )}
        </div>

        {/* Sinopse com IA Translation e Ler mais */}
        <div className={styles['synopsis-box']}>
          <div className={styles['synopsis-header']}>
            <h3 className={styles['synopsis-title']}>{synopsisTitle}</h3>
            <div className={styles['synopsis-actions']}>
              {isTranslating && (
                <span className={`${styles['ai-badge']} ${styles['ai-badge--loading']}`}>
                  {t('labels.synopsisTranslating', 'Traduzindo...')}
                </span>
              )}
              {hasTranslation && (
                <span className={styles['ai-badge']}>
                  ✦ {t('labels.synopsisTranslatedBadge', 'Traduzido por IA')}
                </span>
              )}
            </div>
          </div>
          <p
            className={`${styles['synopsis-text']} ${!isSynopsisExpanded && cleanDescription.length > 180 ? styles['synopsis-text--clamped'] : ''}`}
          >
            {cleanDescription}
          </p>
          <div className={styles['synopsis-actions-row']}>
            {cleanDescription.length > 180 && (
              <button
                type="button"
                className={styles['btn-read-more']}
                onClick={() => setIsSynopsisExpanded(!isSynopsisExpanded)}
                aria-expanded={isSynopsisExpanded}
              >
                {isSynopsisExpanded ? t('labels.readLess', 'Ler menos') : t('labels.readMore', 'Ler mais')}
              </button>
            )}
            {cleanDescription.length > 180 && hasTranslation && (
              <span className={styles['synopsis-action-sep']} aria-hidden="true">·</span>
            )}
            {hasTranslation && (
              <button
                type="button"
                onClick={toggleShowOriginal}
                className={styles['btn-synopsis-toggle']}
                aria-label={showOriginal ? t('labels.viewTranslated') : t('labels.viewOriginal')}
                data-testid="synopsis-toggle-btn"
              >
                {showOriginal
                  ? t('labels.viewTranslated', 'Ver tradução')
                  : t('labels.viewOriginal', 'Ver original')}
              </button>
            )}
          </div>

          {synopsisSource && (
            <span className={styles['synopsis-source']}>
              {t('labels.source', 'Fonte')}: {synopsisSource}
            </span>
          )}
        </div>

        {/* Onde Assistir / Streaming */}
        {streamingItems.length > 0 && (
          <div className={styles['streaming-section']} data-testid="streaming-section">
            <div className={styles['streaming-title']}>
              <span aria-hidden="true">▶</span> {t('drawer.whereToWatchTitle', 'Onde assistir (Possível disponibilidade)')}
            </div>
            <div className={styles['streaming-pills']}>
              {(showAllStreams ? streamingItems : streamingItems.slice(0, 4)).map((item) => {
                const isSub = item.isSubscribed
                const className = `${styles['stream-tag']} ${isSub ? styles['stream-tag--subscribed'] : ''} ${item.url ? styles['stream-tag--link'] : ''}`

                if (item.url && isSafeExternalUrl(item.url)) {
                  return (
                    <a
                      key={item.site}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={className}
                    >
                      <span>{item.site}</span>
                      <span className={styles['stream-tag__icon']}> ↗</span>
                      {isSub && <span>✓ {t('labels.inYourSubscription', 'Na sua assinatura')}</span>}
                    </a>
                  )
                }

                return (
                  <span key={item.site} className={className}>
                    <span>{item.site}</span>
                    {isSub && <span>✓ {t('labels.inYourSubscription', 'Na sua assinatura')}</span>}
                  </span>
                )
              })}

              {streamingItems.length > 4 && (
                <button
                  type="button"
                  className={styles['stream-toggle-btn']}
                  onClick={() => setShowAllStreams(!showAllStreams)}
                  aria-expanded={showAllStreams}
                  data-testid="toggle-more-streams-btn"
                >
                  {showAllStreams
                    ? t('drawer.showLessStreams', 'Mostrar menos')
                    : t('drawer.showMoreStreams', {
                        count: streamingItems.length - 4,
                        defaultValue: `+${streamingItems.length - 4} outros`,
                      })}
                </button>
              )}
            </div>
            <div className={styles['stream-disclaimer']}>
              {t('drawer.streamDisclaimer', 'Indicação de disponibilidade regional. O AniMatch lê sua lista planejada e não altera o provedor externo.')}
            </div>
          </div>
        )}
        </div>

        {/* Ações Finais no Rodapé Fixo */}
        <div className={styles['drawer-actions']}>
          {primaryProviderUrl && (
            <a
              className={styles['btn-primary-action']}
              href={primaryProviderUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="drawer-provider-link"
            >
              {t('labels.openProvider', {
                provider: primaryProviderName,
                defaultValue: `Abrir no ${primaryProviderName}`,
              })} ↗
            </a>
          )}
          {onFilterSimilar && (
            <button
              type="button"
              className={styles['btn-secondary-action']}
              onClick={() => {
                onFilterSimilar(anime)
                onClose?.()
              }}
              data-testid="drawer-filter-similar-btn"
            >
              <span>✨ {t('drawer.similar', 'Similares')}</span>
            </button>
          )}
        </div>
      </div>
    </>
  )
}
