import { useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '@/i18n'
import { attackRole } from '@/lib/attackRole'
import { displayMoveName } from '@/lib/localizedNames'
import { fetchMoveDetails, type MoveDetails } from '@/lib/moveTypes'
import { formatMultiplier } from '@/lib/typeChart'
import { useActiveGame } from '@/shared/hooks/useActiveGame'
import type { PokemonSlot } from '@/types/profile'
import {
  bestAnswerByEnemy,
  buildMatchupCell,
  combatantFor,
  matchupKey,
  weakerDefense,
  type AttackEstimate,
  type Combatant,
  type DamageCategory,
  type MatchupCell,
} from '@/features/battle/lib/matchupGrid'

interface BattleMatchupGridProps {
  team: PokemonSlot[]
  enemies: PokemonSlot[]
  levelCap: number
}

type Translate = (key: string, params?: Record<string, string | number>) => string

function slotName(slot: PokemonSlot): string {
  return slot.nickname ?? slot.displayName
}

function useMoveDetails(slots: PokemonSlot[]): Map<string, MoveDetails | null> {
  const [details, setDetails] = useState<Map<string, MoveDetails | null>>(() => new Map())
  const names = useMemo(
    () => [...new Set(slots.flatMap((slot) => slot.moves ?? []).map((name) => name.trim()).filter(Boolean))],
    [slots],
  )

  useEffect(() => {
    let cancelled = false
    void Promise.all(
      names.map(async (name) => [name, await fetchMoveDetails(name).catch(() => null)] as const),
    ).then((entries) => {
      if (!cancelled) setDetails(new Map(entries))
    })
    return () => {
      cancelled = true
    }
  }, [names])

  return details
}

function CategoryTag({ category, t }: { category: DamageCategory | 'mixed'; t: Translate }) {
  return <span className={`matchup-cat matchup-cat--${category}`}>{t(`battle.matchupCat_${category}`)}</span>
}

function formatPercent(estimate: AttackEstimate, t: Translate): string {
  if (estimate.minPercent >= 100) return t('battle.matchupKo')
  const low = Math.floor(estimate.minPercent)
  const high = Math.min(100, Math.floor(estimate.maxPercent))
  return `${low}–${high}%`
}

function moveName(estimate: AttackEstimate, locale: Parameters<typeof displayMoveName>[1], t: Translate): string {
  const { name, type } = estimate.move
  return name ? displayMoveName(name, locale) : t('battle.matchupTypeOnly', { type: t(`typeNames.${type}`) })
}

function MatchupCellButton({
  cell,
  isBest,
  selected,
  showDamage,
  onSelect,
}: {
  cell: MatchupCell
  isBest: boolean
  selected: boolean
  showDamage: boolean
  onSelect: () => void
}) {
  const { t, locale } = useI18n()
  return (
    <button
      type="button"
      className={`matchup-cell matchup-cell--${cell.outcome}${selected ? ' matchup-cell--selected' : ''}`}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className="matchup-cell-line">
        <strong>
          ⚔ {showDamage ? formatPercent(cell.mine, t) : formatMultiplier(cell.mine.multiplier)}
        </strong>
        <CategoryTag category={cell.mine.move.category} t={t} />
        {isBest && (
          <span className="matchup-best" title={t('battle.matchupBest')}>
            ★
          </span>
        )}
      </span>
      {!showDamage && <span className="matchup-cell-move muted">{moveName(cell.mine, locale, t)}</span>}
      <span className="matchup-cell-line">
        <span>
          🛡 {showDamage ? formatPercent(cell.theirs, t) : formatMultiplier(cell.theirs.multiplier)}
        </span>
        <CategoryTag category={cell.theirs.move.category} t={t} />
      </span>
    </button>
  )
}

function DuelSide({
  title,
  estimate,
  others,
  incoming = false,
}: {
  incoming?: boolean
  title: string
  estimate: AttackEstimate
  others?: AttackEstimate[]
}) {
  const { t, locale } = useI18n()
  const physical = estimate.move.category === 'physical'
  const width = Math.min(100, estimate.maxPercent)
  const tone = estimate.maxPercent >= 100 ? 'high' : estimate.maxPercent >= 50 ? 'mid' : 'low'
  return (
    <div className={`matchup-duel-side${incoming ? ' matchup-duel-side--incoming' : ''}`}>
      <h4>{title}</h4>
      <p className="muted matchup-duel-detail">
        {moveName(estimate, locale, t)} <CategoryTag category={estimate.move.category} t={t} /> ·{' '}
        {t('battle.matchupPower', { power: estimate.move.power })}
        {estimate.stab ? ' · STAB' : ''} · {formatMultiplier(estimate.multiplier)} ·{' '}
        {t(physical ? 'battle.matchupStatsPhysical' : 'battle.matchupStatsSpecial', {
          attack: estimate.attackStat,
          defense: estimate.defenseStat,
        })}
      </p>
      <div className="matchup-duel-bar" aria-hidden="true">
        <i className={`matchup-duel-bar--${tone}`} style={{ width: `${width}%` }} />
      </div>
      <p className="matchup-duel-percent">
        {t(incoming ? 'battle.matchupDamageRangeIn' : 'battle.matchupDamageRange', {
          min: Math.floor(estimate.minPercent),
          max: Math.floor(estimate.maxPercent),
        })}
        {estimate.minPercent >= 100 && ` · ${t('battle.matchupOneHitKo')}`}
      </p>
      {others && others.length > 0 && (
        <ul className="matchup-duel-others muted">
          {others.map((other) => (
            <li key={`${other.move.name}-${other.move.type}`}>
              {moveName(other, locale, t)} <CategoryTag category={other.move.category} t={t} />:{' '}
              {formatPercent(other, t)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function speedNoteFor(cell: MatchupCell, t: Translate): string {
  if (cell.faster === null) return t('battle.matchupSpeedTie')
  return t(cell.faster ? 'battle.matchupFaster' : 'battle.matchupSlower')
}

export function BattleMatchupGrid({ team, enemies, levelCap }: BattleMatchupGridProps) {
  const { t } = useI18n()
  const { mechanics } = useActiveGame()
  const [showDamage, setShowDamage] = useState(false)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const duelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (selectedKey) duelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selectedKey])
  const everyone = useMemo(() => [...team, ...enemies], [team, enemies])
  const moveDetails = useMoveDetails(everyone)

  const allies = useMemo(
    () => team.map((slot) => combatantFor(slot, 'ally', levelCap, moveDetails)),
    [team, levelCap, moveDetails],
  )
  const rivals = useMemo(
    () => enemies.map((slot) => combatantFor(slot, 'enemy', levelCap, moveDetails)),
    [enemies, levelCap, moveDetails],
  )
  const cells = useMemo(() => {
    const result = new Map<string, MatchupCell>()
    for (const ally of allies) {
      for (const rival of rivals) {
        result.set(matchupKey(ally.slot.slotId, rival.slot.slotId), buildMatchupCell(ally, rival, mechanics))
      }
    }
    return result
  }, [allies, rivals, mechanics])
  const bestByEnemy = useMemo(() => bestAnswerByEnemy(cells, allies, rivals), [cells, allies, rivals])

  if (team.length === 0 || enemies.length === 0) {
    return (
      <p className="muted battle-prep-section-hint">
        {t(team.length === 0 ? 'battle.matchupNoTeam' : 'battle.matchupNoEnemies')}
      </p>
    )
  }

  const selectedCell = selectedKey ? cells.get(selectedKey) : undefined
  const selectedPair = selectedKey
    ? (() => {
        const [allyId, enemyId] = selectedKey.split(':')
        return {
          ally: allies.find(({ slot }) => slot.slotId === allyId),
          rival: rivals.find(({ slot }) => slot.slotId === enemyId),
        }
      })()
    : undefined

  return (
    <section className="battle-prep-section matchup-grid-section">
      <div className="matchup-grid-head">
        <p className="muted battle-prep-section-hint">{t('battle.matchupHint')}</p>
        <label className="toggle-switch">
          <span className="toggle-switch-label">{t('battle.matchupDamage')}</span>
          <input
            type="checkbox"
            role="switch"
            checked={showDamage}
            onChange={(event) => {
              setShowDamage(event.target.checked)
              if (!event.target.checked) setSelectedKey(null)
            }}
            aria-label={t('battle.matchupDamage')}
          />
          <span className="toggle-switch-track" aria-hidden="true" />
        </label>
      </div>

      <div className="matchup-grid-scroll">
        <table className="matchup-grid">
          <thead>
            <tr>
              <th aria-label={t('battle.prepYourTeam')} />
              {rivals.map((rival) => (
                <RivalHeader key={rival.slot.slotId} rival={rival} t={t} />
              ))}
            </tr>
          </thead>
          <tbody>
            {allies.map((ally) => (
              <tr key={ally.slot.slotId}>
                <AllyHeader ally={ally} t={t} />
                {rivals.map((rival) => {
                  const key = matchupKey(ally.slot.slotId, rival.slot.slotId)
                  const cell = cells.get(key)
                  return (
                    <td key={key}>
                      {cell && (
                        <MatchupCellButton
                          cell={cell}
                          isBest={bestByEnemy.get(rival.slot.slotId) === ally.slot.slotId}
                          selected={showDamage && selectedKey === key}
                          showDamage={showDamage}
                          onSelect={() => {
                            setShowDamage(true)
                            setSelectedKey(key)
                          }}
                        />
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="muted matchup-legend">{t('battle.matchupLegend')}</p>

      {showDamage && selectedCell && selectedPair?.ally && selectedPair.rival ? (
        <div className="matchup-duel" ref={duelRef}>
          <p className="matchup-duel-speed">{speedNoteFor(selectedCell, t)}</p>
          <DuelSide
            title={`${slotName(selectedPair.ally.slot)} → ${slotName(selectedPair.rival.slot)}`}
            estimate={selectedCell.mine}
            others={selectedCell.myAttacks.slice(1)}
          />
          <DuelSide
            title={`${slotName(selectedPair.rival.slot)} → ${slotName(selectedPair.ally.slot)}`}
            estimate={selectedCell.theirs}
            incoming
          />
          <p className="muted matchup-duel-note">{t('battle.matchupEstimateNote')}</p>
        </div>
      ) : (
        showDamage && <p className="muted matchup-legend">{t('battle.matchupPickCell')}</p>
      )}
    </section>
  )
}

function RivalHeader({ rival, t }: { rival: Combatant; t: Translate }) {
  const weaker = weakerDefense(rival.stats)
  return (
    <th scope="col" className="matchup-rival">
      {rival.slot.sprite && <img src={rival.slot.sprite} alt="" loading="lazy" />}
      <span className="matchup-name">{slotName(rival.slot)}</span>
      <span className="muted matchup-stats">
        {t('battle.matchupDefenses', { defense: rival.stats.defense, specialDefense: rival.stats.specialDefense })}
      </span>
      {weaker && (
        <span className={`matchup-weaker matchup-weaker--${weaker}`}>
          {t(`battle.matchupBetter_${weaker}`)}
        </span>
      )}
    </th>
  )
}

function AllyHeader({ ally, t }: { ally: Combatant; t: Translate }) {
  return (
    <th scope="row" className="matchup-ally">
      <span className="matchup-ally-title">
        {ally.slot.sprite && <img src={ally.slot.sprite} alt="" loading="lazy" />}
        <span className="matchup-name">{slotName(ally.slot)}</span>
      </span>
      <span className="muted matchup-stats">
        <CategoryTag category={attackRole(ally.slot.baseStats)} t={t} />{' '}
        {t('battle.matchupAttacks', { attack: ally.stats.attack, specialAttack: ally.stats.specialAttack })}
      </span>
    </th>
  )
}
