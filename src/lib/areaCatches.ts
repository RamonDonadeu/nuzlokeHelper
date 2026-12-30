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

/** Adds the area to a list of area ids, or takes it out when it is already there. */
export function toggleAreaId(areaIds: string[] | undefined, areaId: string): string[] {
  const current = areaIds ?? []
  return current.includes(areaId) ? current.filter((id) => id !== areaId) : [...current, areaId]
}

/** Areas shown in the Route list: hidden ones only on request, and the open one always. */
export function listedAreas<T extends { id: string }>(
  areas: T[],
  hiddenAreaIds: string[] | undefined,
  showHidden: boolean,
  selectedId: string,
): T[] {
  if (showHidden || !hiddenAreaIds?.length) return areas
  return areas.filter(({ id }) => id === selectedId || !hiddenAreaIds.includes(id))
}

/** The first area after `areaId` that is not hidden, to open once `areaId` is hidden. */
export function nextShownAreaId(
  areas: { id: string }[],
  hiddenAreaIds: string[],
  areaId: string,
): string {
  const start = areas.findIndex(({ id }) => id === areaId)
  const ordered = [...areas.slice(start + 1), ...areas.slice(0, start)]
  return ordered.find(({ id }) => !hiddenAreaIds.includes(id))?.id ?? areaId
}
