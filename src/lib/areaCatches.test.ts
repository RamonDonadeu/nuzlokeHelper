import { expect, it } from 'vitest'
import { getAreaCatches, toggleLostArea } from '@/lib/areaCatches'
import {
  applyProfileRosterImport,
  buildProfileRosterExport,
  parseProfileRosterExport,
  serializeProfileRosterExport,
} from '@/lib/profileRosterExport'
import { createProfile, type PokemonSlot } from '@/types/profile'

function slot(slotId: string, areaId?: string): PokemonSlot {
  return {
    slotId,
    speciesId: 1,
    currentSpeciesId: 1,
    name: 'bulbasaur',
    displayName: 'Bulbasaur',
    types: ['grass'],
    baseStats: { hp: 1, attack: 1, defense: 1, specialAttack: 1, specialDefense: 1, speed: 1 },
    sprite: '',
    level: 5,
    ...(areaId ? { caughtAt: { areaId, name: areaId } } : {}),
  }
}

it('finds the catches of an area wherever the Pokémon is now', () => {
  const profile = {
    ...createProfile('Run'),
    team: [slot('a', 'route-1'), slot('b')],
    box: [slot('c', 'route-2')],
    deathBox: [slot('d', 'route-3')],
    opponentTeam: [slot('e', 'route-4')],
  }
  const status = (areaId: string) => getAreaCatches(profile, areaId).status
  expect(['route-1', 'route-2', 'route-3', 'route-4'].map(status)).toEqual([
    'caught',
    'caught',
    'caught',
    'free',
  ])
  expect(getAreaCatches(profile, 'route-3').pokemon[0].slotId).toBe('d')
})

it('marks an area as lost and back, and a catch wins over it', () => {
  const profile = createProfile('Run')
  profile.settings.lostAreaIds = toggleLostArea(undefined, 'route-1')
  expect(getAreaCatches(profile, 'route-1').status).toBe('lost')
  profile.team = [slot('a', 'route-1')]
  expect(getAreaCatches(profile, 'route-1').status).toBe('caught')
  expect(toggleLostArea(profile.settings.lostAreaIds, 'route-1')).toEqual([])
})

it('keeps catches and lost areas in a backup, and accepts older files', () => {
  const source = { ...createProfile('Run'), team: [slot('a', 'route-1')] }
  source.settings.lostAreaIds = ['route-2']
  const target = createProfile('Other')
  target.settings.lostAreaIds = ['route-9']

  const exported = buildProfileRosterExport(source)
  const { data } = parseProfileRosterExport(serializeProfileRosterExport(exported))
  const imported = applyProfileRosterImport(target, data!)
  expect(getAreaCatches(imported, 'route-1').status).toBe('caught')
  expect(imported.settings.lostAreaIds).toEqual(['route-2'])

  const { lostAreaIds: _missing, ...older } = exported
  const olderData = parseProfileRosterExport(JSON.stringify(older)).data
  expect(applyProfileRosterImport(target, olderData!).settings.lostAreaIds).toEqual([])
})
