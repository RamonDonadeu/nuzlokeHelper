import { useEffect, useState } from 'react'
import { loadGameRoutes } from '@/lib/gameRoutes'
import type { GameRoutes } from '@/types/gameRoutes'

export type GameRoutesState =
  | { status: 'loading' | 'unavailable' | 'error' }
  | { status: 'ready'; routes: GameRoutes }

export function useGameRoutes(gameId: string | null): GameRoutesState {
  const [state, setState] = useState<GameRoutesState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false
    const update = (next: GameRoutesState) => {
      if (!cancelled) setState(next)
    }
    if (!gameId) {
      update({ status: 'unavailable' })
      return
    }
    update({ status: 'loading' })
    loadGameRoutes(gameId).then(
      (routes) => update(routes ? { status: 'ready', routes } : { status: 'unavailable' }),
      () => update({ status: 'error' }),
    )
    return () => {
      cancelled = true
    }
  }, [gameId])

  return state
}
