import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { useI18n } from '@/i18n'
import {
  activateGameSpecies,
  clearActiveGameSpecies,
  hasGameSpecies,
} from '@/lib/gameSpecies'
import { getProfileGenerationRules } from '@/lib/gameMechanics'
import { setActiveGenerationRules, type GenerationRules } from '@/lib/generationRules'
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
  // A pack already is the game's own data, so no generation applies on top of it.
  const rulesKey = neededId ? '' : JSON.stringify(getProfileGenerationRules(config))
  const neededKey = neededId ?? rulesKey
  const [readyKey, setReadyKey] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    if (neededId === null) {
      clearActiveGameSpecies()
      setActiveGenerationRules(JSON.parse(rulesKey) as GenerationRules)
      setReadyKey(neededKey)
      return
    }
    activateGameSpecies(neededId, versionGroup, () => !cancelled).then(
      () => {
        if (cancelled) return
        setActiveGenerationRules(null)
        setReadyKey(neededKey)
      },
      () => {
        if (!cancelled) setFailed(true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [neededId, neededKey, rulesKey, versionGroup])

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
  if (readyKey !== neededKey) {
    return (
      <p className="game-data-status" role="status">
        {t('game.loading')}
      </p>
    )
  }
  return <Fragment key={neededKey}>{children}</Fragment>
}
