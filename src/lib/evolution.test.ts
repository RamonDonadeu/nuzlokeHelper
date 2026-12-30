import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  evolveAbility,
  fetchEvolutionOptions,
  findEvolutionsAtLevel,
  findFinalEvolutionsByLevel,
  findPossibleEvolutions,
} from '@/lib/evolution'
import type { EvolutionOption } from '@/lib/evolution'
import { activateGameSpecies, clearActiveGameSpecies } from '@/lib/gameSpecies'
import { fetchPokemon } from '@/lib/pokeapi'

async function optionsOf(name: string) {
  return fetchEvolutionOptions((await fetchPokemon(name)).speciesUrl)
}

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })
})

afterEach(() => {
  clearActiveGameSpecies()
  vi.unstubAllGlobals()
})

describe('evolutions of a game pack', () => {
  beforeEach(() => activateGameSpecies('pokemon-z', 'scarlet-violet'))

  it('offers the ones without a level and says how they happen', async () => {
    const options = findPossibleEvolutions(await optionsOf('eevee'), 'eevee', 5)
    const conditionOf = (name: string) => options.find((option) => option.toName === name)?.condition
    expect(conditionOf('vaporeon')).toEqual({ kind: 'item', item: 'water-stone' })
    expect(conditionOf('umbreon')).toEqual({ kind: 'friendship', timeOfDay: 'night' })
  })

  it('waits for the level of the ones that have it', async () => {
    const options = await optionsOf('kadabra')
    expect(findPossibleEvolutions(options, 'kadabra', 44)).toEqual([])
    expect(findPossibleEvolutions(options, 'kadabra', 45)[0].toName).toBe('alakazam')
  })

  it('never prompts on level up for the ones without a level', async () => {
    const options = await optionsOf('eevee')
    for (let level = 1; level <= 100; level++) {
      expect(findEvolutionsAtLevel(options, 'eevee', level)).toEqual([])
    }
  })
})

describe('evolutions from PokeAPI', () => {
  it('offers a trade evolution', async () => {
    const link = (name: string, details: unknown[], evolves_to: unknown[] = []) => ({
      species: { name, url: '' },
      evolution_details: details,
      evolves_to,
    })
    const detail = {
      min_level: null,
      min_happiness: null,
      item: null,
      held_item: null,
      known_move: null,
      time_of_day: '',
      trigger: { name: 'trade' },
    }
    const pokemon = (name: string, id: number) => ({
      id,
      name,
      stats: [],
      types: [],
      abilities: [],
      sprites: { front_default: null },
      species: { url: 'species/kadabra' },
    })
    const responses: Record<string, unknown> = {
      'species/kadabra': { id: 64, evolution_chain: { url: 'chain' } },
      chain: { chain: link('kadabra', [], [link('alakazam', [detail])]) },
    }
    vi.stubGlobal('fetch', async (url: string) => ({
      ok: true,
      json: async () =>
        responses[url] ?? (url.endsWith('/kadabra') ? pokemon('kadabra', 64) : pokemon('alakazam', 65)),
    }))
    const [option] = findPossibleEvolutions(await optionsOf('kadabra'), 'kadabra', 20)
    expect(option).toMatchObject({ toName: 'alakazam', condition: { kind: 'trade' } })
  })
})

describe('findFinalEvolutionsByLevel', () => {
  const byLevel = (fromName: string, toName: string, minLevel: number | null): EvolutionOption => ({
    fromName,
    toSpeciesId: 0,
    toName,
    displayName: toName,
    minLevel,
    trigger: minLevel ? 'level-up' : 'use-item',
    condition: minLevel ? { kind: 'level', level: minLevel } : { kind: 'item' },
  })
  const line = [byLevel('charmander', 'charmeleon', 16), byLevel('charmeleon', 'charizard', 36)]

  it('follows every stage reached by the level', () => {
    expect(findFinalEvolutionsByLevel(line, 'charmander', 40).map((o) => o.toName)).toEqual(['charizard'])
    expect(findFinalEvolutionsByLevel(line, 'charmander', 20).map((o) => o.toName)).toEqual(['charmeleon'])
    expect(findFinalEvolutionsByLevel(line, 'charmander', 15)).toEqual([])
  })

  it('skips evolutions that need more than a level', () => {
    expect(findFinalEvolutionsByLevel([byLevel('pikachu', 'raichu', null)], 'pikachu', 100)).toEqual([])
  })
})

describe('evolveAbility', () => {
  const regular = (slug: string) => ({ slug, isHidden: false })
  const hidden = (slug: string) => ({ slug, isHidden: true })
  const EEVEE = [regular('run-away'), regular('adaptability'), hidden('anticipation')]
  const VAPOREON = [regular('water-absorb'), hidden('hydration')]

  it.each([
    ['Run Away', 'Water Absorb'],
    ['Adaptability', 'Water Absorb'],
    ['Anticipation', 'Hydration'],
    ['Water Absorb', 'Water Absorb'],
    ['Levitate', 'Levitate'],
    [undefined, undefined],
  ])('turns %s into %s', (before, after) => {
    expect(evolveAbility(before, EEVEE, VAPOREON)).toBe(after)
  })
})
