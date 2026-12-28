import { Link } from 'react-router-dom'
import { useI18n } from '@/i18n'
import type { AreaCatches } from '@/lib/areaCatches'

interface AreaCatchStatusProps {
  catches: AreaCatches
  onToggleLost: () => void
}

export function AreaCatchStatus({ catches, onToggleLost }: AreaCatchStatusProps) {
  const { t } = useI18n()

  if (catches.status === 'caught') {
    return (
      <div className="route-catch route-catch--caught">
        <span>{t('route.caughtHere')}</span>
        {catches.pokemon.map((slot) => (
          <Link key={slot.slotId} to={`/pc/${slot.slotId}`} className="route-catch-pokemon">
            {slot.sprite && <img src={slot.sprite} alt="" />}
            {slot.nickname ?? slot.displayName}
          </Link>
        ))}
      </div>
    )
  }

  const isLost = catches.status === 'lost'
  return (
    <div className={`route-catch route-catch--${catches.status}`}>
      <span>{t(isLost ? 'route.areaLost' : 'route.areaFree')}</span>
      <button type="button" className="btn btn-sm" onClick={onToggleLost}>
        {t(isLost ? 'route.undoLost' : 'route.markLost')}
      </button>
    </div>
  )
}
