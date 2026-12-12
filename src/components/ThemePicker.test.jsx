import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import ThemePicker from './ThemePicker.jsx'
import { THEMES } from '../lib/theme.js'

describe('ThemePicker', () => {
  describe('grid variant (Settings)', () => {
    it('renders dark and light theme groups with data-palette and data-theme on each card', () => {
      render(<ThemePicker value="nautical-dark" onChange={vi.fn()} variant="grid" />)

      expect(screen.getByRole('radiogroup', { name: /tema/i })).toBeInTheDocument()
      expect(screen.getByText(/escuros/i)).toBeInTheDocument()
      expect(screen.getByText(/claros/i)).toBeInTheDocument()

      for (const [id, meta] of Object.entries(THEMES)) {
        const option = screen.getByTestId(`theme-option-${id}`)
        expect(option).toHaveAttribute('role', 'radio')
        expect(option).toHaveAttribute('data-palette', id)
        expect(option).toHaveAttribute('data-theme', meta.kind)
      }

      expect(screen.getByTestId('theme-option-nautical-dark')).toHaveAttribute('aria-checked', 'true')
      expect(screen.getByTestId('theme-option-nautical-light')).toHaveAttribute('aria-checked', 'false')
    })

    it('calls onChange immediately when clicking a theme card', () => {
      const onChange = vi.fn()
      render(<ThemePicker value="nautical-dark" onChange={onChange} variant="grid" />)

      fireEvent.click(screen.getByTestId('theme-option-abyss-dark'))
      expect(onChange).toHaveBeenCalledWith('abyss-dark')

      fireEvent.click(screen.getByTestId('theme-option-nautical-light'))
      expect(onChange).toHaveBeenCalledWith('nautical-light')
    })

    it('supports arrow, Home and End keyboard navigation across all themes', () => {
      const onChange = vi.fn()
      render(<ThemePicker value="nautical-dark" onChange={onChange} variant="grid" />)

      const first = screen.getByTestId('theme-option-nautical-dark')
      first.focus()

      fireEvent.keyDown(first, { key: 'ArrowRight' })
      expect(onChange).toHaveBeenLastCalledWith('abyss-dark')

      fireEvent.keyDown(screen.getByTestId('theme-option-abyss-dark'), { key: 'End' })
      expect(onChange).toHaveBeenLastCalledWith('nautical-light')

      fireEvent.keyDown(screen.getByTestId('theme-option-nautical-light'), { key: 'Home' })
      expect(onChange).toHaveBeenLastCalledWith('nautical-dark')
    })
  })

  describe('compact variant (LoginScreen)', () => {
    it('opens popover, allows selecting a theme, and closes on Escape returning focus to trigger', () => {
      const onChange = vi.fn()
      render(<ThemePicker value="nautical-dark" onChange={onChange} variant="compact" />)

      const trigger = screen.getByTestId('theme-picker-trigger')
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(screen.queryByTestId('theme-picker-popover')).not.toBeInTheDocument()

      fireEvent.click(trigger)
      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      expect(screen.getByTestId('theme-picker-popover')).toBeInTheDocument()

      fireEvent.click(screen.getByTestId('theme-option-nautical-light'))
      expect(onChange).toHaveBeenCalledWith('nautical-light')

      fireEvent.keyDown(document, { key: 'Escape' })
      expect(screen.queryByTestId('theme-picker-popover')).not.toBeInTheDocument()
      expect(trigger).toHaveAttribute('aria-expanded', 'false')
      expect(document.activeElement).toBe(trigger)
    })

    it('closes popover on outside click', () => {
      render(
        <div>
          <ThemePicker value="nautical-dark" onChange={vi.fn()} variant="compact" />
          <button type="button" data-testid="outside">Outside</button>
        </div>
      )

      fireEvent.click(screen.getByTestId('theme-picker-trigger'))
      expect(screen.getByTestId('theme-picker-popover')).toBeInTheDocument()

      fireEvent.mouseDown(screen.getByTestId('outside'))
      expect(screen.queryByTestId('theme-picker-popover')).not.toBeInTheDocument()
    })
  })
})
