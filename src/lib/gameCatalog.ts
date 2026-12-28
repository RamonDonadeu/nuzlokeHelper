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

interface UnofficialGame {
  id: string
  label: string
  generation: number
  pokemonGenerationScope?: number
  mechanics?: Partial<GameMechanics>
}

const FAIRY: Partial<GameMechanics> = { hasFairyType: true, typeChart: 'gen6' }

/** Learnsets and texts come from an official game of the same generation. */
const VERSION_GROUP_OF_GENERATION: Record<number, string> = {
  3: 'emerald',
  4: 'platinum',
  5: 'black-2-white-2',
  6: 'omega-ruby-alpha-sapphire',
  7: 'ultra-sun-ultra-moon',
  8: 'sword-shield',
  9: 'scarlet-violet',
}

function unofficialGame(kind: 'hackrom' | 'fangame', game: UnofficialGame): CatalogGame {
  return {
    kind,
    pokemonGenerationScope: game.generation,
    versionGroup: VERSION_GROUP_OF_GENERATION[game.generation],
    ...game,
  }
}

/** The generation is the one a hack plays with, not the one of the game it was built on. */
const ROM_HACKS: CatalogGame[] = [
  { id: 'ancestral-x', label: 'Ancestral X', generation: 6 },
  { id: 'blaze-black-volt-white', label: 'Blaze Black / Volt White', generation: 5 },
  {
    id: 'blaze-black-2-volt-white-2-redux',
    label: 'Blaze Black 2 / Volt White 2 Redux',
    generation: 5,
    mechanics: FAIRY,
  },
  { id: 'emerald-kaizo', label: 'Emerald Kaizo', generation: 3 },
  { id: 'heart-and-soul', label: 'Heart & Soul', generation: 9 },
  { id: 'inclement-emerald', label: 'Inclement Emerald', generation: 8 },
  {
    id: 'luminescent-platinum',
    label: 'Luminescent Platinum',
    generation: 8,
  },
  { id: 'photonic-sun-prismatic-moon', label: 'Photonic Sun / Prismatic Moon', generation: 7 },
  { id: 'platinum-kaizo', label: 'Platinum Kaizo', generation: 4 },
  { id: 'pokemon-null', label: 'Pokémon Null', generation: 9 },
  { id: 'pokemon-unbound', label: 'Pokémon Unbound', generation: 8 },
  { id: 'radical-red', label: 'Radical Red', generation: 9 },
  { id: 'renegade-platinum', label: 'Renegade Platinum', generation: 4, mechanics: FAIRY },
  { id: 'rising-ruby-sinking-sapphire', label: 'Rising Ruby / Sinking Sapphire', generation: 6 },
  { id: 'run-and-bun', label: 'Run & Bun', generation: 8 },
  { id: 'sacred-gold-storm-silver', label: 'Sacred Gold / Storm Silver', generation: 4 },
  { id: 'sterling-silver', label: 'Sterling Silver', generation: 4 },
  { id: 'vintage-white', label: 'Vintage White', generation: 5 },
].map((game) => unofficialGame('hackrom', game))

const FANGAMES: CatalogGame[] = [
  unofficialGame('fangame', { id: 'pokemon-insurgence', label: 'Pokémon Insurgence', generation: 6 }),
  unofficialGame('fangame', { id: 'pokemon-reborn', label: 'Pokémon Reborn', generation: 7 }),
  unofficialGame('fangame', { id: 'pokemon-uranium', label: 'Pokémon Uranium', generation: 6 }),
  {
    id: 'pokemon-z',
    label: 'Pokémon Z (Eric Lostie)',
    kind: 'fangame',
    generation: 9,
    pokemonGenerationScope: 9,
    versionGroup: 'scarlet-violet',
  },
]

export const GAME_CATALOG: readonly CatalogGame[] = [
  ...OFFICIAL_GAMES,
  ...ROM_HACKS,
  ...FANGAMES,
]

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
