import { useI18n } from '@/i18n'
import type { PokemonType } from '@/types/pokemon'
import { TypeBadge } from '@/shared/components/TypeBadge'

export interface TypeMatchupRow {
  label: string
  types: PokemonType[]
  tone: 'good' | 'caution' | 'bad'
}

export function TypeMatchupRows({ title, rows }: { title: string; rows: TypeMatchupRow[] }) {
  const { t } = useI18n()

  return (
    <div className="type-matchup">
      <h4>{title}</h4>
      <dl>
        {rows.map((row) => (
          <div key={row.label} className={`type-matchup-row type-matchup-${row.tone}`}>
            <dt>{row.label}</dt>
            <dd>
              {row.types.length > 0 ? (
                <span className="type-row">
                  {row.types.map((type) => (
                    <TypeBadge key={type} type={type} />
                  ))}
                </span>
              ) : (
                <span className="type-matchup-empty">{t('pokemon.matchupNone')}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
