import { useI18n } from '@/i18n'
import { getStabCoverage } from '@/lib/typeChart'
import { useActiveGame } from '@/shared/hooks/useActiveGame'
import type { PokemonType } from '@/types/pokemon'
import { TypeMatchupRows, type TypeMatchupRow } from '@/features/search/components/TypeMatchupRows'

export function StabCoverage({ types }: { types: readonly PokemonType[] }) {
  const { t } = useI18n()
  const { mechanics } = useActiveGame()
  const coverage = getStabCoverage(types, mechanics)

  const rows: TypeMatchupRow[] = [
    { label: t('pokemon.stabSuperEffective'), types: coverage.superEffective, tone: 'good' },
  ]
  if (coverage.notVeryEffective.length > 0) {
    rows.push({ label: t('pokemon.stabNotVeryEffective'), types: coverage.notVeryEffective, tone: 'caution' })
  }
  if (coverage.noEffect.length > 0) {
    rows.push({ label: t('pokemon.stabNoEffect'), types: coverage.noEffect, tone: 'bad' })
  }

  return <TypeMatchupRows title={t('pokemon.stabCoverage')} rows={rows} />
}
