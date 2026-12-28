import { describe, expect, it } from 'vitest'
import { getGenerationMechanics } from '@/lib/gameMechanics'
import {
  getDefensiveCoverage,
  getDefensiveMultiplier,
  getExistingTypes,
  getDefensiveWeaknessGroups,
  getStabCoverage,
} from '@/lib/typeChart'
import type { PokemonType } from '@/types/pokemon'

const GEN1 = getGenerationMechanics(1)
const GEN3 = getGenerationMechanics(3)
const GEN6 = getGenerationMechanics(6)

describe('getDefensiveMultiplier', () => {
  it.each<[string, PokemonType, PokemonType[], number, number, number]>([
    ['Ghost on Psychic', 'ghost', ['psychic'], 0, 2, 2],
    ['Bug on Poison', 'bug', ['poison'], 2, 0.5, 0.5],
    ['Poison on Bug', 'poison', ['bug'], 2, 1, 1],
    ['Ice on Fire', 'ice', ['fire'], 1, 0.5, 0.5],
    ['Ghost on Electric/Steel', 'ghost', ['electric', 'steel'], 1, 0.5, 1],
    ['Dark on Psychic/Steel', 'dark', ['psychic', 'steel'], 1, 1, 2],
    ['Poison on Psychic/Fairy', 'poison', ['psychic', 'fairy'], 1, 1, 2],
    ['Fighting on pure Fairy', 'fighting', ['fairy'], 2, 2, 0.5],
    ['Fairy on Dragon', 'fairy', ['dragon'], 1, 1, 2],
    ['Water on Fire/Rock', 'water', ['fire', 'rock'], 4, 4, 4],
  ])('%s', (_name, attack, defender, gen1, gen3, gen6) => {
    expect(getDefensiveMultiplier(defender, attack, GEN1)).toBe(gen1)
    expect(getDefensiveMultiplier(defender, attack, GEN3)).toBe(gen3)
    expect(getDefensiveMultiplier(defender, attack, GEN6)).toBe(gen6)
  })

  it('is unknown without types', () => {
    expect(getDefensiveMultiplier([], 'water', GEN3)).toBeNull()
  })

  it('adds Fairy to an older chart when the game has it', () => {
    const rules = { ...GEN3, hasFairyType: true }
    expect(getDefensiveMultiplier(['fairy'], 'steel', rules)).toBe(2)
    expect(getDefensiveMultiplier(['steel'], 'ghost', rules)).toBe(0.5)
  })
})

describe('listed types', () => {
  it('only lists types the game has', () => {
    expect(getExistingTypes(GEN1)).toHaveLength(15)
    expect(getExistingTypes(GEN3)).toHaveLength(17)
    expect(getExistingTypes(GEN6)).toHaveLength(18)
    expect(getDefensiveCoverage([['water']], GEN3).memberMatrix).toHaveLength(17)
  })

  it('groups STAB coverage with the game rules', () => {
    expect(getStabCoverage(['ghost'], GEN1).noEffect).toContain('psychic')
    expect(getStabCoverage(['ghost'], GEN3).notVeryEffective).toContain('steel')
    expect(getStabCoverage(['ghost'], GEN6).notVeryEffective).toEqual(['dark'])
  })
})

describe('getDefensiveWeaknessGroups', () => {
  it('splits 4× from 2× and follows the chart of the generation', () => {
    expect(getDefensiveWeaknessGroups(['dragon', 'flying'], GEN3)).toEqual({ quadruple: ['ice'], double: ['rock', 'dragon'] })
    expect(getDefensiveWeaknessGroups(['dragon', 'flying'], GEN6)).toEqual({
      quadruple: ['ice'],
      double: ['rock', 'dragon', 'fairy'],
    })
  })

  it('is empty when nothing is super effective', () => {
    expect(getDefensiveWeaknessGroups(['ghost', 'dark'], GEN3)).toEqual({ quadruple: [], double: [] })
  })
})
