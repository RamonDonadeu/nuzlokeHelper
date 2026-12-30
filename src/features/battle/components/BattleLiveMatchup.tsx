import { useMemo } from 'react'
import { CategoryTag, formatPercent } from '@/features/battle/components/BattleMatchupGrid'
import { useMatchupMoveDetails } from '@/features/battle/hooks/useMatchupMoveDetails'
import { buildMatchupCell, combatantFor, type MatchupCell } from '@/features/battle/lib/matchupGrid'
import { useI18n } from '@/i18n'
import { displayMoveName } from '@/lib/localizedNames'
import { useActiveGame } from '@/shared/hooks/useActiveGame'
import type { PokemonSlot } from '@/types/profile'

interface BattleLiveMatchupProps {
  team: Array<PokemonSlot | null>
  enemySlots: Array<PokemonSlot | null>
  activeLeftIndices: Array<number | null>
  activeRightIndices: Array<number | null>
  faintedLeftIndices: Set<number>
  levelCap: number
  onSwitchTo: (teamIndex: number) => void
  /** 'column' fills the team column during a fight, with fainted Pokémon listed last. */
  variant?: 'panel' | 'column'
}

interface AllyOption {
  index: number
  slot: PokemonSlot
  cell: MatchupCell
  isActive: boolean
}

function speedTone(cell: MatchupCell): 'first' | 'second' | 'tie' {
  if (cell.faster === null) return 'tie'
  return cell.faster ? 'first' : 'second'
}

function slotName(slot: PokemonSlot): string {
  return slot.nickname ?? slot.displayName
}

/** During a fight: how each of your Pokémon fares against the rival on the field, best first. */
export function BattleLiveMatchup({
  team,
  enemySlots,
  activeLeftIndices,
  activeRightIndices,
  faintedLeftIndices,
  levelCap,
  onSwitchTo,
  variant = 'panel',
}: BattleLiveMatchupProps) {
  const { t, locale } = useI18n()
  const { mechanics } = useActiveGame()
  const everyone = useMemo(
    () => [...team, ...enemySlots].filter((slot): slot is PokemonSlot => slot !== null),
    [team, enemySlots],
  )
  const moveDetails = useMatchupMoveDetails(everyone)

  const rivals = useMemo(
    () =>
      activeRightIndices
        .map((index) => (index === null ? null : enemySlots[index]))
        .filter((slot): slot is PokemonSlot => slot != null)
        .map((slot) => combatantFor(slot, 'enemy', levelCap, moveDetails)),
    [activeRightIndices, enemySlots, levelCap, moveDetails],
  )

  const optionsByRival = useMemo(
    () =>
      rivals.map((rival) => {
        const options: AllyOption[] = team.flatMap((slot, index) => {
          if (!slot || faintedLeftIndices.has(index)) return []
          const ally = combatantFor(slot, 'ally', levelCap, moveDetails)
          return [{ index, slot, cell: buildMatchupCell(ally, rival, mechanics), isActive: activeLeftIndices.includes(index) }]
        })
        options.sort((a, b) => b.cell.margin - a.cell.margin)
        return { rival, options }
      }),
    [rivals, team, faintedLeftIndices, activeLeftIndices, levelCap, moveDetails, mechanics],
  )

  if (optionsByRival.length === 0) return null

  const myMoveLabel = (option: AllyOption) => {
    const { name, type } = option.cell.mine.move
    return name ? displayMoveName(name, locale) : t('battle.matchupTypeOnly', { type: t(`typeNames.${type}`) })
  }

  return (
    <section className={`card battle-live-matchup battle-live-matchup--${variant}`}>
      <h3>{t('battle.liveTitle')}</h3>
      <p className="muted matchup-legend">{t('battle.liveLegend')}</p>
      {optionsByRival.map(({ rival, options }) => {
        const active = options.find((option) => option.isActive)
        const best = options[0]
        const shouldSwitch =
          best && !best.isActive && best.cell.margin > 0 && (!active || best.cell.margin > active.cell.margin)
        return (
          <div key={rival.slot.slotId} className="battle-live-rival">
            <p className="battle-live-rival-title">
              {rival.slot.sprite && <img src={rival.slot.sprite} alt="" />}
              <strong>{t('battle.liveAgainst', { name: slotName(rival.slot) })}</strong>
              {shouldSwitch ? (
                <span className="battle-live-advice battle-live-advice--switch">
                  {t('battle.liveSwitchTo', { name: slotName(best.slot) })}
                </span>
              ) : (
                active && (
                  <span className="battle-live-advice battle-live-advice--stay">
                    {t(active.cell.margin > 0 ? 'battle.liveStay' : 'battle.liveNoBetter')}
                  </span>
                )
              )}
            </p>
            <ul className="battle-live-list">
              {options.map((option) => (
                <li key={option.slot.slotId}>
                  <button
                    type="button"
                    className={`battle-live-row matchup-cell--${option.cell.outcome}${option.isActive ? ' battle-live-row--active' : ''}${shouldSwitch && option === best ? ' battle-live-row--best' : ''}`}
                    disabled={option.isActive}
                    title={option.isActive ? undefined : t('battle.liveSwitchAction', { name: slotName(option.slot) })}
                    onClick={() => onSwitchTo(option.index)}
                  >
                    <span className="battle-live-name">
                      {option.slot.sprite && <img src={option.slot.sprite} alt="" />}
                      <strong>{slotName(option.slot)}</strong>
                      {option.isActive && <span className="tag">{t('battle.liveOnField')}</span>}
                    </span>
                    <span className="battle-live-hit" title={myMoveLabel(option)}>
                      {t('battle.liveYouDeal')} <strong>{formatPercent(option.cell.mine, t)}</strong>{' '}
                      <CategoryTag category={option.cell.mine.move.category} t={t} />
                      <span className="muted battle-live-move">{myMoveLabel(option)}</span>
                    </span>
                    <span className="battle-live-hit">
                      {t('battle.liveTheyDeal')} <strong>{formatPercent(option.cell.theirs, t)}</strong>{' '}
                      <CategoryTag category={option.cell.theirs.move.category} t={t} />
                    </span>
                    <span className={`battle-live-speed battle-live-speed--${speedTone(option.cell)}`}>
                      {option.cell.faster === null
                        ? t('battle.matchupSpeedTie')
                        : t('battle.liveGoesFirst', {
                            name: option.cell.faster ? slotName(option.slot) : slotName(rival.slot),
                          })}
                    </span>
                  </button>
                </li>
              ))}
              {variant === 'column' &&
                team.map((slot, index) =>
                  slot && faintedLeftIndices.has(index) ? (
                    <li key={slot.slotId} className="battle-live-fainted">
                      {slot.sprite && <img src={slot.sprite} alt="" />}
                      <span>{slotName(slot)}</span>
                      <span className="muted">{t('battle.liveFainted')}</span>
                    </li>
                  ) : null,
                )}
            </ul>
          </div>
        )
      })}
      <p className="muted matchup-duel-note">{t('battle.matchupEstimateNote')}</p>
    </section>
  )
}
