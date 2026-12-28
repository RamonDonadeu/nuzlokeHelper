export const ENCOUNTER_METHODS = [
  'land',
  'cave',
  'land-morning',
  'land-day',
  'land-night',
  'surf',
  'old-rod',
  'good-rod',
  'super-rod',
  'rock-smash',
  'headbutt',
  'contest',
  'static',
  'gift',
] as const

export type EncounterMethod = (typeof ENCOUNTER_METHODS)[number]

export interface WildEncounter {
  /** Species slug: PokeAPI's, or the game's own for species that only exist there. */
  species: string
  method: EncounterMethod
  minLevel: number
  maxLevel: number
  /** Percentage within its method. */
  rate?: number
}

export interface TrainerPokemon {
  species: string
  level: number
  /** Every ability it can have; more than one when the game picks it at random. */
  abilities?: string[]
  item?: string
  moves?: string[]
  nature?: string
  /** Same value for every stat. */
  iv?: number
  ev?: number
}

export interface GameTrainer {
  /** Unique within the game. */
  id: string
  trainerClass: string
  name: string
  boss?: boolean
  /** Set when the team depends on a choice of the player, such as the starter. */
  variant?: number
  team: TrainerPokemon[]
}

export interface GameArea {
  /** Unique within the game; saved in run profiles. */
  id: string
  name: string
  encounters: WildEncounter[]
  trainers: GameTrainer[]
}

export interface GameRoutes {
  /** Game version the data was read from. */
  source: string
  /** In story order. */
  areas: GameArea[]
}
