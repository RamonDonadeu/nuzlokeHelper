import { describe, expect, it } from 'vitest'
import { GAME_CATALOG } from '@/lib/gameCatalog'
import { findRouteProblems, hasGameRoutes, loadGameRoutes } from '@/lib/gameRoutes'
import type { GameRoutes } from '@/types/gameRoutes'

function routesWith(changes: Partial<GameRoutes['areas'][number]> = {}): GameRoutes {
  return {
    source: 'Test 1.0',
    areas: [
      {
        id: 'route-1',
        name: 'Route 1',
        encounters: [{ species: 'pidgey', method: 'land', minLevel: 2, maxLevel: 4, rate: 100 }],
        trainers: [
          { id: 'rival-1', trainerClass: 'Rival', name: 'Blue', team: [{ species: 'eevee', level: 5 }] },
        ],
        ...changes,
      },
    ],
  }
}

describe('findRouteProblems', () => {
  it('accepts valid data', () => {
    expect(findRouteProblems(routesWith())).toEqual([])
  })

  it('reports wrong levels, empty areas, repeated ids and bad teams', () => {
    const wrongLevels = routesWith({
      encounters: [{ species: 'pidgey', method: 'land', minLevel: 5, maxLevel: 4 }],
    })
    const empty = routesWith({ encounters: [], trainers: [] })
    const noTeam = routesWith({
      trainers: [{ id: 'x', trainerClass: '', name: 'X', team: [] }],
    })
    const repeated = { ...routesWith(), areas: [...routesWith().areas, ...routesWith().areas] }
    const wrongRates = routesWith({
      encounters: [{ species: 'pidgey', method: 'land', minLevel: 2, maxLevel: 4, rate: 140 }],
    })
    for (const routes of [wrongRates, wrongLevels, empty, noTeam, repeated]) {
      expect(findRouteProblems(routes)).not.toEqual([])
    }
  })
})

describe('shipped route data', () => {
  it('is reported as not available for games without a file', async () => {
    expect(hasGameRoutes('missing')).toBe(false)
    expect(await loadGameRoutes('missing')).toBeNull()
  })

  it('has the first gym of Pokémon Z as the game defines it', async () => {
    const routes = await loadGameRoutes('pokemon-z')
    const leader = routes?.areas
      .flatMap((area) => area.trainers)
      .find((trainer) => trainer.id === 'lider1-canola-0')
    expect(leader?.boss).toBe(true)
    expect(leader?.team[0]).toEqual({
      species: 'croagunk',
      level: 14,
      abilities: ['dry-skin'],
      item: 'payapa-berry',
      moves: ['fake-out', 'rock-smash', 'sucker-punch', 'venoshock'],
      nature: 'Quirky',
      iv: 10,
      ev: 21,
    })
  })

  it('is valid for every game that has it', async () => {
    for (const { id } of GAME_CATALOG.filter((game) => hasGameRoutes(game.id))) {
      const routes = await loadGameRoutes(id)
      expect(routes && findRouteProblems(routes), id).toEqual([])
    }
  })
})
