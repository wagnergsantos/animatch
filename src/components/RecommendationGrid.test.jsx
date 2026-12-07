import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import RecommendationGrid from './RecommendationGrid.jsx'

describe('RecommendationGrid', () => {
  it('renders loading state correctly when isLoading is true', () => {
    render(<RecommendationGrid isLoading={true} recommendations={[]} />)
    expect(screen.getByText('Calculando suas Recomendações...')).toBeInTheDocument()
  })

  it('renders empty state when recommendations array is empty', () => {
    render(<RecommendationGrid isLoading={false} recommendations={[]} />)
    expect(screen.getByText('Sem recomendações no momento')).toBeInTheDocument()
  })

  it('handles null/undefined recommendations gracefully without throwing hook errors', () => {
    render(<RecommendationGrid isLoading={false} recommendations={null} />)
    expect(screen.getByText('Sem recomendações no momento')).toBeInTheDocument()
  })

  it('renders recommendations grid when items are provided', () => {
    const mockRecs = [
      { id: 1, title: 'Anime 1', predictedScore: 8.5, communityScore: 8.0, coverImage: '' },
      { id: 2, title: 'Anime 2', predictedScore: 9.0, communityScore: 8.8, coverImage: '' },
    ]
    render(<RecommendationGrid isLoading={false} recommendations={mockRecs} />)
    expect(screen.getByText(/Recomendações — O Que Assistir Agora/)).toBeInTheDocument()
    expect(screen.getByText('Anime 1')).toBeInTheDocument()
    expect(screen.getByText('Anime 2')).toBeInTheDocument()
  })

  it('allows state transitions from loading to empty without hook violations', () => {
    const { rerender } = render(<RecommendationGrid isLoading={true} recommendations={[]} />)
    expect(screen.getByText('Calculando suas Recomendações...')).toBeInTheDocument()

    rerender(<RecommendationGrid isLoading={false} recommendations={[]} />)
    expect(screen.getByText('Sem recomendações no momento')).toBeInTheDocument()
  })

  describe('year sorting', () => {
    it('sorts by year_desc using top-level year field', () => {
      const mockRecs = [
        { id: 1, title: 'Older', predictedScore: 8.5, communityScore: 8.0, year: 2015 },
        { id: 2, title: 'Newer', predictedScore: 8.5, communityScore: 8.0, year: 2022 },
        { id: 3, title: 'Middle', predictedScore: 8.5, communityScore: 8.0, year: 2018 },
      ]
      render(<RecommendationGrid isLoading={false} recommendations={mockRecs} sortBy="year_desc" />)
      const titles = screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent)
      expect(titles).toEqual(['Newer', 'Middle', 'Older'])
    })

    it('sorts by year_asc using top-level year field', () => {
      const mockRecs = [
        { id: 1, title: 'Older', predictedScore: 8.5, communityScore: 8.0, year: 2015 },
        { id: 2, title: 'Newer', predictedScore: 8.5, communityScore: 8.0, year: 2022 },
        { id: 3, title: 'Middle', predictedScore: 8.5, communityScore: 8.0, year: 2018 },
      ]
      render(<RecommendationGrid isLoading={false} recommendations={mockRecs} sortBy="year_asc" />)
      const titles = screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent)
      expect(titles).toEqual(['Older', 'Middle', 'Newer'])
    })

    it('resolves year via fallback chain (seasonYear, startDate.year, media.*) when sorting', () => {
      const mockRecs = [
        { id: 1, title: 'ViaSeasonYear', predictedScore: 8.5, communityScore: 8.0, seasonYear: 2016 },
        { id: 2, title: 'ViaStartDate', predictedScore: 8.5, communityScore: 8.0, startDate: { year: 2023 } },
        { id: 3, title: 'ViaMediaYear', predictedScore: 8.5, communityScore: 8.0, media: { year: 2019 } },
      ]
      render(<RecommendationGrid isLoading={false} recommendations={mockRecs} sortBy="year_desc" />)
      const titles = screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent)
      expect(titles).toEqual(['ViaStartDate', 'ViaMediaYear', 'ViaSeasonYear'])
    })

    it('places items without a resolvable year at the end regardless of sort direction', () => {
      const mockRecs = [
        { id: 1, title: 'NoYear', predictedScore: 9.9, communityScore: 9.9 },
        { id: 2, title: 'HasYear', predictedScore: 8.5, communityScore: 8.0, year: 2020 },
      ]
      render(<RecommendationGrid isLoading={false} recommendations={mockRecs} sortBy="year_asc" />)
      const titles = screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent)
      expect(titles).toEqual(['HasYear', 'NoYear'])
    })
  })

  describe('title sorting', () => {
    it('sorts by title (A-Z) alphabetically', () => {
      const mockRecs = [
        { id: 1, title: 'Zeta', predictedScore: 8.5, communityScore: 8.0 },
        { id: 2, title: 'Alpha', predictedScore: 8.5, communityScore: 8.0 },
        { id: 3, title: 'Beta', predictedScore: 8.5, communityScore: 8.0 },
      ]
      render(<RecommendationGrid isLoading={false} recommendations={mockRecs} sortBy="title" />)
      const titles = screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent)
      expect(titles).toEqual(['Alpha', 'Beta', 'Zeta'])
    })

    it('sorts case-insensitively (localeCompare default behavior)', () => {
      const mockRecs = [
        { id: 1, title: 'anime', predictedScore: 8.5, communityScore: 8.0 },
        { id: 2, title: 'Anime', predictedScore: 8.5, communityScore: 8.0 },
        { id: 3, title: 'Beta', predictedScore: 8.5, communityScore: 8.0 },
      ]
      render(<RecommendationGrid isLoading={false} recommendations={mockRecs} sortBy="title" />)
      const titles = screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent)
      // localeCompare in most locales sorts case-insensitively
      expect(titles[0]).toMatch(/^(anime|Anime)$/)
      expect(titles[1]).toMatch(/^(anime|Anime)$/)
      expect(titles[2]).toBe('Beta')
    })
  })

  it('renders AnimeRow components when viewMode is list', () => {
    const mockRecs = [
      { id: 1, title: 'List Anime 1', predictedScore: 8.5, communityScore: 8.0, coverImage: '' },
      { id: 2, title: 'List Anime 2', predictedScore: 9.0, communityScore: 8.8, coverImage: '' },
    ]
    render(<RecommendationGrid isLoading={false} recommendations={mockRecs} viewMode="list" />)
    const rows = screen.getAllByTestId('anime-row')
    expect(rows).toHaveLength(2)
  })

  it('announces filtered recommendations count in aria-live region (WCAG B4)', () => {
    const mockRecs = [
      { id: 1, title: 'Anime 1', predictedScore: 8.5, coverImage: '' },
      { id: 2, title: 'Anime 2', predictedScore: 9.0, coverImage: '' },
    ]
    const { container, rerender } = render(<RecommendationGrid isLoading={false} recommendations={mockRecs} />)
    const liveRegion = container.querySelector('[aria-live="polite"]')
    expect(liveRegion).toBeInTheDocument()
    expect(liveRegion).toHaveAttribute('aria-atomic', 'true')
    expect(liveRegion).toHaveTextContent('2 recomendações encontradas')

    rerender(<RecommendationGrid isLoading={false} recommendations={mockRecs} isLoadingMore={true} />)
    expect(liveRegion).toHaveTextContent('Atualizando recomendações...')
  })

  it('renders load more button when items exceed initialBatchSize and reveals more on click', () => {
    const mockRecs = Array.from({ length: 30 }, (_, i) => ({
      id: i + 1,
      title: `Anime #${i.toString().padStart(3, '0')} Unique`,
      predictedScore: 8.0,
      communityScore: 7.5,
    }))
    render(<RecommendationGrid isLoading={false} recommendations={mockRecs} initialBatchSize={24} />)

    const loadMoreBtn = screen.getByTestId('load-more-btn')
    expect(loadMoreBtn).toBeInTheDocument()
    expect(loadMoreBtn).toHaveTextContent(/Mostrar mais/i)

    // Inicialmente mostra 24 cards
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(24)

    // Clica para carregar o restante
    fireEvent.click(loadMoreBtn)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(30)
    expect(screen.queryByTestId('load-more-btn')).not.toBeInTheDocument()
  })

  describe('franchise grouping', () => {
    const franchiseRecs = [
      { id: 101, title: 'Made in Abyss', predictedScore: 8.8, communityScore: 8.5 },
      { id: 102, title: 'Steins;Gate', predictedScore: 8.7, communityScore: 9.0 },
      { id: 103, title: 'Made in Abyss: Golden City of the Scorching Sun', predictedScore: 8.4, communityScore: 8.6 },
    ]

    it('groups franchise sequels under the root entry and toggles expansion inline', () => {
      render(<RecommendationGrid isLoading={false} recommendations={franchiseRecs} sortBy="predicted" />)

      // Header com grupos indica quantidade de recomendações e total de animes
      const headerTitle = screen.getByRole('heading', { level: 2 })
      expect(headerTitle).toHaveTextContent(/2 recomendações, 3 animes no total/i)

      // Inicialmente, apenas Made in Abyss e Steins;Gate estão no nível raiz
      const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
      expect(headings).toEqual(['Made in Abyss', 'Steins;Gate'])

      // O card de Made in Abyss deve exibir o pill de franquia "+1 na franquia" com aria-controls
      const toggleBtn = screen.getByTestId('franchise-toggle-btn')
      expect(toggleBtn).toBeInTheDocument()
      expect(toggleBtn).toHaveTextContent(/\+1 na franquia/i)
      expect(toggleBtn).toHaveAttribute('aria-controls', 'franchise-children-101')

      // Clicar no botão expande a sequência inline
      fireEvent.click(toggleBtn)
      expect(document.getElementById('franchise-children-101')).toBeInTheDocument()

      const expandedHeadings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
      expect(expandedHeadings).toEqual([
        'Made in Abyss',
        'Made in Abyss: Golden City of the Scorching Sun',
        'Steins;Gate',
      ])
      expect(toggleBtn).toHaveTextContent(/Ocultar 1 da franquia/i)

      // Clicar novamente recolhe
      fireEvent.click(toggleBtn)
      const collapsedHeadings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
      expect(collapsedHeadings).toEqual(['Made in Abyss', 'Steins;Gate'])
    })

    it('paginates by franchise group instead of raw entries', () => {
      const recs = [
        { id: 1, title: 'Series A', predictedScore: 9.0 },
        { id: 2, title: 'Series A Season 2', predictedScore: 8.9 },
        { id: 3, title: 'Series B', predictedScore: 8.5 },
        { id: 4, title: 'Series B Movie', predictedScore: 8.0 },
      ]

      render(
        <RecommendationGrid
          isLoading={false}
          recommendations={recs}
          sortBy="predicted"
          initialBatchSize={1}
        />
      )

      // Com batchSize = 1, mostra apenas a raiz do primeiro grupo
      const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
      expect(headings).toEqual(['Series A'])

      const loadMoreBtn = screen.getByTestId('load-more-btn')
      expect(loadMoreBtn).toBeInTheDocument()

      fireEvent.click(loadMoreBtn)
      const afterLoadHeadings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
      expect(afterLoadHeadings).toEqual(['Series A', 'Series B'])
    })

    it('disables franchise grouping when isFiltered is true', () => {
      render(
        <RecommendationGrid
          isLoading={false}
          recommendations={franchiseRecs}
          sortBy="predicted"
          isFiltered={true}
        />
      )

      const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
      expect(headings).toHaveLength(3)
      expect(screen.queryByTestId('franchise-toggle-btn')).not.toBeInTheDocument()
    })

    it('disables franchise grouping when sortBy is manual (e.g. community)', () => {
      render(
        <RecommendationGrid
          isLoading={false}
          recommendations={franchiseRecs}
          sortBy="community"
        />
      )

      const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
      expect(headings).toHaveLength(3)
      expect(screen.queryByTestId('franchise-toggle-btn')).not.toBeInTheDocument()
    })

    it('passes onFilterSimilar down to anime cards and triggers callback', () => {
      const onFilterSimilar = vi.fn()
      const recs = [
        { id: 10, title: 'Anime 10', predictedScore: 8.5, genres: ['Action'] }
      ]
      render(
        <RecommendationGrid
          isLoading={false}
          recommendations={recs}
          onFilterSimilar={onFilterSimilar}
        />
      )

      const btn = screen.getByTestId('anime-card-similar-btn')
      expect(btn).toBeInTheDocument()
      fireEvent.click(btn)
      expect(onFilterSimilar).toHaveBeenCalledTimes(1)
      expect(onFilterSimilar).toHaveBeenCalledWith(expect.objectContaining({ id: 10 }))
    })
  })

  describe('Feed Modes and Navigation (Fase 5)', () => {
    const mockRecsWithAnchors = [
      {
        id: 1,
        title: 'Top Pick 1',
        predictedScore: 9.8,
        communityScore: 8.8,
        anchorAnimes: [{ id: 101, title: 'Steins;Gate', score: 9.5 }],
      },
      {
        id: 2,
        title: 'Top Pick 2',
        predictedScore: 9.4,
        communityScore: 8.5,
        anchorAnimes: [{ id: 101, title: 'Steins;Gate', score: 9.5 }],
      },
      {
        id: 3,
        title: 'Top Pick 3',
        predictedScore: 9.1,
        communityScore: 8.2,
        anchorAnimes: [{ id: 102, title: 'Fullmetal Alchemist', score: 9.0 }],
      },
      {
        id: 4,
        title: 'Remaining 1',
        predictedScore: 8.7,
        communityScore: 8.0,
        anchorAnimes: [{ id: 101, title: 'Steins;Gate', score: 9.5 }],
      },
      {
        id: 5,
        title: 'Remaining 2',
        predictedScore: 8.3,
        communityScore: 7.8,
        anchorAnimes: [{ id: 101, title: 'Steins;Gate', score: 9.5 }],
      },
      {
        id: 6,
        title: 'Remaining 3',
        predictedScore: 8.0,
        communityScore: 7.5,
        anchorAnimes: [{ id: 102, title: 'Fullmetal Alchemist', score: 9.0 }],
      },
    ]

    it('renders segmented control buttons and triggers onFeedModeChange', () => {
      const onFeedModeChange = vi.fn()
      render(
        <RecommendationGrid
          recommendations={mockRecsWithAnchors}
          feedMode="foryou"
          onFeedModeChange={onFeedModeChange}
        />
      )

      expect(screen.getByTestId('feed-views-bar')).toBeInTheDocument()
      const foryouBtn = screen.getByTestId('feed-mode-foryou')
      const pureBtn = screen.getByTestId('feed-mode-pure')
      const seasonBtn = screen.getByTestId('feed-mode-season')

      expect(foryouBtn).toHaveAttribute('aria-selected', 'true')
      expect(pureBtn).toHaveAttribute('aria-selected', 'false')

      fireEvent.click(pureBtn)
      expect(onFeedModeChange).toHaveBeenCalledWith('pure')

      fireEvent.click(seasonBtn)
      expect(onFeedModeChange).toHaveBeenCalledWith('season')
    })

    it('renders curated feed with top picks, anchor carousel, and remaining grid in foryou mode', () => {
      render(
        <RecommendationGrid
          recommendations={mockRecsWithAnchors}
          feedMode="foryou"
        />
      )

      // Top Picks (landscape)
      const topPicksGrid = screen.getByTestId('top-picks-grid')
      expect(topPicksGrid).toBeInTheDocument()
      expect(screen.getByText('Recomendações em Destaque')).toBeInTheDocument()
      expect(screen.getByText('Top Pick 1')).toBeInTheDocument()

      // Anchor Carousel
      expect(screen.getByText('Porque você amou Steins;Gate')).toBeInTheDocument()
      expect(screen.getByText('★ 9.5 no seu histórico')).toBeInTheDocument()

      // Remaining Grid
      expect(screen.getByText('Explorar todos da lista planejada')).toBeInTheDocument()
    })

    it('renders standard direct ranking in pure mode with pureTitle header and without carousels or top-picks grid', () => {
      render(
        <RecommendationGrid
          recommendations={mockRecsWithAnchors}
          feedMode="pure"
        />
      )

      expect(screen.queryByTestId('top-picks-grid')).not.toBeInTheDocument()
      expect(screen.queryByTestId('row-carousel')).not.toBeInTheDocument()
      expect(screen.getByText(/Todos os títulos por afinidade prevista/)).toBeInTheDocument()
      expect(screen.getByText('Top Pick 1')).toBeInTheDocument()
      expect(screen.getByText('Remaining 2')).toBeInTheDocument()
    })

    it('supports franchise expansion inside anchor shelves in foryou mode', () => {
      const mockWithShelfFranchise = [
        { id: 1, title: 'Top 1', predictedScore: 9.9, anchorAnimes: [{ id: 10, title: 'Hero' }] },
        { id: 2, title: 'Top 2', predictedScore: 9.8, anchorAnimes: [{ id: 10, title: 'Hero' }] },
        { id: 3, title: 'Top 3', predictedScore: 9.7, anchorAnimes: [{ id: 10, title: 'Hero' }] },
        { id: 4, title: 'Hero Saga', predictedScore: 9.0, anchorAnimes: [{ id: 10, title: 'Hero', score: 9.0 }] },
        { id: 5, title: 'Hero Saga Season 2', predictedScore: 8.8, anchorAnimes: [{ id: 10, title: 'Hero', score: 9.0 }] },
        { id: 6, title: 'Hero Gaiden', predictedScore: 8.5, anchorAnimes: [{ id: 10, title: 'Hero', score: 9.0 }] },
      ]

      render(
        <RecommendationGrid
          recommendations={mockWithShelfFranchise}
          feedMode="foryou"
          isGroupFranchisesEnabled={true}
        />
      )

      expect(screen.getByRole('heading', { name: 'Porque você amou Hero' })).toBeInTheDocument()
      const toggleBtns = screen.getAllByTestId('franchise-toggle-btn')
      expect(toggleBtns.length).toBeGreaterThan(0)
      expect(screen.queryByText('Hero Saga Season 2')).not.toBeInTheDocument()

      fireEvent.click(toggleBtns[0])
      expect(screen.getAllByText('Hero Saga Season 2').length).toBeGreaterThan(0)
    })

    it('renders seasonal notices and handles empty state in season mode', () => {
      const { rerender } = render(
        <RecommendationGrid
          recommendations={mockRecsWithAnchors}
          feedMode="season"
        />
      )

      expect(screen.getByText(/Da sua lista em exibição na temporada/)).toBeInTheDocument()
      expect(screen.getByText('Títulos da sua lista de interesse (PTW) em exibição na temporada atual.')).toBeInTheDocument()

      rerender(
        <RecommendationGrid
          recommendations={[]}
          feedMode="season"
        />
      )

      expect(screen.getByText('Nenhum anime da sua lista de interesse está em exibição nesta temporada.')).toBeInTheDocument()
    })

    it('renders responsive skeletons for both landscape top picks and portrait grid in foryou mode', () => {
      render(
        <RecommendationGrid
          isLoading={true}
          recommendations={[]}
          feedMode="foryou"
        />
      )

      const skeletons = screen.getAllByTestId('skeleton')
      expect(skeletons).toHaveLength(9)

      const topPickSkeletons = skeletons.filter((s) => s.getAttribute('data-variant') === 'landscape')
      const gridSkeletons = skeletons.filter((s) => s.getAttribute('data-variant') === 'portrait')

      expect(topPickSkeletons).toHaveLength(3)
      expect(gridSkeletons).toHaveLength(6)
    })

    it('renders portrait skeletons in pure mode', () => {
      render(
        <RecommendationGrid
          isLoading={true}
          recommendations={[]}
          feedMode="pure"
        />
      )

      const skeletons = screen.getAllByTestId('skeleton')
      expect(skeletons).toHaveLength(8)
      skeletons.forEach((s) => {
        expect(s.getAttribute('data-variant')).toBe('portrait')
      })
    })

    it('supports franchise expansion in top picks grid with landscape cards', () => {
      const recsWithTopFranchise = [
        { id: 1, title: 'Attack on Titan', predictedScore: 9.9 },
        { id: 2, title: 'Attack on Titan Season 2', predictedScore: 9.2 },
        { id: 3, title: 'Top Pick 2', predictedScore: 9.5 },
        { id: 4, title: 'Top Pick 3', predictedScore: 9.4 },
      ]

      render(
        <RecommendationGrid
          recommendations={recsWithTopFranchise}
          feedMode="foryou"
          isGroupFranchisesEnabled={true}
        />
      )

      const toggleBtn = screen.getByTestId('franchise-toggle-btn')
      expect(toggleBtn).toBeInTheDocument()
      expect(screen.queryByText('Attack on Titan Season 2')).not.toBeInTheDocument()

      fireEvent.click(toggleBtn)
      expect(screen.getByText('Attack on Titan Season 2')).toBeInTheDocument()
      const childBadge = screen.getByText('Franquia')
      expect(childBadge).toBeInTheDocument()

      fireEvent.click(toggleBtn)
      expect(screen.queryByText('Attack on Titan Season 2')).not.toBeInTheDocument()
    })
  })

  describe('diversity reorder callback (#38)', () => {
    const repetitiveRecs = [
      { id: 1, title: 'Action 1', predictedScore: 9.5, communityScore: 8.5, genres: ['Action', 'Adventure'] },
      { id: 2, title: 'Action 2', predictedScore: 9.45, communityScore: 8.4, genres: ['Action', 'Adventure'] },
      { id: 3, title: 'Action 3', predictedScore: 9.4, communityScore: 8.3, genres: ['Action', 'Adventure'] },
      { id: 4, title: 'Slice of Life 1', predictedScore: 9.35, communityScore: 8.6, genres: ['Slice of Life', 'Comedy'] },
    ]

    it('notifies onDidReorder(false) when diversity is disabled', () => {
      const onDidReorder = vi.fn()
      render(
        <RecommendationGrid
          isLoading={false}
          recommendations={repetitiveRecs}
          sortBy="predicted"
          enableDiversity={false}
          onDidReorder={onDidReorder}
        />
      )
      expect(onDidReorder).toHaveBeenCalledWith(false)
    })

    it('notifies onDidReorder(true) when diversity reorders recommendations and resets on empty list', () => {
      const onDidReorder = vi.fn()
      const { rerender } = render(
        <RecommendationGrid
          isLoading={false}
          recommendations={repetitiveRecs}
          sortBy="predicted"
          enableDiversity={true}
          onDidReorder={onDidReorder}
        />
      )
      expect(onDidReorder).toHaveBeenCalledWith(true)

      rerender(
        <RecommendationGrid
          isLoading={false}
          recommendations={[]}
          sortBy="predicted"
          enableDiversity={true}
          onDidReorder={onDidReorder}
        />
      )
      expect(onDidReorder).toHaveBeenLastCalledWith(false)
    })
  })
})




