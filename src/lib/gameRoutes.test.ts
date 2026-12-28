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
        encounters: [{ species: 'pidgey', method: 'land', minLevel: 2, maxLevel: 4, rate: 50 }],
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
    for (const routes of [wrongLevels, empty, noTeam, repeated]) {
      expect(findRouteProblems(routes)).not.toEqual([])
    }
  })
})

describe('shipped route data', () => {
  it('is reported as not available for games without a file', async () => {
    expect(hasGameRoutes('missing')).toBe(false)
    expect(await loadGameRoutes('missing')).toBeNull()
  })

  it('is valid for every game that has it', async () => {
    for (const { id } of GAME_CATALOG.filter((game) => hasGameRoutes(game.id))) {
      const routes = await loadGameRoutes(id)
      expect(routes && findRouteProblems(routes), id).toEqual([])
    }
  })
})
