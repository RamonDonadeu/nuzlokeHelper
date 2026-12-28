import { useEffect, useState } from 'react'
import { ensureEditorIndexes } from '@/lib/localizedNames'
import { fetchPokemon } from '@/lib/pokeapi'
import type { GameArea } from '@/types/gameRoutes'
import type { PokemonSummary } from '@/types/pokemon'

function listAreaSpecies(area: GameArea): string[] {
  const wild = area.encounters.map((encounter) => encounter.species)
  const trained = area.trainers.flatMap((trainer) => trainer.team.map((member) => member.species))
  return [...new Set([...wild, ...trained])]
}

/** Sprites and types of every Pokémon in the area. Missing entries are still loading or failed. */
export function useAreaPokemon(area: GameArea): Map<string, PokemonSummary> {
  const [pokemon, setPokemon] = useState<Map<string, PokemonSummary>>(new Map())
  const [, setNamesReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    void ensureEditorIndexes().then(
      () => {
        if (!cancelled) setNamesReady(true)
      },
      () => undefined,
    )
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void Promise.all(
      listAreaSpecies(area).map((slug) => fetchPokemon(slug).catch(() => null)),
    ).then((results) => {
      if (cancelled) return
      const slugs = listAreaSpecies(area)
      const found = new Map<string, PokemonSummary>()
      results.forEach((result, index) => {
        if (result) found.set(slugs[index], result)
      })
      setPokemon(found)
    })
    return () => {
      cancelled = true
    }
  }, [area])

  return pokemon
}
