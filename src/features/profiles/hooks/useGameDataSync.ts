import { useEffect, useRef } from 'react'
import { applyGameData, findSlotsToSync } from '@/features/profiles/lib/gameDataSync'
import { getActiveGameSpeciesId } from '@/lib/gameSpecies'
import { fetchPokemon } from '@/lib/pokeapi'
import type { PokemonSummary } from '@/types/pokemon'
import type { RunProfile } from '@/types/profile'

function isNotFound(error: unknown): boolean {
  return error instanceof Error && error.message.includes('(404)')
}

/** Keeps the saved types and stats of a run in line with its game. Must render inside GameDataGate. */
export function useGameDataSync(
  profile: RunProfile,
  updateProfile: (profileId: string, update: (profile: RunProfile) => RunProfile) => void,
): void {
  const attempted = useRef(new Set<string>())

  useEffect(() => {
    const gameId = getActiveGameSpeciesId()
    const names = new Set(
      findSlotsToSync(profile, gameId)
        .map((slot) => slot.name)
        .filter((name) => !attempted.current.has(`${profile.id}:${name}`)),
    )
    if (names.size === 0) return

    // The game may change and change back while these load, mixing both games in one result.
    let cancelled = false

    void Promise.all(
      [...names].map(async (name) => {
        try {
          return [name, await fetchPokemon(name)] as const
        } catch (error) {
          // Asking again only helps when the failure was not a species that does not exist.
          if (isNotFound(error)) attempted.current.add(`${profile.id}:${name}`)
          return [name, null] as const
        }
      }),
    ).then((results) => {
      if (cancelled) return
      const found = new Map(
        results.filter((entry): entry is [string, PokemonSummary] => entry[1] !== null),
      )
      if (found.size > 0) {
        updateProfile(profile.id, (current) => applyGameData(current, gameId, found))
      }
    })
    return () => {
      cancelled = true
    }
  }, [profile, updateProfile])
}
