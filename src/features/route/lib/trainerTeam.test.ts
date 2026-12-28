import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { buildTrainerTeam } from '@/features/route/lib/trainerTeam'
import { loadGameRoutes } from '@/lib/gameRoutes'
import { activateGameSpecies, clearActiveGameSpecies } from '@/lib/gameSpecies'

beforeEach(async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })
  vi.stubGlobal('fetch', () => Promise.reject(new Error('no network in tests')))
  await activateGameSpecies('pokemon-z', 'scarlet-violet')
})

afterEach(() => {
  clearActiveGameSpecies()
  vi.unstubAllGlobals()
})

async function findTrainer(id: string) {
  const routes = await loadGameRoutes('pokemon-z')
  const trainer = routes?.areas.flatMap((area) => area.trainers).find((entry) => entry.id === id)
  if (!trainer) throw new Error(`No trainer ${id}`)
  return trainer
}

it('fills in the whole team as the game defines it', async () => {
  const [croagunk, , kricketune] = await buildTrainerTeam(await findTrainer('lider1-canola-0'))
  expect(croagunk).toMatchObject({
    name: 'croagunk',
    level: 14,
    ability: 'Dry Skin',
    item: 'Payapa Berry',
    moves: ['Fake Out', 'Rock Smash', 'Sucker Punch', 'Venoshock'],
    nature: 'Quirky',
    statsGameId: 'pokemon-z',
  })
  expect(croagunk.ivs).toEqual({
    hp: 10, attack: 10, defense: 10, specialAttack: 10, specialDefense: 10, speed: 10,
  })
  expect(kricketune.evs?.hp).toBe(22)
})

it('rejects instead of leaving a member out', async () => {
  const trainer = await findTrainer('lider1-canola-0')
  const broken = { ...trainer, team: [...trainer.team, { species: 'nobody', level: 5 }] }
  await expect(buildTrainerTeam(broken)).rejects.toThrow()
})

it('can build every trainer of the game', async () => {
  const routes = await loadGameRoutes('pokemon-z')
  for (const trainer of routes?.areas.flatMap((area) => area.trainers) ?? []) {
    expect(await buildTrainerTeam(trainer)).toHaveLength(trainer.team.length)
  }
})
