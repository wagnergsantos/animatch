import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import AnimeDetailDrawer from './AnimeDetailDrawer.jsx'

vi.mock('../api/synopsisTranslator.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    translateSynopsis: vi.fn().mockResolvedValue(''),
  }
})

describe('AnimeDetailDrawer', () => {
  const baseAnime = {
    id: 101,
    title: 'Black Clover',
    format: 'TV',
    episodes: 170,
    status: 'FINISHED',
    year: 2017,
    predictedScore: 9.2,
    matchPct: 92,
    communityScore: 7.9,
    description: '> Asta and Yuno were abandoned at the same church on the same day.\n>\n> Asta was born without magic. (Source: Crunchyroll)',
    genres: ['Action', 'Comedy', 'Fantasy'],
    anchorAnimes: [
      {
        id: 50,
        title: 'Naruto',
        score: 9.0,
      },
    ],
    streamingLinks: [
      { site: 'Crunchyroll', url: 'https://crunchyroll.com/black-clover' },
      { site: 'Netflix', url: 'https://netflix.com/title/black-clover' },
      { site: 'Hulu', url: 'https://hulu.com/watch' },
    ],
  }

  beforeEach(() => {
    document.body.style.overflow = ''
  })

  afterEach(() => {
    document.body.style.overflow = ''
  })

  it('renders drawer header with title, meta pills and hero match with dynamic weights', () => {
    render(<AnimeDetailDrawer anime={baseAnime} onClose={vi.fn()} />)

    // Title & Meta
    expect(screen.getByRole('heading', { name: 'Black Clover' })).toBeInTheDocument()
    expect(screen.getByText('2017')).toBeInTheDocument()
    expect(screen.getByText(/170 eps/i)).toBeInTheDocument()
    expect(screen.getByText('TV')).toBeInTheDocument()

    // Chip de comunidade removido do header
    expect(screen.queryByTestId('drawer-community-score')).not.toBeInTheDocument()

    // Match hero box com pesos dinâmicos do motor
    const matchHero = screen.getByTestId('drawer-match-score')
    expect(matchHero).toHaveTextContent(/Match 92%/i)
    expect(matchHero).toHaveTextContent(/85% seu perfil · 15% comunidade/i)
    expect(matchHero).toHaveClass(/tier-top/)
    expect(screen.getByText(/Afinidade máxima/i)).toBeInTheDocument()
  })

  it('applies correct tier styling for top, high, and mid match scores', () => {
    // Tier Top (>= 90%)
    const { rerender } = render(
      <AnimeDetailDrawer
        anime={{ ...baseAnime, matchPct: 94, predictedScore: 9.4 }}
        onClose={vi.fn()}
      />
    )
    expect(screen.getByTestId('drawer-match-score')).toHaveClass(/tier-top/)
    expect(screen.getByTestId('drawer-match-score')).toHaveTextContent(/Match 94%/i)
    expect(screen.getByText(/Afinidade máxima/i)).toBeInTheDocument()

    // Tier High (80-89%)
    rerender(
      <AnimeDetailDrawer
        anime={{ ...baseAnime, matchPct: 84, predictedScore: 8.4 }}
        onClose={vi.fn()}
      />
    )
    expect(screen.getByTestId('drawer-match-score')).toHaveClass(/tier-high/)
    expect(screen.getByTestId('drawer-match-score')).toHaveTextContent(/Match 84%/i)
    expect(screen.getByText(/Alta afinidade/i)).toBeInTheDocument()

    // Tier Mid (< 80%)
    rerender(
      <AnimeDetailDrawer
        anime={{ ...baseAnime, matchPct: 75, predictedScore: 7.5 }}
        onClose={vi.fn()}
      />
    )
    expect(screen.getByTestId('drawer-match-score')).toHaveClass(/tier-mid/)
    expect(screen.getByTestId('drawer-match-score')).toHaveTextContent(/Match 75%/i)
    expect(screen.getByText(/Média afinidade/i)).toBeInTheDocument()
  })

  it('renders explainability grouped by profile and community', () => {
    render(
      <AnimeDetailDrawer
        anime={{
          ...baseAnime,
          dropWarning: 'Boruto',
        }}
        onClose={vi.fn()}
      />
    )

    // Container de barras
    expect(screen.getByTestId('stat-breakdown-box')).toBeInTheDocument()

    // Grupos
    expect(screen.getByText(/Seu perfil \(85%\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Comunidade \(15%\)/i)).toBeInTheDocument()

    // 1. Gênero
    const genreRow = screen.getByTestId('bar-row-genres')
    expect(genreRow).toBeInTheDocument()
    expect(genreRow).toHaveTextContent(/Afinidade de Gêneros/i)
    expect(genreRow).toHaveTextContent(/Você costuma dar notas altas para estes gêneros/i)

    // 2. Âncora (renderiza na lista de obras associadas, sem barra enganosa de percentual)
    expect(screen.getByTestId('anchor-animes-list')).toHaveTextContent(/Naruto ★ 9\.0/)

    // 3. Comunidade
    const commRow = screen.getByTestId('bar-row-community')
    expect(commRow).toBeInTheDocument()
    expect(commRow).toHaveTextContent(/Consenso da Comunidade/i)
    expect(commRow).toHaveTextContent(/Nota média de 7\.9\/10/i)

    // Drop warning
    expect(screen.getByText(/Atenção: Possui similaridades com Boruto, que você largou\./i)).toBeInTheDocument()
  })

  it('renders list of multiple anchors with respective scores in anchor bar', () => {
    const multiAnchorAnime = {
      ...baseAnime,
      anchorAnimes: [
        { id: 1, title: 'Steins;Gate', score: 9.5 },
        { id: 2, title: 'Chaos;Head', score: 8.0 },
      ],
    }
    render(<AnimeDetailDrawer anime={multiAnchorAnime} onClose={vi.fn()} />)
    const anchorList = screen.getByTestId('anchor-animes-list')
    expect(anchorList).toHaveTextContent('Steins;Gate ★ 9.5')
    expect(anchorList).toHaveTextContent('Chaos;Head ★ 8.0')
  })

  it('handles fallback gracefully when anchorAnime is not present', () => {
    const animeWithoutAnchor = {
      ...baseAnime,
      anchorAnimes: [],
    }
    render(<AnimeDetailDrawer anime={animeWithoutAnchor} onClose={vi.fn()} />)

    expect(screen.queryByTestId('anchor-animes-list')).not.toBeInTheDocument()
  })

  it('handles unrated anchor anime without hallucinating a score', () => {
    const animeWithUnratedAnchor = {
      ...baseAnime,
      anchorAnimes: [{ id: 51, title: 'Bleach', score: null }],
    }
    render(<AnimeDetailDrawer anime={animeWithUnratedAnchor} onClose={vi.fn()} />)

    const anchorList = screen.getByTestId('anchor-animes-list')
    expect(anchorList).toHaveTextContent('Bleach')
    expect(anchorList).not.toHaveTextContent('★')
  })

  it('collapses extra streaming links and toggles expansion', () => {
    const animeWithManyStreams = {
      ...baseAnime,
      streamingLinks: [
        { site: 'Crunchyroll', url: 'https://crunchyroll.com' },
        { site: 'Netflix', url: 'https://netflix.com' },
        { site: 'Prime Video', url: 'https://primevideo.com' },
        { site: 'Max', url: 'https://max.com' },
        { site: 'Disney+', url: 'https://disneyplus.com' },
        { site: 'Apple TV', url: 'https://appletv.com' },
      ],
    }
    render(<AnimeDetailDrawer anime={animeWithManyStreams} onClose={vi.fn()} />)

    // Mostra os 4 primeiros e o botão de toggle
    const toggleBtn = screen.getByTestId('toggle-more-streams-btn')
    expect(toggleBtn).toHaveTextContent(/\+2 outros/i)
    expect(screen.queryByText('Apple TV')).not.toBeInTheDocument()

    // Expande
    fireEvent.click(toggleBtn)
    expect(screen.getByText('Apple TV')).toBeInTheDocument()
    expect(toggleBtn).toHaveTextContent(/Mostrar menos/i)
  })

  it('enforces a11y: focus trap, initial focus on close button, Escape key, and body scroll lock', () => {
    const onClose = vi.fn()
    const triggerBtn = document.createElement('button')
    triggerBtn.textContent = 'Trigger Card'
    document.body.appendChild(triggerBtn)
    triggerBtn.focus()

    const triggerRef = { current: triggerBtn }

    const { unmount } = render(
      <AnimeDetailDrawer
        anime={baseAnime}
        onClose={onClose}
        triggerRef={triggerRef}
      />
    )

    // Dialog accessibility attributes
    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAttribute('aria-labelledby', 'drawer-title')

    // Initial focus on close button
    const closeBtn = screen.getByTestId('drawer-close-btn')
    expect(document.activeElement).toBe(closeBtn)

    // Body scroll locked
    expect(document.body.style.overflow).toBe('hidden')

    // Close on Escape
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)

    // Close on backdrop click
    const overlay = screen.getByTestId('anime-detail-drawer-overlay')
    fireEvent.click(overlay)
    expect(onClose).toHaveBeenCalledTimes(2)

    // Body scroll restored and focus returned upon unmount
    unmount()
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(triggerBtn)

    document.body.removeChild(triggerBtn)
  })

  it('filters regional streaming and marks subscribed platforms with "✓ Na sua assinatura"', () => {
    render(
      <AnimeDetailDrawer
        anime={baseAnime}
        subscriptions={['Crunchyroll']}
        onClose={vi.fn()}
      />
    )

    // Hulu deve ser filtrado na região BR
    expect(screen.queryByText(/Hulu/i)).not.toBeInTheDocument()

    // Crunchyroll e Netflix devem ser exibidos
    expect(screen.getByText('Crunchyroll')).toBeInTheDocument()
    expect(screen.getByText('Netflix')).toBeInTheDocument()

    // Crunchyroll deve possuir badge de assinatura
    expect(screen.getByText(/✓ Na sua assinatura/i)).toBeInTheDocument()

    // Disclaimer deve estar presente
    expect(screen.getByText(/Indicação de disponibilidade regional/i)).toBeInTheDocument()
  })

  it('handles array of string streaming services', () => {
    const animeWithStringStreams = {
      ...baseAnime,
      streamingLinks: [],
      streaming: ['Crunchyroll', 'Prime Video'],
    }

    render(
      <AnimeDetailDrawer
        anime={animeWithStringStreams}
        subscriptions={['Crunchyroll']}
        onClose={vi.fn()}
      />
    )

    expect(screen.getByText('Crunchyroll')).toBeInTheDocument()
    expect(screen.getByText('Prime Video')).toBeInTheDocument()
    expect(screen.getByText(/✓ Na sua assinatura/i)).toBeInTheDocument()
  })

  it('matches user subscriptions case-insensitively and avoids erroneous matches', () => {
    render(
      <AnimeDetailDrawer
        anime={baseAnime}
        subscriptions={['crunchyroll']}
        onClose={vi.fn()}
      />
    )

    // Crunchyroll is in subscriptions (lowercase match)
    const crunchyEl = screen.getByText('Crunchyroll').closest('a')
    expect(crunchyEl).toHaveClass(/stream-tag--subscribed/)

    // Netflix is not in subscriptions
    const netflixEl = screen.getByText('Netflix').closest('a')
    expect(netflixEl).not.toHaveClass(/stream-tag--subscribed/)
  })

  it('triggers onFilterSimilar and closes drawer when similar button is clicked', () => {
    const onFilterSimilar = vi.fn()
    const onClose = vi.fn()

    render(
      <AnimeDetailDrawer
        anime={baseAnime}
        onFilterSimilar={onFilterSimilar}
        onClose={onClose}
      />
    )

    const similarBtn = screen.getByTestId('drawer-filter-similar-btn')
    expect(similarBtn).toHaveTextContent(/Similares/i)
    fireEvent.click(similarBtn)

    expect(onFilterSimilar).toHaveBeenCalledWith(baseAnime)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders external provider link with target="_blank" and rel="noopener noreferrer"', () => {
    render(
      <AnimeDetailDrawer
        anime={{ ...baseAnime, siteUrl: 'https://anilist.co/anime/101' }}
        onClose={vi.fn()}
      />
    )

    const providerLink = screen.getByTestId('drawer-provider-link')
    expect(providerLink).toHaveAttribute('href', 'https://anilist.co/anime/101')
    expect(providerLink).toHaveAttribute('target', '_blank')
    expect(providerLink).toHaveAttribute('rel', 'noopener noreferrer')
    expect(providerLink).toHaveTextContent(/Abrir no AniList ↗/i)
  })

  it('renders multi-presence badges when anime is present in multiple planning lists', () => {
    const multiAnime = {
      ...baseAnime,
      planningProviders: ['anilist', 'mal'],
    }

    render(<AnimeDetailDrawer anime={multiAnime} onClose={vi.fn()} />)

    const presenceBadges = screen.getByTestId('modal-provider-badges')
    expect(presenceBadges).toBeInTheDocument()
    expect(presenceBadges).toHaveTextContent('AniList')
    expect(presenceBadges).toHaveTextContent('MAL')
  })

  it('sanitizes synopsis and allows toggling translation when available', async () => {
    const { setCachedSynopsis } = await import('../api/synopsisTranslator.js')
    const { sanitizeSynopsis } = await import('../lib/synopsisSanitizer.js')
    const cleanEn = sanitizeSynopsis(baseAnime.description).text
    setCachedSynopsis(baseAnime.id, cleanEn, 'Asta e Yuno foram abandonados na mesma igreja.', 'pt-BR')

    render(<AnimeDetailDrawer anime={baseAnime} onClose={vi.fn()} />)

    // Exibe texto traduzido (chip no topo e link Ver original abaixo)
    await waitFor(() => {
      expect(screen.getByText('Asta e Yuno foram abandonados na mesma igreja.')).toBeInTheDocument()
    })
    expect(screen.getByText(/traduzido por ia/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ver original/i })).toBeInTheDocument()

    // Alternar para original
    const toggleBtn = screen.getByRole('button', { name: /ver original/i })
    fireEvent.click(toggleBtn)

    expect(screen.getByText(/Asta and Yuno were abandoned/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ver tradução/i })).toBeInTheDocument()

    // Alternar de volta para tradução
    const toggleBackBtn = screen.getByRole('button', { name: /ver tradução/i })
    fireEvent.click(toggleBackBtn)

    expect(screen.getByText('Asta e Yuno foram abandonados na mesma igreja.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /ver original/i })).toBeInTheDocument()
  })

  it('binds genre affinity bar directly to baseTasteScore without mock multipliers', () => {
    const testAnime = {
      ...baseAnime,
      predictedScore: 7.9,
      matchPct: 79,
      baseTasteScore: 7.8,
      communityScore: 8.5,
    }

    render(<AnimeDetailDrawer anime={testAnime} onClose={vi.fn()} />)

    const genreRow = screen.getByTestId('bar-row-genres')
    expect(genreRow).toHaveTextContent('78%')
    expect(genreRow).not.toHaveTextContent('81%')

    const commRow = screen.getByTestId('bar-row-community')
    expect(commRow).toHaveTextContent('85%')
  })

  it('collapses long synopsis with "Ler mais" and expands on click', () => {
    const longSynopsisAnime = {
      ...baseAnime,
      description: 'A'.repeat(300),
    }
    render(<AnimeDetailDrawer anime={longSynopsisAnime} onClose={vi.fn()} />)
    const readMoreBtn = screen.getByText('Ler mais')
    expect(readMoreBtn).toBeInTheDocument()
    fireEvent.click(readMoreBtn)
    expect(screen.getByText('Ler menos')).toBeInTheDocument()
  })

  it('sorts genre chips by specificity and dedupes anchor franchise entries in drawer display', () => {
    const testAnime = {
      ...baseAnime,
      genres: ['Comedy', 'Drama', 'Sports'],
      anchorAnimes: [
        { id: 201, title: 'Cyberpunk: Edgerunners 2', score: 9.0 },
        { id: 202, title: 'Cyberpunk: Edgerunners', score: 10.0 },
        { id: 203, title: 'Steins;Gate', score: 9.5 },
      ],
    }

    render(<AnimeDetailDrawer anime={testAnime} onClose={vi.fn()} />)

    // Chips de gênero devem ordenar Sports primeiro
    const genreRow = screen.getByTestId('bar-row-genres')
    expect(genreRow).toHaveTextContent(/Esportes.*Drama.*Comédia/i)

    // Âncoras deduplicadas por franquia com contagem da franquia
    const anchorList = screen.getByTestId('anchor-animes-list')
    expect(anchorList).toHaveTextContent(/Cyberpunk: Edgerunners ★ 10.0 \(2 obras\)/i)
    expect(anchorList).toHaveTextContent(/Steins;Gate ★ 9.5/i)
  })
})
