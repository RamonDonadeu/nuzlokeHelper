import { getActiveGameSpeciesId } from '@/lib/gameSpecies'
import { getActiveGenerationDataKey } from '@/lib/generationRules'

/** Names the data that Pokémon lookups answer with right now; null for today's PokeAPI data. */
export function getActiveDataKey(): string | null {
  return getActiveGameSpeciesId() ?? getActiveGenerationDataKey()
}
