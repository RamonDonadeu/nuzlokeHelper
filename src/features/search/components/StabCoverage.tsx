import { useI18n } from '@/i18n'
import { getStabCoverage } from '@/lib/typeChart'
import { useActiveGame } from '@/shared/hooks/useActiveGame'
import type { PokemonType } from '@/types/pokemon'
import { TypeBadge } from '@/shared/components/TypeBadge'

function TypeList({ types }: { types: PokemonType[] }) {
  return (
    <span className="type-row">
      {types.map((type) => (
        <TypeBadge key={type} type={type} />
      ))}
    </span>
  )
}

export function StabCoverage({ types }: { types: readonly PokemonType[] }) {
  const { t } = useI18n()
  const { mechanics } = useActiveGame()
  const coverage = getStabCoverage(types, mechanics)

  const rows = [
    { key: 'superEffective', label: t('pokemon.stabSuperEffective'), types: coverage.superEffective, tone: 'good' },
    { key: 'notVeryEffective', label: t('pokemon.stabNotVeryEffective'), types: coverage.notVeryEffective, tone: 'weak' },
    { key: 'noEffect', label: t('pokemon.stabNoEffect'), types: coverage.noEffect, tone: 'none' },
  ].filter((row) => row.key === 'superEffective' || row.types.length > 0)

  return (
    <div className="stab-coverage">
      <h4>{t('pokemon.stabCoverage')}</h4>
      <dl>
        {rows.map((row) => (
          <div key={row.key} className={`stab-coverage-row stab-coverage-${row.tone}`}>
            <dt>{row.label}</dt>
            <dd>
              {row.types.length > 0 ? (
                <TypeList types={row.types} />
              ) : (
                <span className="stab-coverage-none-label">{t('pokemon.stabNone')}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
