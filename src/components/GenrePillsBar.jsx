import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { translateGenre } from '../lib/genreTranslations.js'
import styles from './GenrePillsBar.module.css'

export default function GenrePillsBar({
  selectedGenre = 'ALL',
  onSelectGenre,
  availableGenres = [],
  totalPlanningCount = 0,
  totalRawPlanningCount = 0,
}) {
  const { t } = useTranslation()
  const barRef = useRef(null)

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      const buttons = Array.from(barRef.current?.querySelectorAll('button') || [])
      const currentIndex = buttons.indexOf(document.activeElement)
      if (currentIndex !== -1) {
        e.preventDefault()
        const nextIndex =
          e.key === 'ArrowRight'
            ? (currentIndex + 1) % buttons.length
            : (currentIndex - 1 + buttons.length) % buttons.length
        buttons[nextIndex]?.focus()
      }
    }
  }

  const allTooltip = totalRawPlanningCount > totalPlanningCount
    ? t('filter.allGenresTooltip', {
        count: totalPlanningCount,
        total: totalRawPlanningCount,
        defaultValue: `${totalPlanningCount} títulos recomendados (${totalRawPlanningCount} no total incluindo continuações de franquias)`,
      })
    : undefined

  const items = [
    {
      id: 'ALL',
      label: totalPlanningCount > 0
        ? t('filter.allGenresWithCount', { count: totalPlanningCount, defaultValue: `Todos (${totalPlanningCount})` })
        : t('filter.allGenres', 'Todos os Gêneros'),
      title: allTooltip,
    },
    ...availableGenres.map((g) => {
      const name = typeof g === 'object' && g !== null ? g.name : g
      const count = typeof g === 'object' && g !== null ? g.count : null
      const score = typeof g === 'object' && typeof g.score === 'number' ? g.score : null
      const translated = translateGenre(name, t)

      let label = translated
      if (score !== null) {
        label += ` ★ ${score.toFixed(1)}`
      }
      if (count != null) {
        label += ` (${count})`
      }

      return {
        id: name,
        label,
        title: label,
      }
    }),
  ]

  return (
    <div
      ref={barRef}
      className={styles['genre-pills-bar']}
      role="tablist"
      aria-label={t('filter.genrePillsAriaLabel', 'Filtro completo por gênero')}
      onKeyDown={handleKeyDown}
      data-testid="genre-pills-bar"
    >
      {items.map((item) => {
        const isActive = selectedGenre === item.id
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`${styles['genre-pill-tab']} ${isActive ? styles.active : ''}`}
            onClick={() => onSelectGenre?.(item.id)}
            data-testid={`genre-pill-${item.id}`}
            title={item.title || item.label}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
