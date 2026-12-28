import {
  resolveEffectiveLearnVersionGroup,
  type LearnMethod,
  type PokemonMoveLearnEntry,
} from '@/lib/learnset'
import { resolveMoveSlug } from '@/lib/localizedNames'

export type LevelMoveStatus = 'known' | 'relearnable' | 'later'

export interface LevelMove {
  moveName: string
  level: number
  /** Only when it is for a Pokémon of the run and not for a species. */
  status?: LevelMoveStatus
}

export interface TaughtMove {
  moveName: string
  status?: 'known'
}

export interface LearnsetGroups {
  levelMoves: LevelMove[]
  /** Learned from TMs, HMs and tutors. */
  taughtMoves: TaughtMove[]
  /** Set when the run's game has no data and an older one is used. */
  fallbackVersionGroup?: string
}

export interface LearnsetOwner {
  level: number
  moves: string[]
}

function moveKey(name: string): string {
  return resolveMoveSlug(name) ?? name.trim().toLowerCase().split(' ').join('-')
}

export function groupLearnset(
  learnset: PokemonMoveLearnEntry[],
  versionGroup: string,
  owner?: LearnsetOwner,
): LearnsetGroups {
  const { apiGroup, usedFallback } = resolveEffectiveLearnVersionGroup(learnset, versionGroup)
  const known = new Set((owner?.moves ?? []).map(moveKey))
  const statusOf = (moveName: string, level: number): LevelMoveStatus | undefined => {
    if (!owner) return undefined
    if (known.has(moveKey(moveName))) return 'known'
    return level <= owner.level ? 'relearnable' : 'later'
  }
  const levelsOf = (entry: PokemonMoveLearnEntry, methods: LearnMethod[]) =>
    entry.details
      .filter((detail) => detail.versionGroup === apiGroup && methods.includes(detail.method))
      .map((detail) => detail.level)

  return {
    levelMoves: learnset
      .flatMap((entry) =>
        [...new Set(levelsOf(entry, ['level-up']))].map((level) => ({
          moveName: entry.moveName,
          level,
          status: statusOf(entry.moveName, level),
        })),
      )
      .sort((a, b) => a.level - b.level),
    taughtMoves: learnset
      .filter((entry) => levelsOf(entry, ['machine', 'tutor']).length > 0)
      .map(({ moveName }) => ({
        moveName,
        ...(known.has(moveKey(moveName)) ? { status: 'known' as const } : {}),
      }))
      .sort((a, b) => a.moveName.localeCompare(b.moveName)),
    ...(usedFallback ? { fallbackVersionGroup: apiGroup } : {}),
  }
}
