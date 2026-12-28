import { describe, expect, it } from 'vitest'
import { getGenerationMechanics, getProfileMechanics } from '@/lib/gameMechanics'

describe('getGenerationMechanics', () => {
  it.each([
    [1, 'gen1', false, false, false, false, false],
    [2, 'gen2', false, false, false, true, false],
    [3, 'gen2', false, false, true, true, true],
    [4, 'gen2', false, true, true, true, true],
    [5, 'gen2', false, true, true, true, true],
    [6, 'gen6', true, true, true, true, true],
    [7, 'gen6', true, true, true, true, true],
    [8, 'gen6', true, true, true, true, true],
    [9, 'gen6', true, true, true, true, true],
  ])(
    'describes generation %i',
    (generation, typeChart, hasFairyType, hasPhysicalSpecialSplit, hasAbilities, hasHeldItems, hasNatures) => {
      expect(getGenerationMechanics(generation)).toEqual({
        typeChart,
        hasFairyType,
        hasPhysicalSpecialSplit,
        hasAbilities,
        hasHeldItems,
        hasNatures,
      })
    },
  )
})

describe('getProfileMechanics', () => {
  it.each(['lets-go-pikachu-lets-go-eevee', 'legends-arceus'])(
    'has no abilities or held items in %s',
    (gameId) => {
      expect(getProfileMechanics({ kind: 'game', gameId })).toMatchObject({
        hasAbilities: false,
        hasHeldItems: false,
        hasNatures: true,
      })
    },
  )

  it('lets a custom game override its generation', () => {
    const mechanics = getProfileMechanics({
      kind: 'custom',
      baseGeneration: 3,
      pokemonGenerationScope: 9,
      mechanics: { hasPhysicalSpecialSplit: true },
    })
    expect(mechanics).toEqual({ ...getGenerationMechanics(3), hasPhysicalSpecialSplit: true })
  })
})
