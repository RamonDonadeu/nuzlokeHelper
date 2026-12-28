// Regenerates src/data/moveNames.json and itemNames.json from PokeAPI: node scripts/generate-spanish-names.mjs
import { writeFile } from 'node:fs/promises'

const CSV_BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'
const SPANISH_LANGUAGE_ID = '7'

async function fetchRows(name) {
  const response = await fetch(`${CSV_BASE}/${name}.csv`)
  if (!response.ok) throw new Error(`Could not download ${name}.csv (${response.status})`)
  const [, ...rows] = (await response.text()).trim().split(/\r?\n/)
  return rows.map((row) => row.split(','))
}

function formatSlug(slug) {
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

for (const [resource, namesFile, output] of [
  ['moves', 'move_names', 'moveNames'],
  ['items', 'item_names', 'itemNames'],
]) {
  const spanish = new Map(
    (await fetchRows(namesFile))
      .filter(([, language]) => language === SPANISH_LANGUAGE_ID)
      .map(([id, , name]) => [id, name]),
  )
  const names = (await fetchRows(resource)).map(([id, slug]) => [slug, spanish.get(id) || formatSlug(slug)])
  await writeFile(
    new URL(`../src/data/${output}.json`, import.meta.url),
    `[\n${names.map((entry) => JSON.stringify(entry)).join(',\n')}\n]\n`,
  )
  console.log(JSON.stringify({ level: 'info', msg: 'names written', output, count: names.length, spanish: spanish.size }))
}
