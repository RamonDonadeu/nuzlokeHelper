import { useI18n } from '@/i18n'
import { useActiveGame } from '@/shared/hooks/useActiveGame'
import { useGameRoutes } from '@/shared/hooks/useGameRoutes'
import type { CatchPlace } from '@/types/profile'

interface CatchPlaceFieldProps {
  value: CatchPlace | undefined
  onChange: (place: CatchPlace | undefined) => void
}

const OTHER_PLACE = 'other'

/** A list of the game's areas, or free text for games without route data. */
export function CatchPlaceField({ value, onChange }: CatchPlaceFieldProps) {
  const { t } = useI18n()
  const { gameId } = useActiveGame()
  const state = useGameRoutes(gameId)

  if (state.status !== 'ready') {
    return (
      <label className="control-group catch-place">
        <span className="control-label">{t('editor.caughtAt')}</span>
        <input
          type="text"
          value={value?.name ?? ''}
          placeholder={t('editor.caughtAtPlaceholder')}
          disabled={state.status === 'loading'}
          onChange={(event) =>
            onChange(event.target.value ? { name: event.target.value } : undefined)
          }
        />
      </label>
    )
  }

  const { areas } = state.routes
  const isListed = areas.some((area) => area.id === value?.areaId)
  const selected = isListed ? value?.areaId : value ? OTHER_PLACE : ''
  return (
    <label className="control-group catch-place">
      <span className="control-label">{t('editor.caughtAt')}</span>
      <select
        value={selected}
        onChange={(event) => {
          const area = areas.find(({ id }) => id === event.target.value)
          onChange(area && { areaId: area.id, name: area.name })
        }}
      >
        <option value="">{t('editor.caughtAtUnknown')}</option>
        {value && !isListed && <option value={OTHER_PLACE}>{value.name}</option>}
        {areas.map((area) => (
          <option key={area.id} value={area.id}>
            {area.name}
          </option>
        ))}
      </select>
    </label>
  )
}
