import fs from 'node:fs'
import path from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import LoginScreen from './LoginScreen.jsx'

describe('LoginScreen', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders username input and submit button', () => {
    render(<LoginScreen onSubmit={() => {}} isLoading={false} error={null} />)

    expect(screen.getByLabelText('Username do AniList')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /gerar recomendações/i })).toBeInTheDocument()
  })

  it('calls onSubmit with the username and default provider when form is submitted', () => {
    const onSubmit = vi.fn()
    render(<LoginScreen onSubmit={onSubmit} isLoading={false} error={null} />)

    fireEvent.change(screen.getByLabelText('Username do AniList'), {
      target: { value: 'testuser' },
    })
    fireEvent.click(screen.getByRole('button', { name: /gerar recomendações/i }))

    expect(onSubmit).toHaveBeenCalledWith('testuser', 'anilist')
  })

  it('does not call onSubmit when username is empty', () => {
    const onSubmit = vi.fn()
    render(<LoginScreen onSubmit={onSubmit} isLoading={false} error={null} />)

    fireEvent.click(screen.getByRole('button', { name: /gerar recomendações/i }))

    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('trims whitespace from username on submit', () => {
    const onSubmit = vi.fn()
    render(<LoginScreen onSubmit={onSubmit} isLoading={false} error={null} />)

    fireEvent.change(screen.getByLabelText('Username do AniList'), {
      target: { value: '  testuser  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: /gerar recomendações/i }))

    expect(onSubmit).toHaveBeenCalledWith('testuser', 'anilist')
  })

  it('disables the button and input when loading', () => {
    render(<LoginScreen onSubmit={() => {}} isLoading={true} error={null} />)

    const button = screen.getByRole('button', { name: /carregando/i })
    const input = screen.getByLabelText('Username do AniList')
    expect(button).toBeDisabled()
    expect(input).toBeDisabled()
    expect(button.querySelector('[data-testid="login-spinner"]')).toBeInTheDocument()
  })

  it('displays an error message when error prop is set', () => {
    render(<LoginScreen onSubmit={() => {}} isLoading={false} error="Usuário não encontrado no AniList." />)

    expect(screen.getByRole('alert')).toHaveTextContent('Usuário não encontrado no AniList.')
  })

  it('renders provider pills and defaults to AniList', () => {
    render(<LoginScreen onSubmit={() => {}} isLoading={false} error={null} />)
    
    const anilistBtn = screen.getByRole('tab', { name: 'AniList' })
    const kitsuBtn = screen.getByRole('tab', { name: 'Kitsu' })
    
    expect(anilistBtn).toBeInTheDocument()
    expect(kitsuBtn).toBeInTheDocument()
    expect(anilistBtn).toHaveAttribute('aria-selected', 'true')
    expect(kitsuBtn).toHaveAttribute('aria-selected', 'false')
    expect(anilistBtn.className).toMatch(/provider-pill--active/)
    expect(kitsuBtn.className).not.toMatch(/provider-pill--active/)
  })

  it('changes dynamic placeholder when provider changes', () => {
    render(<LoginScreen onSubmit={() => {}} isLoading={false} error={null} />)
    
    expect(screen.getByPlaceholderText('Seu usuário no AniList...')).toBeInTheDocument()
    
    fireEvent.click(screen.getByRole('tab', { name: 'Kitsu' }))
    
    expect(screen.getByPlaceholderText('Seu usuário no Kitsu...')).toBeInTheDocument()
    expect(screen.getByLabelText('Username do Kitsu')).toBeInTheDocument()
  })

  it('persists selected provider in localStorage and submits correct provider', () => {
    const onSubmit = vi.fn()
    render(<LoginScreen onSubmit={onSubmit} isLoading={false} error={null} />)
    
    fireEvent.click(screen.getByRole('tab', { name: 'Kitsu' }))
    
    expect(localStorage.getItem('animatch_provider')).toBe('kitsu')
    
    fireEvent.change(screen.getByLabelText('Username do Kitsu'), {
      target: { value: 'testuser' },
    })
    fireEvent.click(screen.getByRole('button', { name: /gerar recomendações/i }))

    expect(onSubmit).toHaveBeenCalledWith('testuser', 'kitsu')
  })

  it('restores provider from localStorage on mount', () => {
    localStorage.setItem('animatch_provider', JSON.stringify('kitsu'))
    render(<LoginScreen onSubmit={() => {}} isLoading={false} error={null} />)
    
    const kitsuTab = screen.getByRole('tab', { name: 'Kitsu' })
    expect(kitsuTab).toHaveAttribute('aria-selected', 'true')
    expect(kitsuTab.className).toMatch(/provider-pill--active/)
    expect(screen.getByPlaceholderText('Seu usuário no Kitsu...')).toBeInTheDocument()
  })

  it('renders recent users with provider label and handles click', () => {
    const onSubmit = vi.fn()
    const recent = [
      { username: 'user1', provider: 'anilist' },
      { username: 'user2', provider: 'kitsu' },
    ]
    render(<LoginScreen onSubmit={onSubmit} isLoading={false} error={null} recentUsers={recent} />)

    const btn1 = screen.getByRole('button', { name: '@user1 (AniList)' })
    const btn2 = screen.getByRole('button', { name: '@user2 (Kitsu)' })

    expect(btn1).toBeInTheDocument()
    expect(btn2).toBeInTheDocument()

    fireEvent.click(btn2)
    expect(onSubmit).toHaveBeenCalledWith('user2', 'kitsu')
  })

  it('renders cloud sync button when unauthenticated and calls onOpenAuthModal on click', () => {
    const onOpenAuthModal = vi.fn()
    render(
      <LoginScreen
        onSubmit={() => {}}
        isLoading={false}
        error={null}
        user={null}
        onOpenAuthModal={onOpenAuthModal}
      />
    )

    const syncBtn = screen.getByRole('button', { name: /entrar \/ sincronizar|sincronização em nuvem|entrar/i })
    expect(syncBtn).toBeInTheDocument()

    fireEvent.click(syncBtn)
    expect(onOpenAuthModal).toHaveBeenCalledTimes(1)
  })

  it('renders user email and sync status badge when authenticated', () => {
    render(
      <LoginScreen
        onSubmit={() => {}}
        isLoading={false}
        error={null}
        user={{ email: 'user@example.com' }}
        syncStatus="synced"
      />
    )

    expect(screen.getByText(/user@example\.com/)).toBeInTheDocument()
    expect(screen.getByText('👤')).toHaveAttribute('aria-hidden', 'true')
    expect(screen.queryByRole('button', { name: /entrar \/ sincronizar/i })).not.toBeInTheDocument()
  })

  it('pre-fills username from linkedUsernames for default and switched providers', () => {
    const linked = { anilist: 'linkedAni', kitsu: 'linkedKitsu', mal: 'linkedMal' }
    render(
      <LoginScreen
        onSubmit={() => {}}
        isLoading={false}
        error={null}
        linkedUsernames={linked}
      />
    )

    const input = screen.getByLabelText('Username do AniList')
    expect(input).toHaveValue('linkedAni')

    fireEvent.click(screen.getByRole('tab', { name: 'Kitsu' }))
    expect(screen.getByLabelText('Username do Kitsu')).toHaveValue('linkedKitsu')

    fireEvent.click(screen.getByRole('tab', { name: 'MyAnimeList' }))
    expect(screen.getByLabelText('Username do MyAnimeList')).toHaveValue('linkedMal')
  })

  it('renders clear history button when recentUsers is non-empty and calls onClearRecentUsers', () => {
    const onClearRecentUsers = vi.fn()
    const recent = [{ username: 'user1', provider: 'anilist' }]
    render(
      <LoginScreen
        onSubmit={() => {}}
        isLoading={false}
        error={null}
        recentUsers={recent}
        onClearRecentUsers={onClearRecentUsers}
      />
    )

    const clearBtn = screen.getByTestId('clear-recent-users-btn')
    expect(clearBtn).toBeInTheDocument()
    fireEvent.click(clearBtn)
    expect(onClearRecentUsers).toHaveBeenCalledTimes(1)
  })

  it('renders sign out button and card navigation button when user is logged in with username', () => {
    const onSignOut = vi.fn()
    const onSubmit = vi.fn()
    render(
      <LoginScreen
        onSubmit={onSubmit}
        isLoading={false}
        error={null}
        user={{ email: 'user@example.com' }}
        syncStatus="synced"
        initialUsername="myuser"
        onSignOut={onSignOut}
      />
    )

    const signOutBtn = screen.getByTestId('login-signout-btn')
    expect(signOutBtn).toBeInTheDocument()
    fireEvent.click(signOutBtn)
    expect(onSignOut).toHaveBeenCalledTimes(1)

    const navCardsBtn = screen.getByTestId('login-nav-cards-btn')
    expect(navCardsBtn).toBeInTheDocument()
    fireEvent.click(navCardsBtn)
    expect(onSubmit).toHaveBeenCalledWith('myuser', 'anilist')
  })

  it('renders updated calculation explanation in FAQ', () => {
    render(<LoginScreen onSubmit={() => {}} isLoading={false} error={null} />)

    expect(screen.getByText('Como a nota é calculada?')).toBeInTheDocument()
    expect(screen.getByText(/A nota de Match combina duas coisas:/i)).toBeInTheDocument()
    expect(screen.getByText(/Seu perfil de gostos/i)).toBeInTheDocument()
    expect(screen.getByText(/Avaliação da comunidade/i)).toBeInTheDocument()
    expect(screen.getByText(/média ponderada dinâmica/i)).toBeInTheDocument()

    // tópicos do FAQ
    expect(screen.getByText(/O que significa o Match/i)).toBeInTheDocument()
    expect(screen.getByText(/O AniMatch usa inteligência artificial\?/i)).toBeInTheDocument()
    expect(screen.getByText(/Quais são os critérios dos selos/i)).toBeInTheDocument()
    expect(screen.getByText(/Como funcionam os modos Destaques/i)).toBeInTheDocument()
    expect(screen.getByText(/Como funciona a disponibilidade/i)).toBeInTheDocument()
    expect(screen.getByText(/As recomendações vêm de onde\? O que é o escopo Plan-to-Watch/i)).toBeInTheDocument()
  })

  it('renders language selector in top nav and handles language changes', () => {
    const onLanguageChange = vi.fn()
    render(
      <LoginScreen
        onSubmit={() => {}}
        isLoading={false}
        error={null}
        onLanguageChange={onLanguageChange}
      />
    )

    const select = screen.getByTestId('landing-language-select')
    expect(select).toBeInTheDocument()
    expect(select).toHaveValue('pt-BR')

    fireEvent.change(select, { target: { value: 'en' } })
    expect(onLanguageChange).toHaveBeenCalledWith('en')
    expect(localStorage.getItem('animatch_lang')).toBe('en')
  })

  it('uses theme tokens without hardcoded oklch colors in LoginScreen.module.css FAQ and landing styles', () => {
    const css = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/LoginScreen.module.css'),
      'utf8'
    )

    expect(css).not.toMatch(/oklch\(/)

    const faqOpenMatch = css.match(/\.faq-item\[open\]\s*\{([^}]*)\}/)
    expect(faqOpenMatch).not.toBeNull()
    expect(faqOpenMatch[1]).toContain('var(--surface-2)')
    expect(faqOpenMatch[1]).toContain('var(--color-primary)')
    expect(faqOpenMatch[1]).not.toMatch(/#[0-9a-fA-F]{3,8}|oklch\(/)

    const faqAnswerMatch = css.match(/\.faq-answer\s*\{([^}]*)\}/)
    expect(faqAnswerMatch).not.toBeNull()
    expect(faqAnswerMatch[1]).toContain('var(--color-muted)')
    expect(faqAnswerMatch[1]).not.toMatch(/#[0-9a-fA-F]{3,8}|oklch\(/)
  })
})


