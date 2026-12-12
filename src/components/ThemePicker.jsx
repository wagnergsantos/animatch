import { useState, useRef, useEffect, useId, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { THEMES, resolveThemeId } from '../lib/theme.js'
import styles from './ThemePicker.module.css'

function PaletteIcon({ size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z" />
    </svg>
  )
}

function CheckIcon({ size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

export default function ThemePicker({ value, onChange, variant = 'grid' }) {
  const { t } = useTranslation()
  const activeId = resolveThemeId(value)
  const [isOpen, setIsOpen] = useState(false)
  const popoverId = useId()
  const containerRef = useRef(null)
  const triggerRef = useRef(null)
  const optionRefs = useRef({})

  const { darkThemes, lightThemes, orderedIds } = useMemo(() => {
    const entries = Object.entries(THEMES)
    const dark = entries.filter(([, meta]) => meta.kind === 'dark')
    const light = entries.filter(([, meta]) => meta.kind === 'light')
    return {
      darkThemes: dark,
      lightThemes: light,
      orderedIds: [...dark, ...light].map(([id]) => id),
    }
  }, [])

  // Close compact popover on outside click or Escape
  useEffect(() => {
    if (variant !== 'compact' || !isOpen) return

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [variant, isOpen])

  // Move focus to active option when compact popover opens
  useEffect(() => {
    if (variant === 'compact' && isOpen) {
      optionRefs.current[activeId]?.focus()
    }
  }, [variant, isOpen, activeId])

  const selectTheme = (id) => {
    onChange?.(id)
  }

  const handleRadioKeyDown = (e, currentId) => {
    const idx = orderedIds.indexOf(currentId)
    if (idx === -1) return

    let nextIdx = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % orderedIds.length
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + orderedIds.length) % orderedIds.length
    } else if (e.key === 'Home') {
      nextIdx = 0
    } else if (e.key === 'End') {
      nextIdx = orderedIds.length - 1
    }

    if (nextIdx !== null) {
      e.preventDefault()
      const nextId = orderedIds[nextIdx]
      selectTheme(nextId)
      optionRefs.current[nextId]?.focus()
    }
  }

  const renderGroup = (labelKey, fallbackLabel, items) => {
    if (items.length === 0) return null
    return (
      <div className={styles['theme-picker__group']}>
        <span className={styles['theme-picker__group-label']}>
          {t(labelKey, { defaultValue: fallbackLabel })}
        </span>
        <div
          className={
            variant === 'compact'
              ? styles['theme-picker__list']
              : styles['theme-picker__grid']
          }
        >
          {items.map(([id, meta]) => {
            const isSelected = id === activeId
            const themeName = t(`themes.${id}.name`, { defaultValue: id })
            return (
              <button
                key={id}
                ref={(el) => {
                  optionRefs.current[id] = el
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                data-palette={id}
                data-theme={meta.kind}
                data-testid={`theme-option-${id}`}
                className={`${styles['theme-picker__card']} ${
                  isSelected ? styles['theme-picker__card--active'] : ''
                }`}
                onClick={() => selectTheme(id)}
                onKeyDown={(e) => handleRadioKeyDown(e, id)}
              >
                <span className={styles['theme-picker__preview']} aria-hidden="true">
                  <span className={styles['theme-picker__swatch-bg']} />
                  <span className={styles['theme-picker__swatch-surface']} />
                  <span className={styles['theme-picker__swatch-primary']} />
                  <span className={styles['theme-picker__swatch-accent']} />
                </span>
                <span className={styles['theme-picker__card-footer']}>
                  <span className={styles['theme-picker__card-name']}>{themeName}</span>
                  {isSelected && (
                    <span className={styles['theme-picker__check']} aria-hidden="true">
                      <CheckIcon />
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const radioGroupContent = (
    <div
      role="radiogroup"
      aria-label={t('settings.theme', { defaultValue: 'Tema' })}
      className={styles['theme-picker__groups']}
    >
      {renderGroup('settings.theme_group_dark', 'Escuros', darkThemes)}
      {renderGroup('settings.theme_group_light', 'Claros', lightThemes)}
    </div>
  )

  if (variant === 'compact') {
    return (
      <div className={styles['theme-picker--compact']} ref={containerRef}>
        <button
          ref={triggerRef}
          type="button"
          className={styles['theme-picker__trigger']}
          aria-haspopup="true"
          aria-expanded={isOpen}
          aria-controls={popoverId}
          aria-label={t('settings.theme', { defaultValue: 'Tema' })}
          title={t('settings.theme', { defaultValue: 'Tema' })}
          data-testid="theme-picker-trigger"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          <PaletteIcon />
        </button>

        {isOpen && (
          <div
            id={popoverId}
            className={styles['theme-picker__popover']}
            data-testid="theme-picker-popover"
          >
            {radioGroupContent}
          </div>
        )}
      </div>
    )
  }

  return <div className={styles['theme-picker']}>{radioGroupContent}</div>
}
