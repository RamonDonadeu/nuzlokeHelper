import type { GameEvolution } from '@/types/gameSpecies'
import type { PokemonAbility, PokemonStats, PokemonType } from '@/types/pokemon'
import { formatPokemonName } from '@/types/pokemon'
import { findGameEvolutionLine, findGamePokemon } from '@/lib/gameSpecies'
import { isPokemonInGame } from '@/lib/generationRules'
import { canonicalAbilityName } from '@/lib/localizedNames'
import { fetchPokemon } from '@/lib/pokeapi'

/** How an evolution happens, in the detail the app explains it. */
export interface EvolutionCondition {
  kind: 'level' | 'item' | 'trade' | 'friendship' | 'move' | 'other'
  level?: number
  /** Item slug. */
  item?: string
  timeOfDay?: 'day' | 'night'
}

export interface EvolutionOption {
  fromName: string
  toSpeciesId: number
  toName: string
  displayName: string
  minLevel: number | null
  trigger: string
  condition: EvolutionCondition
}

interface PokeApiEvolutionDetail {
  min_level: number | null
  min_happiness: number | null
  item: { name: string } | null
  held_item: { name: string } | null
  known_move: { name: string } | null
  time_of_day: string
  trigger: { name: string }
}

interface PokeApiEvolutionLink {
  species: { name: string; url: string }
  evolution_details: PokeApiEvolutionDetail[]
  evolves_to: PokeApiEvolutionLink[]
}

interface PokeApiEvolutionChain {
  chain: PokeApiEvolutionLink
}

interface PokeApiSpecies {
  id: number
  evolution_chain: { url: string }
}

const evolutionCache = new Map<string, EvolutionOption[]>()

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`PokeAPI request failed (${response.status})`)
  return response.json() as Promise<T>
}

function describeDetail(detail: PokeApiEvolutionDetail | undefined): EvolutionCondition {
  if (!detail) return { kind: 'other' }
  const item = detail.item?.name ?? detail.held_item?.name
  if (detail.trigger.name === 'use-item') return { kind: 'item', item }
  if (detail.trigger.name === 'trade') return { kind: 'trade', item }
  if (detail.min_level) return { kind: 'level', level: detail.min_level }
  if (detail.min_happiness) return { kind: 'friendship', ...readTimeOfDay(detail.time_of_day) }
  return detail.known_move ? { kind: 'move' } : { kind: 'other', item }
}

function readTimeOfDay(text: string): Pick<EvolutionCondition, 'timeOfDay'> {
  const time = text.toLowerCase()
  if (time.endsWith('day')) return { timeOfDay: 'day' }
  return time.endsWith('night') ? { timeOfDay: 'night' } : {}
}

function describeGameMethod({ method, level, item }: GameEvolution): EvolutionCondition {
  if (level) return { kind: 'level', level }
  if (method.startsWith('Item')) return { kind: 'item', item }
  if (method.startsWith('Trade')) return { kind: 'trade', item }
  if (method.startsWith('Happiness')) return { kind: 'friendship', ...readTimeOfDay(method) }
  return method === 'HasMove' ? { kind: 'move' } : { kind: 'other', item }
}

function walkChain(link: PokeApiEvolutionLink, results: EvolutionOption[]): void {
  for (const child of link.evolves_to) {
    // Later games may add a second way; the one by level is the one the app can follow.
    const detail =
      child.evolution_details.find((entry) => entry.min_level) ?? child.evolution_details[0]
    results.push({
      fromName: link.species.name,
      toSpeciesId: 0,
      toName: child.species.name,
      displayName: formatPokemonName(child.species.name),
      minLevel: detail?.min_level ?? null,
      trigger: detail?.trigger?.name ?? 'unknown',
      condition: describeDetail(detail),
    })
    walkChain(child, results)
  }
}

function findGameEvolutionOptions(speciesUrl: string): EvolutionOption[] | null {
  const line = findGameEvolutionLine(speciesUrl)
  if (!line) return null
  return line.flatMap((species) =>
    species.evolutions.flatMap((evolution) => {
      const { to, method, level } = evolution
      const target = findGamePokemon(to)
      if (!target) return []
      return {
        fromName: species.slug,
        toSpeciesId: target.id,
        toName: target.name,
        displayName: target.displayName,
        minLevel: level ?? null,
        trigger: level ? 'level-up' : method,
        condition: describeGameMethod(evolution),
      }
    }),
  )
}

export async function fetchEvolutionOptions(speciesUrl: string): Promise<EvolutionOption[]> {
  const gameOptions = findGameEvolutionOptions(speciesUrl)
  if (gameOptions) return gameOptions
  const options = await fetchOfficialEvolutionOptions(speciesUrl)
  return options.filter((option) => isPokemonInGame(option.toSpeciesId))
}

async function fetchOfficialEvolutionOptions(speciesUrl: string): Promise<EvolutionOption[]> {
  if (evolutionCache.has(speciesUrl)) return evolutionCache.get(speciesUrl)!

  const species = await fetchJson<PokeApiSpecies>(speciesUrl)
  const chain = await fetchJson<PokeApiEvolutionChain>(species.evolution_chain.url)
  const options: EvolutionOption[] = []
  walkChain(chain.chain, options)

  const enriched = await Promise.all(
    options.map(async (opt) => {
      const pokemon = await fetchPokemon(opt.toName)
      return { ...opt, toSpeciesId: pokemon.id }
    }),
  )

  evolutionCache.set(speciesUrl, enriched)
  return enriched
}

export function findEvolutionsAtLevel(
  options: EvolutionOption[],
  currentName: string,
  level: number,
): EvolutionOption[] {
  return options.filter(
    (opt) =>
      opt.fromName === currentName &&
      opt.minLevel !== null &&
      opt.minLevel === level &&
      opt.trigger === 'level-up',
  )
}

export function canEvolveAtLevel(
  options: EvolutionOption[],
  currentName: string,
  level: number,
): boolean {
  return findEvolutionsAvailableAtLevel(options, currentName, level).length > 0
}

/** The last forms reachable by level-up alone by `level`, following every stage (Charmander at 40 → Charizard). */
export function findFinalEvolutionsByLevel(
  options: EvolutionOption[],
  currentName: string,
  level: number,
): EvolutionOption[] {
  return findEvolutionsAvailableAtLevel(options, currentName, level).flatMap((option) => {
    const further = findFinalEvolutionsByLevel(options, option.toName, level)
    return further.length > 0 ? further : [option]
  })
}

export function findEvolutionsAvailableAtLevel(
  options: EvolutionOption[],
  currentName: string,
  level: number,
): EvolutionOption[] {
  return options.filter(
    (opt) =>
      opt.fromName === currentName &&
      opt.minLevel !== null &&
      opt.minLevel <= level &&
      opt.trigger === 'level-up',
  )
}

/**
 * The ability in the same place of the evolved species, as the games do it. An ability that is not
 * one of the first species' own is left alone.
 */
export function evolveAbility(
  ability: string | undefined,
  from: PokemonAbility[],
  to: PokemonAbility[],
): string | undefined {
  const current = canonicalAbilityName(ability ?? '')
  const matches = (entry: PokemonAbility) => canonicalAbilityName(entry.slug) === current
  if (!current || to.some(matches)) return ability
  const own = from.find(matches)
  if (!own) return ability
  const sameKind = (list: PokemonAbility[]) => list.filter((entry) => entry.isHidden === own.isHidden)
  const evolved = sameKind(to)[sameKind(from).indexOf(own)] ?? to[0]
  return evolved ? canonicalAbilityName(evolved.slug) : ability
}

/** Evolutions the player can trigger: those whose level is reached and all without a level. */
export function findPossibleEvolutions(
  options: EvolutionOption[],
  currentName: string,
  level: number,
): EvolutionOption[] {
  return options.filter(
    (option) =>
      option.fromName === currentName && (option.minLevel === null || option.minLevel <= level),
  )
}

export async function fetchPokemonFormData(name: string): Promise<{
  id: number
  name: string
  displayName: string
  types: PokemonType[]
  baseStats: PokemonStats
  sprite: string
  abilities: PokemonAbility[]
}> {
  const pokemon = await fetchPokemon(name)
  return {
    id: pokemon.id,
    name: pokemon.name,
    displayName: pokemon.displayName,
    types: pokemon.types,
    baseStats: pokemon.stats,
    sprite: pokemon.sprite,
    abilities: pokemon.abilities,
  }
}
