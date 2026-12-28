import type { PokemonSlot, RunProfile } from '@/types/profile'

export type AreaStatus = 'free' | 'caught' | 'lost'

export interface AreaCatches {
  status: AreaStatus
  /** Every Pokémon of the run caught there, alive or dead. */
  pokemon: PokemonSlot[]
}

export function getAreaCatches(profile: RunProfile, areaId: string): AreaCatches {
  const pokemon = [...profile.team, ...profile.box, ...profile.deathBox].filter(
    (slot) => slot.caughtAt?.areaId === areaId,
  )
  if (pokemon.length > 0) return { status: 'caught', pokemon }
  const isLost = profile.settings.lostAreaIds?.includes(areaId) ?? false
  return { status: isLost ? 'lost' : 'free', pokemon }
}

export function toggleLostArea(lostAreaIds: string[] | undefined, areaId: string): string[] {
  const current = lostAreaIds ?? []
  return current.includes(areaId) ? current.filter((id) => id !== areaId) : [...current, areaId]
}
