import { findGame, GAME_CATALOG } from '@/lib/gameCatalog'

export interface VersionGroupOption {
  id: string
  label: string
  generation: number
}

export const OFFICIAL_VERSION_GROUPS: VersionGroupOption[] = GAME_CATALOG.filter(
  (game) => game.kind === 'official',
).map(({ id, label, generation }) => ({ id, label, generation }))

export const GENERATION_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const

/** PokeAPI version groups in approximate release order (used to pick "latest" text). */
export const VERSION_GROUP_ORDER = [
  ...OFFICIAL_VERSION_GROUPS.map((group) => group.id),
  'colosseum',
  'xd',
]

const HACKROM_GENERATION_TO_VERSION_GROUP: Record<number, string> = {
  1: 'red-blue',
  2: 'gold-silver',
  3: 'emerald',
  4: 'diamond-pearl',
  5: 'black-white',
  6: 'x-y',
  7: 'sun-moon',
  8: 'sword-shield',
  9: 'scarlet-violet',
}

/** Map profile version group (official id or hackrom `gen-N`) to a PokeAPI version_group name. */
export function getApiVersionGroup(versionGroup: string): string {
  if (versionGroup.startsWith('gen-')) {
    const gen = Number(versionGroup.replace('gen-', ''))
    return HACKROM_GENERATION_TO_VERSION_GROUP[gen] ?? 'emerald'
  }
  return versionGroup
}

const FALLBACK_GENERATION = 3

export function versionGroupToGeneration(versionGroup: string): number {
  return findGame(versionGroup)?.generation ?? FALLBACK_GENERATION
}

export function compareVersionGroups(a: string, b: string): number {
  return VERSION_GROUP_ORDER.indexOf(b) - VERSION_GROUP_ORDER.indexOf(a)
}
