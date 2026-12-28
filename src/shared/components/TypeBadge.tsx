import { useI18n } from '@/i18n'
import type { PokemonType } from '@/types/pokemon'

export function TypeBadge({ type, className }: { type: PokemonType; className?: string }) {
  const { t } = useI18n()
  return (
    <span className={`type-badge type-${type}${className ? ` ${className}` : ''}`}>
      {t(`typeNames.${type}`)}
    </span>
  )
}
