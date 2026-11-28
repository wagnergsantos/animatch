import { useTranslation } from 'react-i18next'
import styles from './AssistantBox.module.css'

export default function AssistantBox({
  isOpen = false,
  activeTime = 'all',
  onTimeChange,
  activeMood = 'all',
  onMoodChange,
  matchingCount = 0,
  onReset,
}) {
  const { t } = useTranslation()

  if (!isOpen) return null

  const timeOptions = [
    { id: 'all', label: t('assistant.timeAll', 'Todas as durações') },
    { id: 'night', label: t('assistant.timeNight', 'Hoje à noite (≤ 6 eps)') },
    { id: 'week', label: t('assistant.timeWeek', 'Nesta semana (≤ 13 eps)') },
    { id: 'binge', label: t('assistant.timeBinge', 'Maratona livre (> 13 eps)') },
  ]

  const moodOptions = [
    { id: 'all', label: t('assistant.moodAll', 'Todas as vibes') },
    { id: 'light', label: t('assistant.moodLight', 'Leve & Divertido') },
    { id: 'intense', label: t('assistant.moodIntense', 'Intenso & Tenso') },
    { id: 'epic', label: t('assistant.moodEpic', 'Épico & Aventura') },
  ]

  const isFiltered = activeTime !== 'all' || activeMood !== 'all'

  return (
    <div
      className={styles['assistant-box']}
      role="region"
      aria-label={t('assistant.title', 'Assistente de Recomendações: O que assistir hoje?')}
      data-testid="assistant-box"
    >
      <div className={styles['as-row']}>
        <span className={styles['as-label']}>{t('assistant.labelTime', 'Tempo')}</span>
        <div className={styles['pill-group']} role="group" aria-label={t('assistant.labelTime', 'Tempo')}>
          {timeOptions.map((opt) => {
            const isActive = activeTime === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                className={`${styles['as-pill-btn']} ${isActive ? styles.on : ''}`}
                onClick={() => onTimeChange?.(opt.id)}
                aria-pressed={isActive}
                data-testid={`as-time-${opt.id}`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className={styles['as-row']}>
        <span className={styles['as-label']}>{t('assistant.labelMood', 'Vibe')}</span>
        <div className={styles['pill-group']} role="group" aria-label={t('assistant.labelMood', 'Vibe')}>
          {moodOptions.map((opt) => {
            const isActive = activeMood === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                className={`${styles['as-pill-btn']} ${isActive ? styles.on : ''}`}
                onClick={() => onMoodChange?.(opt.id)}
                aria-pressed={isActive}
                data-testid={`as-mood-${opt.id}`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className={styles['as-footer']}>
        <div className={styles['as-feedback']} data-testid="assistant-feedback">
          🎯{' '}
          {t('assistant.matchingFeedback', {
            count: matchingCount,
            defaultValue: `${matchingCount} opção(ões) encontrada(s) na sua lista para esta vibe`,
          })}
        </div>

        {isFiltered && (
          <button
            type="button"
            className={styles['as-reset-btn']}
            onClick={onReset}
            data-testid="as-reset-btn"
          >
            ✕ {t('assistant.clear', 'Limpar assistente')}
          </button>
        )}
      </div>
    </div>
  )
}
