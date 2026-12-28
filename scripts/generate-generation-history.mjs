// Regenerates src/data/generationHistory.json from PokeAPI: node scripts/generate-generation-history.mjs
import { writeFile } from 'node:fs/promises'

const CSV_BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'
const OUTPUT = new URL('../src/data/generationHistory.json', import.meta.url)
/** PokeAPI numbers alternate forms from here on. */
const FIRST_FORM_ID = 10000
const STAT_KEYS = {
  1: ['hp'],
  2: ['attack'],
  3: ['defense'],
  4: ['specialAttack'],
  5: ['specialDefense'],
  6: ['speed'],
  // Gen 1 had a single Special stat.
  9: ['specialAttack', 'specialDefense'],
}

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

const [
  types,
  versionGroups,
  pastTypes,
  pastStats,
  moves,
  moveChanges,
  abilities,
  pokemonAbilities,
  pastAbilities,
  forms,
] = await Promise.all(
  [
    'types',
    'version_groups',
    'pokemon_types_past',
    'pokemon_stats_past',
    'moves',
    'move_changelog',
    'abilities',
    'pokemon_abilities',
    'pokemon_abilities_past',
    'pokemon_forms',
  ].map(fetchCsv),
)

const typeById = new Map(types.map((row) => [row.id, row.identifier]))
const generationOfGroup = new Map(versionGroups.map((row) => [row.id, Number(row.generation_id)]))
const slugOfAbility = new Map(abilities.map((row) => [row.id, row.identifier]))
const firstGroups = new Set(
  [...generationOfGroup.values()].map(
    (generation) =>
      versionGroups
        .filter((row) => Number(row.generation_id) === generation)
        .sort((a, b) => a.order - b.order)
        .find((row) => !row.identifier.includes('japan')).id,
  ),
)
const slugOfMove = new Map(moves.map((row) => [row.id, row.identifier]))

/** Every entry is [last generation it was true in, values], oldest first. */
function addPast(target, key, field, lastGeneration, values) {
  target[key] ??= {}
  const entries = (target[key][field] ??= [])
  const same = entries.find(([generation]) => generation === lastGeneration)
  if (same) Object.assign(same[1], values)
  else entries.push([lastGeneration, values])
  entries.sort((a, b) => a[0] - b[0])
}

const pokemon = {}
for (const row of pastTypes.sort((a, b) => a.slot - b.slot)) {
  addPast(pokemon, row.pokemon_id, 'types', Number(row.generation_id), {
    [row.slot]: typeById.get(row.type_id),
  })
}
for (const entry of Object.values(pokemon)) {
  entry.types = entry.types.map(([generation, slots]) => [generation, Object.values(slots)])
}
for (const row of pastStats) {
  const values = Object.fromEntries(STAT_KEYS[row.stat_id].map((key) => [key, Number(row.base_stat)]))
  addPast(pokemon, row.pokemon_id, 'stats', Number(row.generation_id), values)
}

const abilityInSlot = new Map(
  pokemonAbilities.map((row) => [`${row.pokemon_id}:${row.slot}`, slugOfAbility.get(row.ability_id)]),
)
for (const row of pastAbilities) {
  if (!row.ability_id) continue
  const current = abilityInSlot.get(`${row.pokemon_id}:${row.slot}`)
  addPast(pokemon, row.pokemon_id, 'abilities', Number(row.generation_id), {
    [current ?? '']: slugOfAbility.get(row.ability_id),
  })
}

const moveHistory = {}
for (const row of moveChanges) {
  // A change between two games of one generation cannot be told apart by generation.
  if (!firstGroups.has(row.changed_in_version_group_id)) continue
  const values = {}
  const type = typeById.get(row.type_id)
  if (type && type !== 'unknown') values.type = type
  for (const key of ['power', 'pp', 'accuracy']) if (row[key]) values[key] = Number(row[key])
  if (Object.keys(values).length === 0) continue
  const slug = slugOfMove.get(row.move_id)
  addPast(moveHistory, slug, 'values', generationOfGroup.get(row.changed_in_version_group_id) - 1, values)
}

const history = {
  pokemon,
  moves: Object.fromEntries(Object.entries(moveHistory).map(([slug, entry]) => [slug, entry.values])),
  moveGenerations: Object.fromEntries(moves.map((row) => [row.identifier, Number(row.generation_id)])),
  formGenerations: Object.fromEntries(
    forms
      .filter((row) => Number(row.pokemon_id) >= FIRST_FORM_ID && row.is_default === '1')
      .map((row) => [row.pokemon_id, generationOfGroup.get(row.introduced_in_version_group_id)]),
  ),
  abilityGenerations: Object.fromEntries(
    abilities.map((row) => [row.identifier, Number(row.generation_id)]),
  ),
}
await writeFile(OUTPUT, `${JSON.stringify(history)}\n`)
console.log(
  JSON.stringify({
    level: 'info',
    msg: 'generation history written',
    pokemon: Object.keys(pokemon).length,
    moves: Object.keys(history.moves).length,
  }),
)
