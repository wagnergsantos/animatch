import { test, expect } from '@playwright/test'

const MOCK_ANILIST_ENTRIES = [
  {
    status: 'COMPLETED',
    score: 9.5,
    media: {
      id: 1,
      idMal: 1001,
      isAdult: false,
      title: { romaji: 'Sousou no Frieren', english: "Frieren: Beyond Journey's End" },
      status: 'FINISHED',
      format: 'TV',
      episodes: 28,
      seasonYear: 2023,
      startDate: { year: 2023, month: 9, day: 29 },
      genres: ['Adventure', 'Drama', 'Fantasy'],
      description: 'After a ten-year quest to defeat the Demon King, Frieren begins a new journey.',
      coverImage: { large: '' },
      averageScore: 91,
      popularity: 350000,
      siteUrl: 'https://anilist.co/anime/1',
      externalLinks: [],
    },
  },
  {
    status: 'COMPLETED',
    score: 9,
    media: {
      id: 2,
      idMal: 1002,
      isAdult: false,
      title: { romaji: 'Dungeon Meshi', english: 'Delicious in Dungeon' },
      status: 'FINISHED',
      format: 'TV',
      episodes: 24,
      seasonYear: 2024,
      startDate: { year: 2024, month: 1, day: 4 },
      genres: ['Adventure', 'Comedy', 'Fantasy'],
      description: 'Adventurers cook monsters to survive inside a dungeon.',
      coverImage: { large: '' },
      averageScore: 86,
      popularity: 240000,
      siteUrl: 'https://anilist.co/anime/2',
      externalLinks: [],
    },
  },
  {
    status: 'COMPLETED',
    score: 8.5,
    media: {
      id: 3,
      idMal: 1003,
      isAdult: false,
      title: { romaji: 'Vinland Saga', english: 'Vinland Saga' },
      status: 'FINISHED',
      format: 'TV',
      episodes: 24,
      seasonYear: 2019,
      startDate: { year: 2019, month: 7, day: 8 },
      genres: ['Action', 'Adventure', 'Drama'],
      description: 'Young Thorfinn seeks revenge in Viking-age Europe.',
      coverImage: { large: '' },
      averageScore: 87,
      popularity: 420000,
      siteUrl: 'https://anilist.co/anime/3',
      externalLinks: [],
    },
  },
  {
    status: 'PLANNING',
    score: 0,
    media: {
      id: 101,
      idMal: 2001,
      isAdult: false,
      title: { romaji: 'Mushishi', english: 'Mushishi' },
      status: 'FINISHED',
      format: 'TV',
      episodes: 26,
      seasonYear: 2005,
      startDate: { year: 2005, month: 10, day: 23 },
      genres: ['Adventure', 'Fantasy', 'Mystery'],
      description: 'Ginko travels to study ethereal creatures called Mushi.',
      coverImage: { large: '' },
      averageScore: 86,
      popularity: 210000,
      siteUrl: 'https://anilist.co/anime/101',
      externalLinks: [{ site: 'Crunchyroll', url: 'https://www.crunchyroll.com/mushishi', type: 'STREAMING' }],
    },
  },
  {
    status: 'PLANNING',
    score: 0,
    media: {
      id: 102,
      idMal: 2002,
      isAdult: false,
      title: { romaji: 'Made in Abyss', english: 'Made in Abyss' },
      status: 'FINISHED',
      format: 'TV',
      episodes: 13,
      seasonYear: 2017,
      startDate: { year: 2017, month: 7, day: 7 },
      genres: ['Adventure', 'Drama', 'Fantasy', 'Mystery'],
      description: 'Riko descends into the Abyss searching for her mother.',
      coverImage: { large: '' },
      averageScore: 86,
      popularity: 310000,
      siteUrl: 'https://anilist.co/anime/102',
      externalLinks: [],
    },
  },
]

async function mockAnilistSuccess(page) {
  await page.route('**/anilist-api', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        data: {
          MediaListCollection: {
            lists: [{ entries: MOCK_ANILIST_ENTRIES }],
          },
        },
      }),
    })
  })
}

test.describe('Fluxos críticos do Animatch', () => {
  test('carrega tela de login com estilos aplicados e sem erros de runtime', async ({ page }) => {
    const runtimeErrors = []
    page.on('pageerror', (err) => runtimeErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error' && msg.text().includes('Invalid hook call')) {
        runtimeErrors.push(msg.text())
      }
    })

    await page.goto('/')

    const usernameInput = page.getByLabel('Username do AniList')
    await expect(usernameInput).toBeVisible()

    // Garante que CSS Modules estão ativos (teria detectado camelCaseOnly)
    const submitBtn = page.getByRole('button', { name: /gerar recomendações/i })
    await expect(submitBtn).toBeVisible()
    const hasScopedClass = await submitBtn.evaluate((el) => el.className.length > 0)
    expect(hasScopedClass).toBe(true)

    expect(runtimeErrors).toEqual([])
  })

  test('login AniList → dashboard → recomendações → modal de detalhes → troca de conta', async ({ page }) => {
    await mockAnilistSuccess(page)
    await page.goto('/')

    await page.getByLabel('Username do AniList').fill('e2euser')
    await page.getByRole('button', { name: /gerar recomendações/i }).click()

    // Transição para Dashboard e sincronização da URL
    await expect(page.getByText('e2euser')).toBeVisible({ timeout: 10000 })
    expect(page.url()).toContain('user=e2euser')
    expect(page.url()).toContain('provider=anilist')

    // Recomendações geradas a partir da lista PLANNING
    const recommendedTitle = page.getByText('Mushishi').first()
    await expect(recommendedTitle).toBeVisible()

    // Abre modal de detalhes e fecha com Escape
    await recommendedTitle.click()
    const detailDialog = page.getByRole('dialog')
    await expect(detailDialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(detailDialog).toBeHidden()

    // Abre Configurações e troca de conta
    await page.getByRole('button', { name: /configurações/i }).click()
    await page.getByRole('button', { name: /trocar de conta/i }).click()

    await expect(page.getByLabel('Username do AniList')).toBeVisible()
    expect(page.url()).not.toContain('user=')
  })

  test('exibe erro amigável quando usuário não existe no AniList', async ({ page }) => {
    await page.route('**/anilist-api', async (route) => {
      await route.fulfill({
        status: 404,
        contentType: 'application/json',
        body: JSON.stringify({
          errors: [{ message: 'User not found', status: 404 }],
        }),
      })
    })

    await page.goto('/')
    await page.getByLabel('Username do AniList').fill('usuario_inexistente_xyz')
    await page.getByRole('button', { name: /gerar recomendações/i }).click()

    await expect(page.getByRole('alert')).toBeVisible({ timeout: 10000 })
    await expect(page.getByLabel('Username do AniList')).toBeVisible()
  })

  test('troca de tema em Configurações e persistência após reload sem flash', async ({ page }) => {
    await mockAnilistSuccess(page)
    await page.goto('/')

    await page.getByLabel('Username do AniList').fill('e2euser')
    await page.getByRole('button', { name: /gerar recomendações/i }).click()
    await expect(page.getByText('e2euser')).toBeVisible({ timeout: 10000 })

    // Abre Configurações e seleciona Abissal (OLED)
    await page.getByRole('button', { name: /configurações/i }).click()
    await page.getByTestId('theme-option-abyss-dark').click()

    await expect(page.locator('html')).toHaveAttribute('data-palette', 'abyss-dark')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

    // Troca para Náutica Claro e recarrega a página
    await page.getByTestId('theme-option-nautical-light').click()
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'nautical-light')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-palette', 'nautical-light')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  })

  test('visitante explora modo demonstração em 1 clique e sai para usar conta própria', async ({ page }) => {
    await page.goto('/')

    await page.getByTestId('try-demo-btn').click()

    await expect(page.getByTestId('demo-mode-banner')).toBeVisible()
    await expect(page.getByText("Frieren: Beyond Journey's End").first()).toBeVisible()
    expect(page.url()).not.toContain('user=')

    await page.getByTestId('exit-demo-btn').click()
    await expect(page.getByLabel('Username do AniList')).toBeVisible()
  })
})
