import { GENERATION_OPTIONS } from '@/lib/versionGroups'
import { DEFAULT_CUSTOM_CONFIG, type CustomProfileConfig, type ProfileConfig } from '@/types/profile'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function generationOr(value: unknown, fallback: number): number {
  return GENERATION_OPTIONS.find((generation) => generation === value) ?? fallback
}

function toCustomConfig(raw: Record<string, unknown>): CustomProfileConfig {
  return {
    kind: 'custom',
    baseGeneration: generationOr(raw.baseGeneration, DEFAULT_CUSTOM_CONFIG.baseGeneration),
    pokemonGenerationScope: generationOr(
      raw.pokemonGenerationScope,
      DEFAULT_CUSTOM_CONFIG.pokemonGenerationScope,
    ),
    ...(typeof raw.label === 'string' && raw.label ? { label: raw.label } : {}),
    ...(isRecord(raw.mechanics) ? { mechanics: raw.mechanics } : {}),
  }
}

/**
 * Accepts any saved config, including the older `official` and `hackrom` shapes.
 * Unknown game ids are kept, since a newer version of the app may know them.
 * It must never throw: a failed load would replace the user's runs with an empty one.
 */
export function migrateProfileConfig(raw: unknown): ProfileConfig {
  if (!isRecord(raw)) return DEFAULT_CUSTOM_CONFIG

  const gameId = raw.kind === 'official' ? raw.versionGroup : raw.gameId
  if ((raw.kind === 'official' || raw.kind === 'game') && typeof gameId === 'string') {
    return { kind: 'game', gameId }
  }
  return toCustomConfig(raw)
}
