import { normalizeForMatch } from '@/lib/localizedNames'
import type { CatalogGame, GameMechanics } from '@/types/game'

const SPANISH_LABELS: Record<string, string> = {
  'red-blue': 'Rojo / Azul',
  yellow: 'Amarillo',
  'gold-silver': 'Oro / Plata',
  crystal: 'Cristal',
  'ruby-sapphire': 'Rubí / Zafiro',
  emerald: 'Esmeralda',
  'firered-leafgreen': 'Rojo Fuego / Verde Hoja',
  'diamond-pearl': 'Diamante / Perla',
  platinum: 'Platino',
  'heartgold-soulsilver': 'Oro HeartGold / Plata SoulSilver',
  'black-white': 'Negro / Blanco',
  'black-2-white-2': 'Negro 2 / Blanco 2',
  'omega-ruby-alpha-sapphire': 'Rubí Omega / Zafiro Alfa',
  'sun-moon': 'Sol / Luna',
  'ultra-sun-ultra-moon': 'Ultrasol / Ultraluna',
  'sword-shield': 'Espada / Escudo',
  'brilliant-diamond-shining-pearl': 'Diamante Brillante / Perla Reluciente',
  'legends-arceus': 'Leyendas: Arceus',
  'scarlet-violet': 'Escarlata / Púrpura',
  'legends-za': 'Leyendas: Z-A',
}

function officialGame(
  id: string,
  label: string,
  generation: number,
  mechanics?: Partial<GameMechanics>,
): CatalogGame {
  return {
    id,
    label,
    spanishLabel: SPANISH_LABELS[id],
    kind: 'official',
    generation,
    pokemonGenerationScope: generation,
    versionGroup: id,
    mechanics,
  }
}

const NO_ABILITIES_OR_ITEMS = { hasAbilities: false, hasHeldItems: false }

/** In release order: the text and learnset lookups use it to pick the latest game. */
const OFFICIAL_GAMES: CatalogGame[] = [
  officialGame('red-blue', 'Red / Blue', 1),
  officialGame('yellow', 'Yellow', 1),
  officialGame('gold-silver', 'Gold / Silver', 2),
  officialGame('crystal', 'Crystal', 2),
  officialGame('ruby-sapphire', 'Ruby / Sapphire', 3),
  officialGame('emerald', 'Emerald', 3),
  officialGame('firered-leafgreen', 'FireRed / LeafGreen', 3),
  officialGame('diamond-pearl', 'Diamond / Pearl', 4),
  officialGame('platinum', 'Platinum', 4),
  officialGame('heartgold-soulsilver', 'HeartGold / SoulSilver', 4),
  officialGame('black-white', 'Black / White', 5),
  officialGame('black-2-white-2', 'Black 2 / White 2', 5),
  officialGame('x-y', 'X / Y', 6),
  officialGame('omega-ruby-alpha-sapphire', 'Omega Ruby / Alpha Sapphire', 6),
  officialGame('sun-moon', 'Sun / Moon', 7),
  officialGame('ultra-sun-ultra-moon', 'Ultra Sun / Ultra Moon', 7),
  officialGame(
    'lets-go-pikachu-lets-go-eevee',
    "Let's Go Pikachu / Let's Go Eevee",
    7,
    NO_ABILITIES_OR_ITEMS,
  ),
  officialGame('sword-shield', 'Sword / Shield', 8),
  officialGame('brilliant-diamond-shining-pearl', 'Brilliant Diamond / Shining Pearl', 8),
  officialGame('legends-arceus', 'Legends: Arceus', 8, NO_ABILITIES_OR_ITEMS),
  officialGame('scarlet-violet', 'Scarlet / Violet', 9),
  officialGame('legends-za', 'Legends: Z-A', 9, { hasAbilities: false }),
]

const FANGAMES: CatalogGame[] = [
  {
    id: 'pokemon-z',
    label: 'Pokémon Z (Eric Lostie)',
    kind: 'fangame',
    generation: 9,
    pokemonGenerationScope: 9,
    versionGroup: 'scarlet-violet',
  },
]

export const GAME_CATALOG: readonly CatalogGame[] = [...OFFICIAL_GAMES, ...FANGAMES]

const GAMES_BY_ID = new Map(GAME_CATALOG.map((game) => [game.id, game]))

export function findGame(id: string): CatalogGame | undefined {
  return GAMES_BY_ID.get(id)
}

export function getGameLabel(game: CatalogGame, locale: 'en' | 'es'): string {
  return (locale === 'es' && game.spanishLabel) || game.label
}

/** Every word of the query must appear in the game's English or Spanish name. */
export function searchGames(query: string): CatalogGame[] {
  const words = normalizeForMatch(query).split(/\s+/).filter(Boolean)
  return GAME_CATALOG.filter((game) => {
    const labels = [game.label, game.spanishLabel ?? ''].map(normalizeForMatch)
    return labels.some((label) => words.every((word) => label.includes(word)))
  })
}
