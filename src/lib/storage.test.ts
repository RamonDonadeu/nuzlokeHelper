import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadAppState, saveAppState, STORAGE_KEY } from '@/lib/storage'
import { migrateProfileConfig } from '@/lib/profileConfigMigration'
import { getProfileGeneration, getProfileVersionGroup } from '@/types/profile'

const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
  })
})

function slot(slotId: string) {
  return {
    slotId,
    speciesId: 258,
    currentSpeciesId: 258,
    name: 'mudkip',
    displayName: 'Mudkip',
    types: ['water'],
    baseStats: { hp: 50, attack: 70, defense: 50, specialAttack: 50, specialDefense: 50, speed: 40 },
    sprite: '',
    level: 12,
    moves: ['Tackle'],
  }
}

function savedProfile(id: string, config: unknown) {
  return {
    id,
    name: `Run ${id}`,
    settings: { config, levelCap: 31, allowRevival: true, moveLearnTMs: ['Surf'] },
    team: [slot('a')],
    box: [slot('b')],
    deathBox: [slot('c')],
    opponentTeam: [slot('d')],
    createdAt: '2026-01-01',
    updatedAt: '2026-01-02',
  }
}

const OLD_OFFICIAL = { kind: 'official', versionGroup: 'platinum', gameLabel: 'Platinum' }
const OLD_HACKROM = { kind: 'hackrom', baseGeneration: 4, pokemonGenerationScope: 8, label: 'Mine' }

describe('loading saved profiles', () => {
  it('migrates both old kinds and keeps everything else', () => {
    const official = savedProfile('1', OLD_OFFICIAL)
    const hackrom = savedProfile('2', OLD_HACKROM)
    store.set(
      STORAGE_KEY,
      JSON.stringify({ version: 2, activeProfileId: '2', locale: 'es', profiles: [official, hackrom] }),
    )

    const state = loadAppState()

    expect(state).toEqual({
      version: 2,
      activeProfileId: '2',
      locale: 'es',
      profiles: [
        savedProfile('1', { kind: 'game', gameId: 'platinum' }),
        savedProfile('2', {
          kind: 'custom',
          baseGeneration: 4,
          pokemonGenerationScope: 8,
          label: 'Mine',
        }),
      ],
    })

    saveAppState(state)
    expect(loadAppState()).toEqual(state)
  })

  it('keeps the roster and the id when the game is unknown', () => {
    const saved = savedProfile('1', { kind: 'game', gameId: 'removed-hack' })
    store.set(
      STORAGE_KEY,
      JSON.stringify({ version: 2, activeProfileId: '1', locale: 'en', profiles: [saved] }),
    )

    const [profile] = loadAppState().profiles
    expect(profile.team).toHaveLength(1)
    expect(profile.settings.config).toEqual({ kind: 'game', gameId: 'removed-hack' })
    expect(getProfileGeneration(profile.settings.config)).toBe(3)
  })
})

describe('migrateProfileConfig', () => {
  it('keeps the mechanics of a custom game', () => {
    const config = {
      kind: 'custom',
      baseGeneration: 3,
      pokemonGenerationScope: 9,
      mechanics: { hasPhysicalSpecialSplit: true },
    }
    expect(migrateProfileConfig(config)).toEqual(config)
  })

  it.each([undefined, null, 'x', [], {}, { kind: 'hackrom', baseGeneration: 'three' }])(
    'falls back to a custom game for %j',
    (raw) => {
      expect(migrateProfileConfig(raw)).toEqual({
        kind: 'custom',
        baseGeneration: 3,
        pokemonGenerationScope: 9,
      })
    },
  )
})

describe('profile game lookups', () => {
  it('reads the generation and version group of a game or a custom config', () => {
    const game = { kind: 'game', gameId: 'crystal' } as const
    const custom = { kind: 'custom', baseGeneration: 5, pokemonGenerationScope: 9 } as const
    expect([getProfileGeneration(game), getProfileVersionGroup(game)]).toEqual([2, 'crystal'])
    expect([getProfileGeneration(custom), getProfileVersionGroup(custom)]).toEqual([5, 'gen-5'])
  })
})

describe('saving when the storage is full', () => {
  function limitStorage(maxLength: number) {
    const entries: Record<string, string> = {}
    const size = () => Object.values(entries).join('').length
    Object.defineProperties(entries, {
      getItem: { value: (key: string) => entries[key] ?? null },
      removeItem: { value: (key: string) => delete entries[key] },
      setItem: {
        value: (key: string, value: string) => {
          if (size() - (entries[key]?.length ?? 0) + value.length > maxLength) throw new Error('quota')
          entries[key] = value
        },
      },
    })
    vi.stubGlobal('localStorage', entries)
    return entries
  }

  it('drops the caches to make room for the runs', () => {
    const entries = limitStorage(3000)
    entries['nuzlokeHelper:moveDetails:v2'] = 'x'.repeat(2900)
    entries.other = 'kept'
    const state = loadAppState()
    expect(saveAppState(state)).toBe(true)
    expect(entries[STORAGE_KEY]).toBe(JSON.stringify(state))
    expect(Object.keys(entries).sort()).toEqual([STORAGE_KEY, 'other'].sort())
  })

  it('reports it instead of failing, and keeps the last saved run', () => {
    const entries = limitStorage(1000)
    const state = loadAppState()
    const saved = entries[STORAGE_KEY]
    const huge = { ...state, profiles: [{ ...state.profiles[0], name: 'x'.repeat(2000) }] }
    expect(saveAppState(huge)).toBe(false)
    expect(entries[STORAGE_KEY]).toBe(saved)
  })
})
