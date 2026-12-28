import type { GenerationRules } from '@/lib/generationRules'
import { getProfileGame, getProfileGeneration, type ProfileConfig } from '@/types/profile'
import type { GameMechanics, TypeChartVersion } from '@/types/game'

function typeChartForGeneration(generation: number): TypeChartVersion {
  if (generation === 1) return 'gen1'
  return generation <= 5 ? 'gen2' : 'gen6'
}

export function getGenerationMechanics(generation: number): GameMechanics {
  return {
    typeChart: typeChartForGeneration(generation),
    hasFairyType: generation >= 6,
    hasPhysicalSpecialSplit: generation >= 4,
    hasAbilities: generation >= 3,
    hasHeldItems: generation >= 2,
    hasNatures: generation >= 3,
  }
}

export function getProfileMechanics(config: ProfileConfig): GameMechanics {
  const overrides = config.kind === 'custom' ? config.mechanics : getProfileGame(config)?.mechanics
  return { ...getGenerationMechanics(getProfileGeneration(config)), ...overrides }
}

export function getProfileGenerationRules(config: ProfileConfig): GenerationRules {
  const generation = getProfileGeneration(config)
  const scope =
    config.kind === 'custom'
      ? config.pokemonGenerationScope
      : (getProfileGame(config)?.pokemonGenerationScope ?? generation)
  return {
    generation,
    contentGeneration: Math.max(generation, scope),
    mechanics: getProfileMechanics(config),
  }
}
