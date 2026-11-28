import { useRef, useState, useEffect, useCallback, useId } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './RowCarousel.module.css'

export default function RowCarousel({
  title,
  subtitle,
  children,
  ariaLabel,
  variant = 'portrait',
  className = '',
}) {
  const { t } = useTranslation()
  const trackRef = useRef(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const uniqueId = useId()
  const trackId = `carousel-track-${uniqueId.replace(/:/g, '')}`

  const updateScrollBounds = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setCanScrollLeft(scrollLeft > 2)
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 2)
  }, [])

  useEffect(() => {
    const el = trackRef.current
    if (!el) return

    updateScrollBounds()

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        updateScrollBounds()
      })
      ro.observe(el)
      return () => ro.disconnect()
    } else {
      window.addEventListener('resize', updateScrollBounds)
      return () => window.removeEventListener('resize', updateScrollBounds)
    }
  }, [updateScrollBounds, children])

  const handleScroll = (direction) => {
    const el = trackRef.current
    if (!el) return
    const distance = Math.max(200, Math.floor(el.clientWidth * 0.75))
    const scrollAmount = direction === 'left' ? -distance : distance

    if (typeof el.scrollBy === 'function') {
      el.scrollBy({ left: scrollAmount, behavior: 'smooth' })
    } else {
      el.scrollLeft += scrollAmount
    }

    updateScrollBounds()
    setTimeout(updateScrollBounds, 300)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      handleScroll('left')
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      handleScroll('right')
    }
  }

  const effectiveAriaLabel = ariaLabel || (typeof title === 'string' ? title : t('carousel.trackLabel', 'Lista horizontal de animes'))

  return (
    <section
      className={`${styles.carousel} ${className}`.trim()}
      aria-label={effectiveAriaLabel}
      data-testid="row-carousel"
    >
      {(title || subtitle) && (
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            {title && <h2 className={styles.title}>{title}</h2>}
            {subtitle && <small className={styles.subtitle}>{subtitle}</small>}
          </div>
          <div className={styles.controls}>
            <button
              type="button"
              className={styles.navButton}
              onClick={() => handleScroll('left')}
              disabled={!canScrollLeft}
              aria-label={t('carousel.prev', 'Rolar para esquerda')}
              aria-controls={trackId}
              data-testid="carousel-prev-btn"
            >
              <span aria-hidden="true">‹</span>
            </button>
            <button
              type="button"
              className={styles.navButton}
              onClick={() => handleScroll('right')}
              disabled={!canScrollRight}
              aria-label={t('carousel.next', 'Rolar para direita')}
              aria-controls={trackId}
              data-testid="carousel-next-btn"
            >
              <span aria-hidden="true">›</span>
            </button>
          </div>
        </div>
      )}
      <div
        ref={trackRef}
        id={trackId}
        className={`${styles.track} ${variant === 'landscape' ? styles.trackLandscape : styles.trackPortrait}`}
        onScroll={updateScrollBounds}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="region"
        aria-label={effectiveAriaLabel}
        data-testid="carousel-track"
      >
        {children}
      </div>
    </section>
  )
}
