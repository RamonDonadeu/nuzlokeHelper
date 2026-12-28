import { useEffect, useRef } from 'react'
import { applyGameData, findSlotsToSync } from '@/features/profiles/lib/gameDataSync'
import { getActiveGameSpeciesId } from '@/lib/gameSpecies'
import { fetchPokemon } from '@/lib/pokeapi'
import type { PokemonSummary } from '@/types/pokemon'
import type { RunProfile } from '@/types/profile'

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

    void Promise.all(
      [...names].map(async (name) => {
        const pokemon = await fetchPokemon(name).catch(() => null)
        // A species the game does not have is not asked for again until the app restarts.
        if (!pokemon) attempted.current.add(`${profile.id}:${name}`)
        return [name, pokemon] as const
      }),
    ).then((results) => {
      if (getActiveGameSpeciesId() !== gameId) return
      const found = new Map(
        results.filter((entry): entry is [string, PokemonSummary] => entry[1] !== null),
      )
      if (found.size > 0) {
        updateProfile(profile.id, (current) => applyGameData(current, gameId, found))
      }
    })
  }, [profile, updateProfile])
}
