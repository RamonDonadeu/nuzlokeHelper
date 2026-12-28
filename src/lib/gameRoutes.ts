import type { GameArea, GameRoutes } from '@/types/gameRoutes'
import { ENCOUNTER_METHODS } from '@/types/gameRoutes'

const ROUTE_FILES = import.meta.glob<GameRoutes>('/src/data/games/*/routes.json', {
  import: 'default',
})

function routeFilePath(gameId: string): string {
  return `/src/data/games/${gameId}/routes.json`
}

export function hasGameRoutes(gameId: string): boolean {
  return routeFilePath(gameId) in ROUTE_FILES
}

/** Resolves to null when the game has no route data; rejects when it exists but cannot be loaded. */
export async function loadGameRoutes(gameId: string): Promise<GameRoutes | null> {
  return (await ROUTE_FILES[routeFilePath(gameId)]?.()) ?? null
}

function isLevel(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= 100
}

function findDuplicates(ids: string[]): string[] {
  return ids.filter((id, index) => ids.indexOf(id) !== index)
}

function findAreaProblems(area: GameArea): string[] {
  const problems: string[] = []
  if (!area.name) problems.push('has no name')
  if (area.encounters.length + area.trainers.length === 0) problems.push('is empty')
  for (const encounter of area.encounters) {
    const { species, method, minLevel, maxLevel } = encounter
    if (!ENCOUNTER_METHODS.includes(method)) problems.push(`has unknown method ${method}`)
    if (!isLevel(minLevel) || !isLevel(maxLevel) || minLevel > maxLevel) {
      problems.push(`has wrong levels for ${species}`)
    }
  }
  for (const trainer of area.trainers) {
    if (trainer.team.length < 1 || trainer.team.length > 6) {
      problems.push(`has a wrong team size for ${trainer.id}`)
    }
    for (const member of trainer.team) {
      if (!isLevel(member.level)) problems.push(`has a wrong level for ${trainer.id}`)
      if ((member.moves?.length ?? 0) > 4) problems.push(`has too many moves for ${trainer.id}`)
    }
  }
  return problems.map((problem) => `${area.id} ${problem}`)
}

export function findRouteProblems(routes: GameRoutes): string[] {
  const { areas } = routes
  return [
    ...(routes.source ? [] : ['the source is missing']),
    ...findDuplicates(areas.map((area) => area.id)).map((id) => `area ${id} is repeated`),
    ...findDuplicates(areas.flatMap((area) => area.trainers.map((trainer) => trainer.id))).map(
      (id) => `trainer ${id} is repeated`,
    ),
    ...areas.flatMap(findAreaProblems),
  ]
}
