import { findGame } from '@/lib/gameCatalog'
import type { EvolutionCondition } from '@/lib/evolution'
import type { CatalogGame, GameMechanics } from '@/types/game'
import type { PokemonStats, PokemonType } from '@/types/pokemon'

export interface GameProfileConfig {
  kind: 'game'
  /** Id in the game catalog. */
  gameId: string
}

export interface CustomProfileConfig {
  kind: 'custom'
  baseGeneration: number
  pokemonGenerationScope: number
  label?: string
  /** Only what differs from the defaults of the base generation. */
  mechanics?: Partial<GameMechanics>
}

export type ProfileConfig = GameProfileConfig | CustomProfileConfig

export const DEFAULT_CUSTOM_CONFIG: CustomProfileConfig = {
  kind: 'custom',
  baseGeneration: 3,
  pokemonGenerationScope: 9,
}

export interface ProfileSettings {
  config: ProfileConfig
  levelCap: number
  allowRevival: boolean
  /** Canonical English move names for TMs/HMs the player owns */
  moveLearnTMs?: string[]
  /** Moves offered by the move reminder / relearn NPC */
  moveLearnRelearnPool?: string[]
  /** Area open in the Route tab. */
  routeAreaId?: string
  /** Areas whose only encounter fainted or fled. */
  lostAreaIds?: string[]
  /** Areas the player has finished and took out of the Route list. */
  hiddenAreaIds?: string[]
}

export interface CatchPlace {
  /** Area of the run's game; absent when the place was typed by hand. */
  areaId?: string
  name: string
}

export interface PokemonSlot {
  slotId: string
  speciesId: number
  name: string
  displayName: string
  types: PokemonType[]
  baseStats: PokemonStats
  sprite: string
  nickname?: string
  level: number
  ivs?: Partial<PokemonStats>
  evs?: Partial<PokemonStats>
  nature?: string
  ability?: string
  item?: string
  /** Up to 4 move names */
  moves?: string[]
  /** Current evolution stage species id (may differ from speciesId if evolved) */
  currentSpeciesId: number
  /** Data the types and base stats come from: a game's own or a generation's; absent for today's. */
  statsGameId?: string
  caughtAt?: CatchPlace
}

export type SlotListName = 'team' | 'box' | 'deathBox' | 'opponentTeam'

export function findSlotInProfile(
  profile: RunProfile,
  slotId: string,
): { slot: PokemonSlot; list: SlotListName } | null {
  for (const list of ['team', 'box', 'deathBox', 'opponentTeam'] as const) {
    const slot = profile[list].find((m) => m.slotId === slotId)
    if (slot) return { slot, list }
  }
  return null
}

export interface RunProfile {
  id: string
  name: string
  settings: ProfileSettings
  team: PokemonSlot[]
  box: PokemonSlot[]
  deathBox: PokemonSlot[]
  opponentTeam: PokemonSlot[]
  createdAt: string
  updatedAt: string
}

export interface AppPersistedState {
  version: 2
  activeProfileId: string
  locale: 'en' | 'es'
  profiles: RunProfile[]
}

export interface EvolutionChoice {
  slotId: string
  /** Name of the Pokémon that evolves. */
  pokemonName: string
  fromLevel: number
  toLevel: number
  list: SlotListName
  source: 'levelUp' | 'manual'
  options: Array<{
    speciesId: number
    name: string
    displayName: string
    sprite: string
    types: PokemonType[]
    baseStats: PokemonStats
    minLevel: number | null
    condition: EvolutionCondition
    ability?: string
  }>
}

export const MAX_TEAM_SIZE = 6
export const MIN_POKEMON_LEVEL = 1
export const MIN_LEVEL_CAP = 1
export const MAX_LEVEL_CAP = 100
export const DEFAULT_LEVEL_CAP = 50
export const DEFAULT_LOCALE = 'en' as const

/** Per-run level cap stored on profile settings; UI lives in the team panel. */
export function clampLevelCap(value: number): number {
  if (!Number.isFinite(value)) return MIN_LEVEL_CAP
  return Math.max(MIN_LEVEL_CAP, Math.min(MAX_LEVEL_CAP, Math.round(value)))
}

/** Clamp a Pokémon level to [1, min(100, profile level cap)]. */
export function clampPokemonLevel(value: number, levelCap: number = MAX_LEVEL_CAP): number {
  const max = Math.min(MAX_LEVEL_CAP, clampLevelCap(levelCap))
  if (!Number.isFinite(value)) return max
  return Math.max(MIN_POKEMON_LEVEL, Math.min(max, Math.round(value)))
}

export function createDefaultSettings(
  config: ProfileConfig = DEFAULT_CUSTOM_CONFIG,
): ProfileSettings {
  return {
    config,
    levelCap: DEFAULT_LEVEL_CAP,
    allowRevival: false,
  }
}

export function createProfile(name: string, settings?: ProfileSettings): RunProfile {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    name,
    settings: settings ?? createDefaultSettings(),
    team: [],
    box: [],
    deathBox: [],
    opponentTeam: [],
    createdAt: now,
    updatedAt: now,
  }
}

export function getProfileGame(config: ProfileConfig): CatalogGame | undefined {
  return config.kind === 'game' ? findGame(config.gameId) : undefined
}

export function getProfileGeneration(config: ProfileConfig): number {
  if (config.kind === 'custom') return config.baseGeneration
  return getProfileGame(config)?.generation ?? DEFAULT_CUSTOM_CONFIG.baseGeneration
}

/** PokeAPI version group, or `gen-N` for a custom game. */
export function getProfileVersionGroup(config: ProfileConfig): string {
  return getProfileGame(config)?.versionGroup ?? `gen-${getProfileGeneration(config)}`
}
