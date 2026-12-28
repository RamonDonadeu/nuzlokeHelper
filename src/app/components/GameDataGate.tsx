import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { useI18n } from '@/i18n'
import {
  activateGameSpecies,
  clearActiveGameSpecies,
  getActiveGameSpeciesId,
  hasGameSpecies,
} from '@/lib/gameSpecies'
import { getProfileGame, type ProfileConfig, type RunProfile } from '@/types/profile'

/**
 * Lookups read the active game's species outside React, so the app only renders once they match the
 * run, and starts afresh when they change.
 */
export function GameDataGate({
  config,
  otherRuns,
  onSwitchRun,
  children,
}: {
  config: ProfileConfig
  otherRuns: RunProfile[]
  onSwitchRun: (profileId: string) => void
  children: ReactNode
}) {
  const { t } = useI18n()
  const game = getProfileGame(config)
  const neededId = game && hasGameSpecies(game.id) ? game.id : null
  const versionGroup = game?.versionGroup ?? ''
  const [readyId, setReadyId] = useState<string | null>(getActiveGameSpeciesId)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    if (neededId === null) {
      clearActiveGameSpecies()
      setReadyId(null)
      return
    }
    activateGameSpecies(neededId, versionGroup, () => !cancelled).then(
      () => {
        if (!cancelled) setReadyId(neededId)
      },
      () => {
        if (!cancelled) setFailed(true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [neededId, versionGroup])

  if (failed) {
    return (
      <div className="game-data-status" role="alert">
        <p>{t('game.loadError')}</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          {t('game.reload')}
        </button>
        {otherRuns.map((run) => (
          <button key={run.id} type="button" className="btn" onClick={() => onSwitchRun(run.id)}>
            {t('game.openRun', { name: run.name })}
          </button>
        ))}
      </div>
    )
  }
  if (readyId !== neededId) {
    return (
      <p className="game-data-status" role="status">
        {t('game.loading')}
      </p>
    )
  }
  return <Fragment key={neededId ?? 'official'}>{children}</Fragment>
}
