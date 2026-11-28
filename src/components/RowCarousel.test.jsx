import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import RowCarousel from './RowCarousel.jsx'

describe('RowCarousel', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('renders title and subtitle when provided', () => {
    render(
      <RowCarousel
        title="Porque você amou Steins;Gate"
        subtitle="★ 9.5 no seu histórico"
      >
        <div>Item 1</div>
        <div>Item 2</div>
      </RowCarousel>
    )

    expect(screen.getByText('Porque você amou Steins;Gate')).toBeInTheDocument()
    expect(screen.getByText('★ 9.5 no seu histórico')).toBeInTheDocument()
    expect(screen.getByText('Item 1')).toBeInTheDocument()
    expect(screen.getByText('Item 2')).toBeInTheDocument()
  })

  it('renders track with proper accessibility attributes', () => {
    render(
      <RowCarousel title="Carrossel Acessível">
        <div>Card 1</div>
      </RowCarousel>
    )

    const track = screen.getByTestId('carousel-track')
    expect(track).toHaveAttribute('role', 'region')
    expect(track).toHaveAttribute('tabIndex', '0')
    expect(track).toHaveAttribute('aria-label', 'Carrossel Acessível')

    const prevBtn = screen.getByTestId('carousel-prev-btn')
    const nextBtn = screen.getByTestId('carousel-next-btn')

    expect(prevBtn).toHaveAttribute('aria-controls', track.id)
    expect(nextBtn).toHaveAttribute('aria-controls', track.id)
    expect(prevBtn).toHaveAttribute('aria-label')
    expect(nextBtn).toHaveAttribute('aria-label')
  })

  it('disables previous button initially when at start of scroll', () => {
    render(
      <RowCarousel title="Teste Scroll">
        <div>Item</div>
      </RowCarousel>
    )

    const prevBtn = screen.getByTestId('carousel-prev-btn')
    expect(prevBtn).toBeDisabled()
  })

  it('triggers scrollBy on next and prev button clicks', () => {
    render(
      <RowCarousel title="Teste Navegação">
        <div style={{ width: 200 }}>Item 1</div>
        <div style={{ width: 200 }}>Item 2</div>
      </RowCarousel>
    )

    const track = screen.getByTestId('carousel-track')
    const scrollByMock = vi.fn()
    track.scrollBy = scrollByMock

    Object.defineProperty(track, 'clientWidth', { value: 600, configurable: true })
    Object.defineProperty(track, 'scrollWidth', { value: 1200, configurable: true })
    Object.defineProperty(track, 'scrollLeft', { value: 100, configurable: true, writable: true })

    // Simulate scroll to enable both buttons
    fireEvent.scroll(track)

    const nextBtn = screen.getByTestId('carousel-next-btn')
    fireEvent.click(nextBtn)

    expect(scrollByMock).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'smooth' })
    )

    const prevBtn = screen.getByTestId('carousel-prev-btn')
    fireEvent.click(prevBtn)

    expect(scrollByMock).toHaveBeenCalledTimes(2)
  })

  it('applies variant classes properly for portrait and landscape', () => {
    const { rerender } = render(
      <RowCarousel title="Portrait" variant="portrait">
        <div>Item</div>
      </RowCarousel>
    )

    let track = screen.getByTestId('carousel-track')
    expect(track.className).toContain('trackPortrait')

    rerender(
      <RowCarousel title="Landscape" variant="landscape">
        <div>Item</div>
      </RowCarousel>
    )

    track = screen.getByTestId('carousel-track')
    expect(track.className).toContain('trackLandscape')
  })

  it('supports horizontal keyboard navigation with ArrowRight and ArrowLeft on track', () => {
    render(
      <RowCarousel title="Teclado Acessível">
        <div>Item 1</div>
        <div>Item 2</div>
      </RowCarousel>
    )

    const track = screen.getByTestId('carousel-track')
    const scrollByMock = vi.fn()
    track.scrollBy = scrollByMock

    fireEvent.keyDown(track, { key: 'ArrowRight' })
    expect(scrollByMock).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'smooth' })
    )

    fireEvent.keyDown(track, { key: 'ArrowLeft' })
    expect(scrollByMock).toHaveBeenCalledTimes(2)
  })
})
