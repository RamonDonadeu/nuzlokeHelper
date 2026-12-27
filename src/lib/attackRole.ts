import type { PokemonStats } from '@/types/pokemon'
import { natureStatModifiers } from '@/lib/stats'

export type AttackRole = 'physical' | 'special' | 'mixed'
export type NatureFit = 'good' | 'neutral' | 'bad'

/** Base Atk and SpA closer than this ratio count as a mixed attacker. */
const ROLE_RATIO = 1.15

export function attackRole(baseStats: PokemonStats): AttackRole {
  const { attack, specialAttack } = baseStats
  if (attack >= specialAttack * ROLE_RATIO) return 'physical'
  if (specialAttack >= attack * ROLE_RATIO) return 'special'
  return 'mixed'
}

export interface NatureFitResult {
  fit: NatureFit
  boost?: keyof PokemonStats
  reduce?: keyof PokemonStats
}

/**
 * Good: raises the stat it attacks with (or Speed) without lowering either of them.
 * Bad: lowers the stat it attacks with or Speed, or raises the attacking stat it does not use.
 */
export function natureFit(baseStats: PokemonStats, nature: string | undefined): NatureFitResult {
  const modifiers = natureStatModifiers(nature)
  if (!modifiers) return { fit: 'neutral' }

  const { boost, reduce } = modifiers
  const role = attackRole(baseStats)
  const offensive: Array<keyof PokemonStats> =
    role === 'physical'
      ? ['attack', 'speed']
      : role === 'special'
        ? ['specialAttack', 'speed']
        : ['attack', 'specialAttack', 'speed']
  const unused: keyof PokemonStats | null =
    role === 'physical' ? 'specialAttack' : role === 'special' ? 'attack' : null

  if (offensive.includes(reduce) || boost === unused) return { fit: 'bad', boost, reduce }
  if (offensive.includes(boost)) return { fit: 'good', boost, reduce }
  return { fit: 'neutral', boost, reduce }
}
