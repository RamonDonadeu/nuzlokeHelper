import { describe, expect, it } from 'vitest'
import { findGame, GAME_CATALOG, searchGames } from '@/lib/gameCatalog'
import { getProfileMechanics } from '@/lib/gameMechanics'
import { compareVersionGroups, versionGroupToGeneration } from '@/lib/versionGroups'

describe('game catalog', () => {
  it('has unique ids', () => {
    const ids = GAME_CATALOG.map((game) => game.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has a valid Pokémon generation scope', () => {
    for (const game of GAME_CATALOG) {
      expect(game.pokemonGenerationScope, game.id).toBeGreaterThanOrEqual(1)
      expect(game.pokemonGenerationScope, game.id).toBeLessThanOrEqual(9)
    }
  })

  it('finds a game by id', () => {
    expect(findGame('emerald')?.label).toBe('Emerald')
    expect(findGame('missing')).toBeUndefined()
  })

  it('searches by any words of the name', () => {
    expect(searchGames('')).toHaveLength(GAME_CATALOG.length)
    expect(searchGames(' negro  2').map((game) => game.id)).toEqual(['black-2-white-2'])
    expect(searchGames('rubi omega').map((game) => game.id)).toEqual([
      'omega-ruby-alpha-sapphire',
    ])
    expect(searchGames('nothing')).toEqual([])
  })
})

describe('ROM hacks', () => {
  it('states where a hack differs from its generation', () => {
    const mechanicsOf = (gameId: string) => getProfileMechanics({ kind: 'game', gameId })
    expect(mechanicsOf('renegade-platinum')).toMatchObject({ hasFairyType: true, typeChart: 'gen6' })
    expect(mechanicsOf('platinum-kaizo').hasFairyType).toBe(false)
    expect(mechanicsOf('emerald-kaizo').hasPhysicalSpecialSplit).toBe(false)
  })

  it('takes learnsets from an official game', () => {
    const officialIds = GAME_CATALOG.filter(({ kind }) => kind === 'official').map(({ id }) => id)
    for (const game of GAME_CATALOG) expect(officialIds, game.id).toContain(game.versionGroup)
  })
})

describe('version groups', () => {
  it.each([
    ['red-blue', 1],
    ['crystal', 2],
    ['firered-leafgreen', 3],
    ['colosseum', 3],
    ['platinum', 4],
    ['black-2-white-2', 5],
    ['x-y', 6],
    ['lets-go-pikachu-lets-go-eevee', 7],
    ['legends-arceus', 8],
    ['scarlet-violet', 9],
    ['unknown', 3],
  ])('maps %s to generation %i', (versionGroup, generation) => {
    expect(versionGroupToGeneration(versionGroup)).toBe(generation)
  })

  it('sorts the latest version group first and unknown ones last', () => {
    const sorted = ['emerald', 'unknown', 'scarlet-violet'].sort(compareVersionGroups)
    expect(sorted).toEqual(['scarlet-violet', 'emerald', 'unknown'])
  })
})
