import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import AssistantBox from './AssistantBox.jsx'

describe('AssistantBox', () => {
  it('does not render when isOpen is false', () => {
    const { container } = render(
      <AssistantBox isOpen={false} onTimeChange={vi.fn()} onMoodChange={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders time and vibe pill options when isOpen is true', () => {
    render(
      <AssistantBox
        isOpen={true}
        activeTime="all"
        activeMood="all"
        matchingCount={15}
        onTimeChange={vi.fn()}
        onMoodChange={vi.fn()}
      />
    )

    expect(screen.getByTestId('assistant-box')).toBeInTheDocument()
    expect(screen.getByTestId('as-time-night')).toHaveTextContent(/Hoje à noite/i)
    expect(screen.getByTestId('as-mood-light')).toHaveTextContent(/Leve & Divertido/i)
    expect(screen.getByTestId('assistant-feedback')).toHaveTextContent(/15 opção\(ões\) encontrada\(s\)/i)
  })

  it('calls onTimeChange and onMoodChange when option pills are clicked', () => {
    const onTimeChange = vi.fn()
    const onMoodChange = vi.fn()

    render(
      <AssistantBox
        isOpen={true}
        activeTime="all"
        activeMood="all"
        matchingCount={5}
        onTimeChange={onTimeChange}
        onMoodChange={onMoodChange}
      />
    )

    fireEvent.click(screen.getByTestId('as-time-week'))
    expect(onTimeChange).toHaveBeenCalledWith('week')

    fireEvent.click(screen.getByTestId('as-mood-intense'))
    expect(onMoodChange).toHaveBeenCalledWith('intense')
  })

  it('renders reset button when filters are active and calls onReset on click', () => {
    const onReset = vi.fn()
    const { rerender } = render(
      <AssistantBox
        isOpen={true}
        activeTime="all"
        activeMood="all"
        matchingCount={20}
        onReset={onReset}
      />
    )

    expect(screen.queryByTestId('as-reset-btn')).not.toBeInTheDocument()

    rerender(
      <AssistantBox
        isOpen={true}
        activeTime="night"
        activeMood="all"
        matchingCount={3}
        onReset={onReset}
      />
    )

    const resetBtn = screen.getByTestId('as-reset-btn')
    expect(resetBtn).toBeInTheDocument()

    fireEvent.click(resetBtn)
    expect(onReset).toHaveBeenCalledTimes(1)
  })
})
