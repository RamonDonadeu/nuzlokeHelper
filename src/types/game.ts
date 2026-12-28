export type GameKind = 'official' | 'hackrom' | 'fangame'

export type TypeChartVersion = 'gen1' | 'gen2' | 'gen6'

export interface GameMechanics {
  typeChart: TypeChartVersion
  hasFairyType: boolean
  /** False when a move's category depends on its type (before gen 4). */
  hasPhysicalSpecialSplit: boolean
  hasAbilities: boolean
  hasHeldItems: boolean
  hasNatures: boolean
}

export interface CatalogGame {
  /** Saved in run profiles: never rename or reuse. */
  id: string
  label: string
  /** Only when the game has its own Spanish title. */
  spanishLabel?: string
  kind: GameKind
  generation: number
  pokemonGenerationScope: number
  /** PokeAPI version group the game's learnsets and texts come from. */
  versionGroup: string
  /** Only what differs from the defaults of the generation. */
  mechanics?: Partial<GameMechanics>
}
