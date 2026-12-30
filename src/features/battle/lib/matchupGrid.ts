import { getDefensiveMultiplier, type TypeRules } from '@/lib/typeChart'
import {
  BATTLE_ALLY_STAT_DEFAULTS,
  BATTLE_ENEMY_STAT_DEFAULTS,
  calculateAllStats,
  comparisonNatureForMember,
} from '@/lib/stats'
import type { MoveDetails } from '@/lib/moveTypes'
import type { PokemonStats, PokemonType } from '@/types/pokemon'
import { clampPokemonLevel, type PokemonSlot } from '@/types/profile'

export type DamageCategory = 'physical' | 'special'

export interface MatchupMove {
  /** Move name as stored on the slot; null when it stands in for a Pokémon with no known attacks. */
  name: string | null
  type: PokemonType
  power: number
  category: DamageCategory
}

export interface Combatant {
  slot: PokemonSlot
  level: number
  stats: PokemonStats
  moves: MatchupMove[]
}

export interface AttackEstimate {
  move: MatchupMove
  multiplier: number
  stab: boolean
  attackStat: number
  defenseStat: number
  minPercent: number
  maxPercent: number
}

export type MatchupOutcome = 'good' | 'ok' | 'meh' | 'bad'

export interface MatchupCell {
  mine: AttackEstimate
  theirs: AttackEstimate
  /** Every attack of yours against this rival, best first. */
  myAttacks: AttackEstimate[]
  /** True when you move first, false when they do, null on a speed tie. */
  faster: boolean | null
  outcome: MatchupOutcome
  /** Higher is better for you; used to pick the best answer to each rival. */
  margin: number
}

/** Power given to a Pokémon's own types when it has no damaging moves set. */
const FALLBACK_POWER = 60
/** Hits counted when an attack does nothing, so the margin stays finite. */
const MAX_HITS = 10

export function combatantFor(
  slot: PokemonSlot,
  side: 'ally' | 'enemy',
  levelCap: number,
  moveDetails: Map<string, MoveDetails | null>,
): Combatant {
  // Your Pokémon fight at most at the cap; trainer Pokémon keep their own level.
  const level = side === 'ally' ? clampPokemonLevel(slot.level ?? levelCap, levelCap) : clampPokemonLevel(slot.level)
  const stats = calculateAllStats(
    slot.baseStats,
    level,
    slot.ivs,
    slot.evs,
    comparisonNatureForMember(slot),
    side === 'ally' ? BATTLE_ALLY_STAT_DEFAULTS : BATTLE_ENEMY_STAT_DEFAULTS,
  )
  return { slot, level, stats, moves: damagingMoves(slot, stats, moveDetails) }
}

function damagingMoves(
  slot: PokemonSlot,
  stats: PokemonStats,
  moveDetails: Map<string, MoveDetails | null>,
): MatchupMove[] {
  const moves = (slot.moves ?? []).flatMap((name): MatchupMove[] => {
    const details = moveDetails.get(name.trim())
    if (!details?.type || !details.power) return []
    if (details.damageClass !== 'physical' && details.damageClass !== 'special') return []
    return [{ name: name.trim(), type: details.type, power: details.power, category: details.damageClass }]
  })
  if (moves.length > 0) return moves
  const category: DamageCategory = stats.attack >= stats.specialAttack ? 'physical' : 'special'
  return slot.types.map((type) => ({ name: null, type, power: FALLBACK_POWER, category }))
}

/** Damage range of one hit as % of the defender's HP, without crits, abilities, items or weather. */
export function estimateAttack(
  attacker: Combatant,
  defender: Combatant,
  move: MatchupMove,
  rules: TypeRules,
): AttackEstimate {
  const physical = move.category === 'physical'
  const attackStat = physical ? attacker.stats.attack : attacker.stats.specialAttack
  const defenseStat = physical ? defender.stats.defense : defender.stats.specialDefense
  const multiplier = getDefensiveMultiplier(defender.slot.types, move.type, rules) ?? 1
  const stab = attacker.slot.types.includes(move.type)
  const base =
    Math.floor(
      Math.floor((Math.floor((2 * attacker.level) / 5) + 2) * move.power * attackStat / Math.max(1, defenseStat)) /
        50,
    ) + 2
  const damage = (roll: number) =>
    Math.floor(Math.floor(Math.floor(base * roll) * (stab ? 1.5 : 1)) * multiplier)
  const percent = (value: number) => (value / Math.max(1, defender.stats.hp)) * 100
  return {
    move,
    multiplier,
    stab,
    attackStat,
    defenseStat,
    minPercent: percent(damage(0.85)),
    maxPercent: percent(damage(1)),
  }
}

function hitsToKo(estimate: AttackEstimate): number {
  const average = (estimate.minPercent + estimate.maxPercent) / 2
  if (average <= 0) return MAX_HITS
  return Math.min(MAX_HITS, Math.ceil(100 / average))
}

function bestAttacks(attacker: Combatant, defender: Combatant, rules: TypeRules): AttackEstimate[] {
  return attacker.moves
    .map((move) => estimateAttack(attacker, defender, move, rules))
    .sort((a, b) => b.maxPercent - a.maxPercent)
}

export function buildMatchupCell(mine: Combatant, theirs: Combatant, rules: TypeRules): MatchupCell {
  const myAttacks = bestAttacks(mine, theirs, rules)
  const theirAttack = bestAttacks(theirs, mine, rules)[0]
  const speedDiff = mine.stats.speed - theirs.stats.speed
  const faster = speedDiff === 0 ? null : speedDiff > 0
  // Hits each side needs; whoever moves first wins a tie.
  const margin = hitsToKo(theirAttack) - hitsToKo(myAttacks[0]) + (faster ? 0.5 : -0.5)
  return {
    mine: myAttacks[0],
    theirs: theirAttack,
    myAttacks,
    faster,
    margin,
    outcome: margin >= 1.5 ? 'good' : margin > 0 ? 'ok' : margin > -1.5 ? 'meh' : 'bad',
  }
}

/** The ally slot that handles each rival best, only when it comes out ahead. */
export function bestAnswerByEnemy(
  cells: Map<string, MatchupCell>,
  allies: Combatant[],
  enemies: Combatant[],
): Map<string, string> {
  const result = new Map<string, string>()
  for (const enemy of enemies) {
    let best: { slotId: string; cell: MatchupCell } | null = null
    for (const ally of allies) {
      const cell = cells.get(matchupKey(ally.slot.slotId, enemy.slot.slotId))
      if (!cell || cell.margin <= 0) continue
      const better =
        !best ||
        cell.margin > best.cell.margin ||
        (cell.margin === best.cell.margin &&
          cell.mine.maxPercent - cell.theirs.maxPercent >
            best.cell.mine.maxPercent - best.cell.theirs.maxPercent)
      if (better) best = { slotId: ally.slot.slotId, cell }
    }
    if (best) result.set(enemy.slot.slotId, best.slotId)
  }
  return result
}

export function matchupKey(allySlotId: string, enemySlotId: string): string {
  return `${allySlotId}:${enemySlotId}`
}

/** Which kind of attack hurts this defender more; null when both defenses are close. */
export function weakerDefense(stats: PokemonStats): DamageCategory | null {
  const ratio = 1.1
  if (stats.specialDefense >= stats.defense * ratio) return 'physical'
  if (stats.defense >= stats.specialDefense * ratio) return 'special'
  return null
}
