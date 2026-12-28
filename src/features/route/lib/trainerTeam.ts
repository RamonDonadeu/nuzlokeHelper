import { getActiveDataKey } from '@/lib/activeGameData'
import { findGameMove } from '@/lib/gameSpecies'
import { canonicalAbilityName, canonicalMoveName } from '@/lib/localizedNames'
import { fetchPokemon } from '@/lib/pokeapi'
import { defaultNature } from '@/lib/stats'
import type { GameTrainer, TrainerPokemon } from '@/types/gameRoutes'
import { formatPokemonName, STAT_KEYS, type PokemonStats } from '@/types/pokemon'
import type { PokemonSlot } from '@/types/profile'

function sameForEveryStat(value: number | undefined): Partial<PokemonStats> | undefined {
  if (value === undefined) return undefined
  return Object.fromEntries(STAT_KEYS.map((stat) => [stat, value]))
}

function storedMoveName(slug: string): string {
  const name = findGameMove(slug)?.name ?? canonicalMoveName(slug)
  return name === slug ? formatPokemonName(slug) : name
}

/** The game picks between several abilities at random, so only a certain one is filled in. */
function certainAbility(member: TrainerPokemon): string | undefined {
  return member.abilities?.length === 1 ? canonicalAbilityName(member.abilities[0]) : undefined
}

async function toSlot(member: TrainerPokemon): Promise<PokemonSlot> {
  const pokemon = await fetchPokemon(member.species)
  return {
    slotId: crypto.randomUUID(),
    speciesId: pokemon.id,
    currentSpeciesId: pokemon.id,
    name: pokemon.name,
    displayName: pokemon.displayName,
    types: pokemon.types,
    baseStats: pokemon.stats,
    sprite: pokemon.sprite,
    level: member.level,
    ability: certainAbility(member),
    item: member.item && formatPokemonName(member.item),
    moves: member.moves?.map(storedMoveName),
    nature: member.nature ?? defaultNature(),
    ivs: sameForEveryStat(member.iv),
    evs: sameForEveryStat(member.ev),
    statsGameId: getActiveDataKey() ?? undefined,
  }
}

/** Rejects when any Pokémon cannot be loaded, so a team is never half filled. */
export function buildTrainerTeam(trainer: GameTrainer): Promise<PokemonSlot[]> {
  return Promise.all(trainer.team.map(toSlot))
}
