import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import SettingsPage from './SettingsPage.jsx'
import { STREAMING_SERVICES } from '../logic/streaming.js'
import { clearProviderCache } from '../api/index.js'
import { deleteCloudAnimeList } from '../cache/cloudListSync.js'
import { clearAllLocalData, readIdbCache } from '../cache/idbCache.js'

vi.mock('../api/index.js', () => ({
  clearProviderCache: vi.fn(),
}))

vi.mock('../cache/cloudListSync.js', () => ({
  deleteCloudAnimeList: vi.fn().mockResolvedValue(true),
}))

vi.mock('../cache/idbCache.js', () => ({
  clearAllLocalData: vi.fn().mockResolvedValue(undefined),
  readIdbCache: vi.fn().mockResolvedValue(null),
  buildProviderCacheKey: vi.fn((prov, user) => `cache_${prov}_${user}`),
}))

describe('SettingsPage', () => {
  const defaultProps = {
    user: null,
    syncStatus: 'idle',
    onOpenAuthModal: vi.fn(),
    onSignOut: vi.fn(),
    linkedUsernames: { anilist: 'ani_hero', kitsu: 'kitsu_hero', mal: 'mal_hero' },
    onLinkedUsernamesChange: vi.fn(),
    subscriptions: ['Crunchyroll'],
    onSubscriptionsChange: vi.fn(),
    streamingBoost: false,
    onStreamingBoostChange: vi.fn(),
    titlePref: 'english',
    onTitlePrefChange: vi.fn(),
    theme: 'nautical-dark',
    onThemeChange: vi.fn(),
    onRefresh: vi.fn(),
    isLoading: false,
    onLogout: vi.fn(),
    provider: 'anilist',
  }

  it('renders all 5 main settings sections and does not render legal section', () => {
    render(<SettingsPage {...defaultProps} />)

    expect(screen.getByRole('heading', { name: /Conta.*Sincronização|Conta AniMatch/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Contas Vinculadas/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Streaming.*Assinaturas/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Preferências de Interface|Interface/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Dados da Lista/i })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /Sobre, Privacidade & Termos/i })).not.toBeInTheDocument()
    expect(screen.queryByTestId('settings-legal-btn')).not.toBeInTheDocument()
  })

  describe('Cloud Account & Auth', () => {
    it('renders login prompt and button when user is not logged in', () => {
      const onOpenAuthModal = vi.fn()
      render(<SettingsPage {...defaultProps} user={null} onOpenAuthModal={onOpenAuthModal} />)

      const loginBtn = screen.getByRole('button', { name: /entrar|sincronização em nuvem/i })
      expect(loginBtn).toBeInTheDocument()

      fireEvent.click(loginBtn)
      expect(onOpenAuthModal).toHaveBeenCalledTimes(1)
    })

    it('renders user email, sync badge and logout button when logged in', () => {
      const onSignOut = vi.fn()
      const onLogout = vi.fn()
      const user = { email: 'otaku@example.com' }
      const { rerender } = render(
        <SettingsPage
          {...defaultProps}
          user={user}
          syncStatus="synced"
          onSignOut={onSignOut}
          onLogout={onLogout}
        />
      )

      expect(screen.getByText('otaku@example.com')).toBeInTheDocument()
      expect(screen.getByText(/sincronizado na nuvem/i)).toBeInTheDocument()

      rerender(
        <SettingsPage
          {...defaultProps}
          user={user}
          syncStatus="syncing"
          onSignOut={onSignOut}
          onLogout={onLogout}
        />
      )
      expect(screen.getByText(/sincronizando/i)).toBeInTheDocument()

      const signOutBtn = screen.getByRole('button', { name: /sair da conta/i })
      expect(signOutBtn).toBeInTheDocument()

      fireEvent.click(signOutBtn)
      expect(onSignOut).toHaveBeenCalledTimes(1)
      expect(onLogout).toHaveBeenCalledTimes(1)
    })
  })

  describe('Linked Accounts', () => {
    it('adds a linked account only when clicking Connect (never on keystroke)', () => {
      const onLinkedUsernamesChange = vi.fn()
      render(
        <SettingsPage
          {...defaultProps}
          linkedUsernames={{ anilist: 'ani_hero', kitsu: '', mal: '' }}
          onLinkedUsernamesChange={onLinkedUsernamesChange}
        />
      )

      const usernameInput = screen.getByLabelText(/usuário/i)
      const providerSelect = screen.getByLabelText(/provedor/i)
      const connectBtn = screen.getByRole('button', { name: /^conectar$/i })

      // AniList já está conectado → só Kitsu e MyAnimeList aparecem no select
      expect(within(providerSelect).queryByRole('option', { name: 'AniList' })).not.toBeInTheDocument()
      expect(within(providerSelect).getByRole('option', { name: 'Kitsu' })).toBeInTheDocument()
      expect(within(providerSelect).getByRole('option', { name: 'MyAnimeList' })).toBeInTheDocument()
      expect(connectBtn).toBeDisabled()

      fireEvent.change(providerSelect, { target: { value: 'mal' } })
      fireEvent.change(usernameInput, { target: { value: '  mal_hero  ' } })

      // Digitar não conecta nem dispara onLinkedUsernamesChange
      expect(onLinkedUsernamesChange).not.toHaveBeenCalled()
      expect(connectBtn).not.toBeDisabled()

      fireEvent.click(connectBtn)
      expect(onLinkedUsernamesChange).toHaveBeenCalledWith({
        anilist: 'ani_hero',
        kitsu: '',
        mal: 'mal_hero',
      })
      expect(usernameInput).toHaveValue('')
    })

    it('hides the add-account form when all providers are already linked', () => {
      render(
        <SettingsPage
          {...defaultProps}
          linkedUsernames={{ anilist: 'ani_hero', kitsu: 'kitsu_hero', mal: 'mal_hero' }}
        />
      )

      expect(screen.queryByRole('button', { name: /^conectar$/i })).not.toBeInTheDocument()
      expect(screen.getByText('@ani_hero')).toBeInTheDocument()
      expect(screen.getByText('@kitsu_hero')).toBeInTheDocument()
      expect(screen.getByText('@mal_hero')).toBeInTheDocument()
    })

    it('allows syncing and unlinking individual connected providers', () => {
      const onRefreshProvider = vi.fn()
      const onLinkedUsernamesChange = vi.fn()
      render(
        <SettingsPage
          {...defaultProps}
          linkedUsernames={{ anilist: 'ani_hero', kitsu: 'kitsu_hero', mal: '' }}
          onRefreshProvider={onRefreshProvider}
          onLinkedUsernamesChange={onLinkedUsernamesChange}
        />
      )

      // Sync button for AniList
      const aniSyncBtn = screen.getByTitle('Sincronizar AniList')
      expect(aniSyncBtn).not.toBeDisabled()
      fireEvent.click(aniSyncBtn)
      expect(onRefreshProvider).toHaveBeenCalledWith('anilist')

      // Empty MAL is not in the connected list
      expect(screen.queryByTitle('Sincronizar MyAnimeList')).not.toBeInTheDocument()

      // Unlink button for Kitsu
      const kitsuUnlinkBtn = screen.getByTitle('Desvincular conta do Kitsu')
      expect(kitsuUnlinkBtn).toBeInTheDocument()
      fireEvent.click(kitsuUnlinkBtn)
      expect(onLinkedUsernamesChange).toHaveBeenCalledWith({
        anilist: 'ani_hero',
        kitsu: '',
        mal: '',
      })
    })

    it('only disables and shows loading state on the syncing provider button', () => {
      render(
        <SettingsPage
          {...defaultProps}
          linkedUsernames={{ anilist: 'ani_hero', kitsu: 'kitsu_hero', mal: 'mal_hero' }}
          loadingProviders={['kitsu']}
        />
      )

      // Kitsu is syncing
      const kitsuSyncBtn = screen.getByTitle('Sincronizar Kitsu')
      expect(kitsuSyncBtn).toBeDisabled()
      expect(kitsuSyncBtn).toHaveTextContent(/sincronizando/i)

      // AniList is NOT syncing -> stays enabled
      const aniSyncBtn = screen.getByTitle('Sincronizar AniList')
      expect(aniSyncBtn).not.toBeDisabled()
      expect(aniSyncBtn).toHaveTextContent(/sincronizar/i)
      expect(aniSyncBtn).not.toHaveTextContent(/sincronizando/i)

      // MAL is NOT syncing -> stays enabled
      const malSyncBtn = screen.getByTitle('Sincronizar MyAnimeList')
      expect(malSyncBtn).not.toBeDisabled()
    })

    it('shows local-only notice for guest users and hides it for logged-in users', () => {
      const onOpenAuthModal = vi.fn()
      const { rerender } = render(
        <SettingsPage
          {...defaultProps}
          user={null}
          onOpenAuthModal={onOpenAuthModal}
        />
      )

      const notice = screen.getByTestId('local-only-accounts-notice')
      expect(notice).toBeInTheDocument()
      expect(notice).toHaveTextContent(/apenas neste navegador/i)

      const ctaBtn = within(notice).getByRole('button', { name: /salvar na nuvem/i })
      fireEvent.click(ctaBtn)
      expect(onOpenAuthModal).toHaveBeenCalledTimes(1)

      rerender(
        <SettingsPage
          {...defaultProps}
          user={{ id: 'u1', email: 'user@example.com' }}
          onOpenAuthModal={onOpenAuthModal}
        />
      )
      expect(screen.queryByTestId('local-only-accounts-notice')).not.toBeInTheDocument()
    })

    it('disables unlink on the only active guest account and switches session when unlinking active account with another linked', () => {
      const onLinkedUsernamesChange = vi.fn()
      const onSwitchAccount = vi.fn()

      const { rerender } = render(
        <SettingsPage
          {...defaultProps}
          user={null}
          username="guest_mal"
          provider="mal"
          linkedUsernames={{ anilist: '', kitsu: '', mal: 'guest_mal' }}
          onLinkedUsernamesChange={onLinkedUsernamesChange}
          onSwitchAccount={onSwitchAccount}
        />
      )

      const singleUnlinkBtn = screen.getByRole('button', { name: /desvincular/i })
      expect(singleUnlinkBtn).toBeDisabled()

      rerender(
        <SettingsPage
          {...defaultProps}
          user={null}
          username="guest_mal"
          provider="mal"
          linkedUsernames={{ anilist: 'guest_ani', kitsu: '', mal: 'guest_mal' }}
          onLinkedUsernamesChange={onLinkedUsernamesChange}
          onSwitchAccount={onSwitchAccount}
        />
      )

      const malUnlinkBtn = screen.getByTitle('Desvincular conta do MyAnimeList')
      expect(malUnlinkBtn).not.toBeDisabled()
      fireEvent.click(malUnlinkBtn)

      expect(onLinkedUsernamesChange).toHaveBeenCalledWith({
        anilist: 'guest_ani',
        kitsu: '',
        mal: '',
      })
      expect(onSwitchAccount).toHaveBeenCalledWith('guest_ani', 'anilist')
    })
  })

  describe('Streaming & Subscriptions', () => {
    it('renders all streaming checkboxes and toggles them', () => {
      const onSubscriptionsChange = vi.fn()
      render(
        <SettingsPage
          {...defaultProps}
          subscriptions={['Netflix']}
          onSubscriptionsChange={onSubscriptionsChange}
        />
      )

      STREAMING_SERVICES.forEach((service) => {
        expect(screen.getByRole('checkbox', { name: service })).toBeInTheDocument()
      })

      const crunchyrollCb = screen.getByRole('checkbox', { name: 'Crunchyroll' })
      expect(crunchyrollCb).not.toBeChecked()
      fireEvent.click(crunchyrollCb)
      expect(onSubscriptionsChange).toHaveBeenCalledWith(['Netflix', 'Crunchyroll'])

      const netflixCb = screen.getByRole('checkbox', { name: 'Netflix' })
      expect(netflixCb).toBeChecked()
      fireEvent.click(netflixCb)
      expect(onSubscriptionsChange).toHaveBeenCalledWith([])
    })

    it('renders streaming boost toggle and updates on change', () => {
      const onStreamingBoostChange = vi.fn()
      const { rerender } = render(
        <SettingsPage
          {...defaultProps}
          streamingBoost={false}
          onStreamingBoostChange={onStreamingBoostChange}
        />
      )

      const boostCheckbox = screen.getByRole('checkbox', {
        name: /mostrar primeiro os animes das minhas assinaturas/i,
      })
      expect(boostCheckbox).not.toBeChecked()

      fireEvent.click(boostCheckbox)
      expect(onStreamingBoostChange).toHaveBeenCalledWith(true)

      rerender(
        <SettingsPage
          {...defaultProps}
          streamingBoost={true}
          onStreamingBoostChange={onStreamingBoostChange}
        />
      )
      expect(boostCheckbox).toBeChecked()
    })
  })

  describe('Interface Preferences', () => {
    it('allows changing title preference', () => {
      const onTitlePrefChange = vi.fn()
      render(
        <SettingsPage
          {...defaultProps}
          titlePref="english"
          onTitlePrefChange={onTitlePrefChange}
        />
      )

      const titleSelect = screen.getByLabelText(/título dos animes/i)
      expect(titleSelect).toHaveValue('english')

      fireEvent.change(titleSelect, { target: { value: 'romaji' } })
      expect(onTitlePrefChange).toHaveBeenCalledWith('romaji')
    })

    it('renders theme picker and language selector and notifies on theme change', () => {
      const onThemeChange = vi.fn()
      render(<SettingsPage {...defaultProps} theme="nautical-dark" onThemeChange={onThemeChange} />)
      expect(screen.getByText(/^tema$/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/idioma/i)).toBeInTheDocument()

      fireEvent.click(screen.getByTestId('theme-option-abyss-dark'))
      expect(onThemeChange).toHaveBeenCalledWith('abyss-dark')
    })
  })

  describe('List Data & Actions', () => {
    it('renders single-provider sync button and logout button when 1 account is active', () => {
      const onRefresh = vi.fn()
      const onLogout = vi.fn()
      const { rerender } = render(
        <SettingsPage
          {...defaultProps}
          linkedUsernames={{ anilist: 'ani_hero', kitsu: '', mal: '' }}
          provider="anilist"
          isLoading={false}
          onRefresh={onRefresh}
          onLogout={onLogout}
        />
      )

      const syncBtn = screen.getByRole('button', { name: /sincronizar anilist/i })
      expect(syncBtn).toBeInTheDocument()
      expect(syncBtn).not.toBeDisabled()
      fireEvent.click(syncBtn)
      expect(onRefresh).toHaveBeenCalledTimes(1)

      const logoutBtn = screen.getByRole('button', { name: /trocar de conta/i })
      expect(logoutBtn).toBeInTheDocument()
      fireEvent.click(logoutBtn)
      expect(onLogout).toHaveBeenCalledTimes(1)

      rerender(
        <SettingsPage
          {...defaultProps}
          linkedUsernames={{ anilist: 'ani_hero', kitsu: '', mal: '' }}
          provider="anilist"
          isLoading={true}
          onRefresh={onRefresh}
          onLogout={onLogout}
        />
      )
      const syncingBtn = screen.getByRole('button', { name: /sincronizando com anilist/i })
      expect(syncingBtn).toBeDisabled()
    })

    it('renders sync all button and disconnect session button when multi-provider is active', () => {
      const onRefresh = vi.fn()
      const onLogout = vi.fn()
      const { rerender } = render(
        <SettingsPage
          {...defaultProps}
          linkedUsernames={{ anilist: 'ani_hero', kitsu: 'kitsu_hero', mal: 'mal_hero' }}
          isLoading={false}
          onRefresh={onRefresh}
          onLogout={onLogout}
        />
      )

      const syncAllBtn = screen.getByRole('button', { name: /sincronizar todos os provedores/i })
      expect(syncAllBtn).toBeInTheDocument()
      expect(syncAllBtn).not.toBeDisabled()
      fireEvent.click(syncAllBtn)
      expect(onRefresh).toHaveBeenCalledTimes(1)

      const disconnectBtn = screen.getByRole('button', { name: /desconectar sessão atual/i })
      expect(disconnectBtn).toBeInTheDocument()
      fireEvent.click(disconnectBtn)
      expect(onLogout).toHaveBeenCalledTimes(1)

      rerender(
        <SettingsPage
          {...defaultProps}
          linkedUsernames={{ anilist: 'ani_hero', kitsu: 'kitsu_hero', mal: 'mal_hero' }}
          isLoading={true}
          onRefresh={onRefresh}
          onLogout={onLogout}
        />
      )
      const syncingAllBtn = screen.getByRole('button', { name: /sincronizando todos os provedores/i })
      expect(syncingAllBtn).toBeDisabled()
    })

    it('clears provider cache and cloud anime list when unlinking a provider', () => {
      const onLinkedUsernamesChange = vi.fn()
      render(
        <SettingsPage
          {...defaultProps}
          user={{ id: 'u-cloud-99', email: 'test@example.com' }}
          linkedUsernames={{ anilist: 'ani_hero', kitsu: 'kitsu_hero', mal: '' }}
          onLinkedUsernamesChange={onLinkedUsernamesChange}
        />
      )

      const kitsuUnlinkBtn = screen.getByTitle('Desvincular conta do Kitsu')
      fireEvent.click(kitsuUnlinkBtn)

      expect(clearProviderCache).toHaveBeenCalledWith('kitsu_hero', 'kitsu')
      expect(deleteCloudAnimeList).toHaveBeenCalledWith('u-cloud-99', 'kitsu', 'kitsu_hero')
      expect(onLinkedUsernamesChange).toHaveBeenCalledWith({
        anilist: 'ani_hero',
        kitsu: '',
        mal: '',
      })
    })

    it('clears all local browser data when clicking clear local data button', async () => {
      const onLogout = vi.fn()
      render(<SettingsPage {...defaultProps} onLogout={onLogout} />)

      const clearLocalBtn = screen.getByTestId('clear-local-data-btn')
      fireEvent.click(clearLocalBtn)

      await waitFor(() => {
        expect(clearAllLocalData).toHaveBeenCalledTimes(1)
        expect(onLogout).toHaveBeenCalledTimes(1)
      })
    })

    it('requires explicit confirmation before deleting cloud account and calls onDeleteAccount', async () => {
      const onDeleteAccount = vi.fn().mockResolvedValue({ error: null })
      const onLogout = vi.fn()
      render(
        <SettingsPage
          {...defaultProps}
          user={{ id: 'u-del', email: 'delete@example.com' }}
          onDeleteAccount={onDeleteAccount}
          onLogout={onLogout}
        />
      )

      const deleteBtn = screen.getByTestId('delete-cloud-account-btn')
      fireEvent.click(deleteBtn)

      // Confirmation step appears and requires typing "excluir"
      const input = screen.getByTestId('delete-account-input')
      const confirmBtn = screen.getByTestId('confirm-delete-account-btn')
      expect(confirmBtn).toBeDisabled()

      fireEvent.change(input, { target: { value: 'excluir' } })
      expect(confirmBtn).not.toBeDisabled()
      fireEvent.click(confirmBtn)

      await waitFor(() => {
        expect(onDeleteAccount).toHaveBeenCalledTimes(1)
        expect(onLogout).toHaveBeenCalledTimes(1)
      })
    })

    it('shows accessible error alert and does not log out when deleteAccount fails', async () => {
      const onDeleteAccount = vi.fn().mockResolvedValue({ error: { message: 'RPC error' } })
      const onLogout = vi.fn()
      render(
        <SettingsPage
          {...defaultProps}
          user={{ id: 'u-del', email: 'delete@example.com' }}
          onDeleteAccount={onDeleteAccount}
          onLogout={onLogout}
        />
      )

      fireEvent.click(screen.getByTestId('delete-cloud-account-btn'))
      fireEvent.change(screen.getByTestId('delete-account-input'), { target: { value: 'excluir' } })
      fireEvent.click(screen.getByTestId('confirm-delete-account-btn'))

      await waitFor(() => {
        expect(onDeleteAccount).toHaveBeenCalledTimes(1)
        expect(screen.getByRole('alert')).toBeInTheDocument()
      })
      expect(onLogout).not.toHaveBeenCalled()
    })

    it('displays relative sync time beside connected status badge when cached timestamp is available', async () => {
      const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000
      readIdbCache.mockImplementation(async (key) => {
        if (key.includes('anilist')) {
          return { timestamp: twoHoursAgo }
        }
        return null
      })

      render(<SettingsPage {...defaultProps} />)

      await waitFor(() => {
        expect(screen.getByText(/✓ Conectada • Sincronizado há 2 h/i)).toBeInTheDocument()
      })
    })

    it('disables linked account management and shows demo notice when isDemoMode is true', () => {
      render(<SettingsPage {...defaultProps} isDemoMode={true} />)

      expect(screen.getByTestId('demo-linked-accounts-notice')).toBeInTheDocument()
      expect(screen.queryByLabelText(/usuário/i)).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /desvincular/i })).not.toBeInTheDocument()
    })
  })
})

