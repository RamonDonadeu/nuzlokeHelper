import type { PokemonStats, PokemonType } from '@/types/pokemon'

export interface GameMove {
  slug: string
  /** Only for moves that do not exist in the official games. */
  name?: string
  type: PokemonType
  damageClass: 'physical' | 'special' | 'status'
  power: number | null
  accuracy: number | null
  pp: number
}

export interface GameEvolution {
  to: string
  method: string
  level?: number
  item?: string
}

export interface GameSpecies {
  slug: string
  id: number
  /** Only for species that do not exist in the official games. */
  name?: string
  types: PokemonType[]
  stats: PokemonStats
  abilities: string[]
  hiddenAbilities: string[]
  evolutions: GameEvolution[]
  /** Pairs of level and position in the pack's move list. */
  levelMoves: Array<[number, number]>
  /** Positions in the pack's move list. */
  machineMoves: number[]
}

export interface GameSpeciesPack {
  /** Game version the data was read from. */
  source: string
  moves: GameMove[]
  species: GameSpecies[]
}
