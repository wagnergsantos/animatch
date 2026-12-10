import {
  buildTasteProfile,
  scoreRecommendations,
  resolveYear,
  normalizeFranchiseTitle,
  isSameFranchise,
  isSameFranchiseAnime,
  dedupeAnchorsByFranchise,
  extractBaseFranchiseTitle,
  isAlternativeAdaptation,
  pickFranchiseRoot,
  groupRecommendationsByFranchise,
  calculateWeightedGenreAverage,
  calculateDampedCommunityScore,
  evaluateStatusProxy,
  calculateGenreLiftAdjustments,
  isEligiblePlanningMedia,
  isEligiblePlanningEntry,
  DEFAULT_MIN_GENRE_COUNT,
  DEFAULT_CONFIDENCE_CONSTANT,
  DEFAULT_TASTE_WEIGHT,
  DEFAULT_COMMUNITY_WEIGHT,
} from './recommender.js'

describe('resolveYear', () => {
  it('returns null for null/undefined input', () => {
    expect(resolveYear(null)).toBeNull()
    expect(resolveYear(undefined)).toBeNull()
  })

  it('resolves from item.year', () => {
    expect(resolveYear({ year: 2020 })).toBe(2020)
  })

  it('resolves from item.seasonYear when year is missing', () => {
    expect(resolveYear({ seasonYear: 2019 })).toBe(2019)
  })

  it('resolves from item.startDate.year when year and seasonYear are missing', () => {
    expect(resolveYear({ startDate: { year: 2018 } })).toBe(2018)
  })

  it('resolves from item.media.year when top-level fields are missing', () => {
    expect(resolveYear({ media: { year: 2017 } })).toBe(2017)
  })

  it('resolves from item.media.seasonYear when higher-priority fields are missing', () => {
    expect(resolveYear({ media: { seasonYear: 2016 } })).toBe(2016)
  })

  it('resolves from item.media.startDate.year as the last fallback', () => {
    expect(resolveYear({ media: { startDate: { year: 2015 } } })).toBe(2015)
  })

  it('returns null when no year source is present', () => {
    expect(resolveYear({ title: 'No Year Anime' })).toBeNull()
  })

  it('prioritizes top-level year over media year when both are present', () => {
    expect(resolveYear({ year: 2021, media: { year: 2010 } })).toBe(2021)
  })

  it('treats year 0 as a valid falsy-but-present value via nullish coalescing', () => {
    // 0 ?? seasonYear should short-circuit to 0, not fall through
    expect(resolveYear({ year: 0, seasonYear: 1999 })).toBe(0)
  })
})

describe('isEligiblePlanningMedia and isEligiblePlanningEntry', () => {
  const profile = new Map([['Drama', { adjustedAverage: 8.0 }]])

  it('retorna true para anime com averageScore > 0 mesmo sem tasteProfile', () => {
    const entry = { status: 'PLANNING', media: { averageScore: 75, status: 'FINISHED' } }
    expect(isEligiblePlanningMedia(entry)).toBe(true)
    expect(isEligiblePlanningEntry(entry)).toBe(true)
  })

  it('retorna false para obras NOT_YET_RELEASED mesmo com score ou gênero no perfil', () => {
    const entry = {
      status: 'PLANNING',
      media: { averageScore: 80, status: 'NOT_YET_RELEASED', genres: ['Drama'] },
    }
    expect(isEligiblePlanningMedia(entry, profile)).toBe(false)
    expect(isEligiblePlanningEntry(entry, profile)).toBe(false)
  })

  it('resgata anime sem averageScore se lançado e com gênero no perfil de gosto', () => {
    const entry = {
      status: 'PLAN_TO_WATCH',
      media: { averageScore: null, status: 'FINISHED', genres: ['Drama', 'Mystery'] },
    }
    expect(isEligiblePlanningMedia(entry, profile)).toBe(true)
    expect(isEligiblePlanningEntry(entry, profile)).toBe(true)
  })

  it('descarta anime sem averageScore quando perfil não contém os gêneros da obra', () => {
    const entry = {
      status: 'PLANNING',
      media: { averageScore: null, status: 'FINISHED', genres: ['Mecha'] },
    }
    expect(isEligiblePlanningMedia(entry, profile)).toBe(false)
    expect(isEligiblePlanningEntry(entry, profile)).toBe(false)
  })

  it('descarta anime sem averageScore quando nenhum tasteProfile é fornecido', () => {
    const entry = {
      status: 'PLANNING',
      media: { averageScore: null, status: 'FINISHED', genres: ['Drama'] },
    }
    expect(isEligiblePlanningMedia(entry)).toBe(false)
    expect(isEligiblePlanningEntry(entry)).toBe(false)
  })
})

describe('buildTasteProfile', () => {
  it('calculates average score and tracks total vs scored count per genre', () => {
    const entries = [
      { score: 8, media: { genres: ['Action', 'Adventure'] } },
      { score: 6, media: { genres: ['Action', 'Drama'] } },
      { score: 9, media: { genres: ['Adventure', 'Fantasy'] } },
      { score: 0, media: { genres: ['Action'] } }, // completed but unscored
    ]

    const profile = buildTasteProfile(entries)

    expect(profile.get('Action')).toMatchObject({ average: 7, count: 3, scoredCount: 2 })
    expect(profile.get('Adventure')).toMatchObject({ average: 8.5, count: 2, scoredCount: 2 })
  })

  it('excludes genres with fewer than 2 scored anime', () => {
    const entries = [
      { score: 10, media: { genres: ['Mecha'] } },
      { score: 0, media: { genres: ['Mecha'] } }, // total 2, but only 1 scored
      { score: 8, media: { genres: ['Action'] } },
      { score: 7, media: { genres: ['Action'] } },
    ]

    const profile = buildTasteProfile(entries)

    expect(profile.has('Mecha')).toBe(false)
    expect(profile.has('Action')).toBe(true)
  })

  it('returns empty map when all entries are unscored', () => {
    const entries = [
      { score: 0, media: { genres: ['Action'] } },
      { score: 0, media: { genres: ['Drama'] } },
    ]

    const profile = buildTasteProfile(entries)

    expect(profile.size).toBe(0)
  })

  describe('evaluateStatusProxy', () => {
    it('returns null for planning entries', () => {
      expect(evaluateStatusProxy({ status: 'PLANNING' })).toBeNull()
      expect(evaluateStatusProxy({ status: 'PLAN_TO_WATCH' })).toBeNull()
    })

    it('returns baseScore 7.8 and baseWeight 0.50 for COMPLETED', () => {
      const res = evaluateStatusProxy({ status: 'COMPLETED' })
      expect(res).toEqual({
        status: 'COMPLETED',
        baseScore: 7.8,
        baseWeight: 0.50,
        isDropped: false,
      })
    })

    it('ignores WATCHING entries with progress < 30%', () => {
      const res = evaluateStatusProxy({
        status: 'WATCHING',
        progress: 2,
        media: { episodes: 12 },
      })
      expect(res).toBeNull()
    })

    it('accepts WATCHING entries with progress >= 30%', () => {
      const res = evaluateStatusProxy({
        status: 'WATCHING',
        progress: 4,
        media: { episodes: 12 },
      })
      expect(res).toEqual({
        status: 'WATCHING',
        baseScore: 7.0,
        baseWeight: 0.25,
        isDropped: false,
      })
    })

    it('returns progressive scores for DROPPED based on watch progress', () => {
      // < 25% -> 4.0
      expect(evaluateStatusProxy({ status: 'DROPPED', progress: 2, media: { episodes: 12 } })?.baseScore).toBe(4.0)
      // 25% - 75% -> 4.5
      expect(evaluateStatusProxy({ status: 'DROPPED', progress: 6, media: { episodes: 12 } })?.baseScore).toBe(4.5)
      // > 75% -> 6.0
      expect(evaluateStatusProxy({ status: 'DROPPED', progress: 10, media: { episodes: 12 } })?.baseScore).toBe(6.0)
      // Sem progresso informado -> 4.5
      expect(evaluateStatusProxy({ status: 'DROPPED' })?.baseScore).toBe(4.5)
    })
  })

  describe('calculateGenreLiftAdjustments', () => {
    it('calculates positive lift for frequently completed genres and penalties for dropped', () => {
      const entries = [
        { status: 'COMPLETED', media: { genres: ['Romance', 'Comedy'] } },
        { status: 'COMPLETED', media: { genres: ['Romance'] } },
        { status: 'COMPLETED', media: { genres: ['Romance'] } },
        { status: 'DROPPED', progress: 1, media: { episodes: 12, genres: ['Mecha'] } },
      ]
      const lifts = calculateGenreLiftAdjustments(entries)
      expect(lifts.get('Romance')).toBeGreaterThan(0)
    })
  })

  it('resgata lista sem notas quando useStatusProxy é ativado com decaimento e lift', () => {
    const entries = [
      { score: 0, status: 'COMPLETED', media: { genres: ['Action', 'Fantasy'] } },
      { score: 0, status: 'COMPLETED', media: { genres: ['Action'] } },
      { score: 0, status: 'WATCHING', progress: 6, media: { episodes: 12, genres: ['Fantasy'] } },
    ]

    const profile = buildTasteProfile(entries, { useStatusProxy: true })

    expect(profile.has('Action')).toBe(true)
    expect(profile.has('Fantasy')).toBe(true)
    expect(profile.get('Action').count).toBe(2)
    expect(profile.nExplicit).toBe(0)
    expect(profile.confidence).toBeLessThan(0.5)
    expect(profile.isLowConfidence).toBe(true)
  })

  it('aplica decaimento suave no proxy conforme aumentam as notas explícitas', () => {
    const explicitEntries = Array.from({ length: 10 }, (_, i) => ({
      score: 8,
      status: 'COMPLETED',
      media: { id: i + 1, genres: ['Sci-Fi'] },
    }))
    const unratedEntry = {
      score: 0,
      status: 'COMPLETED',
      media: { id: 99, genres: ['Sci-Fi'] },
    }

    const profile = buildTasteProfile([...explicitEntries, unratedEntry], { useStatusProxy: true })
    expect(profile.nExplicit).toBe(10)
    expect(profile.nEff).toBeCloseTo(10.25, 2)
    expect(profile.confidence).toBeCloseTo(10.25 / 20.25, 2)
    expect(profile.isLowConfidence).toBe(false)
  })

  it('uses default parameter when completedEntries is not provided', () => {
    const profile = buildTasteProfile()

    expect(profile).toBeInstanceOf(Map)
    expect(profile.size).toBe(0)
  })

  it('safely handles missing or null media and genres', () => {
    const entries = [
      null,
      {},
      { media: null },
      { score: 8, media: { genres: null } },
      { score: 8, media: { genres: ['Action'] } },
      { score: 9, media: { genres: ['Action'] } },
    ]

    const profile = buildTasteProfile(entries)

    expect(profile.get('Action')).toMatchObject({ average: 8.5, count: 2, scoredCount: 2 })
    expect(profile.get('Action').adjustedAverage).toBeDefined()
    expect(profile.get('Action').lowerBound).toBeDefined()
  })

  it('calculates Bayesian adjustedAverage using Lower Bound with C=25', () => {
    // Genre Action: 15 entries, sum = 124.95 -> real average = 8.33
    // Genre Fantasy: 114 entries, sum = 931.38 -> real average = 8.17
    // Genre Drama: 129 entries, sum = 752.07 -> overall user global average = 7.0
    const entries = [
      ...Array.from({ length: 15 }, () => ({ score: 8.33, media: { genres: ['Action'] } })),
      ...Array.from({ length: 114 }, () => ({ score: 8.17, media: { genres: ['Fantasy'] } })),
      ...Array.from({ length: 129 }, () => ({ score: 5.83, media: { genres: ['Drama'] } })),
    ]

    const profile = buildTasteProfile(entries)

    // Fantasy has higher adjustedAverage than Action because of volume and Lower Bound!
    expect(profile.get('Fantasy').adjustedAverage).toBeGreaterThan(profile.get('Action').adjustedAverage)
    expect(profile.get('Fantasy').lowerBound).toBeDefined()
    expect(profile.get('Fantasy').bayesianAverage).toBeDefined()
  })


  test("buildTasteProfile includes sourceAnimes for each genre", () => {
    const mockCompleted = [
      {
        score: 9,
        status: "COMPLETED",
        media: {
          id: 101,
          title: { english: "Anime A", romaji: "Anime A" },
          genres: ["Action", "Drama"],
          coverImage: { large: "http://img.com/a.jpg" }
        }
      },
      {
        score: 8,
        status: "COMPLETED",
        media: {
          id: 102,
          title: { english: "Anime B", romaji: "Anime B" },
          genres: ["Action"],
          coverImage: { large: "http://img.com/b.jpg" }
        }
      }
    ]

    const profile = buildTasteProfile(mockCompleted)
    const actionStats = profile.get("Action")

    expect(actionStats).toBeDefined()
    expect(actionStats.sourceAnimes).toHaveLength(2)
    expect(actionStats.sourceAnimes[0]).toEqual({
      id: 101,
      title: "Anime A",
      titleObj: {
        english: "Anime A",
        romaji: "Anime A",
      },
      score: 9,
      coverImage: "http://img.com/a.jpg",
      status: "COMPLETED",
      genres: ["Action", "Drama"],
    })
  })
  it('ranks high-volume genres with solid scores higher in adjustedAverage than low-volume genres with slightly higher scores', () => {
    const entries = [
      ...Array.from({ length: 4 }, () => ({ score: 9.75, media: { genres: ['China'] } })),
      ...Array.from({ length: 159 }, () => ({ score: 8.07, media: { genres: ['Fantasy'] } })),
      ...Array.from({ length: 129 }, () => ({ score: 8.26, media: { genres: ['Drama'] } })),
      ...Array.from({ length: 100 }, () => ({ score: 7.5, media: { genres: ['Sci-Fi'] } })),
    ]

    const profile = buildTasteProfile(entries)

    expect(profile.get('Fantasy').adjustedAverage).toBeGreaterThan(profile.get('China').adjustedAverage)
    expect(profile.get('Drama').adjustedAverage).toBeGreaterThan(profile.get('Fantasy').adjustedAverage)
  })

  it('includes CURRENT/WATCHING entries with score > 0 weighted by 0.7', () => {
    const entries = [
      { score: 10, status: 'COMPLETED', media: { genres: ['Action'] } },
      { score: 10, status: 'CURRENT', media: { genres: ['Action'] } },
    ]

    const profile = buildTasteProfile(entries)
    const action = profile.get('Action')

    expect(action).toBeDefined()
    expect(action.scoredCount).toBe(2)
    // real average: (10*1.0 + 10*0.7) / (1.0 + 0.7) = 17 / 1.7 = 10
    expect(action.average).toBe(10)
    // userGlobalAverage = 17 / 1.7 = 10
    expect(action.bayesianAverage).toBe(10)
    // lowerBound penalizes small sample size (n=2)
    expect(action.lowerBound).toBeLessThan(10)
    expect(action.adjustedAverage).toBe(action.lowerBound)
  })

  it('ignores CURRENT/WATCHING entries with score <= 0', () => {
    const entries = [
      { score: 10, status: 'COMPLETED', media: { genres: ['Action'] } },
      { score: 0, status: 'CURRENT', media: { genres: ['Action'] } },
    ]

    const profile = buildTasteProfile(entries)
    // Only 1 valid entry for Action -> MIN_GENRE_COUNT is 2, so Action shouldn't be included
    expect(profile.has('Action')).toBe(false)
  })

  it('completely ignores DROPPED, PAUSED, and PLANNING entries even if they have scores', () => {
    const entries = [
      { score: 10, status: 'COMPLETED', media: { genres: ['Action'] } },
      { score: 10, status: 'DROPPED', media: { genres: ['Action'] } },
      { score: 10, status: 'PAUSED', media: { genres: ['Action'] } },
      { score: 10, status: 'PLANNING', media: { genres: ['Action'] } },
    ]

    const profile = buildTasteProfile(entries)
    // Only 1 completed entry -> Action does not meet MIN_GENRE_COUNT of 2
    expect(profile.has('Action')).toBe(false)
  })
})

describe('scoreRecommendations', () => {
  const tasteProfile = new Map([
    ['Action', { average: 5, adjustedAverage: 5, count: 15, scoredCount: 10 }],
    ['Adventure', { average: 9, adjustedAverage: 9, count: 5, scoredCount: 4 }],
    ['Drama', { average: 7, adjustedAverage: 7, count: 8, scoredCount: 6 }],
  ])

  it('uses default parameters when arguments are not provided', () => {
    const result = scoreRecommendations()

    expect(result).toEqual([])
  })

  it('permite sobrescrever pesos híbridos via options.tasteWeight e options.communityWeight', () => {
    const planning = [
      {
        media: {
          id: 1,
          title: { romaji: 'Test A' },
          genres: ['Action'],
          averageScore: 80,
        },
      },
    ]
    const singleProfile = new Map([['Action', { adjustedAverage: 10.0, scoredCount: 10 }]])
    // baseTasteScore = 10.0; communityScore = 8.0
    // Com 50% / 50%: 10 * 0.5 + 8 * 0.5 = 9.0
    const recs = scoreRecommendations(planning, singleProfile, 'ALL', {
      tasteWeight: 0.5,
      communityWeight: 0.5,
    })
    expect(recs[0].predictedScore).toBe(9.0)
    expect(DEFAULT_TASTE_WEIGHT).toBe(0.85)
    expect(DEFAULT_COMMUNITY_WEIGHT).toBe(0.15)
  })

  it('resgata anime lançado sem averageScore quando houver gêneros no perfil de gosto', () => {
    const planning = [
      {
        media: {
          id: 99,
          title: { romaji: 'Cult Classic' },
          genres: ['Drama'],
          averageScore: null,
          status: 'FINISHED',
        },
      },
      {
        media: {
          id: 100,
          title: { romaji: 'Unknown Unrated' },
          genres: ['Sci-Fi'], // não está no perfil
          averageScore: null,
          status: 'FINISHED',
        },
      },
      {
        media: {
          id: 101,
          title: { romaji: 'Future Unreleased' },
          genres: ['Drama'],
          averageScore: null,
          status: 'NOT_YET_RELEASED',
        },
      },
    ]

    const singleProfile = new Map([['Drama', { adjustedAverage: 8.5, scoredCount: 10 }]])
    const recs = scoreRecommendations(planning, singleProfile, 'ALL')

    expect(recs).toHaveLength(1)
    expect(recs[0].id).toBe(99)
    expect(recs[0].baseTasteScore).toBe(8.5)
    expect(recs[0].communityScore).toBeNull()
    expect(recs[0].predictedScore).toBe(8.5)
    expect(recs[0].predictionSource).toBe('taste')
  })

  it('safely handles missing or null media, genres, title, and coverImage', () => {
    const planning = [
      {
        media: null,
      },
      {
        media: {
          id: 10,
          title: null,
          coverImage: null,
          genres: null,
          averageScore: 70,
        },
      },
      {
        media: {
          id: 11,
          title: { english: null, romaji: null },
          coverImage: {},
          genres: undefined,
          averageScore: 80,
        },
      },
    ]

    const result = scoreRecommendations(planning, tasteProfile)

    expect(result).toHaveLength(2)

    const entry10Result = result.find((r) => r.id === 10)
    expect(entry10Result).toEqual({
      id: 10,
      title: 'Untitled',
      titleObj: {
        english: '',
        romaji: '',
      },
      description: undefined,
      coverImage: '',
      genres: [],
      matchingGenres: [],
      topContributingGenres: [],
      anchorAnimes: [],
      baseTasteScore: null,
      predictionSource: 'community',
      badges: [],
      format: 'OTHER',
      year: null,
      episodes: null,
      status: null,
      predictedScore: 7,
      communityScore: 7,
      tasteWeight: 0.85,
      communityWeight: 0.15,
      siteUrl: 'https://anilist.co/anime/10',
      streamingLinks: [],
      provider: 'anilist',
      planningProviders: [],
      sourceProviders: [],
      providerUrls: {},
    })

    const entry11Result = result.find((r) => r.id === 11)
    expect(entry11Result).toEqual({
      id: 11,
      title: 'Untitled',
      titleObj: {
        english: '',
        romaji: '',
      },
      description: undefined,
      coverImage: '',
      genres: [],
      matchingGenres: [],
      topContributingGenres: [],
      anchorAnimes: [],
      baseTasteScore: null,
      predictionSource: 'community',
      badges: [],
      format: 'OTHER',
      year: null,
      episodes: null,
      status: null,
      predictedScore: 8,
      communityScore: 8,
      tasteWeight: 0.85,
      communityWeight: 0.15,
      siteUrl: 'https://anilist.co/anime/11',
      streamingLinks: [],
      provider: 'anilist',
      planningProviders: [],
      sourceProviders: [],
      providerUrls: {},
    })
  })

  it('calculates predicted score from matching genre averages and returns predictionSource taste', () => {
    const planning = [
      {
        media: {
          id: 1,
          title: { romaji: 'Test A', english: 'Test A' },
          genres: ['Action', 'Adventure'],
          coverImage: { large: 'a.jpg' },
          averageScore: 80,
          popularity: 1000,
        },
      },
    ]

    const result = scoreRecommendations(planning, tasteProfile)

    // Taste average ponderado por especificidade (IDF = -ln(prior)):
    // Action (prior 0.20 -> w=1.6094, score 5) + Adventure (prior 0.14 -> w=1.9661, score 9)
    // baseTasteScore = (5 * 1.6094 + 9 * 1.9661) / 3.5755 = 7.20
    // Community score amortecido por membros/popularity (1000 membros, média global 7.0, minVotes 1000):
    // (1000 * 8.0 + 1000 * 7.0) / 2000 = 7.5
    // Hybrid: 7.20 * 0.85 + 7.5 * 0.15 = 6.12 + 1.125 = 7.245 -> 7.25
    expect(result[0].predictedScore).toBe(7.25)
    expect(result[0].communityScore).toBe(7.5)
    expect(result[0].baseTasteScore).toBe(7.2)
    expect(result[0].predictionSource).toBe('taste')
    expect(result[0].matchingGenres).toEqual([
      { genre: 'Action', score: 5 },
      { genre: 'Adventure', score: 9 },
    ])
  })

  it('uses community averageScore as fallback when no genres match and sets predictionSource community', () => {
    const planning = [
      {
        media: {
          id: 2,
          title: { romaji: 'Unknown Genre', english: null },
          genres: ['Mecha'],
          coverImage: { large: 'b.jpg' },
          averageScore: 75,
          popularity: 500,
        },
      },
    ]

    const result = scoreRecommendations(planning, tasteProfile)

    // Score amortecido: (500 * 7.5 + 1000 * 7.0) / 1500 = 7.166... -> 7.17
    expect(result[0].predictedScore).toBe(7.17)
    expect(result[0].communityScore).toBe(7.17)
    expect(result[0].predictionSource).toBe('community')
    expect(result[0].matchingGenres).toEqual([])
  })

  it('sorts by predictedScore descending, then communityScore descending', () => {
    const planning = [
      {
        media: {
          id: 1, title: { romaji: 'Low', english: 'Low' },
          genres: ['Action'], coverImage: { large: '' },
          averageScore: 60, popularity: 100,
        },
      },
      {
        media: {
          id: 2, title: { romaji: 'High', english: 'High' },
          genres: ['Adventure'], coverImage: { large: '' },
          averageScore: 90, popularity: 200,
        },
      },
      {
        media: {
          id: 3, title: { romaji: 'Mid', english: 'Mid' },
          genres: ['Action', 'Drama'], coverImage: { large: '' },
          averageScore: 85, popularity: 150,
        },
      },
    ]

    const result = scoreRecommendations(planning, tasteProfile)

    expect(result.map((r) => r.id)).toEqual([2, 3, 1]) // 9, 6, 5
  })

  it('uses communityScore as tiebreaker', () => {
    const planning = [
      {
        media: {
          id: 1, title: { romaji: 'A', english: 'A' },
          genres: ['Action'], coverImage: { large: '' },
          averageScore: 70, popularity: 100,
        },
      },
      {
        media: {
          id: 2, title: { romaji: 'B', english: 'B' },
          genres: ['Action'], coverImage: { large: '' },
          averageScore: 90, popularity: 200,
        },
      },
    ]

    const result = scoreRecommendations(planning, tasteProfile)

    // Same predictedScore (5), B has higher communityScore (90 > 70)
    expect(result[0].id).toBe(2)
    expect(result[1].id).toBe(1)
  })

  it('returns title with english preferred, romaji fallback', () => {
    const planning = [
      {
        media: {
          id: 1, title: { romaji: 'Romaji Name', english: null },
          genres: ['Action'], coverImage: { large: '' },
          averageScore: 70, popularity: 100,
        },
      },
    ]

    const result = scoreRecommendations(planning, tasteProfile)

    expect(result[0].title).toBe('Romaji Name')
  })

  it('uses adjustedAverage over average when available', () => {
    const customProfile = new Map([
      ['Action', { average: 9.0, adjustedAverage: 7.5, count: 10, scoredCount: 5 }],
      ['Adventure', { average: 8.0, adjustedAverage: 8.5, count: 5, scoredCount: 5 }],
    ])
    const planning = [
      {
        media: {
          id: 1,
          genres: ['Action', 'Adventure'],
          averageScore: 70,
        },
      },
    ]

    const result = scoreRecommendations(planning, customProfile)
    // Base taste (IDF): Action (w=1.6094, 7.5) + Adventure (w=1.9661, 8.5) -> 8.05
    // Community: 70 / 10 = 7.0
    // Hybrid: 8.05 * 0.85 + 7.0 * 0.15 = 6.8425 + 1.05 = 7.8925 -> 7.89
    expect(result[0].predictedScore).toBe(7.89)
    expect(result[0].baseTasteScore).toBe(8.05)
  })

  it('falls back to average when adjustedAverage is undefined', () => {
    const customProfile = new Map([
      ['Action', { average: 6.0, count: 10, scoredCount: 5 }],
    ])
    const planning = [
      {
        media: {
          id: 1,
          genres: ['Action'],
          averageScore: 70,
        },
      },
    ]

    const result = scoreRecommendations(planning, customProfile)
    // Base taste: 6.0
    // Community: 70 / 10 = 7.0
    // Hybrid: 6.0 * 0.85 + 7.0 * 0.15 = 5.1 + 1.05 = 6.15
    expect(result[0].predictedScore).toBe(6.15)
    expect(result[0].baseTasteScore).toBe(6)
  })

  it('filters out unreleased anime where averageScore is null or 0', () => {
    const planning = [
      {
        media: {
          id: 1, title: { romaji: 'Released', english: 'Released' },
          genres: ['Action'], coverImage: { large: '' }, averageScore: 70, siteUrl: 'https://anilist.co/anime/1',
        },
      },
      {
        media: {
          id: 2, title: { romaji: 'Unreleased Null', english: 'Unreleased Null' },
          genres: ['Action'], coverImage: { large: '' }, averageScore: null, siteUrl: 'https://anilist.co/anime/2',
          status: 'NOT_YET_RELEASED',
        },
      },
      {
        media: {
          id: 3, title: { romaji: 'Unreleased Zero', english: 'Unreleased Zero' },
          genres: ['Action'], coverImage: { large: '' }, averageScore: 0, siteUrl: 'https://anilist.co/anime/3',
          status: 'NOT_YET_RELEASED',
        },
      },
    ]

    const result = scoreRecommendations(planning, tasteProfile)

    expect(result).toHaveLength(1)
    expect(result[0].id).toBe(1)
    expect(result[0].siteUrl).toBe('https://anilist.co/anime/1')
  })

  it('filters recommendations by genre if selectedGenre is specified', () => {
    const planning = [
      { media: { id: 1, title: { romaji: 'Anime 1' }, genres: ['Action', 'Fantasy'], averageScore: 80 } },
      { media: { id: 2, title: { romaji: 'Anime 2' }, genres: ['Drama', 'Romance'], averageScore: 85 } },
    ]
    const profile = new Map([['Action', { average: 8.5, adjustedAverage: 8.2 }]])

    const actionOnly = scoreRecommendations(planning, profile, 'Action')
    expect(actionOnly).toHaveLength(1)
    expect(actionOnly[0].id).toBe(1)
  })

  it('respects custom minGenreCount and confidenceConstant options', () => {
    expect(DEFAULT_MIN_GENRE_COUNT).toBe(2)
    expect(DEFAULT_CONFIDENCE_CONSTANT).toBe(25)

    const entries = [
      { score: 9, media: { genres: ['Sci-Fi'] } },
    ]

    // Default requires 2 scored animes -> Sci-Fi excluded
    const defaultProfile = buildTasteProfile(entries)
    expect(defaultProfile.has('Sci-Fi')).toBe(false)

    // With minGenreCount = 1 -> Sci-Fi included
    const customProfile = buildTasteProfile(entries, { minGenreCount: 1, confidenceConstant: 5 })
    expect(customProfile.has('Sci-Fi')).toBe(true)
    expect(customProfile.get('Sci-Fi').count).toBe(1)
  })

  it('extracts topContributingGenres and anchorAnimes from matching genres', () => {
    const profile = new Map([
      [
        'Sci-Fi',
        {
          average: 9.0,
          adjustedAverage: 8.8,
          sourceAnimes: [
            { id: 101, title: 'Steins;Gate', score: 10, coverImage: 'sg.jpg' },
            { id: 102, title: 'Psycho-Pass', score: 8, coverImage: 'pp.jpg' },
          ],
        },
      ],
      [
        'Drama',
        {
          average: 8.5,
          adjustedAverage: 8.2,
          sourceAnimes: [
            { id: 103, title: 'Monster', score: 9.5, coverImage: 'm.jpg' },
            { id: 101, title: 'Steins;Gate', score: 10, coverImage: 'sg.jpg' }, // duplicata de anime em outro genero
          ],
        },
      ],
    ])

    const planning = [
      {
        media: {
          id: 50,
          title: { english: 'Cyberpunk', romaji: 'Cyberpunk' },
          genres: ['Sci-Fi', 'Drama', 'Comedy'],
          averageScore: 82,
        },
      },
    ]

    const result = scoreRecommendations(planning, profile)
    expect(result).toHaveLength(1)
    
    // topContributingGenres ordenados por score decrescente
    expect(result[0].topContributingGenres).toEqual([
      { genre: 'Sci-Fi', score: 8.8 },
      { genre: 'Drama', score: 8.2 },
    ])

    // anchorAnimes ordenados por nota decrescente, sem duplicatas e maximo 3
    expect(result[0].anchorAnimes).toEqual([
      { id: 101, title: 'Steins;Gate', score: 10, coverImage: 'sg.jpg' },
      { id: 103, title: 'Monster', score: 9.5, coverImage: 'm.jpg' },
      { id: 102, title: 'Psycho-Pass', score: 8, coverImage: 'pp.jpg' },
    ])
  })

  it('prioritizes anchors with higher Jaccard similarity and genre overlap when scores tie', () => {
    const profile = new Map([
      [
        'Action',
        {
          average: 10.0,
          adjustedAverage: 9.5,
          sourceAnimes: [
            // Cyberpunk: Action e Sci-Fi (score 10)
            { id: 1, title: 'Cyberpunk', score: 10, genres: ['Action', 'Sci-Fi'] },
            // Black Clover: Action, Adventure, Fantasy (score 10)
            { id: 2, title: 'Black Clover', score: 10, genres: ['Action', 'Adventure', 'Fantasy'] },
          ],
        },
      ],
      [
        'Adventure',
        {
          average: 10.0,
          adjustedAverage: 9.4,
          sourceAnimes: [
            { id: 2, title: 'Black Clover', score: 10, genres: ['Action', 'Adventure', 'Fantasy'] },
            // Delicious in Dungeon: Adventure, Comedy, Gourmet (score 10)
            { id: 3, title: 'Delicious in Dungeon', score: 10, genres: ['Adventure', 'Comedy', 'Gourmet'] },
          ],
        },
      ],
      [
        'Fantasy',
        {
          average: 10.0,
          adjustedAverage: 9.3,
          sourceAnimes: [
            { id: 2, title: 'Black Clover', score: 10, genres: ['Action', 'Adventure', 'Fantasy'] },
          ],
        },
      ],
    ])

    // Candidato: One Piece (Action, Adventure, Fantasy)
    const planning = [
      {
        media: {
          id: 999,
          title: { english: 'One Piece' },
          genres: ['Action', 'Adventure', 'Fantasy'],
          averageScore: 88,
        },
      },
    ]

    const result = scoreRecommendations(planning, profile)
    expect(result).toHaveLength(1)

    // Black Clover tem 100% de overlap (Jaccard = 1.0) e deve ser a primeira âncora
    expect(result[0].anchorAnimes[0].title).toBe('Black Clover')
    expect(result[0].anchorAnimes).toHaveLength(3)
  })

  it('prioritizes high Jaccard anime (e.g. Comedy/Parody) as anchor over a higher-scored anime with low overlap', () => {
    const profile = new Map([
      [
        'Action',
        {
          average: 9.0,
          adjustedAverage: 8.8,
          sourceAnimes: [
            // Demon Slayer: Action, Historical, Supernatural (score 10)
            { id: 10, title: 'Demon Slayer', score: 10, genres: ['Action', 'Historical', 'Supernatural'] },
          ],
        },
      ],
      [
        'Comedy',
        {
          average: 8.5,
          adjustedAverage: 8.2,
          sourceAnimes: [
            // Saiki K: Action, Comedy, Parody, Sci-Fi (score 9)
            { id: 20, title: 'Saiki K', score: 9, genres: ['Action', 'Comedy', 'Parody', 'Sci-Fi'] },
          ],
        },
      ],
    ])

    // Candidato: Gintama (Action, Comedy, Parody, Sci-Fi)
    const planning = [
      {
        media: {
          id: 999,
          title: { english: 'Gintama' },
          genres: ['Action', 'Comedy', 'Parody', 'Sci-Fi'],
          averageScore: 89,
        },
      },
    ]

    const result = scoreRecommendations(planning, profile)
    expect(result).toHaveLength(1)
    // Saiki K tem Jaccard muito maior com Gintama e deve ser a primeira âncora à frente de Demon Slayer
    expect(result[0].anchorAnimes[0].title).toBe('Saiki K')
  })

  it('excludes same-franchise anime from anchors to prevent circular recommendations', () => {
    expect(normalizeFranchiseTitle('Hunter x Hunter: Phantom Rouge')).toBe('hunter x hunter')
    expect(normalizeFranchiseTitle('Bleach (TV)')).toBe('bleach')
    expect(isSameFranchise('Hunter x Hunter', 'Hunter x Hunter: Phantom Rouge')).toBe(true)
    expect(isSameFranchise('Hunter x Hunter (2011)', 'Hunter x Hunter')).toBe(true)
    expect(isSameFranchise('Bleach', 'Bleach: Sennen Kessen-hen')).toBe(true)
    expect(isSameFranchise('Hunter x Hunter', 'Yu Yu Hakusho')).toBe(false)

    const profile = new Map([
      [
        'Action',
        {
          average: 9.0,
          adjustedAverage: 8.8,
          sourceAnimes: [
            { id: 901, title: 'Hunter x Hunter: Phantom Rouge', score: 9.5, coverImage: 'pr.jpg' },
            { id: 902, title: 'Yu Yu Hakusho', score: 9.0, coverImage: 'yyh.jpg' },
          ],
        },
      ],
    ])

    const planning = [
      {
        media: {
          id: 136,
          title: { english: 'Hunter x Hunter (2011)', romaji: 'Hunter x Hunter (2011)' },
          genres: ['Action'],
          averageScore: 90,
        },
      },
    ]

    const result = scoreRecommendations(planning, profile)
    expect(result).toHaveLength(1)
    // Phantom Rouge deve ser excluído e Yu Yu Hakusho deve ser a âncora
    expect(result[0].anchorAnimes).toHaveLength(1)
    expect(result[0].anchorAnimes[0].title).toBe('Yu Yu Hakusho')
  })

  describe('DISCOVERY badge (Out of Comfort Zone)', () => {
    const discoveryProfile = new Map([
      ['Action', { average: 8.5, adjustedAverage: 8.2, count: 60, scoredCount: 50 }],
      ['Fantasy', { average: 8.3, adjustedAverage: 8.0, count: 45, scoredCount: 40 }],
      ['Mystery', { average: 8.8, adjustedAverage: 7.4, count: 6, scoredCount: 5 }],
      ['Sports', { average: 7.2, adjustedAverage: 6.8, count: 4, scoredCount: 4 }],
    ])

    it('assigns DISCOVERY when anime has >=1 promising genre (scoredCount <= 15, average >= 8.0), >=50% low-watched genres, and communityScore >= 7.5', () => {
      const planning = [
        {
          media: {
            id: 201,
            title: { english: 'Odd Taxi' },
            genres: ['Mystery', 'Psychological'],
            averageScore: 86,
          },
        },
        {
          media: {
            id: 202,
            title: { english: 'Action Mystery Mix' },
            genres: ['Action', 'Mystery'],
            averageScore: 78,
          },
        },
      ]

      const result = scoreRecommendations(planning, discoveryProfile)
      const oddTaxi = result.find((r) => r.id === 201)
      const mix = result.find((r) => r.id === 202)

      expect(oddTaxi.badges).toContain('DISCOVERY')
      expect(mix.badges).toContain('DISCOVERY')
    })

    it('does NOT assign DISCOVERY when majority (>50%) of genres are high-watched comfort zone genres', () => {
      const planning = [
        {
          media: {
            id: 203,
            title: { english: 'Comfort Zone Heavy' },
            genres: ['Action', 'Fantasy', 'Mystery'],
            averageScore: 85,
          },
        },
      ]

      const result = scoreRecommendations(planning, discoveryProfile)
      expect(result[0].badges).not.toContain('DISCOVERY')
    })

    it('does NOT assign DISCOVERY when low-watched genre has real average < 8.0 or communityScore < 7.5', () => {
      const planning = [
        {
          media: {
            id: 204,
            title: { english: 'Low Real Average' },
            genres: ['Sports'],
            averageScore: 85,
          },
        },
        {
          media: {
            id: 205,
            title: { english: 'Low Community Score' },
            genres: ['Mystery'],
            averageScore: 70,
          },
        },
      ]

      const result = scoreRecommendations(planning, discoveryProfile)
      expect(result.find((r) => r.id === 204).badges).not.toContain('DISCOVERY')
      expect(result.find((r) => r.id === 205).badges).not.toContain('DISCOVERY')
    })

    it('assigns DISCOVERY via fallback when predictionSource is community, genres is non-empty, and communityScore >= 8.0', () => {
      const planning = [
        {
          media: {
            id: 206,
            title: { english: 'Acclaimed Unexplored' },
            genres: ['Mecha', 'Music'],
            averageScore: 82,
          },
        },
        {
          media: {
            id: 207,
            title: { english: 'Mediocre Unexplored' },
            genres: ['Mecha'],
            averageScore: 78,
          },
        },
      ]

      const result = scoreRecommendations(planning, discoveryProfile)
      expect(result.find((r) => r.id === 206).badges).toContain('DISCOVERY')
      expect(result.find((r) => r.id === 207).badges).not.toContain('DISCOVERY')
      const planningWithUnreleased = [
        ...planning,
        {
          media: {
            id: 208,
            title: { english: 'Upcoming 2027 Anime' },
            status: 'NOT_YET_RELEASED',
            seasonYear: 2027,
            genres: ['Mecha', 'Music'],
            averageScore: 85,
          },
        },
      ]
      const resultWithUnreleased = scoreRecommendations(planningWithUnreleased, discoveryProfile)
      expect(resultWithUnreleased.find((r) => r.id === 208)).toBeUndefined()
    })
  })
})

describe('calculateWeightedGenreAverage', () => {
  it('retorna null quando a lista de gêneros coincidentes está vazia', () => {
    expect(calculateWeightedGenreAverage([], new Map())).toBeNull()
    expect(calculateWeightedGenreAverage(null, new Map())).toBeNull()
  })

  it('pondera nota de gêneros pela especificidade (IDF), dando mais peso a gêneros definidores que genéricos', () => {
    const tasteProfile = new Map([
      ['Action', { adjustedAverage: 9.0, scoredCount: 50 }],
      ['Psychological', { adjustedAverage: 6.0, scoredCount: 2 }],
    ])
    const matchingGenres = [
      { genre: 'Action', score: 9.0 },
      { genre: 'Psychological', score: 6.0 },
    ]
    // IDF: Action (-ln(0.20) = 1.6094) vs Psychological (-ln(0.06) = 2.8134)
    // (9.0 * 1.6094 + 6.0 * 2.8134) / (1.6094 + 2.8134) = 7.09
    const weightedAvg = calculateWeightedGenreAverage(matchingGenres, tasteProfile)
    expect(weightedAvg).toBe(7.09)
  })

  it('pondera por especificidade mesmo quando scoredCount é nulo ou ausente', () => {
    const tasteProfile = new Map([
      ['Action', { adjustedAverage: 8.0 }],
      ['Drama', { adjustedAverage: 6.0 }],
    ])
    const matchingGenres = [
      { genre: 'Action', score: 8.0 },
      { genre: 'Drama', score: 6.0 },
    ]
    // IDF: Action (1.6094) vs Drama (1.8326) -> Drama pesa ligeiramente mais que Action
    const weightedAvg = calculateWeightedGenreAverage(matchingGenres, tasteProfile)
    expect(weightedAvg).toBe(6.94)
  })

  it('penaliza gênero definidor ausente do perfil (ex: Sports em Comedy/Drama/Sports)', () => {
    const tasteProfile = new Map([
      ['Comedy', { adjustedAverage: 8.8, scoredCount: 40 }],
      ['Drama', { adjustedAverage: 8.8, scoredCount: 30 }],
    ])
    tasteProfile.userGlobalAverage = 8.4

    const onlyKnown = calculateWeightedGenreAverage(
      [
        { genre: 'Comedy', score: 8.8 },
        { genre: 'Drama', score: 8.8 },
      ],
      tasteProfile
    )
    const withUnseenSports = calculateWeightedGenreAverage(
      [
        { genre: 'Comedy', score: 8.8 },
        { genre: 'Drama', score: 8.8 },
      ],
      tasteProfile,
      ['Sports']
    )

    expect(onlyKnown).toBe(8.8)
    // Sports (IDF ~3.00) puxa a nota para baixo quando ausente do perfil
    expect(withUnseenSports).toBeLessThan(7.8)
  })
})

describe('filtragem de demografias e coerência de âncoras (regressão Hajime no Ippo / Bleach)', () => {
  it('ignora demografias editoriais (Shounen, Seinen, Award Winning) no perfil e nas âncoras', () => {
    const entries = [
      {
        status: 'COMPLETED',
        score: 10,
        media: {
          id: 1,
          title: { english: 'Bleach', romaji: 'Bleach' },
          genres: ['Action', 'Adventure', 'Supernatural', 'Shounen'],
        },
      },
      {
        status: 'COMPLETED',
        score: 10,
        media: {
          id: 2,
          title: { english: 'Black Clover', romaji: 'Black Clover' },
          genres: ['Action', 'Adventure', 'Comedy', 'Fantasy', 'Shounen'],
        },
      },
      {
        status: 'COMPLETED',
        score: 10,
        media: {
          id: 3,
          title: { english: 'Sentenced to Be a Hero', romaji: 'Sentenced to Be a Hero' },
          genres: ['Action', 'Drama', 'Fantasy', 'Seinen'],
        },
      },
      {
        status: 'COMPLETED',
        score: 9,
        media: {
          id: 4,
          title: { english: 'Fullmetal Alchemist', romaji: 'Fullmetal Alchemist' },
          genres: ['Action', 'Adventure', 'Drama', 'Fantasy', 'Comedy', 'Award Winning', 'Shounen'],
        },
      },
    ]

    const profile = buildTasteProfile(entries)
    expect(profile.has('Shounen')).toBe(false)
    expect(profile.has('Seinen')).toBe(false)
    expect(profile.has('Award Winning')).toBe(false)

    const planning = [
      {
        status: 'PLANNING',
        media: {
          id: 500,
          title: { english: 'Hajime no Ippo', romaji: 'Hajime no Ippo' },
          genres: ['Comedy', 'Drama', 'Sports', 'Shounen'],
          averageScore: 87,
          popularity: 200000,
        },
      },
      {
        status: 'PLANNING',
        media: {
          id: 501,
          title: { english: 'Action Fantasy Hit', romaji: 'Action Fantasy Hit' },
          genres: ['Action', 'Adventure', 'Fantasy'],
          averageScore: 81,
          popularity: 150000,
        },
      },
    ]

    const recs = scoreRecommendations(planning, profile, 'ALL', {
      tasteWeight: 0.85,
      communityWeight: 0.15,
    })
    const ippo = recs.find((r) => r.id === 500)
    const actionFantasy = recs.find((r) => r.id === 501)

    // Bleach não compartilha gênero temático real com Hajime no Ippo -> nunca pode ser âncora
    expect(ippo.anchorAnimes.some((a) => a.title === 'Bleach')).toBe(false)
    expect(ippo.genres).not.toContain('Shounen')
    // Obra totalmente alinhada aos gêneros do perfil supera Hajime no Ippo (Sports ausente)
    expect(actionFantasy.baseTasteScore).toBeGreaterThan(ippo.baseTasteScore)
    expect(actionFantasy.predictedScore).toBeGreaterThan(ippo.predictedScore)
  })
})

describe('calculateDampedCommunityScore', () => {
  it('retorna null quando média ou averageScore são ausentes ou <= 0', () => {
    expect(calculateDampedCommunityScore(null)).toBeNull()
    expect(calculateDampedCommunityScore({})).toBeNull()
    expect(calculateDampedCommunityScore({ averageScore: 0 })).toBeNull()
    expect(calculateDampedCommunityScore({ averageScore: -1 })).toBeNull()
  })

  it('mantém a nota bruta sem amortecer quando não há contagem de membros (retrocompatibilidade)', () => {
    expect(calculateDampedCommunityScore({ averageScore: 85 })).toBe(8.5)
    expect(calculateDampedCommunityScore({ averageScore: 9.2 })).toBe(9.2)
  })

  it('amortece obras com notas altas e poucos membros em direção à média global 7.0', () => {
    // 100 membros, nota 9.5 (95 em escala AniList)
    // (100 * 9.5 + 1000 * 7.0) / (100 + 1000) = (950 + 7000) / 1100 = 7950 / 1100 = 7.23
    const dampedLow = calculateDampedCommunityScore({
      averageScore: 95,
      members: 100,
    })
    expect(dampedLow).toBe(7.23)
  })

  it('preserva nota alta para obras consagradas com grande volume de membros', () => {
    // 500.000 membros, nota 9.1
    // (500000 * 9.1 + 1000 * 7.0) / 501000 = (4550000 + 7000) / 501000 = 4557000 / 501000 = 9.10
    const dampedHigh = calculateDampedCommunityScore({
      averageScore: 91,
      members: 500000,
    })
    expect(dampedHigh).toBe(9.1)
  })

  it('suporta propriedade popularity do AniList como contagem de votos', () => {
    const dampedPop = calculateDampedCommunityScore({
      averageScore: 9.0,
      popularity: 30000,
    })
    // (30000 * 9.0 + 1000 * 7.0) / 31000 = (270000 + 7000) / 31000 = 8.94
    expect(dampedPop).toBe(8.94)
  })

  it('permite sobrescrever globalMean e minVotes via options', () => {
    const custom = calculateDampedCommunityScore(
      { averageScore: 9.0, members: 1000 },
      { globalMean: 6.0, minVotes: 1000 }
    )
    // (1000 * 9.0 + 1000 * 6.0) / 2000 = 15000 / 2000 = 7.5
    expect(custom).toBe(7.5)
  })

  it('faz obra consagrada superar obra de nicho com poucos votos no scoreRecommendations', () => {
    const tasteProfile = new Map([
      ['Action', { adjustedAverage: 8.0, average: 8.0, count: 5, scoredCount: 5, sourceAnimes: [] }],
    ])

    const planning = [
      {
        media: {
          id: 1,
          title: { english: 'Niche OVA with few votes' },
          genres: ['Action'],
          averageScore: 98, // 9.8
          members: 50,     // Apenas 50 membros -> communityScore amortecido cai para ~7.01
        },
      },
      {
        media: {
          id: 2,
          title: { english: 'Blockbuster Classic' },
          genres: ['Action'],
          averageScore: 89, // 8.9
          members: 300000, // 300k membros -> communityScore amortecido fica em ~8.84
        },
      },
    ]

    const result = scoreRecommendations(planning, tasteProfile, 'ALL', {
      tasteWeight: 0.5,
      communityWeight: 0.5,
    })

    expect(result[0].id).toBe(2)
    expect(result[1].id).toBe(1)
    expect(result[0].communityScore).toBeGreaterThan(result[1].communityScore)
  })
})

describe('groupRecommendationsByFranchise', () => {
  it('groups subsequent franchise entries under the primary entry', () => {
    const list = [
      { id: 1, title: 'Made in Abyss', predictedScore: 8.5 },
      { id: 2, title: 'Steins;Gate', predictedScore: 8.4 },
      { id: 3, title: 'Made in Abyss: Golden City of the Scorching Sun', predictedScore: 8.2 },
      { id: 4, title: 'One Piece', predictedScore: 7.9 },
      { id: 5, title: 'One Piece Film: Red', predictedScore: 7.5 },
    ]

    const grouped = groupRecommendationsByFranchise(list, true)
    expect(grouped).toHaveLength(3)
    expect(grouped[0].title).toBe('Made in Abyss')
    expect(grouped[0].franchiseChildren).toHaveLength(1)
    expect(grouped[0].franchiseChildren[0].id).toBe(3)

    expect(grouped[1].title).toBe('Steins;Gate')
    expect(grouped[1].franchiseChildren).toHaveLength(0)

    expect(grouped[2].title).toBe('One Piece')
    expect(grouped[2].franchiseChildren).toHaveLength(1)
    expect(grouped[2].franchiseChildren[0].id).toBe(5)
  })

  it('returns original list when isEnabled is false', () => {
    const list = [
      { id: 1, title: 'One Piece', predictedScore: 7.9 },
      { id: 2, title: 'One Piece Film: Red', predictedScore: 7.5 },
    ]

    const result = groupRecommendationsByFranchise(list, false)
    expect(result).toHaveLength(2)
  })

  it('matches franchise across titleObj properties', () => {
    const anime1 = { id: 1, title: 'Attack on Titan', titleObj: { romaji: 'Shingeki no Kyojin', english: 'Attack on Titan' } }
    const anime2 = { id: 2, title: 'Shingeki no Kyojin Season 2', titleObj: { romaji: 'Shingeki no Kyojin Season 2', english: 'Attack on Titan Season 2' } }

    expect(isSameFranchiseAnime(anime1, anime2)).toBe(true)
  })

  describe('isAlternativeAdaptation and pickFranchiseRoot', () => {
    it('detects alternative adaptations (remakes) with delta year >= 5 and no season/part', () => {
      const hxh1999 = { id: 1, title: 'Hunter x Hunter', year: 1999, format: 'TV' }
      const hxh2011 = { id: 2, title: 'Hunter x Hunter (2011)', year: 2011, format: 'TV' }
      expect(isAlternativeAdaptation(hxh1999, hxh2011)).toBe(true)

      const fma2003 = { id: 3, title: 'Fullmetal Alchemist', year: 2003, format: 'TV' }
      const fma2009 = { id: 4, title: 'Fullmetal Alchemist: Brotherhood', year: 2009, format: 'TV' }
      expect(isAlternativeAdaptation(fma2003, fma2009)).toBe(true)
    })

    it('rejects sequels with explicit Season or Part or delta year < 5 as alternative adaptations', () => {
      const s1 = { id: 1, title: 'Vinland Saga', year: 2019, format: 'TV' }
      const s2 = { id: 2, title: 'Vinland Saga Season 2', year: 2023, format: 'TV' }
      expect(isAlternativeAdaptation(s1, s2)).toBe(false)

      const cg1 = { id: 3, title: 'Code Geass: Lelouch of the Rebellion', year: 2006, format: 'TV' }
      const cg2 = { id: 4, title: 'Code Geass: Lelouch of the Rebellion R2', year: 2008, format: 'TV' }
      expect(isAlternativeAdaptation(cg1, cg2)).toBe(false)
    })

    it('picks root with highest match for alternative adaptations (remakes)', () => {
      const hxh1999 = { id: 1, title: 'Hunter x Hunter', year: 1999, format: 'TV', predictedScore: 8.2 }
      const hxh2011 = { id: 2, title: 'Hunter x Hunter (2011)', year: 2011, format: 'TV', predictedScore: 8.9 }

      const root = pickFranchiseRoot([hxh1999, hxh2011])
      expect(root.id).toBe(2)
      expect(root.predictedScore).toBe(8.9)
    })

    it('picks first entry by TV format and lowest year for regular sequels', () => {
      const s1 = { id: 1, title: 'Mob Psycho 100', year: 2016, format: 'TV', predictedScore: 8.4 }
      const s2 = { id: 2, title: 'Mob Psycho 100 II', year: 2019, format: 'TV', predictedScore: 8.9 }
      const movie = { id: 3, title: 'Mob Psycho 100 Reigen', year: 2018, format: 'MOVIE', predictedScore: 7.5 }

      const root = pickFranchiseRoot([s2, movie, s1])
      expect(root.id).toBe(1)
      expect(root.title).toBe('Mob Psycho 100')
    })

    it('does not inflate root match with higher child match and tags child adaptation', () => {
      const list = [
        { id: 2, title: 'Mob Psycho 100 II', year: 2019, format: 'TV', predictedScore: 9.0 },
        { id: 1, title: 'Mob Psycho 100', year: 2016, format: 'TV', predictedScore: 8.4 },
        { id: 10, title: 'Death Note', year: 2006, format: 'TV', predictedScore: 8.7 },
      ]

      const grouped = groupRecommendationsByFranchise(list, true)
      expect(grouped).toHaveLength(2)

      // Death Note tem 8.7, maior que a raiz de Mob Psycho (8.4), então Death Note vem primeiro
      expect(grouped[0].title).toBe('Death Note')
      expect(grouped[0].predictedScore).toBe(8.7)

      // Raiz de Mob Psycho é a Season 1 (2016) e mantém o seu próprio score de 8.4
      expect(grouped[1].title).toBe('Mob Psycho 100')
      expect(grouped[1].predictedScore).toBe(8.4)
      expect(grouped[1].franchiseChildren).toHaveLength(1)
      expect(grouped[1].franchiseChildren[0].id).toBe(2)
      expect(grouped[1].franchiseChildren[0].predictedScore).toBe(9.0)
      expect(grouped[1].franchiseChildren[0]._isFranchiseChild).toBe(true)
    })
  })

  describe('banner low confidence decoupling', () => {
    it('sets isLowConfidence true when nExplicit < 10 and entries > 0', () => {
      const entries = Array.from({ length: 9 }, () => ({
        score: 8,
        media: { genres: ['Action'] },
      }))
      const profile = buildTasteProfile(entries)
      expect(profile.nExplicit).toBe(9)
      expect(profile.isLowConfidence).toBe(true)
    })

    it('sets isLowConfidence false when nExplicit >= 10', () => {
      const entries = Array.from({ length: 10 }, () => ({
        score: 8,
        media: { genres: ['Action'] },
      }))
      const profile = buildTasteProfile(entries)
      expect(profile.nExplicit).toBe(10)
      expect(profile.isLowConfidence).toBe(false)
    })

    it('sets isLowConfidence false when entries is empty', () => {
      const profile = buildTasteProfile([])
      expect(profile.nExplicit).toBe(0)
      expect(profile.isLowConfidence).toBe(false)
    })
  })

  describe('dedupeAnchorsByFranchise', () => {
    it('groups anchors of the same franchise, keeps highest score and counts occurrences', () => {
      const anchors = [
        { id: 101, title: 'Cyberpunk: Edgerunners 2', score: 9.0 },
        { id: 102, title: 'Cyberpunk: Edgerunners', score: 10.0 },
        { id: 103, title: 'Steins;Gate', score: 9.5 },
      ]
      const deduped = dedupeAnchorsByFranchise(anchors)
      expect(deduped).toHaveLength(2)
      // Franquia Cyberpunk agrupada com a de maior score (10.0) e contagem 2
      const cp = deduped.find((d) => d.anime.title.includes('Cyberpunk'))
      expect(cp).toBeDefined()
      expect(cp.anime.title).toBe('Cyberpunk: Edgerunners')
      expect(cp.maxScore).toBe(10.0)
      expect(cp.count).toBe(2)

      // Steins;Gate isolado com count 1
      const sg = deduped.find((d) => d.anime.title.includes('Steins;Gate'))
      expect(sg).toBeDefined()
      expect(sg.maxScore).toBe(9.5)
      expect(sg.count).toBe(1)
    })

    it('keeps alternative adaptations (remakes) separate in anchors with distinct display titles', () => {
      const fmaAnchors = [
        { id: 1, title: 'Fullmetal Alchemist', seasonYear: 2003, score: 8.5 },
        { id: 2, title: 'Fullmetal Alchemist: Brotherhood', seasonYear: 2009, score: 10.0 },
      ]
      const fmaDeduped = dedupeAnchorsByFranchise(fmaAnchors)
      expect(fmaDeduped).toHaveLength(2)
      expect(fmaDeduped.map((d) => d.displayTitle)).toEqual([
        'Fullmetal Alchemist',
        'Fullmetal Alchemist: Brotherhood',
      ])

      const hxhAnchors = [
        { id: 3, title: 'Hunter x Hunter', seasonYear: 1999, score: 8.0 },
        { id: 4, title: 'Hunter x Hunter', seasonYear: 2011, score: 9.5 },
      ]
      const hxhDeduped = dedupeAnchorsByFranchise(hxhAnchors)
      expect(hxhDeduped).toHaveLength(2)
      expect(hxhDeduped.map((d) => d.displayTitle)).toEqual([
        'Hunter x Hunter (1999)',
        'Hunter x Hunter (2011)',
      ])
    })

    it('uses shortest root displayTitle across normal franchise sequels', () => {
      const anchors = [
        { id: 10, title: 'Attack on Titan: The Final Season', seasonYear: 2020, score: 9.2 },
        { id: 11, title: 'Attack on Titan', seasonYear: 2013, score: 8.5 },
      ]
      const deduped = dedupeAnchorsByFranchise(anchors)
      expect(deduped).toHaveLength(1)
      expect(deduped[0].displayTitle).toBe('Attack on Titan')
      expect(deduped[0].count).toBe(2)
    })

    it('returns empty array when anchors is null or empty', () => {
      expect(dedupeAnchorsByFranchise([])).toEqual([])
      expect(dedupeAnchorsByFranchise(null)).toEqual([])
    })
  })

  describe('extractBaseFranchiseTitle', () => {
    it.each([
      ['Cyberpunk: Edgerunners', 'Cyberpunk: Edgerunners'],
      ['Cyberpunk: Edgerunners 2', 'Cyberpunk: Edgerunners'],
      ['Steins;Gate', 'Steins;Gate'],
      ['Steins;Gate 0', 'Steins;Gate'],
      ['Steins;Gate (2011)', 'Steins;Gate'],
      ['Re:Zero kara Hajimeru Isekai Seikatsu', 'Re:Zero kara Hajimeru Isekai Seikatsu'],
      ['Re:ZERO -Starting Life in Another World-', 'Re:ZERO'],
      ['Re:ZERO -Starting Life in Another World- Season 2', 'Re:ZERO'],
      ['Mob Psycho 100 II', 'Mob Psycho 100'],
      ['Mob Psycho 100 III', 'Mob Psycho 100'],
      ['Demon Slayer: Kimetsu no Yaiba - The Movie: Mugen Train', 'Demon Slayer'],
      ['Demon Slayer -Kimetsu no Yaiba- The Movie: Mugen Train', 'Demon Slayer'],
      ['Attack on Titan: No Regrets', 'Attack on Titan'],
      ['Sword Art Online: Alicization', 'Sword Art Online'],
      ['86 EIGHTY-SIX', '86 EIGHTY-SIX'],
      ['Hajime no Ippo: The Fighting!', 'Hajime no Ippo'],
      ['Fullmetal Alchemist', 'Fullmetal Alchemist'],
      ['Fullmetal Alchemist: Brotherhood', 'Fullmetal Alchemist'],
      ['Hunter x Hunter', 'Hunter x Hunter'],
      ['Spy x Family Season 2', 'Spy x Family'],
      ['Lupin III: Part 6', 'Lupin III'],
      ['Golgo 13', 'Golgo 13'],
      ['', ''],
      [null, ''],
    ])('extracts %j -> %j', (input, expected) => {
      expect(extractBaseFranchiseTitle(input)).toBe(expected)
    })
  })
})

