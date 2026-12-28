import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyGameData, findSlotsToSync } from '@/features/profiles/lib/gameDataSync'
import { fetchEvolutionOptions } from '@/lib/evolution'
import {
  activateGameSpecies,
  clearActiveGameSpecies,
  findGameMove,
  getActiveGameSpeciesId,
} from '@/lib/gameSpecies'
import { fetchPokemonLearnset } from '@/lib/learnset'
import { fetchMoveDetails, resolveMoveTypes } from '@/lib/moveTypes'
import { fetchPokemon, searchPokemon } from '@/lib/pokeapi'
import { createProfile, type PokemonSlot } from '@/types/profile'

beforeEach(async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })
  vi.stubGlobal('fetch', () => Promise.reject(new Error('no network in tests')))
  await activateGameSpecies('pokemon-z', 'scarlet-violet')
})

afterEach(() => {
  clearActiveGameSpecies()
  vi.unstubAllGlobals()
})

describe('game species pack', () => {
  it("answers with the game's own stats", async () => {
    const bulbasaur = await fetchPokemon('bulbasaur')
    expect(bulbasaur.stats.hp).toBe(50)
    expect(await fetchPokemon(1)).toEqual(bulbasaur)
  })

  it('includes species that only exist in the game', async () => {
    const [result] = await searchPokemon('zanghoul')
    expect(result.name).toBe('zanghoul')
    expect((await fetchPokemon('zanghoul')).sprite).toBe('/pokeball.svg')
  })

  it('uses its evolutions, learnsets and moves', async () => {
    const { speciesUrl } = await fetchPokemon('venusaur')
    expect((await fetchEvolutionOptions(speciesUrl))[0]).toMatchObject({
      fromName: 'bulbasaur',
      toName: 'ivysaur',
      minLevel: 18,
      trigger: 'level-up',
    })
    const learnset = await fetchPokemonLearnset('bulbasaur')
    expect(learnset.find((entry) => entry.moveName === 'leech-seed')?.details[0]).toEqual({
      method: 'level-up',
      level: 7,
      versionGroup: 'scarlet-violet',
    })
    expect(await fetchMoveDetails('Corazón Roto')).toMatchObject({ type: 'fairy', power: null })
    expect((await resolveMoveTypes(['Pat. S. Alta'])).get('Pat. S. Alta')).toBeTruthy()
  })

  it('has unique species and moves', async () => {
    const pack = (await import('@/data/games/pokemon-z/species.json')).default
    for (const list of [pack.species, pack.moves]) {
      const slugs = list.map((entry) => entry.slug)
      expect(slugs.filter((slug, index) => slugs.indexOf(slug) !== index)).toEqual([])
    }
  })

  it('stops answering once it is no longer active', () => {
    clearActiveGameSpecies()
    expect(getActiveGameSpeciesId()).toBeNull()
    expect(findGameMove('tackle')).toBeNull()
  })
})

describe('syncing saved Pokémon', () => {
  const slot: PokemonSlot = {
    slotId: 'a',
    speciesId: 1,
    currentSpeciesId: 1,
    name: 'bulbasaur',
    displayName: 'Bulbasaur',
    types: ['grass'],
    baseStats: { hp: 45, attack: 49, defense: 49, specialAttack: 65, specialDefense: 65, speed: 45 },
    sprite: 'sprite.png',
    nickname: 'Bulby',
    level: 12,
    moves: ['Tackle'],
  }

  it('changes only types and stats, and goes both ways', async () => {
    const profile = { ...createProfile('Run'), team: [slot], box: [{ ...slot, name: 'unknown' }] }
    const inGame = await fetchPokemon('bulbasaur')
    const synced = applyGameData(profile, 'pokemon-z', new Map([['bulbasaur', inGame]]))

    expect(synced.team[0]).toEqual({
      ...slot,
      types: inGame.types,
      baseStats: inGame.stats,
      statsGameId: 'pokemon-z',
    })
    expect(synced.box).toEqual(profile.box)
    expect(findSlotsToSync(synced, 'pokemon-z').map((entry) => entry.name)).toEqual(['unknown'])

    const official = { ...inGame, types: slot.types, stats: slot.baseStats }
    const restored = applyGameData(synced, null, new Map([['bulbasaur', official]]))
    expect(restored.team[0]).toEqual({ ...slot, statsGameId: undefined })
    expect(findSlotsToSync(restored, null)).toEqual([])
  })
})
