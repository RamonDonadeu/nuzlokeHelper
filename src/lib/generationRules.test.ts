import { afterEach, describe, expect, it } from 'vitest'
import { getActiveDataKey } from '@/lib/activeGameData'
import { getProfileGenerationRules } from '@/lib/gameMechanics'
import { applyGenerationToPokemon, setActiveGenerationRules } from '@/lib/generationRules'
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
