import { afterEach, describe, expect, it } from 'vitest'
import { getActiveDataKey } from '@/lib/activeGameData'
import { getProfileGenerationRules } from '@/lib/gameMechanics'
import {
  applyGenerationToMove,
  applyGenerationToPokemon,
  filterPokemonInGame,
  isAbilityInGame,
  isMoveInGame,
  setActiveGenerationRules,
  type MoveValues,
} from '@/lib/generationRules'
import type { PokemonSummary, PokemonType } from '@/types/pokemon'
import type { ProfileConfig } from '@/types/profile'

function play(config: ProfileConfig) {
  setActiveGenerationRules(getProfileGenerationRules(config))
}

function playGame(gameId: string) {
  play({ kind: 'game', gameId })
}

function pokemon(id: number, types: PokemonType[]): PokemonSummary {
  return {
    id,
    name: String(id),
    displayName: String(id),
    types,
    stats: { hp: 1, attack: 1, defense: 1, specialAttack: 135, specialDefense: 95, speed: 1 },
    abilities: [],
    sprite: '',
    speciesUrl: '',
  }
}

const CLEFAIRY = pokemon(35, ['fairy'])
const ALAKAZAM = pokemon(65, ['psychic'])
const MAGNETON = pokemon(82, ['electric', 'steel'])
const KIRLIA = pokemon(281, ['psychic', 'fairy'])

afterEach(() => setActiveGenerationRules(null))

describe('Pokémon per generation', () => {
  it('gives back the types of the game', () => {
    playGame('emerald')
    expect(applyGenerationToPokemon(CLEFAIRY).types).toEqual(['normal'])
    expect(applyGenerationToPokemon(KIRLIA).types).toEqual(['psychic'])
    expect(applyGenerationToPokemon(MAGNETON).types).toEqual(['electric', 'steel'])
    playGame('red-blue')
    expect(applyGenerationToPokemon(MAGNETON).types).toEqual(['electric'])
    playGame('x-y')
    expect(applyGenerationToPokemon(KIRLIA).types).toEqual(['psychic', 'fairy'])
  })

  it('gives back the base stats of the game', () => {
    playGame('red-blue')
    expect(applyGenerationToPokemon(ALAKAZAM).stats.specialDefense).toBe(135)
    playGame('platinum')
    expect(applyGenerationToPokemon(ALAKAZAM).stats.specialDefense).toBe(85)
    playGame('x-y')
    expect(applyGenerationToPokemon(ALAKAZAM).stats.specialDefense).toBe(95)
  })

  it('keeps Fairy in an older game that has it', () => {
    play({
      kind: 'custom',
      baseGeneration: 3,
      pokemonGenerationScope: 9,
      mechanics: { hasFairyType: true, typeChart: 'gen6' },
    })
    expect(applyGenerationToPokemon(KIRLIA).types).toEqual(['psychic', 'fairy'])
    expect(getActiveDataKey()).toBe('gen-3-fairy')
  })

  it("changes nothing with today's rules", () => {
    playGame('scarlet-violet')
    expect(applyGenerationToPokemon(KIRLIA)).toEqual(KIRLIA)
    expect(getActiveDataKey()).toBeNull()
  })
})

describe('moves per generation', () => {
  const move = (type: PokemonType, damageClass: MoveValues['damageClass'], power = 80): MoveValues => ({
    type,
    damageClass,
    power,
    accuracy: 100,
    pp: 15,
  })

  it('takes the category from the type before the split', () => {
    playGame('emerald')
    expect(applyGenerationToMove('shadow-ball', move('ghost', 'special')).damageClass).toBe('physical')
    expect(applyGenerationToMove('crunch', move('dark', 'physical')).damageClass).toBe('special')
    expect(applyGenerationToMove('toxic', move('poison', 'status')).damageClass).toBe('status')
    playGame('platinum')
    expect(applyGenerationToMove('crunch', move('dark', 'physical')).damageClass).toBe('physical')
  })

  it('gives back old types and power', () => {
    playGame('red-blue')
    expect(applyGenerationToMove('bite', move('dark', 'physical', 60)).type).toBe('normal')
    playGame('emerald')
    expect(applyGenerationToMove('bite', move('dark', 'physical', 60)).type).toBe('dark')
    expect(applyGenerationToMove('surf', move('water', 'special', 90)).power).toBe(95)
    expect(applyGenerationToMove('charm', move('fairy', 'status')).type).toBe('normal')
    expect(applyGenerationToMove('hypnosis', move('psychic', 'status')).accuracy).toBe(60)
    playGame('x-y')
    expect(applyGenerationToMove('surf', move('water', 'special', 90)).power).toBe(90)
  })

  it('uses the category of each move in a hack with the split', () => {
    play({
      kind: 'custom',
      baseGeneration: 3,
      pokemonGenerationScope: 9,
      mechanics: { hasPhysicalSpecialSplit: true },
    })
    expect(applyGenerationToMove('crunch', move('dark', 'physical')).damageClass).toBe('physical')
  })
})

describe('what exists in the game', () => {
  const entry = (id: number) => ({ url: `https://pokeapi.co/api/v2/pokemon/${id}/` })
  const all = [entry(1), entry(386), entry(445), entry(10034), entry(10103)]

  it('offers the Pokémon up to the latest generation of the game', () => {
    playGame('emerald')
    expect(filterPokemonInGame(all)).toEqual([entry(1), entry(386)])
    playGame('x-y')
    expect(filterPokemonInGame(all)).toEqual(all.slice(0, 4))
    playGame('sun-moon')
    expect(filterPokemonInGame(all)).toEqual(all)
    play({ kind: 'custom', baseGeneration: 3, pokemonGenerationScope: 9 })
    expect(filterPokemonInGame(all)).toEqual(all)
  })

  it('offers its moves and abilities', () => {
    playGame('emerald')
    expect([isMoveInGame('crunch'), isMoveInGame('moonblast')]).toEqual([true, false])
    expect([isAbilityInGame('levitate'), isAbilityInGame('mold-breaker')]).toEqual([true, false])
    playGame('crystal')
    expect(isAbilityInGame('levitate')).toBe(false)
  })

  it('gives back an ability that was replaced later', () => {
    const gengar = {
      ...pokemon(94, ['ghost', 'poison']),
      abilities: [{ slug: 'cursed-body', isHidden: false }],
    }
    playGame('emerald')
    expect(applyGenerationToPokemon(gengar).abilities[0].slug).toBe('levitate')
    playGame('sun-moon')
    expect(applyGenerationToPokemon(gengar).abilities[0].slug).toBe('cursed-body')
  })

  it('hides hidden abilities before gen 5, but never empties a game without abilities', () => {
    const abilities = [
      { slug: 'overgrow', isHidden: false },
      { slug: 'chlorophyll', isHidden: true },
    ]
    const bulbasaur = { ...pokemon(1, ['grass']), abilities }
    playGame('emerald')
    expect(applyGenerationToPokemon(bulbasaur).abilities).toEqual([abilities[0]])
    playGame('red-blue')
    expect(applyGenerationToPokemon(bulbasaur).abilities).toEqual(abilities)
  })
})
