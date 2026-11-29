import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useImageFallback, getLocalAvatarSvgDataUri } from './useImageFallback.js'

describe('useImageFallback', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('getLocalAvatarSvgDataUri generates offline SVG data URI with initials and palette', () => {
    const url = getLocalAvatarSvgDataUri('Steins;Gate 0')
    expect(url.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true)
    const decoded = decodeURIComponent(url.replace('data:image/svg+xml;charset=utf-8,', ''))
    expect(decoded).toContain('#1e293b')
    expect(decoded).toContain('#94a3b8')
    expect(decoded).toContain('>SG<')
  })

  it('getLocalAvatarSvgDataUri handles single-word and empty titles safely', () => {
    const single = decodeURIComponent(getLocalAvatarSvgDataUri('Monster'))
    expect(single).toContain('>MO<')

    const empty = decodeURIComponent(getLocalAvatarSvgDataUri(''))
    expect(empty).toContain('>AN<')
  })

  it('initializes in Tier 1 with original coverImage', () => {
    const anime = {
      title: 'Anime Alpha',
      coverImage: 'https://cdn.anilist.co/alpha.jpg',
    }

    const { result } = renderHook(() => useImageFallback(anime))

    expect(result.current.tier).toBe(1)
    expect(result.current.currentSrc).toBe('https://cdn.anilist.co/alpha.jpg')
    expect(result.current.isError).toBe(false)
  })

  it('falls back to Tier 2 local SVG without making any network requests', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const anime = {
      title: 'Monster',
      idMal: 19,
      coverImage: 'https://broken.cdn/monster.jpg',
    }

    const { result } = renderHook(() => useImageFallback(anime))

    await act(async () => {
      result.current.handleImageError()
    })

    expect(fetchSpy).not.toHaveBeenCalled()
    expect(result.current.tier).toBe(2)
    expect(result.current.currentSrc).toContain('data:image/svg+xml;charset=utf-8,')
  })

  it('falls back to Tier 3 (static error state) when Tier 2 errors', async () => {
    const anime = {
      title: 'Offline Anime',
      coverImage: 'https://broken.cdn/offline.jpg',
    }

    const { result } = renderHook(() => useImageFallback(anime))

    await act(async () => {
      result.current.handleImageError()
    })
    expect(result.current.tier).toBe(2)

    await act(async () => {
      result.current.handleImageError()
    })
    expect(result.current.tier).toBe(3)
    expect(result.current.currentSrc).toBeNull()
    expect(result.current.isError).toBe(true)
  })

  it('falls back directly to Tier 3 when fallbackToAvatar is false', async () => {
    const anime = {
      title: 'No Avatar',
      coverImage: 'https://broken.cdn/noavatar.jpg',
    }

    const { result } = renderHook(() => useImageFallback(anime, { fallbackToAvatar: false }))

    await act(async () => {
      result.current.handleImageError()
    })

    expect(result.current.tier).toBe(3)
    expect(result.current.currentSrc).toBeNull()
    expect(result.current.isError).toBe(true)
  })
})
