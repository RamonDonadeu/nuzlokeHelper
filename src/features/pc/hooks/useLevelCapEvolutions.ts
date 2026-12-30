import { useEffect, useState } from 'react'
import type { PokemonSummary } from '@/types/pokemon'
import { totalStats } from '@/types/pokemon'
import type { PokemonSlot } from '@/types/profile'
import { fetchEvolutionOptions, findFinalEvolutionsByLevel } from '@/lib/evolution'
import { fetchPokemon } from '@/lib/pokeapi'

/** The form each slot reaches by level-up before the level cap; with several, the one with most base stats. */
export function useLevelCapEvolutions(
  slots: PokemonSlot[],
  levelCap: number,
): Map<string, PokemonSummary> {
  const [evolved, setEvolved] = useState<Map<string, PokemonSummary>>(() => new Map())

  useEffect(() => {
    let cancelled = false

    async function evolvedFormOf(slot: PokemonSlot): Promise<PokemonSummary | null> {
      const pokemon = await fetchPokemon(slot.name)
      const options = await fetchEvolutionOptions(pokemon.speciesUrl)
      const finals = findFinalEvolutionsByLevel(options, slot.name, levelCap)
      const forms = await Promise.all(finals.map((option) => fetchPokemon(option.toName)))
      return forms.reduce<PokemonSummary | null>(
        (best, form) => (!best || totalStats(form.stats) > totalStats(best.stats) ? form : best),
        null,
      )
    }

    async function load() {
      const entries = await Promise.all(
        slots.map(async (slot) => {
          try {
            return [slot.slotId, await evolvedFormOf(slot)] as const
          } catch {
            return [slot.slotId, null] as const
          }
        }),
      )
      if (cancelled) return
      const result = new Map<string, PokemonSummary>()
      for (const [slotId, form] of entries) {
        if (form) result.set(slotId, form)
      }
      setEvolved(result)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [slots, levelCap])

  return evolved
}
