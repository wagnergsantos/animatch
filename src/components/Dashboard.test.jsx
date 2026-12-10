import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import Dashboard from './Dashboard.jsx'
import { useEnsembleData } from '../hooks/useEnsembleData.js'
import { scheduleCloudAnimeListSync } from '../cache/cloudListSync.js'

vi.mock('../cache/cloudListSync.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    scheduleCloudAnimeListSync: vi.fn().mockResolvedValue(true),
  }
})

vi.mock('../hooks/useEnsembleData.js', () => ({
  useEnsembleData: vi.fn(() => ({
    entriesByProvider: {},
    consolidatedEntries: [],
    failedProviders: [],
    isLoading: false,
    refetch: vi.fn(),
  })),
}))



const mockEntries = [
  { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'A', english: 'A' }, genres: ['Adventure', 'Fantasy'] } },
  { status: 'COMPLETED', score: 8, media: { id: 2, title: { romaji: 'B', english: 'B' }, genres: ['Adventure', 'Drama'] } },
  { status: 'COMPLETED', score: 5, media: { id: 3, title: { romaji: 'C', english: 'C' }, genres: ['Action'] } },
  { status: 'COMPLETED', score: 4, media: { id: 4, title: { romaji: 'D', english: 'D' }, genres: ['Action'] } },
  { status: 'PLANNING', media: { id: 10, title: { romaji: 'Made in Abyss', english: 'Made in Abyss' }, genres: ['Adventure'], averageScore: 84, siteUrl: 'https://anilist.co/anime/10' } },
  { status: 'PLANNING', media: { id: 11, title: { romaji: 'Steins;Gate', english: 'Steins;Gate' }, genres: ['Drama'], averageScore: 91, siteUrl: 'https://anilist.co/anime/11' } },
]

describe('Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useEnsembleData.mockReturnValue({
      entriesByProvider: {},
      consolidatedEntries: [],
      failedProviders: [],
      isLoading: false,
      refetch: vi.fn(),
    })
  })

  it('renders the provider badge and profile link correctly', () => {
    render(<Dashboard username="testuser" provider="kitsu" />)
    const kitsuLink = screen.getByRole('link', { name: /testuser \(Kitsu\)/i })
    expect(kitsuLink).toHaveAttribute('href', 'https://kitsu.app/users/testuser')
    expect(kitsuLink).toHaveAttribute('target', '_blank')

    render(<Dashboard username="testuser2" provider="anilist" />)
    const anilistLink = screen.getByRole('link', { name: /testuser2 \(AniList\)/i })
    expect(anilistLink).toHaveAttribute('href', 'https://anilist.co/user/testuser2')

    render(<Dashboard username="testuser3" provider="mal" />)
    const malLink = screen.getByRole('link', { name: /testuser3 \(MyAnimeList\)/i })
    expect(malLink).toHaveAttribute('href', 'https://myanimelist.net/profile/testuser3')
  })




  it('renders the username in the header', () => {
    render(
      <Dashboard
        allEntries={mockEntries}
        username="testuser"
        onLogout={() => {}}
      />
    )

    expect(screen.getByText('testuser')).toBeInTheDocument()
  })

  it('does not render TasteProfile bar and renders genre filter with affinity score sort', async () => {
    render(
      <Dashboard
        allEntries={mockEntries}
        username="testuser"
        onLogout={() => {}}
      />
    )

    await waitFor(() => {
      expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument()
    })

    expect(screen.queryByText(/O que você mais gosta\?/i)).not.toBeInTheDocument()

    const sortBtn = screen.getByRole('button', { name: /Alternar para ordem alfabética/i })
    expect(sortBtn).toBeInTheDocument()

    const options = screen.getAllByRole('option')
    const adventureOption = options.find((opt) => opt.value === 'Adventure')
    expect(adventureOption).toBeDefined()
    expect(adventureOption.textContent).toMatch(/(Adventure|Aventura) ★ \d+\.\d{2} \(1\)/)
  })

  it('toggles genre sort mode in Dashboard FilterBar between score and alphabetical', async () => {
    render(<Dashboard allEntries={mockEntries} username="testuser" onLogout={() => {}} />)

    await waitFor(() => {
      expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument()
    })

    const sortBtn = screen.getByRole('button', { name: /Alternar para ordem alfabética/i })
    fireEvent.click(sortBtn)

    expect(screen.getByRole('button', { name: /Alternar para ordem por afinidade/i })).toBeInTheDocument()
  })

  it('renders recommendation cards, opens modal on card click and opens AniList on quick button click', async () => {
    window.open = vi.fn()
    render(<Dashboard allEntries={mockEntries} username="testuser" onLogout={vi.fn()} />)
    
    // Wait for the skeleton to disappear
    await waitFor(() => {
      expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument()
    })

    expect(screen.getByText('Steins;Gate')).toBeInTheDocument()

    const article = screen.getByText('Made in Abyss').closest('article')
    fireEvent.click(article)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    const quickBtn = article.querySelector('[data-testid="anime-card-quick-link"]')
    fireEvent.click(quickBtn)
    expect(window.open).toHaveBeenCalledWith('https://anilist.co/anime/10', '_blank', 'noopener,noreferrer')
  })

  it('calls onLogout when the logout button is clicked in the settings tab', () => {
    const onLogout = vi.fn()
    render(
      <Dashboard
        allEntries={mockEntries}
        username="testuser"
        onLogout={onLogout}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /configurações/i }))
    fireEvent.click(screen.getByRole('button', { name: /trocar de conta/i }))

    expect(onLogout).toHaveBeenCalled()
  })

  it('renders force refresh button in settings page and calls onRefresh when clicked', () => {
    const onRefresh = vi.fn()
    render(
      <Dashboard
        allEntries={mockEntries}
        username="testuser"
        onLogout={vi.fn()}
        onRefresh={onRefresh}
        isLoading={false}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /configurações/i }))
    const refreshButton = screen.getByRole('button', { name: /sincronizar anilist/i })
    expect(refreshButton).toBeInTheDocument()
    expect(refreshButton).not.toBeDisabled()

    fireEvent.click(refreshButton)
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('disables force refresh button and shows updating state when isLoading is true', () => {
    render(
      <Dashboard
        allEntries={mockEntries}
        username="testuser"
        onLogout={vi.fn()}
        onRefresh={vi.fn()}
        isLoading={true}
      />
    )

    fireEvent.click(screen.getByRole('button', { name: /configurações/i }))
    const refreshButton = screen.getByRole('button', { name: /sincronizando com anilist/i })
    expect(refreshButton).toBeInTheDocument()
    expect(refreshButton).toBeDisabled()
  })

  it('renders the settings tab in the navigation and allows switching between tabs', () => {
    render(<Dashboard allEntries={mockEntries} username="testuser" onLogout={() => {}} />)
    const settingsTabBtn = screen.getByRole('button', { name: /configurações/i })
    expect(settingsTabBtn).toBeInTheDocument()

    // Click settings tab -> SettingsPage sections rendered
    fireEvent.click(settingsTabBtn)
    expect(screen.getByRole('heading', { name: /Contas Vinculadas/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Streaming.*Assinaturas/i })).toBeInTheDocument()

    // Click recommendations tab -> returns to recommendation view
    const recTabBtn = screen.getByRole('button', { name: /recomendações/i })
    fireEvent.click(recTabBtn)
    expect(screen.queryByRole('heading', { name: /Contas Vinculadas/i })).not.toBeInTheDocument()
  })



  it('extracts dynamic genres from planning entries and renders them in filter bar', () => {
    const customEntries = [
      { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'A' }, genres: ['Action'] } },
      { status: 'PLANNING', media: { id: 10, title: { romaji: 'Cyberpunk Edgerunners' }, genres: ['Cyberpunk'], averageScore: 80 } },
      { status: 'PLANNING', media: { id: 11, title: { romaji: 'Gundam' }, genres: ['Mecha'], averageScore: 90 } },
    ]

    render(
      <Dashboard
        allEntries={customEntries}
        username="testuser"
        onLogout={vi.fn()}
      />
    )

    expect(screen.getByRole('option', { name: /Cyberpunk/ })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /Mecha/ })).toBeInTheDocument()
  })

  it('renders filter bar genres with planning counts', () => {
    const mockEntries = [
      { id: 1, status: 'PLANNING', media: { id: 1, title: { romaji: 'Anime 1' }, genres: ['Action', 'Comedy'], averageScore: 80 } },
      { id: 2, status: 'PLANNING', media: { id: 2, title: { romaji: 'Anime 2' }, genres: ['Action'], averageScore: 75 } },
      { id: 3, status: 'COMPLETED', media: { id: 3, title: { romaji: 'Anime 3' }, genres: ['Drama'] } },
    ]

    render(<Dashboard allEntries={mockEntries} username="testuser" />)

    expect(screen.getByRole('option', { name: /Todos os Gêneros \(2\)/i })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /(Ação|Action) \(2\)/i })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: /(Comédia|Comedy) \(1\)/i })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Drama/i })).not.toBeInTheDocument()
  })

  it('filters recommendations by selected year including NONE', async () => {
    const customEntries = [
      { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'A' }, genres: ['Action'] } },
      { status: 'PLANNING', media: { id: 10, title: { romaji: 'Anime 2024' }, seasonYear: 2024, genres: ['Action'], averageScore: 80 } },
      { status: 'PLANNING', media: { id: 11, title: { romaji: 'Anime 2020' }, startDate: { year: 2020 }, genres: ['Action'], averageScore: 90 } },
      { status: 'PLANNING', media: { id: 12, title: { romaji: 'Anime No Year' }, genres: ['Action'], averageScore: 85 } },
    ]

    render(
      <Dashboard
        allEntries={customEntries}
        username="testuser"
        onLogout={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Anime 2024')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /^Filtros/ }))
    const yearSelect = screen.getByDisplayValue('Todos os Anos')
    
    // Filter by year 2024
    fireEvent.change(yearSelect, { target: { value: '2024' } })
    expect(screen.getByText('Anime 2024')).toBeInTheDocument()
    expect(screen.queryByText('Anime 2020')).not.toBeInTheDocument()
    expect(screen.queryByText('Anime No Year')).not.toBeInTheDocument()

    // Filter by NONE
    fireEvent.change(yearSelect, { target: { value: 'NONE' } })
    expect(screen.getByText('Anime No Year')).toBeInTheDocument()
    expect(screen.queryByText('Anime 2024')).not.toBeInTheDocument()
    expect(screen.queryByText('Anime 2020')).not.toBeInTheDocument()
  })

  it('sorts recommendations by year_desc and year_asc placing entries without year last', async () => {
    const customEntries = [
      { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'A' }, genres: ['Action'] } },
      { status: 'PLANNING', media: { id: 10, title: { romaji: 'Anime 2024' }, seasonYear: 2024, genres: ['Action'], averageScore: 80 } },
      { status: 'PLANNING', media: { id: 11, title: { romaji: 'Anime 2020' }, startDate: { year: 2020 }, genres: ['Action'], averageScore: 90 } },
      { status: 'PLANNING', media: { id: 12, title: { romaji: 'Anime No Year' }, genres: ['Action'], averageScore: 85 } },
    ]

    render(
      <Dashboard
        allEntries={customEntries}
        username="testuser"
        onLogout={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Anime 2024')).toBeInTheDocument()
    })

    const sortSelect = screen.getByDisplayValue('Score previsto')

    // Sort by year_desc
    fireEvent.change(sortSelect, { target: { value: 'year_desc' } })
    let titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(titles).toEqual(['Anime 2024', 'Anime 2020', 'Anime No Year'])

    // Sort by year_asc
    fireEvent.change(sortSelect, { target: { value: 'year_asc' } })
    titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(titles).toEqual(['Anime 2020', 'Anime 2024', 'Anime No Year'])
  })

  it('sorts recommendations by predictedScore as secondary sort when entries share same year or have no year', async () => {
    const customEntries = [
      { status: 'COMPLETED', score: 10, media: { id: 1, title: { romaji: 'Action Fav' }, genres: ['Action'] } },
      { status: 'COMPLETED', score: 2, media: { id: 2, title: { romaji: 'Drama Low' }, genres: ['Drama'] } },
      { status: 'PLANNING', media: { id: 10, title: { romaji: 'Anime 2024 Low' }, seasonYear: 2024, genres: ['Drama'], averageScore: 50 } },
      { status: 'PLANNING', media: { id: 11, title: { romaji: 'Anime 2024 High' }, seasonYear: 2024, genres: ['Action'], averageScore: 90 } },
      { status: 'PLANNING', media: { id: 12, title: { romaji: 'Anime No Year Low' }, genres: ['Drama'], averageScore: 50 } },
      { status: 'PLANNING', media: { id: 13, title: { romaji: 'Anime No Year High' }, genres: ['Action'], averageScore: 90 } },
    ]

    render(
      <Dashboard
        allEntries={customEntries}
        username="testuser"
        onLogout={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Anime 2024 High')).toBeInTheDocument()
    })

    const sortSelect = screen.getByDisplayValue('Score previsto')

    // Sort by year_desc
    fireEvent.change(sortSelect, { target: { value: 'year_desc' } })
    let titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(titles).toEqual(['Anime 2024 High', 'Anime 2024 Low', 'Anime No Year High', 'Anime No Year Low'])

    // Sort by year_asc
    fireEvent.change(sortSelect, { target: { value: 'year_asc' } })
    titles = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(titles).toEqual(['Anime 2024 High', 'Anime 2024 Low', 'Anime No Year High', 'Anime No Year Low'])
  })

  it('resolves year from all 6 possible properties (year, seasonYear, startDate.year, media.year, media.seasonYear, media.startDate.year)', async () => {
    const customEntries = [
      { status: 'COMPLETED', score: 9, media: { id: 99, title: { romaji: 'Comp' }, genres: ['Action'] } },
      { status: 'PLANNING', year: 2025, media: { id: 1, title: { romaji: 'Anime Prop Year' }, genres: ['Action'], averageScore: 80 } },
      { status: 'PLANNING', seasonYear: 2024, media: { id: 2, title: { romaji: 'Anime Prop SeasonYear' }, genres: ['Action'], averageScore: 80 } },
      { status: 'PLANNING', startDate: { year: 2023 }, media: { id: 3, title: { romaji: 'Anime Prop StartDate' }, genres: ['Action'], averageScore: 80 } },
      { status: 'PLANNING', media: { id: 4, title: { romaji: 'Anime Media Year' }, year: 2022, genres: ['Action'], averageScore: 80 } },
      { status: 'PLANNING', media: { id: 5, title: { romaji: 'Anime Media SeasonYear' }, seasonYear: 2021, genres: ['Action'], averageScore: 80 } },
      { status: 'PLANNING', media: { id: 6, title: { romaji: 'Anime Media StartDate' }, startDate: { year: 2020 }, genres: ['Action'], averageScore: 80 } },
    ]

    render(
      <Dashboard
        allEntries={customEntries}
        username="testuser"
        onLogout={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Anime Prop Year')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /^Filtros/ }))
    const yearSelect = screen.getByDisplayValue('Todos os Anos')
    const options = Array.from(yearSelect.querySelectorAll('option')).map((opt) => opt.value)

    expect(options).toEqual(['ALL', 'NONE', '2025', '2024', '2023', '2022', '2021', '2020'])

    // Filter by year 2025 (from entry.year)
    fireEvent.change(yearSelect, { target: { value: '2025' } })
    expect(screen.getByText('Anime Prop Year')).toBeInTheDocument()
    expect(screen.queryByText('Anime Prop SeasonYear')).not.toBeInTheDocument()

    // Filter by year 2022 (from entry.media.year)
    fireEvent.change(yearSelect, { target: { value: '2022' } })
    expect(screen.getByText('Anime Media Year')).toBeInTheDocument()
    expect(screen.queryByText('Anime Prop Year')).not.toBeInTheDocument()
  })

  it("filters recommendations by seasonal filter when isSeasonOnly toggle is enabled", async () => {
    const currentYear = new Date().getFullYear()
    const customEntries = [
      { status: "COMPLETED", score: 9, media: { id: 1, title: { romaji: "A" }, genres: ["Action"] } },
      { status: "PLANNING", year: currentYear, media: { id: 10, title: { romaji: "Current Season Anime" }, genres: ["Action"], averageScore: 80 } },
      { status: "PLANNING", year: 2015, media: { id: 11, status: "RELEASING", title: { romaji: "Releasing Anime" }, genres: ["Action"], averageScore: 85 } },
      { status: "PLANNING", year: 2010, media: { id: 12, status: "FINISHED", title: { romaji: "Old Finished Anime" }, genres: ["Action"], averageScore: 90 } },
    ]

    render(
      <Dashboard
        allEntries={customEntries}
        username="testuser"
        onLogout={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(screen.getByText("Current Season Anime")).toBeInTheDocument()
    })

    expect(screen.getByText("Releasing Anime")).toBeInTheDocument()
    expect(screen.getByText("Old Finished Anime")).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Filtros/ }))
    const seasonCheckbox = screen.getByLabelText(/Apenas da Temporada/i)
    fireEvent.click(seasonCheckbox)

    expect(screen.getByText("Current Season Anime")).toBeInTheDocument()
    expect(screen.getByText("Releasing Anime")).toBeInTheDocument()
    expect(screen.queryByText("Old Finished Anime")).not.toBeInTheDocument()
  })
  it('filters recommendations by seasonal filter correctly when year is a string', async () => {
    const currentYear = new Date().getFullYear()
    const customEntries = [
      { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'A' }, genres: ['Action'] } },
      { status: 'PLANNING', media: { id: 10, seasonYear: String(currentYear), title: { romaji: 'String Year Anime' }, genres: ['Action'], averageScore: 80 } },
      { status: 'PLANNING', media: { id: 12, seasonYear: 2010, status: 'FINISHED', title: { romaji: 'Old Anime' }, genres: ['Action'], averageScore: 90 } },
    ]

    render(
      <Dashboard
        allEntries={customEntries}
        username='testuser'
        onLogout={vi.fn()}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('String Year Anime')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /^Filtros/ }))
    const seasonCheckbox = screen.getByLabelText(/Apenas da Temporada/i)
    fireEvent.click(seasonCheckbox)

    expect(screen.getByText('String Year Anime')).toBeInTheDocument()
    expect(screen.queryByText('Old Anime')).not.toBeInTheDocument()
  })

  it('filters recommendations by streaming subscriptions when isStreamingOnly toggle is enabled', async () => {
    const entriesWithStreaming = [
      { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'A' }, genres: ['Action'] } },
      {
        status: 'PLANNING',
        media: {
          id: 10,
          title: { romaji: 'Crunchy Anime' },
          genres: ['Action'],
          averageScore: 85,
          streamingLinks: [{ site: 'Crunchyroll', url: 'https://crunchyroll.com/anime' }],
        },
      },
      {
        status: 'PLANNING',
        media: {
          id: 11,
          title: { romaji: 'Unstreamable Anime' },
          genres: ['Action'],
          averageScore: 80,
          streamingLinks: [],
        },
      },
    ]

    render(<Dashboard allEntries={entriesWithStreaming} username="testuser" onLogout={vi.fn()} />)

    await waitFor(() => {
      expect(screen.getByText('Crunchy Anime')).toBeInTheDocument()
      expect(screen.getByText('Unstreamable Anime')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /^Filtros/ }))
    const streamingCheckbox = screen.getByLabelText(/Somente assinados/i)
    fireEvent.click(streamingCheckbox)

    expect(screen.getByText('Crunchy Anime')).toBeInTheDocument()
    expect(screen.queryByText('Unstreamable Anime')).not.toBeInTheDocument()
  })

  it('renders ProviderTabs when linkedUsernames has >= 2 accounts', () => {
    const linkedUsernames = { anilist: 'alice', mal: 'bob', kitsu: '' }
    useEnsembleData.mockReturnValue({
      entriesByProvider: { anilist: [], mal: [] },
      consolidatedEntries: [],
      failedProviders: [],
      isLoading: false,
      refetch: vi.fn(),
    })

    render(
      <Dashboard
        username="alice"
        provider="anilist"
        linkedUsernames={linkedUsernames}
      />
    )

    const scopeRegion = screen.getByRole('region', { name: /Escopo de Provedor/i })
    expect(scopeRegion).toBeInTheDocument()
    expect(within(scopeRegion).getByRole('button', { name: /Consolidado \(2\)/i })).toBeInTheDocument()
    expect(within(scopeRegion).getByRole('button', { name: 'AniList' })).toBeInTheDocument()
    expect(within(scopeRegion).getByRole('button', { name: 'MyAnimeList' })).toBeInTheDocument()
    expect(screen.getAllByText(/Consolidado/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByRole('link', { name: /alice \(AniList\)/i })).not.toBeInTheDocument()
  })

  it('does NOT activate ensemble when current username does not match linkedUsernames for active provider', () => {
    const linkedUsernames = { anilist: 'alice', mal: 'bob', kitsu: 'carol' }
    useEnsembleData.mockReturnValue({
      entriesByProvider: { anilist: [], mal: [], kitsu: [] },
      consolidatedEntries: [],
      failedProviders: [],
      isLoading: false,
      refetch: vi.fn(),
    })

    render(
      <Dashboard
        username="stranger_user"
        provider="mal"
        linkedUsernames={linkedUsernames}
      />
    )

    expect(useEnsembleData).toHaveBeenCalledWith(linkedUsernames, { enabled: false })
    expect(screen.queryByRole('region', { name: /Escopo de Provedor/i })).not.toBeInTheDocument()
    expect(screen.getByText('stranger_user')).toBeInTheDocument()
  })

  it('switching scope between ensemble and individual provider updates displayed recommendations', async () => {
    const linkedUsernames = { anilist: 'alice', kitsu: 'alice_kitsu', mal: '' }
    const anilistEntry = {
      status: 'PLANNING',
      media: {
        id: 101,
        title: { romaji: 'Anilist Only Anime' },
        genres: ['Action'],
        averageScore: 85,
        siteUrl: 'https://anilist.co/anime/101',
      },
    }
    const kitsuEntry = {
      status: 'PLANNING',
      media: {
        id: 102,
        title: { romaji: 'Kitsu Only Anime' },
        genres: ['Action'],
        averageScore: 80,
        siteUrl: 'https://kitsu.app/anime/102',
      },
    }
    const consolidated = [anilistEntry, kitsuEntry]

    useEnsembleData.mockReturnValue({
      entriesByProvider: {
        anilist: [anilistEntry],
        kitsu: [kitsuEntry],
      },
      consolidatedEntries: consolidated,
      failedProviders: [],
      isLoading: false,
      refetch: vi.fn(),
    })

    render(
      <Dashboard
        username="alice"
        provider="anilist"
        linkedUsernames={linkedUsernames}
      />
    )

    // Initial scope is ensemble: both recommendations are rendered
    await waitFor(() => {
      expect(screen.getByText('Anilist Only Anime')).toBeInTheDocument()
      expect(screen.getByText('Kitsu Only Anime')).toBeInTheDocument()
    })

    const scopeRegion = screen.getByRole('region', { name: /Escopo de Provedor/i })

    // Switch to Kitsu scope
    const kitsuTab = within(scopeRegion).getByRole('button', { name: /Kitsu/i })
    fireEvent.click(kitsuTab)

    // Now only Kitsu recommendation should be rendered
    expect(screen.getByText('Kitsu Only Anime')).toBeInTheDocument()
    expect(screen.queryByText('Anilist Only Anime')).not.toBeInTheDocument()

    // Header link reflects Kitsu scoped user
    const kitsuLink = screen.getByRole('link', { name: /alice_kitsu \(Kitsu\)/i })
    expect(kitsuLink).toHaveAttribute('href', 'https://kitsu.app/users/alice_kitsu')

    // Switch to AniList scope
    const anilistTab = within(scopeRegion).getByRole('button', { name: /AniList/i })
    fireEvent.click(anilistTab)

    expect(screen.getByText('Anilist Only Anime')).toBeInTheDocument()
    expect(screen.queryByText('Kitsu Only Anime')).not.toBeInTheDocument()

    // Switch back to ensemble scope
    const ensembleTab = within(scopeRegion).getByRole('button', { name: /Consolidado \(2\)/i })
    fireEvent.click(ensembleTab)

    expect(screen.getByText('Anilist Only Anime')).toBeInTheDocument()
    expect(screen.getByText('Kitsu Only Anime')).toBeInTheDocument()
  })

  it('displays multi-presence badges without artificial score boost when activeScope is ensemble', async () => {
    const linkedUsernames = { anilist: 'alice', mal: 'alice_mal', kitsu: '' }
    const sharedAnime = {
      id: 201,
      status: 'PLANNING',
      planningProviders: ['anilist', 'mal'],
      sourceProviders: ['anilist', 'mal'],
      media: {
        id: 201,
        title: { romaji: 'Cross-Platform Anime' },
        genres: ['Sci-Fi'],
        averageScore: 80,
      },
    }
    const singleAnime = {
      id: 202,
      status: 'PLANNING',
      planningProviders: ['anilist'],
      sourceProviders: ['anilist'],
      media: {
        id: 202,
        title: { romaji: 'Single Provider Anime' },
        genres: ['Sci-Fi'],
        averageScore: 80,
      },
    }

    useEnsembleData.mockReturnValue({
      entriesByProvider: {
        anilist: [sharedAnime, singleAnime],
        mal: [sharedAnime],
      },
      consolidatedEntries: [sharedAnime, singleAnime],
      failedProviders: [],
      isLoading: false,
      refetch: vi.fn(),
    })

    render(
      <Dashboard
        username="alice"
        provider="anilist"
        linkedUsernames={linkedUsernames}
      />
    )

    await waitFor(() => {
      expect(screen.getByText('Cross-Platform Anime')).toBeInTheDocument()
      expect(screen.getByText('Single Provider Anime')).toBeInTheDocument()
    })

    // In ensemble mode, Cross-Platform Anime displays its presence badge with provider chips without artificial score boost
    const badgeContainer = screen.getByTestId('card-provider-badges')
    expect(badgeContainer).toBeInTheDocument()
    expect(badgeContainer).toHaveAttribute('title', expect.stringContaining('AniList'))
    expect(within(badgeContainer).getByText('AniList')).toBeInTheDocument()
    expect(within(badgeContainer).getByText('MAL')).toBeInTheDocument()

    // Scores remain true without artificial score inflation
    const scores = screen.getAllByText(/(Match|Afinidade)(: 8\.0\/10| 80%)/i)
    expect(scores.length).toBeGreaterThanOrEqual(1)
  })

  it('calls refetchEnsemble when refreshing while activeScope is ensemble', () => {
    const linkedUsernames = { anilist: 'alice', mal: 'alice_mal', kitsu: '' }
    const refetchEnsemble = vi.fn()
    const onRefresh = vi.fn()

    useEnsembleData.mockReturnValue({
      entriesByProvider: { anilist: [], mal: [] },
      consolidatedEntries: [],
      failedProviders: [],
      isLoading: false,
      refetch: refetchEnsemble,
    })

    render(
      <Dashboard
        username="alice"
        provider="anilist"
        linkedUsernames={linkedUsernames}
        onRefresh={onRefresh}
      />
    )

    // Switch to settings tab
    fireEvent.click(screen.getByRole('button', { name: /configurações/i }))

    // Click refresh all button in settings
    const refreshButton = screen.getByRole('button', { name: /sincronizar todos os provedores/i })
    fireEvent.click(refreshButton)

    expect(refetchEnsemble).toHaveBeenCalled()
    expect(onRefresh).not.toHaveBeenCalled()

    // Click per-provider sync button
    const malSyncBtn = screen.getByTitle('Sincronizar MyAnimeList')
    fireEvent.click(malSyncBtn)
    expect(refetchEnsemble).toHaveBeenCalledWith('mal')
  })

  it('displays loading skeleton in grid when isEnsembleLoading is true and currentEntries is empty', () => {
    const linkedUsernames = { anilist: 'alice', mal: 'alice_mal', kitsu: '' }
    useEnsembleData.mockReturnValue({
      entriesByProvider: { anilist: [], mal: [] },
      consolidatedEntries: [],
      failedProviders: [],
      isLoading: true,
      refetch: vi.fn(),
    })

    render(
      <Dashboard
        username="alice"
        provider="anilist"
        linkedUsernames={linkedUsernames}
      />
    )

    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0)
  })

  it('renders error banner and invokes retry callback when failedProviders has items', () => {
    const linkedUsernames = { anilist: 'alice', kitsu: 'alice_kitsu', mal: '' }
    const refetchEnsemble = vi.fn()

    useEnsembleData.mockReturnValue({
      entriesByProvider: { anilist: [] },
      consolidatedEntries: [],
      failedProviders: ['kitsu'],
      isLoading: false,
      refetch: refetchEnsemble,
    })

    render(
      <Dashboard
        username="alice"
        provider="anilist"
        linkedUsernames={linkedUsernames}
      />
    )

    // Check alert banner
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByText(/Não foi possível carregar dados de Kitsu/i)).toBeInTheDocument()

    // Click retry button
    const retryBtn = screen.getByRole('button', { name: /Tentar novamente Kitsu/i })
    expect(retryBtn).toBeInTheDocument()
    fireEvent.click(retryBtn)

    expect(refetchEnsemble).toHaveBeenCalledWith('kitsu')
  })

  it('opens WrappedModal from header button and keeps it exclusively in the header without duplication', () => {
    render(<Dashboard allEntries={mockEntries} username="testuser" onLogout={vi.fn()} />)

    const headerWrappedBtn = screen.getByTestId('dashboard-wrapped-btn')
    fireEvent.click(headerWrappedBtn)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/Seu AniMatch Wrapped/i)).toBeInTheDocument()

    // Close modal
    const closeBtn = screen.getByRole('button', { name: /Fechar/i })
    fireEvent.click(closeBtn)
    expect(screen.queryByText(/Seu AniMatch Wrapped/i)).not.toBeInTheDocument()

    // Switch to Statistics tab: Wrapped button is kept in header only, not duplicated in statistics export buttons
    fireEvent.click(screen.getByRole('button', { name: /Estatísticas/i }))
    expect(screen.queryByTestId('export-wrapped-btn')).not.toBeInTheDocument()
  })

  it('displays offline mode badge when allEntries has _cacheMeta.isStale=true and triggers onRefresh on click', () => {
    const staleList = [...mockEntries]
    Object.defineProperty(staleList, '_cacheMeta', {
      value: { source: 'stale-idb', isStale: true, timestamp: Date.now() - 30_000_000 },
      enumerable: false,
    })
    const onRefresh = vi.fn()

    render(
      <Dashboard
        allEntries={staleList}
        username="testuser"
        onRefresh={onRefresh}
        onLogout={vi.fn()}
      />
    )

    const badge = screen.getByTestId('offline-mode-badge')
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveTextContent(/Modo Offline · dados locais/i)

    fireEvent.click(badge)
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('excludes NOT_YET_RELEASED animes from recommendations and year filter (e.g. 2027)', async () => {
    const entriesWithUnreleased = [
      ...mockEntries,
      {
        status: 'PLANNING',
        media: {
          id: 99,
          title: { romaji: 'Unreleased 2027', english: 'Unreleased 2027' },
          status: 'NOT_YET_RELEASED',
          seasonYear: 2027,
          genres: ['Sci-Fi'],
          averageScore: 88,
        },
      },
      {
        status: 'PLANNING',
        media: {
          id: 98,
          title: { romaji: 'Released 2024', english: 'Released 2024' },
          status: 'FINISHED',
          seasonYear: 2024,
          genres: ['Adventure'],
          averageScore: 82,
        },
      },
    ]

    render(<Dashboard allEntries={entriesWithUnreleased} username="testuser" onLogout={vi.fn()} />)

    await waitFor(() => {
      expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument()
    })

    expect(screen.getByText('Released 2024')).toBeInTheDocument()
    expect(screen.queryByText('Unreleased 2027')).not.toBeInTheDocument()
    expect(screen.queryByRole('option', { name: '2027' })).not.toBeInTheDocument()
  })

  it('shows link account confirmation banner when logged-in user queries an unlinked username, and links + syncs on confirm', () => {
    const onLinkedUsernamesChange = vi.fn()
    const user = { id: 'user-cloud-1', email: 'test@example.com' }
    const linkedUsernames = { anilist: 'my_main', kitsu: '', mal: '' }

    render(
      <Dashboard
        allEntries={mockEntries}
        username="wgsantos"
        provider="anilist"
        user={user}
        linkedUsernames={linkedUsernames}
        onLinkedUsernamesChange={onLinkedUsernamesChange}
      />
    )

    const banner = screen.getByTestId('link-account-banner')
    expect(banner).toBeInTheDocument()
    expect(banner).toHaveTextContent(/@wgsantos/i)

    const confirmBtn = screen.getByTestId('confirm-link-account-btn')
    fireEvent.click(confirmBtn)

    expect(onLinkedUsernamesChange).toHaveBeenCalledWith({
      anilist: 'wgsantos',
      kitsu: '',
      mal: '',
    })
    expect(scheduleCloudAnimeListSync).toHaveBeenCalledWith(
      'user-cloud-1',
      'anilist',
      'wgsantos',
      mockEntries
    )
  })

  it('does NOT show link account banner when username is already linked (case-insensitive) or user is not logged in', () => {
    const user = { id: 'user-cloud-1', email: 'test@example.com' }
    const linkedUsernames = { anilist: 'WgSantos', kitsu: '', mal: '' }

    const { rerender } = render(
      <Dashboard
        allEntries={mockEntries}
        username="wgsantos"
        provider="anilist"
        user={user}
        linkedUsernames={linkedUsernames}
      />
    )

    expect(screen.queryByTestId('link-account-banner')).not.toBeInTheDocument()

    rerender(
      <Dashboard
        allEntries={mockEntries}
        username="otheruser"
        provider="anilist"
        user={null}
        linkedUsernames={linkedUsernames}
      />
    )

    expect(screen.queryByTestId('link-account-banner')).not.toBeInTheDocument()
  })

  it('renders low-confidence banner when user has unrated status history (c < 0.5)', () => {
    const unratedEntries = [
      { status: 'COMPLETED', score: 0, media: { id: 1, title: { romaji: 'A' }, genres: ['Action'] } },
      { status: 'COMPLETED', score: 0, media: { id: 2, title: { romaji: 'B' }, genres: ['Action'] } },
      { status: 'PLANNING', media: { id: 10, title: { romaji: 'Plan 1' }, genres: ['Action'], averageScore: 80 } },
    ]

    render(
      <Dashboard
        allEntries={unratedEntries}
        username="unrateduser"
        provider="anilist"
      />
    )

    expect(screen.getByTestId('low-confidence-banner')).toBeInTheDocument()
    expect(screen.getByText(/Poucas notas: usando seu histórico de status/i)).toBeInTheDocument()
  })

  describe('Fase 5 - Feed Curado e Modos de Navegação (Segmented Control)', () => {
    it('persists selected view mode in localStorage via STORAGE_KEYS.RECOMMENDATION_VIEW', async () => {
      localStorage.clear()

      render(
        <Dashboard
          allEntries={mockEntries}
          username="testuser"
          onLogout={vi.fn()}
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('feed-views-bar')).toBeInTheDocument()
      })

      // Default is foryou
      const foryouBtn = screen.getByTestId('feed-mode-foryou')
      const pureBtn = screen.getByTestId('feed-mode-pure')
      const seasonBtn = screen.getByTestId('feed-mode-season')

      expect(foryouBtn).toHaveAttribute('aria-selected', 'true')

      // Switch to pure
      fireEvent.click(pureBtn)
      expect(pureBtn).toHaveAttribute('aria-selected', 'true')
      expect(localStorage.getItem('animatch_rec_view')).toBe('pure')

      // Switch to season
      fireEvent.click(seasonBtn)
      expect(seasonBtn).toHaveAttribute('aria-selected', 'true')
      expect(localStorage.getItem('animatch_rec_view')).toBe('season')
    })

    it('falls back safely to foryou when localStorage contains an invalid feed mode', async () => {
      localStorage.setItem('animatch_rec_view', JSON.stringify('invalid_corrupted_mode'))

      render(
        <Dashboard
          allEntries={mockEntries}
          username="testuser"
          onLogout={vi.fn()}
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('feed-views-bar')).toBeInTheDocument()
      })

      const foryouBtn = screen.getByTestId('feed-mode-foryou')
      expect(foryouBtn).toHaveAttribute('aria-selected', 'true')
    })

    it('filters recommendations by current season when switching to season feedMode', async () => {
      const currentYear = new Date().getFullYear()
      const entries = [
        { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'A' }, genres: ['Action'] } },
        { status: 'PLANNING', year: currentYear, media: { id: 10, title: { romaji: 'Current Season Anime' }, genres: ['Action'], averageScore: 80 } },
        { status: 'PLANNING', year: 2015, media: { id: 12, status: 'FINISHED', title: { romaji: 'Old Anime' }, genres: ['Action'], averageScore: 90 } },
      ]

      render(
        <Dashboard
          allEntries={entries}
          username="testuser"
          onLogout={vi.fn()}
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('feed-views-bar')).toBeInTheDocument()
      })

      // Initially in foryou, both might be visible
      expect(screen.getByText('Current Season Anime')).toBeInTheDocument()
      expect(screen.getByText('Old Anime')).toBeInTheDocument()

      // Switch to season mode
      const seasonBtn = screen.getByTestId('feed-mode-season')
      fireEvent.click(seasonBtn)

      await waitFor(() => {
        expect(screen.getByText('Current Season Anime')).toBeInTheDocument()
        expect(screen.queryByText('Old Anime')).not.toBeInTheDocument()
      })
    })
  })

  describe('Fase 6 - Barra de Gêneros Completa & Assistente Rápido', () => {
    it('renders GenrePillsBar only in pure mode, hiding it in foryou mode', async () => {
      const entries = [
        { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'Anchor' }, genres: ['Action'] } },
        { status: 'PLANNING', media: { id: 10, title: { romaji: 'Action Anime' }, genres: ['Action'], averageScore: 80 } },
      ]

      render(
        <Dashboard
          allEntries={entries}
          username="testuser"
          onLogout={vi.fn()}
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('feed-views-bar')).toBeInTheDocument()
      })

      // In foryou mode: GenrePillsBar is hidden as decided
      expect(screen.queryByTestId('genre-pills-bar')).not.toBeInTheDocument()

      // Switch to pure mode
      fireEvent.click(screen.getByTestId('feed-mode-pure'))

      await waitFor(() => {
        expect(screen.getByTestId('genre-pills-bar')).toBeInTheDocument()
      })

      // Click genre pill in bar
      fireEvent.click(screen.getByTestId('genre-pill-Action'))
      expect(screen.getByTestId('genre-pill-Action')).toHaveAttribute('aria-selected', 'true')
    })

    it('toggles AssistantBox open and filters recommendations by time/vibe', async () => {
      const entries = [
        { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'Anchor' }, genres: ['Comedy'] } },
        { status: 'PLANNING', media: { id: 10, title: { romaji: 'Short Comedy' }, episodes: 4, format: 'TV', genres: ['Comedy'], averageScore: 80 } },
        { status: 'PLANNING', media: { id: 20, title: { romaji: 'Long Action' }, episodes: 50, format: 'TV', genres: ['Action'], averageScore: 85 } },
      ]

      render(
        <Dashboard
          allEntries={entries}
          username="testuser"
          onLogout={vi.fn()}
        />
      )

      await waitFor(() => {
        expect(screen.getByTestId('toggle-assistant-btn')).toBeInTheDocument()
      })

      // Initially closed
      expect(screen.queryByTestId('assistant-box')).not.toBeInTheDocument()

      // Toggle open
      fireEvent.click(screen.getByTestId('toggle-assistant-btn'))
      expect(screen.getByTestId('assistant-box')).toBeInTheDocument()

      // Filter by tonight (<= 6 eps)
      fireEvent.click(screen.getByTestId('as-time-night'))

      await waitFor(() => {
        expect(screen.getByText('Short Comedy')).toBeInTheDocument()
        expect(screen.queryByText('Long Action')).not.toBeInTheDocument()
      })

      // Reset assistant
      fireEvent.click(screen.getByTestId('as-reset-btn'))

      await waitFor(() => {
        expect(screen.getByText('Short Comedy')).toBeInTheDocument()
        expect(screen.getByText('Long Action')).toBeInTheDocument()
      })
    })

    it('displays inline diversity banner when diversify feed reorders recommendations (#38)', async () => {
      const entries = [
        { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'Seed Action' }, genres: ['Action', 'Adventure'] } },
        { status: 'COMPLETED', score: 8, media: { id: 2, title: { romaji: 'Seed Comedy' }, genres: ['Comedy', 'Slice of Life'] } },
        { status: 'PLANNING', media: { id: 10, title: { romaji: 'Action Alpha' }, format: 'TV', genres: ['Action', 'Adventure'], averageScore: 86 } },
        { status: 'PLANNING', media: { id: 11, title: { romaji: 'Action Beta' }, format: 'TV', genres: ['Action', 'Adventure'], averageScore: 85 } },
        { status: 'PLANNING', media: { id: 12, title: { romaji: 'Action Gamma' }, format: 'TV', genres: ['Action', 'Adventure'], averageScore: 84 } },
        { status: 'PLANNING', media: { id: 13, title: { romaji: 'Comedy Cozy' }, format: 'TV', genres: ['Comedy', 'Slice of Life'], averageScore: 83 } },
      ]

      render(
        <Dashboard
          allEntries={entries}
          username="testuser"
          onLogout={vi.fn()}
        />
      )

      await waitFor(() => {
        expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument()
      })

      expect(screen.queryByTestId('diversity-banner')).not.toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /Filtros/i }))
      fireEvent.click(screen.getByLabelText(/Diversificar feed/i))

      await waitFor(() => {
        expect(screen.getByTestId('diversity-banner')).toBeInTheDocument()
      })
      expect(screen.getByTestId('diversity-banner')).toHaveAttribute('role', 'status')
    })

    it('records active search term into localStorage history when opening a card (SE 4.3)', async () => {
      window.localStorage.removeItem('animatch_search_history')
      const entries = [
        { status: 'COMPLETED', score: 9, media: { id: 1, title: { romaji: 'Seed Action' }, genres: ['Action'] } },
        { status: 'PLANNING', media: { id: 10, title: { romaji: 'Frieren Journey', english: 'Frieren Journey' }, format: 'TV', genres: ['Action'], averageScore: 90 } },
      ]

      render(
        <Dashboard
          allEntries={entries}
          username="testuser"
          onLogout={vi.fn()}
        />
      )

      await waitFor(() => {
        expect(screen.getByText('Frieren Journey')).toBeInTheDocument()
      })

      const searchInput = screen.getByLabelText(/Buscar anime por nome/i)
      fireEvent.change(searchInput, { target: { value: 'Frieren' } })

      await waitFor(() => {
        expect(screen.getByText('Frieren Journey')).toBeInTheDocument()
      })

      // Wait for debounce (250ms) so Dashboard searchQuery updates, then click card
      await new Promise((r) => setTimeout(r, 300))
      fireEvent.click(screen.getByText('Frieren Journey'))

      await waitFor(() => {
        expect(JSON.parse(window.localStorage.getItem('animatch_search_history') || '[]')).toContain('Frieren')
      })
    })
  })
})

