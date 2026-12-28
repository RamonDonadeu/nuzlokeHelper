const CSV_BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'

async function fetchCsv(name) {
  const response = await fetch(`${CSV_BASE}/${name}.csv`)
  if (!response.ok) throw new Error(`Could not download ${name}.csv (${response.status})`)
  const [header, ...rows] = (await response.text()).trim().split(/\r?\n/)
  const keys = header.split(',')
  return rows.map((row) => {
    const values = row.split(',')
    return Object.fromEntries(keys.map((key, index) => [key, values[index]]))
  })
}

export function compactName(name) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '')
}

/** Essentials spells these two with a trailing letter that `compactName` alone cannot match. */
const SPECIES_ALIASES = { nidoranfe: 'nidoranf', nidoranma: 'nidoranm' }

const SPANISH_LANGUAGE_ID = '7'

function normalizeSpanish(name) {
  return compactName(name.normalize('NFD').replace(/\p{M}/gu, ''))
}

/** Finds a slug by internal name, or by Spanish name when the game made up the internal one. */
function buildLookup(rows, nameRows, idKey) {
  const byInternalName = new Map(rows.map((row) => [compactName(row.identifier), row.identifier]))
  const slugById = new Map(rows.map((row) => [row.id, row.identifier]))
  const bySpanishName = new Map(
    nameRows
      .filter((row) => row.local_language_id === SPANISH_LANGUAGE_ID)
      .map((row) => [normalizeSpanish(row.name), slugById.get(row[idKey])]),
  )
  return (internalName, spanishName) =>
    byInternalName.get(compactName(internalName)) ?? bySpanishName.get(normalizeSpanish(spanishName))
}

/** Maps Essentials internal names (THUNDERBOLT) to PokeAPI slugs (thunderbolt). */
export async function loadPokeApiSlugs() {
  const [species, pokemon, moves, abilities, items, moveNames, abilityNames, itemNames] =
    await Promise.all(
      [
        'pokemon_species',
        'pokemon',
        'moves',
        'abilities',
        'items',
        'move_names',
        'ability_names',
        'item_names',
      ].map(fetchCsv),
    )
  const defaultForms = new Map(
    pokemon.filter((row) => row.is_default === '1').map((row) => [row.species_id, row]),
  )
  const speciesByName = new Map(
    species.map((row) => {
      const form = defaultForms.get(row.id)
      return [compactName(row.identifier), { slug: form.identifier, id: Number(form.id) }]
    }),
  )

  return {
    species: (internalName) => {
      const key = compactName(internalName)
      return speciesByName.get(SPECIES_ALIASES[key] ?? key)
    },
    move: buildLookup(moves, moveNames, 'move_id'),
    ability: buildLookup(abilities, abilityNames, 'ability_id'),
    item: buildLookup(items, itemNames, 'item_id'),
  }
}
