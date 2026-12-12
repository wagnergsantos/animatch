import { describe, it, expect } from 'vitest'
import { DEMO_ENTRIES, DEMO_USERNAME } from './demoDataset.js'
import { buildTasteProfile, scoreRecommendations } from '../logic/recommender.js'

describe('demoDataset', () => {
  it('provides curated completed and planning entries with no adult content', () => {
    expect(DEMO_USERNAME).toBe('demo')
    const completed = DEMO_ENTRIES.filter((e) => e.status === 'COMPLETED')
    const planning = DEMO_ENTRIES.filter((e) => e.status === 'PLANNING')

    expect(completed.length).toBeGreaterThanOrEqual(10)
    expect(planning.length).toBeGreaterThanOrEqual(10)
    expect(DEMO_ENTRIES.every((e) => e.media?.isAdult === false)).toBe(true)
  })

  it('produces valid taste profile and ranked recommendations without external calls', () => {
    const completed = DEMO_ENTRIES.filter((e) => e.status === 'COMPLETED')
    const planning = DEMO_ENTRIES.filter((e) => e.status === 'PLANNING')
    const profile = buildTasteProfile(completed)
    const recs = scoreRecommendations(planning, profile, 'ALL')

    expect(profile.size).toBeGreaterThanOrEqual(5)
    expect(profile.isLowConfidence).toBe(false)
    expect(recs.length).toBe(planning.length)
    expect(recs[0].predictedScore).toBeGreaterThan(7)
  })
})
