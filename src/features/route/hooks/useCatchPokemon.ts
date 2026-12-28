import { useRef, useState } from 'react'
import { routePokemonName } from '@/features/route/lib/routeNames'
import { useI18n } from '@/i18n'
import type { AreaCatches } from '@/lib/areaCatches'
import { fetchPokemon } from '@/lib/pokeapi'
import { useToast } from '@/shared/components/Toast'
import type { GameArea, WildEncounter } from '@/types/gameRoutes'
import type { PokemonSummary } from '@/types/pokemon'
import { MAX_TEAM_SIZE, type CatchPlace, type RunProfile } from '@/types/profile'

export type CatchHandler = (summary: PokemonSummary, level: number, caughtAt: CatchPlace) => void

export function useCatchPokemon(
  area: GameArea,
  profile: RunProfile,
  catches: AreaCatches,
  onCatch: CatchHandler,
) {
  const { t, locale } = useI18n()
  const { showToast, showErrorToast } = useToast()
  const [toConfirm, setToConfirm] = useState<WildEncounter | null>(null)
  const isSaving = useRef(false)

  const save = async (encounter: WildEncounter) => {
    setToConfirm(null)
    if (isSaving.current) return
    isSaving.current = true
    const name = routePokemonName(encounter.species, locale)
    try {
      const summary = await fetchPokemon(encounter.species)
      onCatch(summary, encounter.minLevel, { areaId: area.id, name: area.name })
      const hasRoom = profile.team.length < MAX_TEAM_SIZE
      showToast(t(hasRoom ? 'route.caughtToTeam' : 'route.caughtToPc', { name, area: area.name }))
    } catch {
      showErrorToast(t('route.catchError', { name }))
    } finally {
      isSaving.current = false
    }
  }

  return {
    toConfirm,
    catchPokemon: (encounter: WildEncounter) => {
      if (catches.status === 'free') void save(encounter)
      else setToConfirm(encounter)
    },
    confirmCatch: () => {
      if (toConfirm) void save(toConfirm)
    },
    cancelCatch: () => setToConfirm(null),
  }
}
