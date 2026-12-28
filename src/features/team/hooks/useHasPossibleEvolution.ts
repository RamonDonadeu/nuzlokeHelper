import { useEffect, useState } from 'react'
import { fetchEvolutionOptions, findPossibleEvolutions } from '@/lib/evolution'
import { fetchPokemon } from '@/lib/pokeapi'

/** True when the player can evolve it now by any means, not only by level. */
export function useHasPossibleEvolution(name: string, level: number): boolean {
  const [hasEvolution, setHasEvolution] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchPokemon(name)
      .then((pokemon) => fetchEvolutionOptions(pokemon.speciesUrl))
      .then(
        (options) => findPossibleEvolutions(options, name, level).length > 0,
        () => false,
      )
      .then((result) => {
        if (!cancelled) setHasEvolution(result)
      })
    return () => {
      cancelled = true
    }
  }, [name, level])

  return hasEvolution
}
