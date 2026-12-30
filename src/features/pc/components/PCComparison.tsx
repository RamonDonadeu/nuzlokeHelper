import { useMemo, useState } from 'react'
import type { PokemonStats, PokemonSummary } from '@/types/pokemon'
import type { PokemonSlot } from '@/types/profile'
import {
  comparisonStatsForMember,
  hasCustomEv,
  hasCustomIv,
  memberHasCustomBuild,
} from '@/lib/stats'
import { totalStats } from '@/types/pokemon'
import { useI18n } from '@/i18n'
import { useLevelCapEvolutions } from '@/features/pc/hooks/useLevelCapEvolutions'
import { CustomStatMarker } from '@/features/team/components/CustomStatMarker'
import { InfoTooltip } from '@/shared/components/InfoTooltip'
import {
  StatsComparisonTable,
  type StatsCompareRow,
} from '@/shared/components/StatsComparisonTable'

interface PCComparisonProps {
  box: PokemonSlot[]
  deathBox: PokemonSlot[]
  team: PokemonSlot[]
  levelCap: number
}

type RowSource = 'pc' | 'dead' | 'team'

interface ComparisonRow {
  source: RowSource
  member: PokemonSlot
  stats: PokemonStats
  total: number
}

interface StrongestMember {
  member: PokemonSlot
  stats: PokemonStats
  total: number
}

const SOURCE_TAGS: Record<RowSource, { className: string; label: string }> = {
  pc: { className: 'pc-tag', label: 'compare.pcTag' },
  dead: { className: 'dead-tag', label: 'compare.deadTag' },
  team: { className: 'team-tag', label: 'compare.teamTag' },
}

function memberLabel(member: PokemonSlot): string {
  return member.nickname ?? member.displayName
}

function diffClass(value: number): string {
  if (value > 0) return 'positive'
  if (value < 0) return 'negative'
  return 'neutral'
}

function formatSignedDiff(value: number): string {
  return `${value >= 0 ? '+' : ''}${value}`
}

function statsForComparison(
  member: PokemonSlot,
  levelCap: number,
  useBaseStats: boolean,
  baseStats: PokemonStats = member.baseStats,
): PokemonStats {
  if (useBaseStats) return baseStats
  return comparisonStatsForMember(baseStats, levelCap, member)
}

function buildRows(
  groups: { source: RowSource; members: PokemonSlot[] }[],
  levelCap: number,
  useBaseStats: boolean,
  evolved: Map<string, PokemonSummary>,
): ComparisonRow[] {
  const rows = groups.flatMap(({ source, members }) =>
    members.map((member) => {
      // Team members are compared as they are; PC ones as the form they reach by the level cap.
      const form = source === 'team' ? undefined : evolved.get(member.slotId)
      const stats = statsForComparison(member, levelCap, useBaseStats, form?.stats)
      return { source, member, stats, total: totalStats(stats) }
    }),
  )
  return rows.sort((a, b) => b.total - a.total)
}

function findStrongest(
  members: PokemonSlot[],
  levelCap: number,
  useBaseStats: boolean,
): StrongestMember | null {
  if (members.length === 0) return null

  let strongest: StrongestMember = {
    member: members[0],
    stats: statsForComparison(members[0], levelCap, useBaseStats),
    total: 0,
  }
  strongest.total = totalStats(strongest.stats)

  for (let i = 1; i < members.length; i++) {
    const member = members[i]
    const stats = statsForComparison(member, levelCap, useBaseStats)
    const memberTotal = totalStats(stats)
    if (memberTotal > strongest.total) {
      strongest = { member, stats, total: memberTotal }
    }
  }

  return strongest
}

function hasCustomStat(member: PokemonSlot, key: keyof PokemonStats): boolean {
  return hasCustomIv(member, key) || hasCustomEv(member, key)
}

function rowClassForPcRow(row: ComparisonRow, strongestTeam: StrongestMember | null): string {
  if (row.source === 'pc') return 'pc-comparison-row'
  if (row.source === 'dead') return 'pc-comparison-row pc-comparison-dead-row'
  const isStrongestTeam =
    strongestTeam !== null && row.member.slotId === strongestTeam.member.slotId
  return isStrongestTeam ? 'strongest-row' : 'pc-comparison-team-row'
}

function toCompareRows(
  rows: ComparisonRow[],
  strongestTeam: StrongestMember | null,
): StatsCompareRow[] {
  return rows.map((row) => ({
    id: `${row.source}-${row.member.slotId}`,
    sprite: row.member.sprite,
    ariaLabel: memberLabel(row.member),
    rowClass: rowClassForPcRow(row, strongestTeam),
    stats: row.stats,
    total: row.total,
    source: row.source,
    member: row.member,
  }))
}

export function PCComparison({ box, deathBox, team, levelCap }: PCComparisonProps) {
  const { t } = useI18n()
  const [showBaseStats, setShowBaseStats] = useState(false)
  const [includeDead, setIncludeDead] = useState(false)
  const candidates = useMemo(
    () => (includeDead ? [...box, ...deathBox] : box),
    [box, deathBox, includeDead],
  )
  const evolved = useLevelCapEvolutions(candidates, levelCap)
  const comparisonRows = useMemo(
    () =>
      buildRows(
        [
          { source: 'pc', members: box },
          { source: 'dead', members: includeDead ? deathBox : [] },
          { source: 'team', members: team },
        ],
        levelCap,
        showBaseStats,
        evolved,
      ),
    [box, deathBox, includeDead, team, levelCap, showBaseStats, evolved],
  )
  const strongestTeam = useMemo(
    () => findStrongest(team, levelCap, showBaseStats),
    [team, levelCap, showBaseStats],
  )
  const statsHint = showBaseStats
    ? t('compare.baseStatsHint')
    : t('compare.scaledStatsHint', { level: levelCap })
  const hasComparisonContent = candidates.length > 0 || team.length > 0
  const rows = toCompareRows(comparisonRows, strongestTeam)

  const statDiff = (row: StatsCompareRow, statKey: keyof PokemonStats): number | null => {
    if (row.source === 'team' || !strongestTeam) return null
    return row.stats[statKey] - strongestTeam.stats[statKey]
  }

  const totalDiff = (row: StatsCompareRow): number | null => {
    if (row.source === 'team' || !strongestTeam) return null
    return row.total - strongestTeam.total
  }

  return (
    <section className="card pc-comparison">
      <div className="pc-comparison-header">
        <h3>{t('compare.pcVsTeam')}</h3>
        <div className="pc-comparison-header-actions">
          {deathBox.length > 0 && (
            <label className="toggle-switch">
              <span className="toggle-switch-label">{t('compare.includeDead')}</span>
              <input
                type="checkbox"
                role="switch"
                checked={includeDead}
                onChange={(event) => setIncludeDead(event.target.checked)}
                aria-label={t('compare.includeDead')}
              />
              <span className="toggle-switch-track" aria-hidden="true" />
            </label>
          )}
          <label className="toggle-switch">
            <span className="toggle-switch-label">{t('editor.useBaseStats')}</span>
            <input
              type="checkbox"
              role="switch"
              checked={showBaseStats}
              onChange={(event) => setShowBaseStats(event.target.checked)}
              aria-label={t('editor.useBaseStats')}
            />
            <span className="toggle-switch-track" aria-hidden="true" />
          </label>
          <InfoTooltip label={t('compare.scaledStatsHintLabel')} text={statsHint} />
        </div>
      </div>

      {hasComparisonContent && (
        <StatsComparisonTable
          rows={rows}
          labels={{ pokemon: 'Pokémon', total: t('compare.total') }}
          renderPokemonCell={(row) => {
            const source = row.source ?? 'team'
            const hasCustomBuild = row.member ? memberHasCustomBuild(row.member) : false
            const evolvedForm =
              source !== 'team' && row.member ? evolved.get(row.member.slotId) : undefined
            return (
              <span>
                {row.ariaLabel}
                <span className={`tag ${SOURCE_TAGS[source].className}`}>
                  {t(SOURCE_TAGS[source].label)}
                </span>
                {evolvedForm && (
                  <span className="tag pc-evolves-tag">
                    {t('compare.evolvesTo', { name: evolvedForm.displayName })}
                  </span>
                )}
                {hasCustomBuild && (
                  <span className="tag custom-build-tag">{t('compare.customBuild')}</span>
                )}
              </span>
            )
          }}
          renderStatCell={(row, statKey) => (
            <>
              {row.stats[statKey]}
              {!showBaseStats && row.member && hasCustomStat(row.member, statKey) && (
                <CustomStatMarker label={t('compare.customStatLegend')} />
              )}
            </>
          )}
          statCellClassName={(row, statKey) => {
            const diff = statDiff(row, statKey)
            return diff !== null ? diffClass(diff) : undefined
          }}
          renderTotalCell={(row) => {
            const diff = totalDiff(row)
            return (
              <>
                {row.total}
                {strongestTeam && diff !== null && (
                  <span className="pc-comparison-diff muted">
                    {' '}
                    ({formatSignedDiff(diff)})
                  </span>
                )}
              </>
            )
          }}
          totalCellClassName={(row) => {
            const diff = totalDiff(row)
            return diff !== null ? diffClass(diff) : undefined
          }}
        />
      )}
    </section>
  )
}
