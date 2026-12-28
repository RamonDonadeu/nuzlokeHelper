import type { LearnMethodDetail, PokemonMoveLearnEntry } from '@/lib/learnset'
import type { GameMove, GameSpecies, GameSpeciesPack } from '@/types/gameSpecies'
import type { NamedPokemonListItem, PokemonSummary } from '@/types/pokemon'
import { formatPokemonName } from '@/types/pokemon'

const PACK_FILES = import.meta.glob<GameSpeciesPack>('/src/data/games/*/species.json', {
  import: 'default',
})
const SPECIES_URL_PREFIX = 'game-species:'
const SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'
const PLACEHOLDER_SPRITE = '/pokeball.svg'

interface ActiveGameSpecies {
  gameId: string
  versionGroup: string
  pack: GameSpeciesPack
  speciesByKey: Map<string, GameSpecies>
  movesByKey: Map<string, GameMove>
}

let active: ActiveGameSpecies | null = null

function toKey(name: string | number): string {
  return String(name).trim().toLowerCase().replace(/['.]/g, '').replace(/\s+/g, '-')
}

export function hasGameSpecies(gameId: string): boolean {
  return `/src/data/games/${gameId}/species.json` in PACK_FILES
}

export function getActiveGameSpeciesId(): string | null {
  return active?.gameId ?? null
}

export function clearActiveGameSpecies(): void {
  active = null
}

/** `isStillWanted` stops a slow load from replacing a game chosen afterwards. */
export async function activateGameSpecies(
  gameId: string,
  versionGroup: string,
  isStillWanted: () => boolean = () => true,
): Promise<void> {
  const pack = await PACK_FILES[`/src/data/games/${gameId}/species.json`]()
  if (!isStillWanted()) return
  active = {
    gameId,
    versionGroup,
    pack,
    speciesByKey: new Map(
      pack.species.flatMap((species) => [
        [toKey(species.slug), species],
        [toKey(species.id), species],
      ]),
    ),
    movesByKey: new Map(
      pack.moves.flatMap((move) => [
        [toKey(move.slug), move],
        [toKey(move.name ?? move.slug), move],
      ]),
    ),
  }
}

function toSummary(species: GameSpecies): PokemonSummary {
  return {
    id: species.id,
    name: species.slug,
    displayName: species.name ?? formatPokemonName(species.slug),
    types: species.types,
    stats: species.stats,
    abilities: [
      ...species.abilities.map((slug) => ({ slug, isHidden: false })),
      ...species.hiddenAbilities.map((slug) => ({ slug, isHidden: true })),
    ],
    sprite: species.name ? PLACEHOLDER_SPRITE : `${SPRITE_BASE}/${species.id}.png`,
    speciesUrl: `${SPECIES_URL_PREFIX}${species.slug}`,
  }
}

export function findGamePokemon(identifier: string | number): PokemonSummary | null {
  const species = active?.speciesByKey.get(toKey(identifier))
  return species ? toSummary(species) : null
}

export function listGamePokemon(): NamedPokemonListItem[] | null {
  return (
    active?.pack.species.map(({ slug }) => ({ name: slug, url: `${SPECIES_URL_PREFIX}${slug}` })) ??
    null
  )
}

export function findGameMove(moveName: string): GameMove | null {
  return active?.movesByKey.get(toKey(moveName)) ?? null
}

/** Every species of the evolution line, first stage first; null when the pack does not cover it. */
export function findGameEvolutionLine(speciesUrl: string): GameSpecies[] | null {
  if (!active || !speciesUrl.startsWith(SPECIES_URL_PREFIX)) return null
  const { pack, speciesByKey } = active
  const start = speciesByKey.get(speciesUrl.slice(SPECIES_URL_PREFIX.length))
  if (!start) return null

  let first = start
  const visited = new Set([first])
  for (;;) {
    const previous = pack.species.find((species) =>
      species.evolutions.some((evolution) => evolution.to === first.slug),
    )
    if (!previous || visited.has(previous)) break
    visited.add(previous)
    first = previous
  }

  const line = new Set([first])
  for (const species of line) {
    for (const { to } of species.evolutions) {
      const next = speciesByKey.get(to)
      if (next) line.add(next)
    }
  }
  return [...line]
}

export function findGameLearnset(identifier: string | number): PokemonMoveLearnEntry[] | null {
  const species = active?.speciesByKey.get(toKey(identifier))
  if (!active || !species) return null

  const { pack, versionGroup } = active
  const detailsByMove = new Map<number, LearnMethodDetail[]>()
  const addDetail = (move: number, detail: LearnMethodDetail) =>
    detailsByMove.set(move, [...(detailsByMove.get(move) ?? []), detail])
  for (const [level, move] of species.levelMoves) {
    addDetail(move, { method: 'level-up', level, versionGroup })
  }
  for (const move of species.machineMoves) {
    addDetail(move, { method: 'machine', level: 0, versionGroup })
  }
  return [...detailsByMove].map(([move, details]) => ({
    moveName: pack.moves[move].name ?? pack.moves[move].slug,
    details,
  }))
}
