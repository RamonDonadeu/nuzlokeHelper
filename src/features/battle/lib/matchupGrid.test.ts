import { describe, expect, it } from 'vitest'
import {
  bestAnswerByEnemy,
  buildMatchupCell,
  combatantFor,
  estimateAttack,
  matchupKey,
  weakerDefense,
} from '@/features/battle/lib/matchupGrid'
import { getGenerationMechanics } from '@/lib/gameMechanics'
import type { MoveDetails } from '@/lib/moveTypes'
import type { PokemonStats, PokemonType } from '@/types/pokemon'
import type { PokemonSlot } from '@/types/profile'

const rules = getGenerationMechanics(9)

function stats(values: Partial<PokemonStats>): PokemonStats {
  return { hp: 80, attack: 80, defense: 80, specialAttack: 80, specialDefense: 80, speed: 80, ...values }
}

function slot(slotId: string, types: PokemonType[], base: Partial<PokemonStats>, moves: string[] = []): PokemonSlot {
  return {
    slotId,
    speciesId: 1,
    currentSpeciesId: 1,
    name: slotId,
    displayName: slotId,
    types,
    baseStats: stats(base),
    sprite: '',
    level: 50,
    moves,
  }
}

function move(name: string, type: PokemonType, power: number, damageClass: 'physical' | 'special'): [string, MoveDetails] {
  return [name, { slug: name, name, type, power, accuracy: 100, pp: 10, damageClass, shortEffectEn: '', flavorEntries: [] }]
}

const moves = new Map<string, MoveDetails | null>([
  move('Ice Beam', 'ice', 90, 'special'),
  move('Earthquake', 'ground', 100, 'physical'),
  move('Body Slam', 'normal', 85, 'physical'),
])

const garchomp = combatantFor(
  slot('garchomp', ['dragon', 'ground'], { hp: 108, attack: 130, defense: 95, specialAttack: 80, specialDefense: 85, speed: 102 }, ['Earthquake']),
  'enemy',
  50,
  moves,
)

describe('matchup grid', () => {
  it('uses the matching attack and defense stats and the type chart', () => {
    const lapras = combatantFor(
      slot('lapras', ['water', 'ice'], { hp: 130, attack: 85, defense: 80, specialAttack: 85, specialDefense: 95, speed: 60 }, ['Ice Beam']),
      'ally',
      50,
      moves,
    )
    const estimate = estimateAttack(lapras, garchomp, lapras.moves[0], rules)
    expect(estimate.multiplier).toBe(4)
    expect(estimate.stab).toBe(true)
    expect(estimate.attackStat).toBe(lapras.stats.specialAttack)
    expect(estimate.defenseStat).toBe(garchomp.stats.specialDefense)
    expect(estimate.minPercent).toBeGreaterThan(100)
  })

  it('rates a Pokémon that wins the race as good and one that loses it as bad', () => {
    const lapras = combatantFor(slot('lapras', ['water', 'ice'], { hp: 130, specialAttack: 85, speed: 60 }, ['Ice Beam']), 'ally', 50, moves)
    const lucario = combatantFor(slot('lucario', ['fighting', 'steel'], { hp: 70, attack: 110, speed: 90 }, ['Body Slam']), 'ally', 50, moves)
    const good = buildMatchupCell(lapras, garchomp, rules)
    const bad = buildMatchupCell(lucario, garchomp, rules)
    expect(good.outcome).toBe('good')
    expect(bad.outcome).toBe('bad')
    const cells = new Map([
      [matchupKey('lapras', 'garchomp'), good],
      [matchupKey('lucario', 'garchomp'), bad],
    ])
    expect(bestAnswerByEnemy(cells, [lapras, lucario], [garchomp]).get('garchomp')).toBe('lapras')
  })

  it('falls back to its own types when a Pokémon has no attacks set', () => {
    const snorlax = combatantFor(slot('snorlax', ['normal'], { attack: 110, specialAttack: 65 }), 'ally', 50, moves)
    expect(snorlax.moves).toEqual([{ name: null, type: 'normal', power: 60, category: 'physical' }])
  })

  it('says which defense is weaker', () => {
    expect(weakerDefense(stats({ defense: 100, specialDefense: 130 }))).toBe('physical')
    expect(weakerDefense(stats({ defense: 130, specialDefense: 100 }))).toBe('special')
    expect(weakerDefense(stats({ defense: 100, specialDefense: 105 }))).toBeNull()
  })
})
