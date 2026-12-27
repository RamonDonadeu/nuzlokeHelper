import { useI18n } from '@/i18n'
import { attackRole, natureFit } from '@/lib/attackRole'
import { getNatureDisplayLabel } from '@/lib/stats'
import type { PokemonStats } from '@/types/pokemon'

interface RoleNatureBadgesProps {
  baseStats: PokemonStats
  nature?: string
}

const FIT_ICON = { good: '✓', neutral: '•', bad: '✗' } as const

export function RoleNatureBadges({ baseStats, nature }: RoleNatureBadgesProps) {
  const { t, locale } = useI18n()
  const role = attackRole(baseStats)
  const fit = natureFit(baseStats, nature)

  const stat = (key: keyof PokemonStats) => t(`battle.prepStat_${key}`)
  const roleTooltip = t('role.reason', {
    atk: stat('attack'),
    atkValue: baseStats.attack,
    spa: stat('specialAttack'),
    spaValue: baseStats.specialAttack,
  })

  const natureLabel = nature ? getNatureDisplayLabel(nature, locale) : null
  const natureTooltip =
    fit.boost && fit.reduce
      ? `${t('role.natureMods', { boost: stat(fit.boost), reduce: stat(fit.reduce) })} · ${t(`role.fitReason_${fit.fit}_${role}`)}`
      : t('role.natureNeutralReason')

  return (
    <span className="role-badges">
      <span className={`role-badge role-badge-${role}`} title={roleTooltip}>
        <span className="role-dot" aria-hidden />
        {t(`role.${role}`)}
      </span>
      {natureLabel ? (
        <span className={`role-badge nature-fit-${fit.fit}`} title={natureTooltip}>
          {FIT_ICON[fit.fit]} {t(`role.fit_${fit.fit}`, { nature: natureLabel })}
        </span>
      ) : null}
    </span>
  )
}
