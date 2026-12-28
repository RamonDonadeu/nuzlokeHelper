import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { getProfileMechanics } from '@/lib/gameMechanics'
import type { GameMechanics } from '@/types/game'
import { getProfileGame, getProfileVersionGroup, type ProfileConfig } from '@/types/profile'

interface ActiveGame {
  mechanics: GameMechanics
  versionGroup: string
  /** Null for custom games. */
  gameId: string | null
}

const ActiveGameContext = createContext<ActiveGame | null>(null)

export function ActiveGameProvider({
  config,
  children,
}: {
  config: ProfileConfig
  children: ReactNode
}) {
  const value = useMemo(
    () => ({
      mechanics: getProfileMechanics(config),
      versionGroup: getProfileVersionGroup(config),
      gameId: getProfileGame(config)?.id ?? null,
    }),
    [config],
  )
  return <ActiveGameContext.Provider value={value}>{children}</ActiveGameContext.Provider>
}

export function useActiveGame(): ActiveGame {
  const context = useContext(ActiveGameContext)
  if (!context) throw new Error('useActiveGame must be used within ActiveGameProvider')
  return context
}
