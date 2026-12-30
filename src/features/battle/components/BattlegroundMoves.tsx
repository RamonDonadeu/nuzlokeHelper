import { useEffect, useMemo, useState } from 'react'
import { BattleHoverTooltip } from '@/features/battle/components/BattleHoverTooltip'
import {
  incomingMoveEffectClass,
  offensiveMoveEffectClass,
} from '@/features/battle/lib/battleMoveStyles'
import { useI18n } from '@/i18n'
import { displayMoveName } from '@/lib/localizedNames'
import {
  fetchMoveDetails,
  getCachedMoveDetails,
  getMoveDescription,
  isDamagingMove,
  type MoveDetails,
} from '@/lib/moveTypes'
import { formatMultiplier, getDefensiveMultiplier } from '@/lib/typeChart'
import { useActiveGame } from '@/shared/hooks/useActiveGame'
import { formatPercent } from '@/features/battle/components/BattleMatchupGrid'
import { combatantFor, estimateAttack, type Combatant } from '@/features/battle/lib/matchupGrid'
import { MAX_LEVEL_CAP } from '@/types/profile'
import { TypeBadge } from '@/shared/components/TypeBadge'
import type { PokemonType } from '@/types/pokemon'
import type { PokemonSlot } from '@/types/profile'

type MovePerspective = 'offensive' | 'incoming'

interface BattlegroundMovesProps {
  left: PokemonSlot | null
  right: PokemonSlot | null
  doubleBattle?: boolean
  allyActives?: PokemonSlot[]
  enemyActives?: PokemonSlot[]
}

function padMoves(moves: string[] | undefined): string[] {
  const names = (moves ?? []).map((move) => move.trim()).filter(Boolean).slice(0, 4)
  while (names.length < 4) names.push('')
  return names
}

function uniqueMoveNames(left: PokemonSlot | null, right: PokemonSlot | null): string[] {
  const names = [...padMoves(left?.moves), ...padMoves(right?.moves)].filter(Boolean)
  return [...new Set(names)]
}

function MoveTargetIcons({
  targets,
  moveType,
  perspective,
  showEffectiveness,
}: {
  targets: PokemonSlot[]
  moveType: PokemonType
  perspective: MovePerspective
  showEffectiveness: boolean
}) {
  const { mechanics } = useActiveGame()
  return (
    <div className="battleground-move-targets" aria-hidden="true">
      {targets.map((target) => {
        const multiplier = showEffectiveness
          ? getDefensiveMultiplier(target.types, moveType, mechanics)
          : null
        const effectClass = showEffectiveness
          ? perspective === 'offensive'
            ? offensiveMoveEffectClass(multiplier)
            : incomingMoveEffectClass(multiplier)
          : 'battleground-move-target-neutral'
        const label = target.nickname ?? target.displayName
        return (
          <span
            key={target.slotId}
            className={['battleground-move-target', effectClass].join(' ')}
            title={
              multiplier !== null
                ? `${label} · ${formatMultiplier(multiplier)}`
                : label
            }
          >
            <img src={target.sprite} alt="" loading="lazy" />
          </span>
        )
      })}
    </div>
  )
}

function MoveGrid({
  slot,
  defenderTypes,
  defenderTargets,
  perspective,
  detailsByName,
  attacker,
  defender,
}: {
  attacker: Combatant | null
  defender: Combatant | null
  slot: PokemonSlot | null
  defenderTypes: PokemonType[]
  defenderTargets?: PokemonSlot[]
  perspective: MovePerspective
  detailsByName: Map<string, MoveDetails | null>
}) {
  const { t, locale } = useI18n()
  const { mechanics } = useActiveGame()
  const moveNames = padMoves(slot?.moves)
  const showTargetIcons = (defenderTargets?.length ?? 0) >= 2

  return (
    <ul className="battleground-moves-grid" aria-label={t('battle.movesLabel')}>
      {moveNames.map((moveName, index) => {
        if (!moveName) {
          return (
            <li key={`empty-${index}`} className="battleground-move-cell battleground-move-empty">
              <span className="muted">—</span>
            </li>
          )
        }

        const details = detailsByName.get(moveName) ?? null
        const moveType = details?.type ?? null
        const isStatus = details !== null && !isDamagingMove(details)
        const isDamaging = details !== null && isDamagingMove(details)
        const multiplier =
          isDamaging && moveType && defenderTypes.length > 0
            ? getDefensiveMultiplier(defenderTypes, moveType, mechanics)
            : null
        const effectClass = isStatus
          ? 'battleground-move-status'
          : isDamaging
            ? perspective === 'offensive'
              ? offensiveMoveEffectClass(multiplier)
              : incomingMoveEffectClass(multiplier)
            : 'battle-move-eff-unknown'
        const damage =
          !showTargetIcons &&
          isDamaging &&
          attacker &&
          defender &&
          moveType &&
          details.power &&
          (details.damageClass === 'physical' || details.damageClass === 'special')
            ? estimateAttack(
                attacker,
                defender,
                { name: moveName, type: moveType, power: details.power, category: details.damageClass },
                mechanics,
              )
            : null
        const description = details ? getMoveDescription(details, locale) : ''
        const displayName = displayMoveName(moveName, locale)
        const powerLabel =
          details?.power === null || details?.power === undefined
            ? t('search.moveUnknown')
            : String(details.power)
        const accuracyLabel =
          details?.accuracy === null || details?.accuracy === undefined
            ? t('search.moveUnknown')
            : `${details.accuracy}%`

        return (
          <li key={`${moveName}-${index}`}>
            <BattleHoverTooltip
              label={displayName}
              tooltip={description || undefined}
              disabled={!description}
              className={['battleground-move-cell', effectClass].join(' ')}
            >
              <div className="battleground-move-top">
                {moveType ? (
                  <TypeBadge type={moveType} />
                ) : (
                  <span className="type-badge type-unknown">?</span>
                )}
                {showTargetIcons && moveType && isDamaging ? (
                  <MoveTargetIcons
                    targets={defenderTargets!}
                    moveType={moveType}
                    perspective={perspective}
                    showEffectiveness
                  />
                ) : multiplier !== null ? (
                  <span className="battleground-move-mult">{formatMultiplier(multiplier)}</span>
                ) : null}
              </div>
              <strong className="battleground-move-name">{displayName}</strong>
              {damage && damage.maxPercent > 0 && (
                <span className="battleground-move-damage">
                  {damage.minPercent >= 100 ? t('battle.matchupOneHitKo') : t(perspective === 'offensive' ? 'battle.moveDamageOut' : 'battle.moveDamageIn', {
                    damage: formatPercent(damage, t),
                  })}
                </span>
              )}
              <div className="battleground-move-stats">
                <span>
                  <span className="muted">{t('search.movePower')}</span> {powerLabel}
                </span>
                <span>
                  <span className="muted">{t('search.moveAccuracy')}</span> {accuracyLabel}
                </span>
              </div>
            </BattleHoverTooltip>
          </li>
        )
      })}
    </ul>
  )
}

export function BattlegroundMoves({
  left,
  right,
  doubleBattle = false,
  allyActives = [],
  enemyActives = [],
}: BattlegroundMovesProps) {
  const { t } = useI18n()
  const [detailsByName, setDetailsByName] = useState<Map<string, MoveDetails | null>>(new Map())

  const moveNames = useMemo(() => uniqueMoveNames(left, right), [left, right])

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      const missing = moveNames.filter((name) => getCachedMoveDetails(name) === null)
      await Promise.all(missing.map((name) => fetchMoveDetails(name).catch(() => null)))

      if (cancelled) return

      const next = new Map<string, MoveDetails | null>()
      for (const name of moveNames) {
        next.set(name, getCachedMoveDetails(name))
      }
      setDetailsByName(next)
    }

    void run()

    return () => {
      cancelled = true
    }
  }, [moveNames])

  // Battle cards show each Pokémon at its own level, so no cap applies here.
  const leftCombatant = left ? combatantFor(left, 'ally', MAX_LEVEL_CAP, detailsByName) : null
  const rightCombatant = right ? combatantFor(right, 'enemy', MAX_LEVEL_CAP, detailsByName) : null
  const leftDefenderTypes = right?.types ?? []
  const rightDefenderTypes = left?.types ?? []
  const showEnemyTargets = doubleBattle && enemyActives.length >= 2
  const showAllyTargets = doubleBattle && allyActives.length >= 2

  return (
    <div className="battleground-moves">
      <div className="battleground-moves-side">
      <h5 className="battleground-moves-title">{t('battle.yourMoves')}</h5>
      <MoveGrid
        slot={left}
        defenderTypes={leftDefenderTypes}
        defenderTargets={showEnemyTargets ? enemyActives : undefined}
        perspective="offensive"
        detailsByName={detailsByName}
        attacker={leftCombatant}
        defender={rightCombatant}
      />
      </div>
      <div className="battleground-moves-side battleground-moves-side--rival">
      <h5 className="battleground-moves-title">{t('battle.rivalMoves')}</h5>
      <MoveGrid
        slot={right}
        defenderTypes={rightDefenderTypes}
        defenderTargets={showAllyTargets ? allyActives : undefined}
        perspective="incoming"
        detailsByName={detailsByName}
        attacker={rightCombatant}
        defender={leftCombatant}
      />
      </div>
    </div>
  )
}
