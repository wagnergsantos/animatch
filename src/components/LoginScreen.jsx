import { useState, useEffect, useRef } from 'react'
import ThemePicker from './ThemePicker.jsx'
import { useTranslation } from 'react-i18next'
import useLocalStorage from '../hooks/useLocalStorage.js'
import { STORAGE_KEYS } from '../lib/storageKeys.js'
import InstitutionalFooter from './InstitutionalFooter.jsx'
import BadgeIcon from './BadgeIcon.jsx'
import styles from './LoginScreen.module.css'

function formatReasonText(text) {
  if (!text) return ''
  return text.replace(/\s*\((★)\s*([\d.]+)\)/g, '\u00A0($1\u00A0$2)')
}

export default function LoginScreen({
  onSubmit,
  isLoading,
  error,
  recentUsers = [],
  onClearRecentUsers,
  initialUsername = '',
  user = null,
  syncStatus = 'idle',
  onOpenAuthModal,
  onOpenLegalModal,
  onSignOut,
  linkedUsernames = null,
  onLanguageChange,
  theme,
  onThemeChange,
  onStartDemo,
}) {
  const { t, i18n } = useTranslation()
  const [provider, setProvider] = useLocalStorage(STORAGE_KEYS.PROVIDER, 'anilist')
  const [username, setUsername] = useState(() => initialUsername || (linkedUsernames && linkedUsernames[provider]) || '')
  const inputRef = useRef(null)
  const experimentRef = useRef(null)

  const scrollToExperiment = () => {
    if (experimentRef.current) {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      experimentRef.current.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'center',
      })
    }
    if (inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 300)
    }
  }

  const handleProviderChange = (newProvider) => {
    setProvider(newProvider)
    if (linkedUsernames && linkedUsernames[newProvider] && (!username || username === linkedUsernames[provider])) {
      setUsername(linkedUsernames[newProvider])
    }
    if (inputRef.current) {
      inputRef.current.focus()
    }
  }

  useEffect(() => {
    if (initialUsername) {
      setUsername(initialUsername)
    } else if (linkedUsernames && linkedUsernames[provider]) {
      setUsername((prev) => (prev ? prev : linkedUsernames[provider]))
    }
  }, [initialUsername, linkedUsernames, provider])

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = username.trim()
    if (trimmed) {
      onSubmit(trimmed, provider)
    }
  }

  const providerNames = { anilist: 'AniList', kitsu: 'Kitsu', mal: 'MyAnimeList' }
  const providerLabel = t(`providers.${provider}`) || providerNames[provider] || provider

  const currentLang = i18n.language || 'pt-BR'
  const handleLanguageChange = (lng) => {
    i18n.changeLanguage(lng)
    try {
      localStorage.setItem(STORAGE_KEYS.LANG, lng)
    } catch {
      // ignore
    }
    onLanguageChange?.(lng)
  }

  return (
    <div className={styles['login-screen']}>
      {/* 1. Barra de Navegação Superior */}
      <header className={styles['top-nav']}>
        <a href="/" className={styles['brand-logo']}>
          <img src="/favicon.svg" alt="AniMatch Logo" className={styles['brand-icon']} />
          <span className={styles['brand-text']}>AniMatch</span>
        </a>

        <div className={styles['top-nav-actions']}>
          {!user ? (
            <button
              type="button"
              className={styles['cloud-auth-btn']}
              onClick={() => onOpenAuthModal?.()}
              aria-label={t('auth.login_save_accounts', 'Entrar para salvar contas')}
              title="Opcional: entre para salvar e sincronizar suas contas entre dispositivos"
            >
              <span aria-hidden="true">☁️</span> {t('auth.login_save_accounts', 'Entrar para salvar contas')}
            </button>
          ) : (
            <div className={styles['cloud-user-badge']}>
              <span className={styles['cloud-user-email']}><span aria-hidden="true">👤</span> {user.email}</span>
              <span
                className={`${styles['cloud-sync-status']} ${styles[`cloud-sync-status--${syncStatus}`]}`}
                title={
                  syncStatus === 'syncing'
                    ? t('auth.sync_status_syncing', 'Sincronizando...')
                    : syncStatus === 'error'
                    ? t('auth.sync_status_error', 'Erro ao sincronizar')
                    : syncStatus === 'offline'
                    ? t('auth.sync_status_offline', 'Modo Offline (LocalStorage)')
                    : t('auth.sync_status_synced', 'Sincronizado na nuvem')
                }
              >
                <span aria-hidden="true">
                  {syncStatus === 'syncing' ? '⏳' : syncStatus === 'error' ? '⚠️' : syncStatus === 'offline' ? '📴' : '☁️'}
                </span>
              </span>
              {Boolean(username?.trim()) && (
                <button
                  type="button"
                  data-testid="login-nav-cards-btn"
                  className={styles['cloud-cards-nav-btn']}
                  onClick={() => onSubmit(username.trim(), provider)}
                  title={t('login.goToDashboard', 'Ver cards de recomendação')}
                >
                  {t('login.goToDashboard', 'Ver cards →')}
                </button>
              )}
              {onSignOut && (
                <button
                  type="button"
                  data-testid="login-signout-btn"
                  className={styles['cloud-signout-btn']}
                  onClick={() => onSignOut()}
                  title={t('auth.logout', 'Sair da conta')}
                >
                  {t('auth.logout', 'Sair')}
                </button>
              )}
            </div>
          )}
          <select
            data-testid="landing-language-select"
            value={currentLang.startsWith('pt') ? 'pt-BR' : currentLang.startsWith('ja') ? 'ja' : 'en'}
            onChange={(e) => handleLanguageChange(e.target.value)}
            className={styles['lang-select']}
            aria-label={t('landing.language', 'Idioma')}
          >
            <option value="pt-BR">Português</option>
            <option value="en">English</option>
            <option value="ja">日本語</option>
          </select>
          <ThemePicker value={theme} onChange={onThemeChange} variant="compact" />
        </div>
      </header>

      {/* 2. Hero: Chamada Expressiva + Slogan + Botão Experimentar */}
      <section className={styles['hero-section']}>
        <h1 className={styles['hero-headline']}>
          {t('landing.hero_title')}<br />
          <span className={styles['hero-headline-accent']}>{t('landing.hero_title_accent')}</span>
        </h1>
        <div className={styles['hero-cta-wrapper']}>
          {user && username?.trim() ? (
            <button
              type="button"
              className={styles['hero-cta-btn']}
              onClick={() => onSubmit(username.trim(), provider)}
            >
              {t('landing.hero_cta_dashboard')}
            </button>
          ) : (
            <>
              <button
                type="button"
                className={styles['hero-cta-btn']}
                onClick={scrollToExperiment}
              >
                {t('landing.hero_cta_try')}
              </button>
              {onStartDemo && (
                <button
                  type="button"
                  data-testid="hero-demo-btn"
                  className={styles['hero-demo-btn']}
                  onClick={onStartDemo}
                  disabled={isLoading}
                >
                  {t('demo.tryButton', 'Veja como funciona')}
                </button>
              )}
            </>
          )}
        </div>
        <div className={styles['hero-divider']} aria-hidden="true" />
      </section>

      {/* Conteúdo Principal */}
      <main className={styles['content-wrapper']}>
        {/* 3. Como o AniMatch funciona & Os três cards */}
        <section aria-labelledby="how-it-works-title">
          <div className={styles['section-header']}>
            <h2 id="how-it-works-title" className={styles['section-title']}>{t('landing.how_title')}</h2>
            <p className={styles['section-subtitle']}>
              {t('landing.how_subtitle')}
            </p>
          </div>
          <div className={styles['feature-grid']}>
            <div className={styles['feature-card']}>
              <div className={`${styles['feature-icon-wrapper']} ${styles['feature-icon-wrapper--muted']}`} aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.2929 5.7071C16.4743 3.88849 13.5257 3.88849 11.7071 5.7071L10.7071 6.7071C10.3166 7.09763 9.68341 7.09763 9.29289 6.7071C8.90236 6.31658 8.90236 5.68341 9.29289 5.29289L10.2929 4.29289C12.8926 1.69322 17.1074 1.69322 19.7071 4.29289C22.3068 6.89255 22.3068 11.1074 19.7071 13.7071L18.7071 14.7071C18.3166 15.0976 17.6834 15.0976 17.2929 14.7071C16.9024 14.3166 16.9024 13.6834 17.2929 13.2929L18.2929 12.2929C20.1115 10.4743 20.1115 7.52572 18.2929 5.7071ZM15.7071 8.29289C16.0976 8.68341 16.0976 9.31658 15.7071 9.7071L9.7071 15.7071C9.31658 16.0976 8.68341 16.0976 8.29289 15.7071C7.90236 15.3166 7.90236 14.6834 8.29289 14.2929L14.2929 8.29289C14.6834 7.90236 15.3166 7.90236 15.7071 8.29289ZM6.7071 9.29289C7.09763 9.68341 7.09763 10.3166 6.7071 10.7071L5.7071 11.7071C3.88849 13.5257 3.88849 16.4743 5.7071 18.2929C7.52572 20.1115 10.4743 20.1115 12.2929 18.2929L13.2929 17.2929C13.6834 16.9024 14.3166 16.9024 14.7071 17.2929C15.0976 17.6834 15.0976 18.3166 14.7071 18.7071L13.7071 19.7071C11.1074 22.3068 6.89255 22.3068 4.29289 19.7071C1.69322 17.1074 1.69322 12.8926 4.29289 10.2929L5.29289 9.29289C5.68341 8.90236 6.31658 8.90236 6.7071 9.29289Z" />
                </svg>
              </div>
              <h3 className={`${styles['feature-title']} ${styles['feature-title--muted']}`}>{t('landing.step1_title')}</h3>
              <p className={styles['feature-desc']}>
                {t('landing.step1_desc')}
              </p>
            </div>
            <div className={styles['feature-card']}>
              <div className={`${styles['feature-icon-wrapper']} ${styles['feature-icon-wrapper--muted']}`} aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M11.33 5H12.66C13.2123 5 13.66 5.44771 13.66 6V19H10.33V6C10.33 5.44772 10.7777 5 11.33 5ZM15.66 19V9H18C18.5523 9 19 9.44772 19 10V18C19 18.5523 18.5523 19 18 19H15.66ZM15.66 7V6C15.66 4.34315 14.3169 3 12.66 3H11.33C9.67315 3 8.33 4.34315 8.33 6V11H6C4.34314 11 3 12.3431 3 14V18C3 19.6569 4.34315 21 6 21H18C19.6569 21 21 19.6569 21 18V10C21 8.34315 19.6569 7 18 7H15.66ZM8.33 13V19H6C5.44772 19 5 18.5523 5 18V14C5 13.4477 5.44771 13 6 13H8.33Z" />
                </svg>
              </div>
              <h3 className={`${styles['feature-title']} ${styles['feature-title--muted']}`}>{t('landing.step2_title')}</h3>
              <p className={styles['feature-desc']}>
                {t('landing.step2_desc')}
              </p>
            </div>
            <div className={styles['feature-card']}>
              <div className={`${styles['feature-icon-wrapper']} ${styles['feature-icon-wrapper--accent']}`} aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <circle cx="12" cy="12" r="6" />
                  <circle cx="12" cy="12" r="2" />
                </svg>
              </div>
              <h3 className={`${styles['feature-title']} ${styles['feature-title--accent']}`}>{t('landing.step3_title')}</h3>
              <p className={styles['feature-desc']}>
                {t('landing.step3_desc')}
              </p>
            </div>
          </div>
        </section>

        {/* 4. Exemplo real de recomendação (Trio de cards verticais com persona simulada) */}
        <section className={styles['example-section']} aria-label={t('landing.example_tag')}>
          <div className={styles['example-header-row']}>
            <span className={styles['example-tag']}>{t('landing.example_tag')}</span>
            <div className={styles['example-line']} aria-hidden="true"></div>
          </div>
          
          <div className={styles['example-persona-context']}>
            <p className={styles['example-intro']}>
              {t('landing.example_intro')} <strong>{t('landing.example_genres_context')}</strong>:
            </p>
          </div>

          <div className={styles['example-cards-grid']}>
            {/* Card 1: Odd Taxi (Aclamado pela crítica) */}
            <article className={styles['example-vertical-card']}>
              <div className={styles['example-card-img-wrapper']}>
                <img
                  src="/oddtaxi-sample.jpg"
                  alt="ODDTAXI"
                  className={styles['example-card-img']}
                  loading="lazy"
                />
                <span className={`${styles['example-badge']} ${styles['example-badge--gem']}`} title={t('labels.badge_ACCLAIMED')}>
                  <BadgeIcon type="ACCLAIMED" size={14} className={styles['example-badge-icon']} />
                </span>
                <a
                  href="https://anilist.co/anime/128547"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles['example-quick-link']}
                  title="Abrir no AniList"
                >
                  AniList ↗
                </a>
              </div>

              <div className={styles['example-card-body']}>
                <div className={styles['example-card-scores']}>
                  <span className={`${styles['example-match-badge']} ${styles['example-match-badge--top']}`}>
                    {t('labels.match', 'Match')} 93%
                  </span>
                  <span className={styles['example-score-general']} title={t('landing.card_community_info_title', 'Média de notas registrada pelos usuários no provedor de origem (AniList)')}>
                    {t('labels.communityGeneral', { score: '8.7', defaultValue: '★ 8.7 geral' })}
                  </span>
                </div>

                <div className={styles['example-card-reason']}>
                  <svg
                    className={styles['example-reason-icon']}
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
                  <p className={styles['example-reason-text']}>
                    {formatReasonText(t('landing.card1_reason'))}
                  </p>
                </div>

                <div className={styles['example-card-header']}>
                  <h3 className={styles['example-card-title']} title="ODDTAXI">ODDTAXI</h3>
                  <p className={styles['example-card-subtitle']}>Odd Taxi</p>
                </div>
                <div className={styles['example-card-meta']}>2021 • 13 {t('landing.meta_eps', 'eps')} • {t('landing.meta_finished', 'Finalizado')}</div>

                <div className={styles['example-card-genres']}>
                  {(Array.isArray(t('landing.card1_genres', { returnObjects: true })) ? t('landing.card1_genres', { returnObjects: true }) : ['Mistério', 'Drama']).slice(0, 2).map((genre) => (
                    <span key={genre} className={styles['example-genre-pill']}>{genre}</span>
                  ))}
                </div>
              </div>
            </article>

            {/* Card 2: Vivy: Fluorite Eye's Song (Recomendação Forte) */}
            <article className={styles['example-vertical-card']}>
              <div className={styles['example-card-img-wrapper']}>
                <img
                  src="/vivy-sample.jpg"
                  alt="Vivy: Fluorite Eye's Song"
                  className={styles['example-card-img']}
                  loading="lazy"
                />
                <span className={`${styles['example-badge']} ${styles['example-badge--consensus']}`} title={t('labels.badge_STRONG_CONSENSUS')}>
                  <BadgeIcon type="STRONG_CONSENSUS" size={14} className={styles['example-badge-icon']} />
                </span>
                <a
                  href="https://anilist.co/anime/128546"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles['example-quick-link']}
                  title="Abrir no AniList"
                >
                  AniList ↗
                </a>
              </div>

              <div className={styles['example-card-body']}>
                <div className={styles['example-card-scores']}>
                  <span className={`${styles['example-match-badge']} ${styles['example-match-badge--high']}`}>
                    {t('labels.match', 'Match')} 89%
                  </span>
                  <span className={styles['example-score-general']} title={t('landing.card_community_info_title', 'Média de notas registrada pelos usuários no provedor de origem (AniList)')}>
                    {t('labels.communityGeneral', { score: '8.4', defaultValue: '★ 8.4 geral' })}
                  </span>
                </div>

                <div className={styles['example-card-reason']}>
                  <svg
                    className={styles['example-reason-icon']}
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
                  <p className={styles['example-reason-text']}>
                    {formatReasonText(t('landing.card2_reason'))}
                  </p>
                </div>

                <div className={styles['example-card-header']}>
                  <h3 className={styles['example-card-title']} title="Vivy: Fluorite Eye's Song">Vivy: Fluorite Eye's Song</h3>
                  <p className={styles['example-card-subtitle']}>Vivy -Fluorite Eye's Song-</p>
                </div>
                <div className={styles['example-card-meta']}>2021 • 13 {t('landing.meta_eps', 'eps')} • {t('landing.meta_finished', 'Finalizado')}</div>

                <div className={styles['example-card-genres']}>
                  {(Array.isArray(t('landing.card2_genres', { returnObjects: true })) ? t('landing.card2_genres', { returnObjects: true }) : ['Sci-Fi', 'Ação']).slice(0, 2).map((genre) => (
                    <span key={genre} className={styles['example-genre-pill']}>{genre}</span>
                  ))}
                </div>
              </div>
            </article>

            {/* Card 3: Keep Your Hands Off Eizouken! (Fora da Zona / Discovery) */}
            <article className={styles['example-vertical-card']}>
              <div className={styles['example-card-img-wrapper']}>
                <img
                  src="/eizouken-sample.png"
                  alt="Keep Your Hands Off Eizouken!"
                  className={styles['example-card-img']}
                  loading="lazy"
                />
                <span className={`${styles['example-badge']} ${styles['example-badge--discovery']}`} title={t('labels.badge_DISCOVERY')}>
                  <BadgeIcon type="DISCOVERY" size={14} className={styles['example-badge-icon']} />
                </span>
                <a
                  href="https://anilist.co/anime/109298"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles['example-quick-link']}
                  title="Abrir no AniList"
                >
                  AniList ↗
                </a>
              </div>

              <div className={styles['example-card-body']}>
                <div className={styles['example-card-scores']}>
                  <span className={`${styles['example-match-badge']} ${styles['example-match-badge--mid']}`}>
                    {t('labels.match', 'Match')} 84%
                  </span>
                  <span className={styles['example-score-general']} title={t('landing.card_community_info_title', 'Média de notas registrada pelos usuários no provedor de origem (AniList)')}>
                    {t('labels.communityGeneral', { score: '8.1', defaultValue: '★ 8.1 geral' })}
                  </span>
                </div>

                <div className={styles['example-card-reason']}>
                  <svg
                    className={styles['example-reason-icon']}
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
                  <p className={styles['example-reason-text']}>
                    {formatReasonText(t('landing.card3_reason'))}
                  </p>
                </div>

                <div className={styles['example-card-header']}>
                  <h3 className={styles['example-card-title']} title="Keep Your Hands Off Eizouken!">Keep Your Hands Off Eizouken!</h3>
                  <p className={styles['example-card-subtitle']}>Eizouken ni wa Te wo Dasu na!</p>
                </div>
                <div className={styles['example-card-meta']}>2020 • 12 {t('landing.meta_eps', 'eps')} • {t('landing.meta_finished', 'Finalizado')}</div>

                <div className={styles['example-card-genres']}>
                  {(Array.isArray(t('landing.card3_genres', { returnObjects: true })) ? t('landing.card3_genres', { returnObjects: true }) : ['Comédia', 'Aventura']).slice(0, 2).map((genre) => (
                    <span key={genre} className={styles['example-genre-pill']}>{genre}</span>
                  ))}
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* 5. Experimente o AniMatch (Search Box Neon) */}
        <section ref={experimentRef} className={styles['experiment-box']} aria-labelledby="experiment-title">
          <h2 id="experiment-title" className={styles['experiment-title']}>{t('landing.experiment_title')}</h2>
          <p className={styles['experiment-subtitle']}>
            {t('landing.experiment_subtitle')}
          </p>

          <form onSubmit={handleSubmit}>
            <div className={styles['provider-selector']} role="tablist" aria-label={t('login.providerSelectorLabel') || 'Provedor de animes'}>
              <button
                type="button"
                role="tab"
                aria-selected={provider === 'anilist'}
                className={`${styles['provider-pill']} ${provider === 'anilist' ? styles['provider-pill--active'] : ''}`}
                onClick={() => handleProviderChange('anilist')}
                disabled={isLoading}
              >
                {t('providers.anilist')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={provider === 'kitsu'}
                className={`${styles['provider-pill']} ${provider === 'kitsu' ? styles['provider-pill--active'] : ''}`}
                onClick={() => handleProviderChange('kitsu')}
                disabled={isLoading}
              >
                {t('providers.kitsu')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={provider === 'mal'}
                className={`${styles['provider-pill']} ${provider === 'mal' ? styles['provider-pill--active'] : ''}`}
                onClick={() => handleProviderChange('mal')}
                disabled={isLoading}
              >
                {t('providers.mal')}
              </button>
            </div>

            <label htmlFor="username-input" style={{ position: 'absolute', width: '1px', height: '1px', padding: 0, margin: '-1px', overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', border: 0 }}>
              {t('login.usernameLabel', { provider: providerLabel })}
            </label>

            <div className={styles['input-wrapper']}>
              <svg className={styles['input-icon']} viewBox="0 0 20 20" fill="currentColor" width="16" height="16" aria-hidden="true">
                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
              </svg>
              <input
                ref={inputRef}
                id="username-input"
                className={`${styles['login-input']} ${error ? styles['login-input--error'] : ''}`}
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t('login.usernamePlaceholder', { provider: providerLabel })}
                autoComplete="off"
                disabled={isLoading}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'username-error' : 'username-public-hint'}
              />
            </div>

            <p id="username-public-hint" className={styles['input-hint']}>
              <span aria-hidden="true">🔒</span>{' '}
              {t(`login.providerHint_${provider}`, {
                defaultValue: t('login.publicListHint', 'Sua lista precisa estar configurada como pública no provedor'),
              })}
            </p>

            {error && (
              <p id="username-error" className={styles['login-error']} role="alert">
                {error}
              </p>
            )}

            <button
              className={styles['login-button']}
              type="submit"
              disabled={isLoading || !username.trim()}
            >
              {isLoading ? (
                <>
                  <span className={styles['login-spinner']} aria-hidden="true" data-testid="login-spinner" />
                  {t('login.loading')}
                </>
              ) : (
                t('login.submit')
              )}
            </button>

            {onStartDemo && (
              <div className={styles['demo-cta-row']}>
                <button
                  type="button"
                  data-testid="try-demo-btn"
                  className={styles['demo-button']}
                  onClick={onStartDemo}
                  disabled={isLoading}
                >
                  {t('demo.tryFormButton', 'Sem conta na mão? Veja como funciona')}
                </button>
              </div>
            )}
          </form>

          {recentUsers.length > 0 && (
            <div className={styles['recent-box']}>
              <div className={styles['recent-row']}>
                <span className={styles['recent-title']}>{t('login.recentQueries')}</span>
                <button
                  type="button"
                  data-testid="clear-recent-users-btn"
                  onClick={() => {
                    try {
                      localStorage.removeItem(STORAGE_KEYS.RECENT_USERS)
                    } catch {
                      // ignore
                    }
                    onClearRecentUsers?.()
                  }}
                  className={styles['clear-btn']}
                >
                  {t('login.clearHistory', 'Limpar histórico')}
                </button>
              </div>
              <div className={styles['recent-pills']}>
                {recentUsers.map((item) => {
                  const uName = typeof item === 'string' ? item : item.username
                  const uProv = typeof item === 'string' ? 'anilist' : item.provider
                  const provLabel = t(`providers.${uProv}`, uProv)
                  return (
                    <button
                      key={`${uName}-${uProv}`}
                      type="button"
                      onClick={() => onSubmit(uName, uProv)}
                      disabled={isLoading}
                      className={styles['recent-pill']}
                    >
                      @{uName} ({provLabel})
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </section>

        {/* 6. Perguntas Frequentes (FAQ) */}
        <section className={styles['faq-section']} aria-labelledby="faq-title">
          <div className={styles['section-header']}>
            <h2 id="faq-title" className={styles['section-title']}>{t('landing.faq_title')}</h2>
          </div>
          <div className={styles['faq-list']}>
            <details className={styles['faq-item']} open>
              <summary className={styles['faq-question']}>
                <span>{t('landing.faq_q1')}</span>
                <svg className={styles['faq-chevron']} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </summary>
              <p className={styles['faq-answer']}>
                {t('landing.faq_a1')}
              </p>
            </details>
            <details className={styles['faq-item']}>
              <summary className={styles['faq-question']}>
                <span>{t('landing.faq_q2')}</span>
                <svg className={styles['faq-chevron']} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </summary>
              <p className={styles['faq-answer']}>
                {t('landing.faq_a2')}
              </p>
            </details>
            <details className={styles['faq-item']}>
              <summary className={styles['faq-question']}>
                <span>{t('landing.faq_q3')}</span>
                <svg className={styles['faq-chevron']} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </summary>
              <div className={styles['faq-answer']}>
                <p>{t('landing.faq_a3_intro')}</p>
                <ol>
                  <li>
                    <strong>{t('landing.faq_a3_item1_label')}</strong>{t('landing.faq_a3_item1_text')}
                  </li>
                  <li>
                    <strong>{t('landing.faq_a3_item2_label')}</strong>{t('landing.faq_a3_item2_text')}
                  </li>
                </ol>
                <p>
                  {t('landing.faq_a3_conclusion')}
                </p>
              </div>
            </details>
            <details className={styles['faq-item']}>
              <summary className={styles['faq-question']}>
                <span>{t('landing.faq_q_ai')}</span>
                <svg className={styles['faq-chevron']} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </summary>
              <div className={styles['faq-answer']}>
                <p>{t('landing.faq_a_ai_p1')}</p>
                <p>{t('landing.faq_a_ai_p2')}</p>
              </div>
            </details>
            <details className={styles['faq-item']}>
              <summary className={styles['faq-question']}>
                <span>{t('landing.faq_q_badges')}</span>
                <svg className={styles['faq-chevron']} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </summary>
              <div className={styles['faq-answer']}>
                <p>{t('landing.faq_a_badges_intro')}</p>
                <ul>
                  <li><strong>{t('landing.faq_a_badges_acclaimed_label')}</strong>: {t('landing.faq_a_badges_acclaimed_desc')}</li>
                  <li><strong>{t('landing.faq_a_badges_popular_label')}</strong>: {t('landing.faq_a_badges_popular_desc')}</li>
                  <li><strong>{t('landing.faq_a_badges_bet_label')}</strong>: {t('landing.faq_a_badges_bet_desc')}</li>
                  <li><strong>{t('landing.faq_a_badges_discovery_label')}</strong>: {t('landing.faq_a_badges_discovery_desc')}</li>
                </ul>
              </div>
            </details>
            <details className={styles['faq-item']}>
              <summary className={styles['faq-question']}>
                <span>{t('landing.faq_q_diversity')}</span>
                <svg className={styles['faq-chevron']} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </summary>
              <p className={styles['faq-answer']}>
                {t('landing.faq_a_diversity')}
              </p>
            </details>
            <details className={styles['faq-item']}>
              <summary className={styles['faq-question']}>
                <span>{t('landing.faq_q_streaming')}</span>
                <svg className={styles['faq-chevron']} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </summary>
              <p className={styles['faq-answer']}>
                {t('landing.faq_a_streaming')}
              </p>
            </details>
            <details className={styles['faq-item']}>
              <summary className={styles['faq-question']}>
                <span>{t('landing.faq_q_ptw')}</span>
                <svg className={styles['faq-chevron']} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </summary>
              <p className={styles['faq-answer']}>
                {t('landing.faq_a_ptw')}
              </p>
            </details>
            <details className={styles['faq-item']}>
              <summary className={styles['faq-question']}>
                <span>{t('landing.faq_q4')}</span>
                <svg className={styles['faq-chevron']} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </summary>
              <div className={styles['faq-answer']}>
                <p>{t('landing.faq_a4_intro')}</p>
                <p><strong>{t('landing.faq_a4_exceptions_intro')}</strong></p>
                <ul>
                  <li><strong>{t('landing.faq_a4_ex1_label')}</strong>{t('landing.faq_a4_ex1_text')}</li>
                  <li><strong>{t('landing.faq_a4_ex2_label')}</strong>{t('landing.faq_a4_ex2_text')}</li>
                  <li><strong>{t('landing.faq_a4_ex3_label')}</strong>{t('landing.faq_a4_ex3_text')}</li>
                </ul>
                <p>{t('landing.faq_a4_conclusion')}</p>
              </div>
            </details>
          </div>
        </section>
      </main>

      {/* 7. Rodapé Institucional Alinhado */}
      <InstitutionalFooter onOpenLegalModal={onOpenLegalModal} />
    </div>
  )
}
