// Regenerates src/data/abilityNames.json from PokeAPI: node scripts/generate-ability-names.mjs
import { writeFile } from 'node:fs/promises'

const POKEAPI_BASE = 'https://pokeapi.co/api/v2'
const BATCH_SIZE = 25
const OUTPUT = new URL('../src/data/abilityNames.json', import.meta.url)

function formatSlug(slug) {
  return slug
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

async function fetchJson(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`PokeAPI request failed (${response.status}): ${url}`)
  return response.json()
}

const list = await fetchJson(`${POKEAPI_BASE}/ability?limit=5000`)
const entries = []

for (let offset = 0; offset < list.results.length; offset += BATCH_SIZE) {
  const batch = list.results.slice(offset, offset + BATCH_SIZE)
  const resources = await Promise.all(batch.map((entry) => fetchJson(entry.url)))
  for (const data of resources) {
    const en = data.names.find((n) => n.language.name === 'en')?.name ?? formatSlug(data.name)
    const es = data.names.find((n) => n.language.name === 'es')?.name ?? en
    entries.push({ slug: data.name, en, es })
  }
}

entries.sort((a, b) => a.slug.localeCompare(b.slug))
await writeFile(OUTPUT, `${JSON.stringify(entries, null, 2)}\n`)
const missingEs = entries.filter((e) => e.es === e.en).length
console.log(JSON.stringify({ level: 'info', msg: 'ability names written', count: entries.length, missingEs }))
