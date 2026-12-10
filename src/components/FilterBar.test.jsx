import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import FilterBar from './FilterBar.jsx'
import ResultsActions from './ResultsActions.jsx'

const openFilters = () => fireEvent.click(screen.getByRole('button', { name: /^Filtros/ }))

describe('FilterBar', () => {
  it('renders search input, genre filter, sort selector, and format filter in popover', async () => {
    const onSelectGenre = vi.fn()
    const onSearchChange = vi.fn()
    const onSelectFormat = vi.fn()
    const onSortChange = vi.fn()

    render(
      <FilterBar
        selectedGenre="ALL"
        onSelectGenre={onSelectGenre}
        searchQuery=""
        onSearchChange={onSearchChange}
        selectedFormat="ALL"
        onSelectFormat={onSelectFormat}
        sortBy="predicted"
        onSortChange={onSortChange}
      />
    )

    expect(screen.getByPlaceholderText('🔍 Buscar por nome...')).toBeInTheDocument()

    // Test search change with debounce
    fireEvent.change(screen.getByPlaceholderText('🔍 Buscar por nome...'), {
      target: { value: 'Frieren' },
    })
    await waitFor(() => {
      expect(onSearchChange).toHaveBeenCalledWith('Frieren')
    })

    // Test genre select change
    const genreSelect = screen.getByDisplayValue('Todos os Gêneros')
    fireEvent.change(genreSelect, { target: { value: 'Action' } })
    expect(onSelectGenre).toHaveBeenCalledWith('Action')

    // Test format select inside Filters popover
    openFilters()
    const formatSelect = screen.getByDisplayValue('Todos Formatos')
    fireEvent.change(formatSelect, { target: { value: 'TV' } })
    expect(onSelectFormat).toHaveBeenCalledWith('TV')
  })

  it('renders dynamic genres when availableGenres prop is provided', () => {
    const onSelectGenre = vi.fn()
    render(
      <FilterBar
        availableGenres={['Mecha', 'Psychological']}
        onSelectGenre={onSelectGenre}
      />
    )

    expect(screen.getByText('Todos os Gêneros')).toBeInTheDocument()
    expect(screen.getByText('Mecha')).toBeInTheDocument()
    expect(screen.getByText(/(Psychological|Psicológico)/)).toBeInTheDocument()
    expect(screen.queryByText('Ação')).not.toBeInTheDocument()

    const genreSelect = screen.getByDisplayValue('Todos os Gêneros')
    fireEvent.change(genreSelect, { target: { value: 'Mecha' } })
    expect(onSelectGenre).toHaveBeenCalledWith('Mecha')
  })

  it('renders year selector when availableYears is provided', () => {
    const onSelectYear = vi.fn()
    render(
      <FilterBar
        availableYears={[2024, 2023]}
        selectedYear="ALL"
        onSelectYear={onSelectYear}
      />
    )

    openFilters()
    const yearSelect = screen.getByDisplayValue('Todos os Anos')
    expect(yearSelect).toBeInTheDocument()
    expect(screen.getByText('Sem Ano')).toBeInTheDocument()
    expect(screen.getByText('2024')).toBeInTheDocument()
    expect(screen.getByText('2023')).toBeInTheDocument()

    fireEvent.change(yearSelect, { target: { value: '2024' } })
    expect(onSelectYear).toHaveBeenCalledWith('2024')
  })

  it('renders year sort options in sort selector', () => {
    const onSortChange = vi.fn()
    render(
      <FilterBar
        sortBy="predicted"
        onSortChange={onSortChange}
      />
    )

    expect(screen.getByText('Ano (Mais Recente)')).toBeInTheDocument()
    expect(screen.getByText('Ano (Mais Antigo)')).toBeInTheDocument()

    const sortSelect = screen.getByDisplayValue('Score previsto')
    fireEvent.change(sortSelect, { target: { value: 'year_desc' } })
    expect(onSortChange).toHaveBeenCalledWith('year_desc')
  })

  it('renders title (A-Z) sort option in sort selector', () => {
    const onSortChange = vi.fn()
    render(
      <FilterBar
        sortBy="predicted"
        onSortChange={onSortChange}
      />
    )

    expect(screen.getByText('Título (A-Z)')).toBeInTheDocument()

    const sortSelect = screen.getByDisplayValue('Score previsto')
    fireEvent.change(sortSelect, { target: { value: 'title' } })
    expect(onSortChange).toHaveBeenCalledWith('title')
  })

  it('calls onSeasonOnlyChange when season toggle is clicked', () => {
    const handleSeasonChange = vi.fn()
    render(
      <FilterBar
        selectedGenre="ALL"
        onSelectGenre={vi.fn()}
        isSeasonOnly={false}
        onSeasonOnlyChange={handleSeasonChange}
      />
    )

    openFilters()
    const seasonToggle = screen.getByLabelText(/Apenas da Temporada/i)
    fireEvent.click(seasonToggle)
    expect(handleSeasonChange).toHaveBeenCalledWith(true)
  })

  it('renders genre select options with counts when provided as objects', () => {
    const genres = [
      { name: 'Action', count: 5 },
      { name: 'Comedy', count: 3 },
    ]

    render(
      <FilterBar
        availableGenres={genres}
        totalPlanningCount={8}
        selectedGenre="ALL"
        onSelectGenre={() => {}}
      />
    )

    expect(screen.getByText('Todos os Gêneros (8)')).toBeInTheDocument()
    expect(screen.getByText(/(Action|Ação) \(5\)/)).toBeInTheDocument()
    expect(screen.getByText(/(Comedy|Comédia) \(3\)/)).toBeInTheDocument()
  })

  it('renders genres sorted by score descending by default and includes score in label', () => {
    const genres = [
      { name: 'Comedy', count: 3, score: 7.2 },
      { name: 'Action', count: 5, score: 8.5 },
      { name: 'Drama', count: 2, score: null },
    ]

    render(
      <FilterBar
        availableGenres={genres}
        totalPlanningCount={10}
        selectedGenre="ALL"
        onSelectGenre={() => {}}
      />
    )

    const options = screen.getAllByRole('option')
    expect(options[0]).toHaveTextContent('Todos os Gêneros (10)')
    expect(options[1]).toHaveTextContent(/Ação.*★ 8\.50 \(5\)/)
    expect(options[2]).toHaveTextContent(/Comédia.*★ 7\.20 \(3\)/)
    expect(options[3]).toHaveTextContent('Drama (2)')
  })

  it('sorts genres alphabetically when genreSortMode is alphabetical', () => {
    const genres = [
      { name: 'Drama', count: 2, score: 9.0 },
      { name: 'Action', count: 5, score: 7.5 },
      { name: 'Comedy', count: 3, score: 8.2 },
    ]

    render(
      <FilterBar
        availableGenres={genres}
        totalPlanningCount={10}
        selectedGenre="ALL"
        genreSortMode="alphabetical"
        onSelectGenre={() => {}}
      />
    )

    const options = screen.getAllByRole('option')
    expect(options[0]).toHaveTextContent('Todos os Gêneros (10)')
    expect(options[1]).toHaveTextContent(/Ação \(5\)/)
    expect(options[2]).toHaveTextContent(/Comédia \(3\)/)
    expect(options[3]).toHaveTextContent('Drama (2)')
  })

  it('calls onGenreSortModeChange when the sort button is clicked', () => {
    const onGenreSortModeChange = vi.fn()
    const { rerender } = render(
      <FilterBar
        availableGenres={[{ name: 'Action', count: 1 }]}
        genreSortMode="score"
        onGenreSortModeChange={onGenreSortModeChange}
      />
    )

    const sortBtn = screen.getByRole('button', { name: /Alternar para ordem alfabética/i })
    expect(sortBtn).toBeInTheDocument()
    fireEvent.click(sortBtn)
    expect(onGenreSortModeChange).toHaveBeenCalledWith('alphabetical')

    rerender(
      <FilterBar
        availableGenres={[{ name: 'Action', count: 1 }]}
        genreSortMode="alphabetical"
        onGenreSortModeChange={onGenreSortModeChange}
      />
    )

    const alphaSortBtn = screen.getByRole('button', { name: /Alternar para ordem por afinidade/i })
    fireEvent.click(alphaSortBtn)
    expect(onGenreSortModeChange).toHaveBeenCalledWith('score')
  })

  it('renders view mode toggle and export icon button in ResultsActions', () => {
    const handleViewModeChange = vi.fn()
    const handleExportCSV = vi.fn()
    render(
      <ResultsActions
        viewMode="grid"
        onViewModeChange={handleViewModeChange}
        onExportCSV={handleExportCSV}
      />
    )

    const listBtn = screen.getByRole('button', { name: 'Lista' })
    fireEvent.click(listBtn)
    expect(handleViewModeChange).toHaveBeenCalledWith('list')

    const exportBtn = screen.getByRole('button', { name: 'Exportar lista atual (CSV)' })
    fireEvent.click(exportBtn)
    expect(handleExportCSV).toHaveBeenCalled()
  })

  it('calls onStreamingOnlyChange when streaming filter checkbox is clicked', () => {
    const handleStreamingChange = vi.fn()
    render(
      <FilterBar
        selectedGenre="ALL"
        isStreamingOnly={false}
        onStreamingOnlyChange={handleStreamingChange}
      />
    )

    openFilters()
    const streamingToggle = screen.getByLabelText(/Somente assinados/i)
    fireEvent.click(streamingToggle)
    expect(handleStreamingChange).toHaveBeenCalledWith(true)
  })

  it('resets streaming filter and other filters when clear button is clicked', () => {
    const handleGenreChange = vi.fn()
    const handleFormatChange = vi.fn()
    const handleYearChange = vi.fn()
    const handleBadgeChange = vi.fn()
    const handleSearchChange = vi.fn()
    const handleSeasonChange = vi.fn()
    const handleStreamingChange = vi.fn()

    render(
      <FilterBar
        selectedGenre="Action"
        onSelectGenre={handleGenreChange}
        selectedFormat="TV"
        onSelectFormat={handleFormatChange}
        selectedYear="2024"
        onSelectYear={handleYearChange}
        selectedBadge="ACCLAIMED"
        onSelectBadge={handleBadgeChange}
        searchQuery="Naruto"
        onSearchChange={handleSearchChange}
        isSeasonOnly={true}
        onSeasonOnlyChange={handleSeasonChange}
        isStreamingOnly={true}
        onStreamingOnlyChange={handleStreamingChange}
      />
    )

    const clearButton = screen.getByRole('button', { name: /Limpar Filtros/i })
    expect(clearButton).toBeInTheDocument()
    fireEvent.click(clearButton)

    expect(handleGenreChange).toHaveBeenCalledWith('ALL')
    expect(handleFormatChange).toHaveBeenCalledWith('ALL')
    expect(handleYearChange).toHaveBeenCalledWith('ALL')
    expect(handleBadgeChange).toHaveBeenCalledWith('ALL')
    expect(handleSearchChange).toHaveBeenCalledWith('')
    expect(handleSeasonChange).toHaveBeenCalledWith(false)
    expect(handleStreamingChange).toHaveBeenCalledWith(false)
  })

  it('shows active filter count as "Filtros (2)", chips and removes a single filter via chip', () => {
    const handleFormatChange = vi.fn()
    render(
      <FilterBar
        selectedFormat="TV"
        onSelectFormat={handleFormatChange}
        isSeasonOnly={true}
        onSeasonOnlyChange={vi.fn()}
      />
    )

    expect(screen.getByRole('button', { name: /^Filtros/ })).toHaveTextContent('Filtros (2)')
    fireEvent.click(screen.getByRole('button', { name: 'Remover filtro Formato: TV' }))
    expect(handleFormatChange).toHaveBeenCalledWith('ALL')
  })

  it('closes the filters popover on Escape', () => {
    render(<FilterBar onSelectFormat={vi.fn()} />)
    openFilters()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders DISCOVERY badge option in badge selector and triggers onSelectBadge', () => {
    const handleBadgeChange = vi.fn()
    render(
      <FilterBar
        selectedBadge="ALL"
        onSelectBadge={handleBadgeChange}
      />
    )

    openFilters()
    expect(screen.getByText('🧭 Fora da Zona')).toBeInTheDocument()
    const badgeSelect = screen.getByDisplayValue('Todos os Destaques')
    fireEvent.change(badgeSelect, { target: { value: 'DISCOVERY' } })
    expect(handleBadgeChange).toHaveBeenCalledWith('DISCOVERY')
  })

  it('has accessible names for search and genre controls (WCAG B4)', () => {
    render(<FilterBar />)
    expect(screen.getByRole('searchbox', { name: /Buscar anime por nome/i })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: /Filtrar por gênero/i })).toBeInTheDocument()
  })

  it('renders diversify feed toggle in popover and triggers onDiversityChange', () => {
    const handleDiversityChange = vi.fn()
    render(
      <FilterBar
        onSelectFormat={vi.fn()}
        isDiversityEnabled={false}
        onDiversityChange={handleDiversityChange}
      />
    )

    openFilters()
    const checkbox = screen.getByLabelText(/Diversificar feed/i)
    expect(checkbox).toBeInTheDocument()
    expect(checkbox.checked).toBe(false)

    fireEvent.click(checkbox)
    expect(handleDiversityChange).toHaveBeenCalledWith(true)
  })

  it('renders assistant toggle button when onToggleAssistant is provided and triggers on click', () => {
    const handleToggleAssistant = vi.fn()
    const { rerender } = render(
      <FilterBar
        onToggleAssistant={handleToggleAssistant}
        isAssistantOpen={false}
      />
    )

    const btn = screen.getByTestId('toggle-assistant-btn')
    expect(btn).toBeInTheDocument()
    expect(btn).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(btn)
    expect(handleToggleAssistant).toHaveBeenCalledTimes(1)

    rerender(
      <FilterBar
        onToggleAssistant={handleToggleAssistant}
        isAssistantOpen={true}
      />
    )
    expect(screen.getByTestId('toggle-assistant-btn')).toHaveAttribute('aria-expanded', 'true')
  })

  describe('term legend popover (#38)', () => {
    it('renders legend button even without secondary filters and toggles popover with badges, Match and Variety', () => {
      render(<FilterBar />)

      const legendBtn = screen.getByRole('button', { name: /Legenda de termos/i })
      expect(legendBtn).toBeInTheDocument()
      expect(legendBtn).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByRole('dialog', { name: /Legenda de termos/i })).not.toBeInTheDocument()

      fireEvent.click(legendBtn)
      expect(legendBtn).toHaveAttribute('aria-expanded', 'true')

      const dialog = screen.getByRole('dialog', { name: /Legenda de termos/i })
      expect(dialog).toBeInTheDocument()
      expect(dialog).toHaveTextContent(/Aclamado pela crítica/i)
      expect(dialog).toHaveTextContent(/Recomendação Forte/i)
      expect(dialog).toHaveTextContent(/Aposta Pessoal/i)
      expect(dialog).toHaveTextContent(/Fora da Zona/i)
      expect(dialog).toHaveTextContent(/Match \(%\)/i)
      expect(dialog).toHaveTextContent(/Variedade/i)

      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByRole('dialog', { name: /Legenda de termos/i })).not.toBeInTheDocument()
      expect(legendBtn).toHaveAttribute('aria-expanded', 'false')
    })
  })

  describe('recent search history popover (SE 4.3)', () => {
    it('does not render popover on focus when history is empty and does not record on blur', () => {
      const onRecordSearch = vi.fn()
      render(<FilterBar searchHistory={[]} onRecordSearch={onRecordSearch} />)

      const input = screen.getByLabelText(/Buscar anime por nome/i)
      fireEvent.focus(input)
      expect(screen.queryByTestId('search-history-popover')).not.toBeInTheDocument()

      fireEvent.change(input, { target: { value: 'Frieren' } })
      fireEvent.blur(input)
      expect(onRecordSearch).not.toHaveBeenCalled()
    })

    it('records search on Enter, opens popover on focus, selects/removes/clears and supports keyboard navigation', () => {
      const onSearchChange = vi.fn()
      const onRecordSearch = vi.fn()
      const onRemoveSearchHistory = vi.fn()
      const onClearSearchHistory = vi.fn()

      render(
        <FilterBar
          searchHistory={['Frieren', 'Vivy']}
          onSearchChange={onSearchChange}
          onRecordSearch={onRecordSearch}
          onRemoveSearchHistory={onRemoveSearchHistory}
          onClearSearchHistory={onClearSearchHistory}
        />
      )

      const input = screen.getByLabelText(/Buscar anime por nome/i)
      fireEvent.focus(input)

      const popover = screen.getByTestId('search-history-popover')
      expect(popover).toBeInTheDocument()

      // ArrowDown moves roving focus to first term; Escape closes and returns focus without clearing input
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      const firstTermBtn = screen.getByRole('button', { name: 'Frieren' })
      expect(document.activeElement).toBe(firstTermBtn)

      fireEvent.keyDown(firstTermBtn, { key: 'ArrowDown' })
      const secondTermBtn = screen.getByRole('button', { name: 'Vivy' })
      expect(document.activeElement).toBe(secondTermBtn)

      fireEvent.keyDown(secondTermBtn, { key: 'Escape' })
      expect(screen.queryByTestId('search-history-popover')).not.toBeInTheDocument()
      expect(document.activeElement).toBe(input)

      // Enter records and applies immediately
      fireEvent.change(input, { target: { value: 'Odd Taxi' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      expect(onSearchChange).toHaveBeenCalledWith('Odd Taxi')
      expect(onRecordSearch).toHaveBeenCalledWith('Odd Taxi')

      // Selecting a suggestion applies immediately and promotes it
      fireEvent.focus(input)
      fireEvent.click(screen.getByRole('button', { name: 'Vivy' }))
      expect(onSearchChange).toHaveBeenCalledWith('Vivy')
      expect(onRecordSearch).toHaveBeenCalledWith('Vivy')
      expect(screen.queryByTestId('search-history-popover')).not.toBeInTheDocument()

      // Removing a single term and clearing all
      fireEvent.focus(input)
      fireEvent.click(screen.getByRole('button', { name: /Remover busca Frieren/i }))
      expect(onRemoveSearchHistory).toHaveBeenCalledWith('Frieren')

      fireEvent.click(screen.getByRole('button', { name: /Limpar histórico/i }))
      expect(onClearSearchHistory).toHaveBeenCalledTimes(1)
      expect(screen.queryByTestId('search-history-popover')).not.toBeInTheDocument()
      expect(document.activeElement).toBe(input)
    })

    it('closes popover on Escape from input without clearing typed text', () => {
      render(<FilterBar searchHistory={['Frieren']} searchQuery="Vivy" />)

      const input = screen.getByLabelText(/Buscar anime por nome/i)
      fireEvent.focus(input)
      expect(screen.getByTestId('search-history-popover')).toBeInTheDocument()

      fireEvent.keyDown(input, { key: 'Escape' })
      expect(screen.queryByTestId('search-history-popover')).not.toBeInTheDocument()
      expect(input.value).toBe('Vivy')
    })
  })
})


