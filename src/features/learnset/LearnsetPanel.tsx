import { useEffect, useMemo, useState } from 'react'
import { useMovesDetails } from '@/features/search/hooks/useMovesDetails'
import { useI18n } from '@/i18n'
import { findGame, getGameLabel } from '@/lib/gameCatalog'
import { findGameMove } from '@/lib/gameSpecies'
import { fetchPokemonLearnset, type PokemonMoveLearnEntry } from '@/lib/learnset'
import { groupLearnset, type LearnsetOwner, type LevelMoveStatus } from '@/lib/learnsetGroups'
import { moveLabel } from '@/lib/moveLabel'
import { useActiveGame } from '@/shared/hooks/useActiveGame'
import { useMoveNames } from '@/shared/hooks/useMoveNames'

const STATUS_LABELS: Record<LevelMoveStatus, string> = {
  known: 'learnset.known',
  relearnable: 'learnset.relearnable',
  later: 'learnset.later',
}

/** Stands in for the status column on phones, where it does not fit. */
const STATUS_MARKS: Record<LevelMoveStatus, string> = { known: '✓', relearnable: '↺', later: '' }

interface MoveRow {
  moveName: string
  level?: number
  status?: LevelMoveStatus
}

function MoveTable({ rows, showStatus }: { rows: MoveRow[]; showStatus: boolean }) {
  const { t, locale } = useI18n()
  const namesToLoad = useMemo(
    () => rows.map((row) => row.moveName).filter((name) => !findGameMove(name)),
    [rows],
  )
  const { detailsByName } = useMovesDetails(namesToLoad)
  const showLevel = rows.some((row) => row.level !== undefined)

  return (
    <div className="table-wrap">
      <table className="learnset-table">
        <thead>
          <tr>
            {showLevel && <th scope="col">{t('learnset.level')}</th>}
            <th scope="col">{t('learnset.move')}</th>
            <th scope="col">{t('learnset.type')}</th>
            <th scope="col">{t('search.movePower')}</th>
            {showStatus && <th scope="col" className="learnset-status">{t('learnset.status')}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ moveName, level, status }) => {
            const move = findGameMove(moveName) ?? detailsByName[moveName]
            return (
              <tr key={`${moveName}-${level ?? ''}`} className={status && `learnset-row--${status}`}>
                {showLevel && <td>{level === 0 ? t('learnset.onEvolution') : level}</td>}
                <td>
                  {moveLabel(moveName, locale)}
                  {status && (
                    <span className="learnset-mark" role="img" aria-label={t(STATUS_LABELS[status])}>
                      {' '}
                      {STATUS_MARKS[status]}
                    </span>
                  )}
                </td>
                <td>
                  {move?.type && <span className={`type-badge type-${move.type}`}>{move.type}</span>}
                </td>
                <td>
                  {move && (move.power ?? '—')}
                  {move?.damageClass && move.damageClass !== 'status' && (
                    <span className="muted"> {t(`learnset.${move.damageClass}`)}</span>
                  )}
                </td>
                {showStatus && <td className="learnset-status">{status && t(STATUS_LABELS[status])}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function LearnsetContent({ pokemonName, owner }: { pokemonName: string; owner?: LearnsetOwner }) {
  const { t, locale } = useI18n()
  const { versionGroup } = useActiveGame()
  const [learnset, setLearnset] = useState<PokemonMoveLearnEntry[] | null>(null)
  const [failed, setFailed] = useState(false)
  useMoveNames()

  useEffect(() => {
    let cancelled = false
    setLearnset(null)
    setFailed(false)
    fetchPokemonLearnset(pokemonName).then(
      (entries) => {
        if (!cancelled) setLearnset(entries)
      },
      () => {
        if (!cancelled) setFailed(true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [pokemonName])

  const groups = useMemo(
    () => learnset && groupLearnset(learnset, versionGroup, owner),
    [learnset, versionGroup, owner],
  )
  if (failed) return <p className="error-note">{t('learnset.error')}</p>
  if (!groups) return <p className="muted">{t('moveLearn.loadingLearnset')}</p>

  const fallbackGame = groups.fallbackVersionGroup && findGame(groups.fallbackVersionGroup)
  return (
    <>
      {fallbackGame && (
        <p className="muted">
          {t('moveLearn.learnsetVersionFallback', { version: getGameLabel(fallbackGame, locale) })}
        </p>
      )}
      <h4>{t('learnset.byLevel')}</h4>
      {owner && (
        <p className="muted learnset-legend">
          {STATUS_MARKS.known} {t(STATUS_LABELS.known)} · {STATUS_MARKS.relearnable}{' '}
          {t(STATUS_LABELS.relearnable)}
        </p>
      )}
      {groups.levelMoves.length > 0 ? (
        <MoveTable rows={groups.levelMoves} showStatus={Boolean(owner)} />
      ) : (
        <p className="muted">{t('learnset.none')}</p>
      )}
      <h4>{t('learnset.taught')}</h4>
      {groups.taughtMoves.length > 0 ? (
        <MoveTable rows={groups.taughtMoves} showStatus={Boolean(owner)} />
      ) : (
        <p className="muted">{t('learnset.none')}</p>
      )}
    </>
  )
}

interface LearnsetPanelProps {
  pokemonName: string
  /** Marks what this Pokémon already knows and can relearn. Must keep its identity between renders. */
  owner?: LearnsetOwner
}

/** Nothing is loaded until it is opened. */
export function LearnsetPanel({ pokemonName, owner }: LearnsetPanelProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  return (
    <details className="learnset" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{t('learnset.title')}</summary>
      {open && <LearnsetContent pokemonName={pokemonName} owner={owner} />}
    </details>
  )
}
