import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import AnimeCard from './AnimeCard.jsx'

describe('AnimeCard', () => {
  it('renders scores when scores are non-zero numbers', () => {
    const anime = {
      title: 'Test Anime',
      predictedScore: 8.5,
      communityScore: 7.5,
      description: 'Long description text',
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.getByText('Match 85%')).toBeInTheDocument()
    expect(screen.getByText('★ 7.5 geral')).toBeInTheDocument()
  })

  it('renders scores correctly when predictedScore or communityScore is 0', () => {
    const anime = {
      title: 'Zero Score Anime',
      predictedScore: 0,
      communityScore: 0,
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.getByText('Match 0%')).toBeInTheDocument()
    expect(screen.getByText('★ 0.0 geral')).toBeInTheDocument()
  })

  it('does not render score paragraphs when predictedScore or communityScore is null/undefined', () => {
    const anime = {
      title: 'No Score Anime',
      predictedScore: null,
      communityScore: undefined,
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.queryByTestId('match-badge')).not.toBeInTheDocument()
    expect(screen.queryByTestId('community-score')).not.toBeInTheDocument()
  })

  it('does not render score paragraphs when scores are NaN or invalid types', () => {
    const anime = {
      title: 'Invalid Score Anime',
      predictedScore: NaN,
      communityScore: '7.5',
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.queryByTestId('match-badge')).not.toBeInTheDocument()
    expect(screen.queryByTestId('community-score')).not.toBeInTheDocument()
  })

  it('does not duplicate title tooltip on article container to prevent redundant hover', () => {
    const anime = {
      title: 'Short Title',
      description: 'This is a very long wall of text description',
    }
    const { container } = render(<AnimeCard anime={anime} />)
    const article = container.querySelector('article')
    expect(article).not.toHaveAttribute('title')
    const heading = screen.getByRole('heading', { level: 3 })
    expect(heading).toHaveAttribute('title', 'Short Title')
  })

  it('has keyboard accessibility attributes and triggers card activation (Enter key)', () => {
    const anime = {
      id: 123,
      title: 'Keyboard Test Anime',
      description: 'Test description',
    }
    render(<AnimeCard anime={anime} />)
    const card = screen.getByRole('link', { name: /Keyboard Test Anime/i })
    expect(card).toHaveAttribute('tabindex', '0')

    fireEvent.keyDown(card, { key: 'Enter' })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })



  it('renders metadata row (year, episodes, status) correctly', () => {
    const anime = {
      title: 'Meta Test Anime',
      year: 2024,
      episodes: 12,
      status: 'RELEASING',
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.getByText('2024 • 12 eps • Em exibição')).toBeInTheDocument()
  })

  it('opens modal on card click and allows opening AniList directly via button', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const anime = {
      id: 456,
      title: 'Modal Anime',
      description: 'Modal synopsis test',
      siteUrl: 'https://anilist.co/anime/456',
    }
    render(<AnimeCard anime={anime} />)

    // Click card to open modal
    fireEvent.click(screen.getByText('Modal Anime'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Modal synopsis test')).toBeInTheDocument()

    // Click direct AniList quick button
    const quickBtn = screen.getByRole('button', { name: /Abrir no AniList/i })
    fireEvent.click(quickBtn)
    expect(openSpy).toHaveBeenCalledWith('https://anilist.co/anime/456', '_blank', 'noopener,noreferrer')

    openSpy.mockRestore()
  })

  it('renders quick button correctly for kitsu provider', () => {
    const anime = {
      id: 789,
      title: 'Kitsu Anime',
      provider: 'kitsu',
      siteUrl: 'https://kitsu.io/anime/789',
    }
    render(<AnimeCard anime={anime} />)
    const quickBtn = screen.getByRole('button', { name: /Abrir no Kitsu/i })
    expect(quickBtn).toBeInTheDocument()
    expect(quickBtn).toHaveTextContent(/Kitsu/i)
  })

  it('renders anchor anime reason synthesis when anchorAnimes are available', () => {
    const anime = {
      title: 'Steins;Gate 0',
      predictionSource: 'taste',
      anchorAnimes: [{ id: 1, title: 'Steins;Gate' }],
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.getByText(/Porque você amou Steins;Gate/i)).toBeInTheDocument()
  })

  it('renders taste genres reason synthesis when only topContributingGenres are available', () => {
    const anime = {
      title: 'Cyberpunk Anime',
      predictionSource: 'taste',
      topContributingGenres: [{ genre: 'Sci-Fi' }, { genre: 'Action' }],
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.getByText(/Combina com seu gosto por Sci-Fi, (Action|Ação)/i)).toBeInTheDocument()
  })

  it('renders community fallback reason when predictionSource is community', () => {
    const anime = {
      title: 'Random Popular Anime',
      predictionSource: 'community',
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.getByText(/Destaque da comunidade/i)).toBeInTheDocument()
  })

  it('renders provider badges when planningProviders has multiple services', () => {
    const anime = {
      id: 1,
      title: 'Frieren',
      planningProviders: ['anilist', 'mal'],
      presenceMultiplier: 1.05,
      badges: [],
    }

    render(<AnimeCard anime={anime} />)
    expect(screen.getByText('AniList')).toBeInTheDocument()
    expect(screen.getByText('MAL')).toBeInTheDocument()

    const badgeContainer = screen.getByTestId('card-provider-badges')
    expect(badgeContainer).toBeInTheDocument()
    expect(badgeContainer).toHaveAttribute(
      'title',
      'Presente no seu Planning em: AniList, MyAnimeList'
    )
  })

  it('does not render provider badges when planningProviders has only 1 service or none', () => {
    const animeSingle = {
      id: 2,
      title: 'Solo Provider Anime',
      planningProviders: ['anilist'],
      badges: [],
    }
    const { rerender } = render(<AnimeCard anime={animeSingle} />)
    expect(screen.queryByTestId('card-provider-badges')).not.toBeInTheDocument()

    const animeNone = {
      id: 3,
      title: 'No Provider Anime',
      badges: [],
    }
    rerender(<AnimeCard anime={animeNone} />)
    expect(screen.queryByTestId('card-provider-badges')).not.toBeInTheDocument()
  })

  it('renders badges for three providers with 10% boost', () => {
    const anime = {
      id: 4,
      title: 'Dungeon Meshi',
      planningProviders: ['anilist', 'kitsu', 'mal'],
      presenceMultiplier: 1.10,
    }

    render(<AnimeCard anime={anime} />)
    expect(screen.getByText('AniList')).toBeInTheDocument()
    expect(screen.getByText('Kitsu')).toBeInTheDocument()
    expect(screen.getByText('MAL')).toBeInTheDocument()

    const badgeContainer = screen.getByTestId('card-provider-badges')
    expect(badgeContainer).toHaveAttribute(
      'title',
      'Presente no seu Planning em: AniList, Kitsu, MyAnimeList'
    )
  })

  it('renders multi-presence info in detail modal when card is opened', () => {
    const anime = {
      id: 5,
      title: 'Apothecary Diaries',
      description: 'Modal presence test',
      planningProviders: ['anilist', 'mal'],
      presenceMultiplier: 1.05,
    }

    render(<AnimeCard anime={anime} />)
    fireEvent.click(screen.getByText('Apothecary Diaries'))

    const modal = screen.getByRole('dialog')
    expect(modal).toBeInTheDocument()

    const modalBadges = screen.getByTestId('modal-provider-badges')
    expect(modalBadges).toBeInTheDocument()
    expect(modalBadges).toHaveAttribute(
      'title',
      'Presente no seu Planning em: AniList, MyAnimeList'
    )
    expect(within(modalBadges).getByText('AniList')).toBeInTheDocument()
    expect(within(modalBadges).getByText('MAL')).toBeInTheDocument()
  })

  it('renders DISCOVERY floating badge on taste and community predictions', () => {
    const anime = {
      id: 99,
      title: 'Discovery Anime',
      predictionSource: 'community',
      badges: ['DISCOVERY'],
    }

    render(<AnimeCard anime={anime} />)
    expect(screen.getByTitle('🧭 Fora da Zona')).toBeInTheDocument()
  })

  it('blocks unsafe javascript: URLs in provider quick-link and modal streaming links', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const unsafeAnime = {
      id: 77,
      title: 'Unsafe Links Anime',
      provider: 'anilist',
      siteUrl: 'javascript:alert(1)',
      providerUrls: { anilist: 'javascript:alert(2)' },
      streamingLinks: [
        { site: 'Crunchyroll', url: 'javascript:alert(3)' },
        { site: 'Netflix', url: 'https://www.netflix.com/title/77' },
      ],
    }

    render(<AnimeCard anime={unsafeAnime} />)
    const quickLinkBtn = screen.getByTestId('anime-card-quick-link')
    fireEvent.click(quickLinkBtn)
    expect(openSpy).not.toHaveBeenCalledWith(expect.stringMatching(/^javascript:/i), expect.anything(), expect.anything())

    // Open modal and check streaming links
    fireEvent.click(screen.getByRole('link'))
    expect(screen.queryByRole('link', { name: /Crunchyroll/i })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Netflix/i })).toHaveAttribute('href', 'https://www.netflix.com/title/77')
    openSpy.mockRestore()
  })

  it('renders image with priority attributes when priority=true', () => {
    const anime = {
      title: 'Priority Anime',
      coverImage: 'https://s4.anilist.co/cover.jpg',
    }
    render(<AnimeCard anime={anime} priority />)
    const img = screen.getByRole('img', { name: /Priority Anime/i })
    expect(img).toHaveAttribute('loading', 'eager')
    expect(img).toHaveAttribute('fetchpriority', 'high')
    expect(img).toHaveAttribute('decoding', 'async')
    expect(img).toHaveAttribute('width', '230')
    expect(img).toHaveAttribute('height', '325')
  })

  it('renders image with lazy loading when priority is false', () => {
    const anime = {
      title: 'Non Priority Anime',
      coverImage: 'https://s4.anilist.co/cover2.jpg',
    }
    render(<AnimeCard anime={anime} priority={false} />)
    const img = screen.getByRole('img', { name: /Non Priority Anime/i })
    expect(img).toHaveAttribute('loading', 'lazy')
    expect(img).toHaveAttribute('fetchpriority', 'auto')
    expect(img).toHaveAttribute('decoding', 'async')
  })

  it('transitions through resilient fallback and renders fallback cover with title when all fail', () => {
    const anime = {
      title: 'Broken Cover Anime',
      coverImage: 'https://example.com/broken.jpg',
    }
    render(<AnimeCard anime={anime} />)
    const img = screen.getByRole('img', { name: /Broken Cover Anime/i })

    // Tier 1 -> Tier 2 (Local SVG avatar fallback)
    fireEvent.error(img)
    expect(img).toHaveAttribute('src', expect.stringContaining('data:image/svg+xml'))

    // Tier 2 -> Tier 3 (Static fallback)
    fireEvent.error(img)
    expect(screen.queryByRole('img', { name: /Broken Cover Anime/i })).not.toBeInTheDocument()
    const fallback = screen.getByTestId('cover-fallback')
    expect(fallback).toBeInTheDocument()
    expect(fallback).toHaveTextContent('Broken Cover Anime')
  })

  it('provides accessible badges with tabIndex, role and expands on click/tap', () => {
    const anime = {
      title: 'Badge Test Anime',
      badges: ['ACCLAIMED'],
    }
    render(<AnimeCard anime={anime} />)

    const badge = screen.getByRole('status', { name: /Aclamado pela crítica/i })
    expect(badge).toHaveAttribute('tabindex', '0')
    expect(badge).toHaveAttribute('role', 'status')
    expect(badge).toHaveAttribute('aria-label', 'Aclamado pela crítica')

    // Click badge expands it without activating card modal
    fireEvent.click(badge)
    expect(badge).toHaveAttribute('data-expanded', 'true')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('translates genres in genre pills and top contributing reasons', () => {
    const anime = {
      title: 'Translated Genres Anime',
      genres: ['Action', 'Comedy', 'Mystery'],
      predictionSource: 'taste',
      topContributingGenres: [{ genre: 'Action' }, { genre: 'Comedy' }],
    }
    const { container } = render(<AnimeCard anime={anime} />)

    // Ordenação por especificidade prioriza Mistério e Ação; Comédia fica de fora das tags
    const genrePills = container.querySelectorAll('._anime-card__genre-pill_ee0689, [class*="anime-card__genre-pill"]')
    expect(genrePills).toHaveLength(2)
    expect(screen.getByText('Mistério')).toBeInTheDocument()
    expect(screen.getByText('Ação')).toBeInTheDocument()
    expect(screen.getByText(/Combina com seu gosto por Ação, Comédia/i)).toBeInTheDocument()
  })

  it('renders franchise child badge with SVG icon and alternative adaptation tag', () => {
    const regularChild = {
      id: 201,
      title: 'Mob Psycho 100 II',
      _isFranchiseChild: true,
      predictedScore: 8.9,
    }

    const { rerender } = render(<AnimeCard anime={regularChild} />)
    const badge = screen.getByTitle('Franquia')
    expect(badge).toBeInTheDocument()
    expect(badge.querySelector('svg')).toBeInTheDocument()
    expect(badge.textContent).not.toContain('🔗')

    const altChild = {
      id: 202,
      title: 'Hunter x Hunter (1999)',
      _isFranchiseChild: true,
      _isAlternativeAdaptation: true,
      _childYear: 1999,
      predictedScore: 8.2,
    }

    rerender(<AnimeCard anime={altChild} />)
    expect(screen.getByText('Adaptação alternativa (1999)')).toBeInTheDocument()
  })

  it('renders similar button when onFilterSimilar is provided and handles click', () => {
    const anime = {
      id: 301,
      title: 'Steins;Gate',
      predictedScore: 9.1,
    }
    const onFilterSimilar = vi.fn()
    render(<AnimeCard anime={anime} onFilterSimilar={onFilterSimilar} />)

    const btn = screen.getByTestId('anime-card-similar-btn')
    expect(btn).toBeInTheDocument()
    fireEvent.click(btn)
    expect(onFilterSimilar).toHaveBeenCalledTimes(1)
    expect(onFilterSimilar).toHaveBeenCalledWith(anime)
  })

  it('renders similarity percentage badge when similarityScore is present', () => {
    const anime = {
      id: 302,
      title: 'Erased',
      predictedScore: 8.7,
      similarityScore: 0.85,
    }
    render(<AnimeCard anime={anime} />)

    const badge = screen.getByTestId('similarity-badge')
    expect(badge).toBeInTheDocument()
    expect(badge.textContent).toContain('85% similar')
  })

  it('applies correct match tier classes (tier-top, tier-high, tier-mid)', () => {
    const topAnime = { title: 'Top Anime', predictedScore: 9.3 }
    const { rerender } = render(<AnimeCard anime={topAnime} />)
    const topBadge = screen.getByTestId('match-badge')
    expect(topBadge).toHaveAttribute('data-tier', 'top')
    expect(topBadge.className).toMatch(/tier-top/)
    expect(topBadge.textContent).toContain('Match 93%')

    const highAnime = { title: 'High Anime', predictedScore: 8.4 }
    rerender(<AnimeCard anime={highAnime} />)
    const highBadge = screen.getByTestId('match-badge')
    expect(highBadge).toHaveAttribute('data-tier', 'high')
    expect(highBadge.className).toMatch(/tier-high/)
    expect(highBadge.textContent).toContain('Match 84%')

    const midAnime = { title: 'Mid Anime', predictedScore: 7.2 }
    rerender(<AnimeCard anime={midAnime} />)
    const midBadge = screen.getByTestId('match-badge')
    expect(midBadge).toHaveAttribute('data-tier', 'mid')
    expect(midBadge.className).toMatch(/tier-mid/)
    expect(midBadge.textContent).toContain('Match 72%')
  })

  it('supports variant="landscape" with 16:10 aspect ratio and synopsis', () => {
    const anime = {
      id: 401,
      title: 'Landscape Hero Anime',
      predictedScore: 9.5,
      synopsis: 'An epic tale across space and time.',
    }
    const { container, rerender } = render(<AnimeCard anime={anime} variant="landscape" />)
    const article = container.querySelector('article')
    expect(article.className).toMatch(/anime-card--landscape/)

    const imgWrapper = container.querySelector('[class*="anime-card__image-wrapper--landscape"]')
    expect(imgWrapper).toBeInTheDocument()

    expect(screen.getByText('An epic tale across space and time.')).toBeInTheDocument()

    // Default portrait mode does not render card synopsis
    rerender(<AnimeCard anime={anime} variant="portrait" />)
    expect(screen.queryByText('An epic tale across space and time.')).not.toBeInTheDocument()
  })

  it('renders touch-friendly quick action buttons for franchise and similar', () => {
    const onFilterSimilar = vi.fn()
    const onToggleFranchise = vi.fn()
    const anime = {
      id: 501,
      title: 'Franchise Root Anime',
      franchiseChildren: [{ id: 502, title: 'Child 1' }],
    }

    render(
      <AnimeCard
        anime={anime}
        onFilterSimilar={onFilterSimilar}
        onToggleFranchise={onToggleFranchise}
        isFranchiseExpanded={false}
      />
    )

    const similarBtn = screen.getByTestId('anime-card-similar-btn')
    const franchiseBtn = screen.getByTestId('franchise-toggle-btn')
    expect(similarBtn).toBeInTheDocument()
    expect(franchiseBtn).toBeInTheDocument()
    expect(franchiseBtn).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(franchiseBtn)
    expect(onToggleFranchise).toHaveBeenCalledTimes(1)
  })

  it('renders subscription badge when anime streaming services match user subscriptions', () => {
    const anime = {
      id: 601,
      title: 'Subscription Anime',
      streamingLinks: [{ site: 'Crunchyroll', url: 'https://crunchyroll.com/anime' }],
    }

    const { rerender } = render(<AnimeCard anime={anime} subscriptions={['Crunchyroll']} />)
    expect(screen.getByRole('status', { name: /Na sua assinatura/i })).toBeInTheDocument()

    // Does not render when subscription does not match
    rerender(<AnimeCard anime={anime} subscriptions={['Netflix']} />)
    expect(screen.queryByRole('status', { name: /Na sua assinatura/i })).not.toBeInTheDocument()
  })

  it('renders match badge when only matchPct is provided directly', () => {
    const anime = {
      title: 'Solo MatchPct Anime',
      matchPct: 92,
    }
    render(<AnimeCard anime={anime} />)
    const badge = screen.getByTestId('match-badge')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveAttribute('data-tier', 'top')
    expect(badge.textContent).toContain('Match 92%')
  })

  it('correctly handles boundary rounding for predictedScore tiers', () => {
    // 8.95 * 10 = 89.5 -> rounds to 90 (tier-top)
    const { rerender } = render(<AnimeCard anime={{ title: 'Boundary 90', predictedScore: 8.95 }} />)
    expect(screen.getByTestId('match-badge')).toHaveAttribute('data-tier', 'top')
    expect(screen.getByTestId('match-badge').textContent).toContain('Match 90%')

    // 8.94 * 10 = 89.4 -> rounds to 89 (tier-high)
    rerender(<AnimeCard anime={{ title: 'Boundary 89', predictedScore: 8.94 }} />)
    expect(screen.getByTestId('match-badge')).toHaveAttribute('data-tier', 'high')
    expect(screen.getByTestId('match-badge').textContent).toContain('Match 89%')

    // 7.95 * 10 = 79.5 -> rounds to 80 (tier-high)
    rerender(<AnimeCard anime={{ title: 'Boundary 80', predictedScore: 7.95 }} />)
    expect(screen.getByTestId('match-badge')).toHaveAttribute('data-tier', 'high')
    expect(screen.getByTestId('match-badge').textContent).toContain('Match 80%')

    // 7.94 * 10 = 79.4 -> rounds to 79 (tier-mid)
    rerender(<AnimeCard anime={{ title: 'Boundary 79', predictedScore: 7.94 }} />)
    expect(screen.getByTestId('match-badge')).toHaveAttribute('data-tier', 'mid')
    expect(screen.getByTestId('match-badge').textContent).toContain('Match 79%')
  })

  it('sanitizes HTML tags and decodes entities in landscape synopsis', () => {
    const anime = {
      id: 701,
      title: 'HTML Synopsis Anime',
      predictedScore: 9.0,
      synopsis: '<p>A thrilling story with &amp; adventure.<br><b>Enjoy!</b></p>',
    }
    render(<AnimeCard anime={anime} variant="landscape" />)

    expect(screen.getByText(/A thrilling story with & adventure\./)).toBeInTheDocument()
    expect(screen.getByText(/Enjoy!/)).toBeInTheDocument()
    expect(screen.queryByText(/<p>/)).not.toBeInTheDocument()
  })

  it('falls back to averageScore when communityScore is not present', () => {
    const anime = {
      title: 'AverageScore Anime',
      averageScore: 84, // Out of 100 -> 8.4
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.getByTestId('community-score')).toHaveAttribute('class', expect.stringContaining('anime-card__community-score'))
    expect(screen.getByTestId('community-score').textContent).toContain('★ 8.4 geral')
  })

  it('orders card genre tags by specificity and omits generic ones in slice(0, 2)', () => {
    const ippo = {
      title: 'Hajime no Ippo',
      genres: ['Comedy', 'Drama', 'Sports'],
    }
    render(<AnimeCard anime={ippo} />)
    // Esportes deve ser a primeira tag, seguida por Drama; Comédia deve ficar de fora
    expect(screen.getByText('Esportes')).toBeInTheDocument()
    expect(screen.getByText('Drama')).toBeInTheDocument()
    expect(screen.queryByText('Comédia')).not.toBeInTheDocument()
  })

  it('dedupes anchor franchise entries in card reason, shortens long anchor names and shows count when > 1', () => {
    const anime = {
      title: 'Made in Abyss',
      anchorAnimes: [
        { id: 1, title: 'Demon Slayer -Kimetsu no Yaiba- The Movie: Mugen Train', score: 10.0 },
        { id: 2, title: 'Demon Slayer Season 2', score: 9.0 },
        { id: 3, title: 'Demon Slayer Season 3', score: 9.5 },
      ],
    }
    render(<AnimeCard anime={anime} />)
    expect(screen.getByText(/Porque você amou Demon Slayer \(★ 10\.0\) · 3 obras/i)).toBeInTheDocument()
  })

  it('uses theme tokens without hardcoded oklch colors or light-theme overrides in AnimeCard.module.css', () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/AnimeCard.module.css'),
      'utf8'
    )

    expect(css).not.toMatch(/oklch\(/)
    expect(css).not.toMatch(/\[data-theme="light"\]/)

    const selectors = [
      '\\.anime-card__subtitle',
      '\\.anime-card__meta',
      '\\.anime-card__genre-pill',
      '\\.anime-card__reason-text',
      '\\.franchise-pill-btn',
      '\\.anime-card__similar-btn',
      '\\.anime-card__similarity-badge',
    ]

    for (const selector of selectors) {
      const match = css.match(new RegExp(`${selector}\\s*\\{([^}]*)\\}`))
      expect(match, `Missing selector ${selector}`).not.toBeNull()
      expect(match[1]).toContain('var(--')
      expect(match[1]).not.toMatch(/#[0-9a-fA-F]{3,8}|oklch\(/)
    }
  })
})



