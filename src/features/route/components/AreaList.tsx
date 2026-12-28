import { useEffect, useRef } from 'react'
import { useI18n } from '@/i18n'
import type { GameArea } from '@/types/gameRoutes'

interface AreaListProps {
  areas: GameArea[]
  selectedId: string
  onSelect: (areaId: string) => void
}

function hasBoss(area: GameArea): boolean {
  return area.trainers.some((trainer) => trainer.boss)
}

export function AreaList({ areas, selectedId, onSelect }: AreaListProps) {
  const { t } = useI18n()
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    listRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'center' })
  }, [])

  return (
    <>
      <label className="route-area-select control-group">
        <span className="control-label">{t('route.areas')}</span>
        <select value={selectedId} onChange={(event) => onSelect(event.target.value)}>
          {areas.map((area) => (
            <option key={area.id} value={area.id}>
              {hasBoss(area) ? '★ ' : ''}
              {area.name}
            </option>
          ))}
        </select>
      </label>
      <ul ref={listRef} className="route-area-list" aria-label={t('route.areas')}>
        {areas.map((area) => (
          <li key={area.id}>
            <button
              type="button"
              className={`route-area${hasBoss(area) ? ' route-area--boss' : ''}`}
              aria-current={area.id === selectedId ? 'true' : undefined}
              onClick={() => onSelect(area.id)}
            >
              <span className="route-area-name">
                {hasBoss(area) && (
                  <span className="route-star" role="img" aria-label={t('route.bossArea')}>
                    ★{' '}
                  </span>
                )}
                {area.name}
              </span>
              {area.trainers.length > 0 && (
                <span
                  className="muted"
                  title={t('route.trainerCount', { count: area.trainers.length })}
                >
                  <svg
                    className="route-trainer-icon"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
                  </svg>
                  {area.trainers.length}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
