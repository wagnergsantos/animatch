import { useState, useEffect, useCallback, useRef } from 'react'

/**
 * Extracts up to 2 uppercase initials from an anime title for the local SVG placeholder.
 */
function getTitleInitials(title) {
  const cleanTitle = (typeof title === 'string' ? title : '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim()
  if (!cleanTitle) return 'AN'

  const words = cleanTitle.split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase()
  }
  return words[0].slice(0, 2).toUpperCase()
}

/**
 * Builds an offline local SVG data URI placeholder with the same palette (#1e293b / #94a3b8).
 */
export function getLocalAvatarSvgDataUri(title) {
  const initials = getTitleInitials(title)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420"><rect width="300" height="420" fill="#1e293b"/><text x="50%" y="50%" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-size="96" font-weight="700" text-anchor="middle" dominant-baseline="central">${initials}</text></svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

/**
 * Local Image Fallback Hook (zero third-party requests)
 * Tier 1: Original source (coverImage)
 * Tier 2: Local inline SVG placeholder (data URI)
 * Tier 3: Static error state (currentSrc = null, isError = true)
 */
export function useImageFallback(anime, options = {}) {
  const initialSrc =
    options.initialSrc ??
    (anime?.coverImage || anime?.media?.coverImage?.large || anime?.media?.coverImage?.medium || null)
  const title =
    options.title ??
    (typeof anime?.title === 'string' ? anime.title : anime?.title?.english || anime?.title?.romaji || '')
  const fallbackToAvatar = options.fallbackToAvatar ?? true

  const [tier, setTier] = useState(() => (initialSrc ? 1 : fallbackToAvatar ? 2 : 3))
  const [currentSrc, setCurrentSrc] = useState(() => {
    if (initialSrc) return initialSrc
    if (fallbackToAvatar) return getLocalAvatarSvgDataUri(title)
    return null
  })
  const [isLoading, setIsLoading] = useState(() => Boolean(initialSrc || fallbackToAvatar))
  const [isError, setIsError] = useState(() => !initialSrc && !fallbackToAvatar)

  const lastInitialSrcRef = useRef(initialSrc)
  const isMountedRef = useRef(true)

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (initialSrc !== lastInitialSrcRef.current) {
      lastInitialSrcRef.current = initialSrc
      if (initialSrc) {
        setTier(1)
        setCurrentSrc(initialSrc)
        setIsLoading(true)
        setIsError(false)
      } else if (fallbackToAvatar) {
        setTier(2)
        setCurrentSrc(getLocalAvatarSvgDataUri(title))
        setIsLoading(true)
        setIsError(false)
      } else {
        setTier(3)
        setCurrentSrc(null)
        setIsLoading(false)
        setIsError(true)
      }
    }
  }, [initialSrc, title, fallbackToAvatar])

  const handleImageLoad = useCallback(() => {
    if (!isMountedRef.current) return
    setIsLoading(false)
    setIsError(false)
  }, [])

  const handleImageError = useCallback(() => {
    if (!isMountedRef.current) return

    if (tier === 1 && fallbackToAvatar) {
      setTier(2)
      setCurrentSrc(getLocalAvatarSvgDataUri(title))
      setIsLoading(true)
      return
    }

    setTier(3)
    setCurrentSrc(null)
    setIsLoading(false)
    setIsError(true)
  }, [tier, title, fallbackToAvatar])

  return {
    currentSrc,
    isLoading,
    isError,
    tier,
    handleImageLoad,
    handleImageError,
  }
}
