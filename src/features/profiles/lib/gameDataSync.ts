import type { PokemonSummary } from '@/types/pokemon'
import type { PokemonSlot, RunProfile } from '@/types/profile'

const SLOT_LISTS = ['team', 'box', 'deathBox', 'opponentTeam'] as const

/** Pokémon whose saved types and stats come from another game than `gameId` (null: PokeAPI). */
export function findSlotsToSync(profile: RunProfile, gameId: string | null): PokemonSlot[] {
  return SLOT_LISTS.flatMap((list) => profile[list]).filter(
    (slot) => (slot.statsGameId ?? null) !== gameId,
  )
}

/** Only types and base stats change. Species without an entry in `found` keep what they had. */
export function applyGameData(
  profile: RunProfile,
  gameId: string | null,
  found: Map<string, PokemonSummary>,
): RunProfile {
  const syncSlot = (slot: PokemonSlot): PokemonSlot => {
    const pokemon = found.get(slot.name)
    if (!pokemon || (slot.statsGameId ?? null) === gameId) return slot
    return {
      ...slot,
      types: pokemon.types,
      baseStats: pokemon.stats,
      statsGameId: gameId ?? undefined,
    }
  }
  return {
    ...profile,
    team: profile.team.map(syncSlot),
    box: profile.box.map(syncSlot),
    deathBox: profile.deathBox.map(syncSlot),
    opponentTeam: profile.opponentTeam.map(syncSlot),
  }
}
