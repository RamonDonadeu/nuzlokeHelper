import { useI18n } from '@/i18n'
import { getDefensiveWeaknessGroups } from '@/lib/typeChart'
import { useActiveGame } from '@/shared/hooks/useActiveGame'
import type { PokemonType } from '@/types/pokemon'
import { TypeMatchupRows, type TypeMatchupRow } from '@/features/search/components/TypeMatchupRows'

export function Weaknesses({ types }: { types: readonly PokemonType[] }) {
  const { t } = useI18n()
  const { mechanics } = useActiveGame()
  const { quadruple, double } = getDefensiveWeaknessGroups(types, mechanics)

  const rows: TypeMatchupRow[] = []
  if (quadruple.length > 0) {
    rows.push({ label: t('pokemon.weakQuadruple'), types: quadruple, tone: 'bad' })
  }
  if (double.length > 0 || quadruple.length === 0) {
    rows.push({ label: t('pokemon.weakDouble'), types: double, tone: 'caution' })
  }

  return <TypeMatchupRows title={t('pokemon.weakTo')} rows={rows} />
}
