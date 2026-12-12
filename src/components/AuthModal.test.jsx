import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import AuthModal from './AuthModal.jsx'
import * as AuthContextModule from '../auth/AuthContext.jsx'

vi.mock('../auth/AuthContext.jsx', () => ({
  useAuth: vi.fn(),
}))

describe('AuthModal', () => {
  let mockSignInWithPassword
  let mockSignUpWithPassword
  let mockSignInWithOAuth
  let mockResetPasswordForEmail
  let mockSignOut

  beforeEach(() => {
    vi.clearAllMocks()
    mockSignInWithPassword = vi.fn()
    mockSignUpWithPassword = vi.fn()
    mockSignInWithOAuth = vi.fn()
    mockResetPasswordForEmail = vi.fn()
    mockSignOut = vi.fn()

    AuthContextModule.useAuth.mockReturnValue({
      user: null,
      session: null,
      isLoading: false,
      signInWithPassword: mockSignInWithPassword,
      signUpWithPassword: mockSignUpWithPassword,
      signInWithOAuth: mockSignInWithOAuth,
      resetPasswordForEmail: mockResetPasswordForEmail,
      signOut: mockSignOut,
    })
  })

  it('renders nothing when isOpen is false', () => {
    const { container } = render(
      <AuthModal isOpen={false} onClose={vi.fn()} />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders dialog when isOpen is true with title and tabs', () => {
    render(<AuthModal isOpen={true} onClose={vi.fn()} />)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toBeInTheDocument()
    expect(dialog).toHaveAttribute('aria-modal', 'true')

    expect(screen.getByRole('tab', { name: /Entrar|Login/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Criar Conta|Sign Up/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Senha|Password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Continuar com Google|Google/i })).toBeInTheDocument()
  })

  it('handles tab switching between login and signup', () => {
    render(<AuthModal isOpen={true} onClose={vi.fn()} />)

    const loginTab = screen.getByRole('tab', { name: /Entrar|Login/i })
    const signupTab = screen.getByRole('tab', { name: /Criar Conta|Sign Up/i })

    expect(loginTab).toHaveAttribute('aria-selected', 'true')
    expect(signupTab).toHaveAttribute('aria-selected', 'false')

    fireEvent.click(signupTab)

    expect(loginTab).toHaveAttribute('aria-selected', 'false')
    expect(signupTab).toHaveAttribute('aria-selected', 'true')
  })

  it('respects initialTab prop', () => {
    render(<AuthModal isOpen={true} initialTab="signup" onClose={vi.fn()} />)

    const signupTab = screen.getByRole('tab', { name: /Criar Conta|Sign Up/i })
    expect(signupTab).toHaveAttribute('aria-selected', 'true')
  })

  it('submits email and password for login and calls onClose on success', async () => {
    mockSignInWithPassword.mockResolvedValue({ data: { user: { id: '123' } }, error: null })
    const handleClose = vi.fn()

    render(<AuthModal isOpen={true} onClose={handleClose} />)

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'user@example.com' } })
    fireEvent.change(screen.getByLabelText(/Senha|Password/i), { target: { value: 'password123' } })

    const submitBtn = screen.getByRole('button', { name: /^Entrar$|^Login$/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'password123',
      })
    })

    await waitFor(() => {
      expect(handleClose).toHaveBeenCalled()
    })
  })

  it('displays error message when login fails', async () => {
    mockSignInWithPassword.mockResolvedValue({
      data: null,
      error: { message: 'Invalid login credentials' },
    })

    render(<AuthModal isOpen={true} onClose={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'user@example.com' } })
    fireEvent.change(screen.getByLabelText(/Senha|Password/i), { target: { value: 'wrongpassword' } })

    const submitBtn = screen.getByRole('button', { name: /^Entrar$|^Login$/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Invalid login credentials/i)
    })
  })

  it('submits email and password for signup with accepted_terms_at metadata and shows confirmation message', async () => {
    mockSignUpWithPassword.mockResolvedValue({
      data: { user: { id: '456' } },
      error: null,
    })

    render(<AuthModal isOpen={true} initialTab="signup" onClose={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'newuser@example.com' } })
    fireEvent.change(screen.getByLabelText(/Senha|Password/i), { target: { value: 'securepassword' } })
    fireEvent.click(screen.getByTestId('terms-consent-checkbox'))

    const submitBtn = screen.getByRole('button', { name: /^Criar Conta$|^Sign Up$/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(mockSignUpWithPassword).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'newuser@example.com',
          password: 'securepassword',
          options: {
            data: expect.objectContaining({
              accepted_terms_at: expect.any(String),
              terms_version: '1.0',
            }),
          },
        })
      )
    })

    await waitFor(() => {
      expect(screen.getByText(/Verifique seu email|confirm/i)).toBeInTheDocument()
    })
  })

  it('blocks signup when 16+ terms consent checkbox is not checked', async () => {
    render(<AuthModal isOpen={true} initialTab="signup" onClose={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'newuser@example.com' } })
    fireEvent.change(screen.getByLabelText(/Senha|Password/i), { target: { value: 'securepassword' } })

    const submitBtn = screen.getByRole('button', { name: /^Criar Conta$|^Sign Up$/i })
    fireEvent.click(submitBtn)

    expect(mockSignUpWithPassword).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/16 anos|termos/i)
  })

  it('triggers resetPasswordForEmail when clicking forgot password in login tab', async () => {
    mockResetPasswordForEmail.mockResolvedValue({ data: {}, error: null })
    render(<AuthModal isOpen={true} onClose={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'recover@example.com' } })
    const forgotBtn = screen.getByTestId('forgot-password-btn')
    fireEvent.click(forgotBtn)

    await waitFor(() => {
      expect(mockResetPasswordForEmail).toHaveBeenCalledWith('recover@example.com')
      expect(screen.getByRole('status')).toHaveTextContent(/recuperação|redefinição|email/i)
    })
  })

  it('displays error message when signup fails', async () => {
    mockSignUpWithPassword.mockResolvedValue({
      data: null,
      error: { message: 'User already registered' },
    })

    render(<AuthModal isOpen={true} initialTab="signup" onClose={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'existing@example.com' } })
    fireEvent.change(screen.getByLabelText(/Senha|Password/i), { target: { value: 'securepassword' } })
    fireEvent.click(screen.getByTestId('terms-consent-checkbox'))

    const submitBtn = screen.getByRole('button', { name: /^Criar Conta$|^Sign Up$/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/User already registered/i)
    })
  })

  it('validates password length before submitting', async () => {
    render(<AuthModal isOpen={true} onClose={vi.fn()} />)

    fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: 'user@example.com' } })
    fireEvent.change(screen.getByLabelText(/Senha|Password/i), { target: { value: '1234567' } })

    const submitBtn = screen.getByRole('button', { name: /^Entrar$|^Login$/i })
    fireEvent.click(submitBtn)

    expect(mockSignInWithPassword).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/8 caracteres|8 characters/i)
  })

  it('triggers Google OAuth login when clicking Google button', async () => {
    mockSignInWithOAuth.mockResolvedValue({ data: { provider: 'google' }, error: null })

    render(<AuthModal isOpen={true} onClose={vi.fn()} />)

    const googleBtn = screen.getByRole('button', { name: /Continuar com Google|Google/i })
    fireEvent.click(googleBtn)

    await waitFor(() => {
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
    })
  })

  it('displays error message when Google OAuth fails', async () => {
    mockSignInWithOAuth.mockResolvedValue({
      data: null,
      error: { message: 'OAuth provider error' },
    })

    render(<AuthModal isOpen={true} onClose={vi.fn()} />)

    const googleBtn = screen.getByRole('button', { name: /Continuar com Google|Google/i })
    fireEvent.click(googleBtn)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/OAuth provider error/i)
    })
  })

  it('blocks Google OAuth on signup tab when 16+ terms consent checkbox is not checked', () => {
    window.sessionStorage.clear()
    render(<AuthModal isOpen={true} initialTab="signup" onClose={vi.fn()} />)

    const googleBtn = screen.getByRole('button', { name: /Continuar com Google|Google/i })
    fireEvent.click(googleBtn)

    expect(mockSignInWithOAuth).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/16 anos|termos/i)
    expect(window.sessionStorage.getItem('animatch_pending_oauth_terms')).toBeNull()
  })

  it('allows Google OAuth on signup tab after checking 16+ terms consent and records pending terms in sessionStorage', async () => {
    window.sessionStorage.clear()
    mockSignInWithOAuth.mockResolvedValue({ data: { provider: 'google' }, error: null })
    render(<AuthModal isOpen={true} initialTab="signup" onClose={vi.fn()} />)

    fireEvent.click(screen.getByTestId('terms-consent-checkbox'))
    const googleBtn = screen.getByRole('button', { name: /Continuar com Google|Google/i })
    fireEvent.click(googleBtn)

    await waitFor(() => {
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      })
    })

    const stored = JSON.parse(window.sessionStorage.getItem('animatch_pending_oauth_terms'))
    expect(stored).toMatchObject({
      accepted_terms_at: expect.any(String),
      terms_version: '1.0',
    })
  })

  it('closes on Escape key or close button or overlay click', () => {
    const handleClose = vi.fn()
    render(<AuthModal isOpen={true} onClose={handleClose} />)

    // Close button
    const closeBtn = screen.getByLabelText(/Fechar|Close/i)
    fireEvent.click(closeBtn)
    expect(handleClose).toHaveBeenCalledTimes(1)

    // Overlay click
    const overlay = screen.getByTestId('auth-modal-overlay')
    fireEvent.click(overlay)
    expect(handleClose).toHaveBeenCalledTimes(2)

    // Escape key
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(handleClose).toHaveBeenCalledTimes(3)
  })
})
