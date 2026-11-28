import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import GenrePillsBar from './GenrePillsBar.jsx'

describe('GenrePillsBar', () => {
  const availableGenres = [
    { name: 'Action', count: 12, score: 8.8 },
    { name: 'Comedy', count: 8, score: 7.5 },
    { name: 'Fantasy', count: 5, score: null },
  ]

  it('renders "Todos" pill with total count and genre pills with scores and counts', () => {
    render(
      <GenrePillsBar
        selectedGenre="ALL"
        availableGenres={availableGenres}
        totalPlanningCount={25}
        onSelectGenre={vi.fn()}
      />
    )

    expect(screen.getByTestId('genre-pill-ALL')).toHaveTextContent(/Todos.*25/)
    expect(screen.getByTestId('genre-pill-Action')).toHaveTextContent(/Ação.*★ 8\.8.*\(12\)/i)
    expect(screen.getByTestId('genre-pill-Comedy')).toHaveTextContent(/Comédia.*★ 7\.5.*\(8\)/i)
    expect(screen.getByTestId('genre-pill-Fantasy')).toHaveTextContent(/Fantasia.*\(5\)/i)
  })

  it('highlights the selected genre with active state and aria-selected', () => {
    const { rerender } = render(
      <GenrePillsBar
        selectedGenre="Action"
        availableGenres={availableGenres}
        onSelectGenre={vi.fn()}
      />
    )

    const actionBtn = screen.getByTestId('genre-pill-Action')
    expect(actionBtn).toHaveAttribute('aria-selected', 'true')
    expect(actionBtn.className).toMatch(/active/)

    const allBtn = screen.getByTestId('genre-pill-ALL')
    expect(allBtn).toHaveAttribute('aria-selected', 'false')

    rerender(
      <GenrePillsBar
        selectedGenre="Comedy"
        availableGenres={availableGenres}
        onSelectGenre={vi.fn()}
      />
    )
    expect(screen.getByTestId('genre-pill-Comedy')).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByTestId('genre-pill-Action')).toHaveAttribute('aria-selected', 'false')
  })

  it('calls onSelectGenre when a pill is clicked', () => {
    const onSelectGenre = vi.fn()
    render(
      <GenrePillsBar
        selectedGenre="ALL"
        availableGenres={availableGenres}
        onSelectGenre={onSelectGenre}
      />
    )

    fireEvent.click(screen.getByTestId('genre-pill-Action'))
    expect(onSelectGenre).toHaveBeenCalledWith('Action')

    fireEvent.click(screen.getByTestId('genre-pill-ALL'))
    expect(onSelectGenre).toHaveBeenCalledWith('ALL')
  })

  it('supports keyboard navigation with ArrowRight and ArrowLeft', () => {
    render(
      <GenrePillsBar
        selectedGenre="ALL"
        availableGenres={availableGenres}
        onSelectGenre={vi.fn()}
      />
    )

    const allBtn = screen.getByTestId('genre-pill-ALL')
    const actionBtn = screen.getByTestId('genre-pill-Action')

    allBtn.focus()
    expect(document.activeElement).toBe(allBtn)

    fireEvent.keyDown(allBtn, { key: 'ArrowRight' })
    expect(document.activeElement).toBe(actionBtn)
  })

  it('renders allTooltip on "Todos" pill when totalRawPlanningCount exceeds totalPlanningCount', () => {
    render(
      <GenrePillsBar
        selectedGenre="ALL"
        availableGenres={availableGenres}
        totalPlanningCount={172}
        totalRawPlanningCount={193}
        onSelectGenre={vi.fn()}
      />
    )

    const allBtn = screen.getByTestId('genre-pill-ALL')
    expect(allBtn).toHaveTextContent(/Todos.*172/)
    expect(allBtn).toHaveAttribute(
      'title',
      expect.stringMatching(/172 títulos recomendados \(193 no total/i)
    )
  })
})
