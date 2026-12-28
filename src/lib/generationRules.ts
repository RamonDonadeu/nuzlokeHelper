import bundledHistory from '@/data/generationHistory.json'
import type { GameMechanics } from '@/types/game'
import type { PokemonAbility, PokemonStats, PokemonSummary, PokemonType } from '@/types/pokemon'

type Past<T> = Array<[lastGeneration: number, values: T]>

export interface MoveValues {
  type: PokemonType | null
  power: number | null
  accuracy: number | null
  pp: number | null
  damageClass: 'physical' | 'special' | 'status' | null
}

interface GenerationHistory {
  pokemon: Record<
    string,
    {
      types?: Past<PokemonType[]>
      stats?: Past<Partial<PokemonStats>>
      /** Today's ability to the one it replaced. */
      abilities?: Past<Record<string, string>>
    }
  >
  formGenerations: Record<string, number>
  moves: Record<string, Past<Partial<Omit<MoveValues, 'damageClass'>>>>
  moveGenerations: Record<string, number>
  abilityGenerations: Record<string, number>
}

export interface GenerationRules {
  generation: number
  /** Latest generation whose Pokémon, moves and abilities the game has. */
  contentGeneration: number
  mechanics: GameMechanics
}

const LATEST_GENERATION = 9
const FAIRY_GENERATION = 6
const HIDDEN_ABILITIES_GENERATION = 5
const FIRST_FORM_ID = 10000
const LAST_SPECIES_ID = [151, 251, 386, 493, 649, 721, 809, 905, 1025]
const PHYSICAL_TYPES = new Set<PokemonType>([
  'normal',
  'fighting',
  'flying',
  'poison',
  'ground',
  'rock',
  'bug',
  'ghost',
  'steel',
])

const history = bundledHistory as unknown as GenerationHistory

let active: GenerationRules | null = null

export function setActiveGenerationRules(rules: GenerationRules | null): void {
  active = rules
}

function hasFairyDefault({ generation, mechanics }: GenerationRules): boolean {
  return mechanics.hasFairyType === generation >= FAIRY_GENERATION
}

/** Identifies the Pokémon data these rules lead to; null when it is today's data. */
export function getGenerationDataKey(rules: GenerationRules): string | null {
  if (rules.generation >= LATEST_GENERATION && hasFairyDefault(rules)) return null
  const fairy = hasFairyDefault(rules) ? '' : rules.mechanics.hasFairyType ? '-fairy' : '-no-fairy'
  return `gen-${rules.generation}${fairy}`
}

export function getActiveGenerationDataKey(): string | null {
  return active && getGenerationDataKey(active)
}

/** Most types changed when Fairy arrived, so they follow the type and not only the generation. */
function typeGeneration({ generation, mechanics }: GenerationRules): number {
  return mechanics.hasFairyType
    ? Math.max(generation, FAIRY_GENERATION)
    : Math.min(generation, FAIRY_GENERATION - 1)
}

/** The oldest entry that was still true in a generation wins, field by field. */
function valuesIn<T extends object>(past: Past<T> | undefined, generation: number): Partial<T> {
  const entries = (past ?? []).filter(([lastGeneration]) => lastGeneration >= generation)
  return Object.assign({}, ...entries.reverse().map(([, values]) => values))
}

export function applyGenerationToPokemon(pokemon: PokemonSummary): PokemonSummary {
  if (!active) return pokemon
  const past = history.pokemon[pokemon.id] ?? {}
  const replaced: Record<string, string | undefined> = valuesIn(past.abilities, active.generation)
  const limit = typeGeneration(active)
  const types = past.types?.find(([lastGeneration]) => lastGeneration >= limit)?.[1]
  return {
    ...pokemon,
    types: types ?? pokemon.types,
    stats: { ...pokemon.stats, ...valuesIn(past.stats, active.generation) },
    abilities: pokemon.abilities
      .map((ability) => ({ ...ability, slug: replaced[ability.slug] ?? ability.slug }))
      .filter(isPokemonAbilityInGame),
  }
}

export function applyGenerationToMove<T extends MoveValues>(slug: string, move: T): T {
  if (!active) return move
  const past = history.moves[slug]
  const { type: _type, ...numbers } = valuesIn(past, active.generation)
  const type = valuesIn(past, typeGeneration(active)).type ?? move.type
  const isTypeBased = !active.mechanics.hasPhysicalSpecialSplit && move.damageClass !== 'status'
  return {
    ...move,
    ...numbers,
    type,
    damageClass:
      isTypeBased && type ? (PHYSICAL_TYPES.has(type) ? 'physical' : 'special') : move.damageClass,
  }
}

export function getMoveTypeInGame(slug: string, type: PokemonType | null): PokemonType | null {
  return applyGenerationToMove(slug, {
    type,
    power: null,
    accuracy: null,
    pp: null,
    damageClass: null,
  }).type
}

function isWithin(generation: number | undefined): boolean {
  return !active || generation === undefined || generation <= active.contentGeneration
}

export function isMoveInGame(slug: string): boolean {
  return isWithin(history.moveGenerations[slug])
}

export function isAbilityInGame(slug: string): boolean {
  if (active && !active.mechanics.hasAbilities) return false
  return isWithin(history.abilityGenerations[slug])
}

/** Games without abilities keep the list, or the editors would erase the saved ability. */
function isPokemonAbilityInGame({ slug, isHidden }: PokemonAbility): boolean {
  if (!active || !active.mechanics.hasAbilities) return true
  const hasHiddenAbilities = active.contentGeneration >= HIDDEN_ABILITIES_GENERATION
  return isAbilityInGame(slug) && (hasHiddenAbilities || !isHidden)
}

export function isPokemonInGame(id: number): boolean {
  if (id >= FIRST_FORM_ID) return isWithin(history.formGenerations[id])
  return !active || id <= (LAST_SPECIES_ID[active.contentGeneration - 1] ?? Infinity)
}

export function filterPokemonInGame<T extends { url: string }>(entries: T[]): T[] {
  return entries.filter((entry) =>
    isPokemonInGame(Number(entry.url.split('/').filter(Boolean).at(-1))),
  )
}
