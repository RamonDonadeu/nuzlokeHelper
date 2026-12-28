// Regenerates src/data/generationHistory.json from PokeAPI: node scripts/generate-generation-history.mjs
import { writeFile } from 'node:fs/promises'

const CSV_BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'
const OUTPUT = new URL('../src/data/generationHistory.json', import.meta.url)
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

const [types, versionGroups, pastTypes, pastStats, moves, moveChanges, abilities] = await Promise.all(
  [
    'types',
    'version_groups',
    'pokemon_types_past',
    'pokemon_stats_past',
    'moves',
    'move_changelog',
    'abilities',
  ].map(fetchCsv),
)

const typeById = new Map(types.map((row) => [row.id, row.identifier]))
const generationOfGroup = new Map(versionGroups.map((row) => [row.id, Number(row.generation_id)]))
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

const moveHistory = {}
for (const row of moveChanges) {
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
