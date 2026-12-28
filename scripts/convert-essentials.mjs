// Builds the data pack of a Pokémon Essentials game from a local copy, which is only read:
// node scripts/convert-essentials.mjs <game folder> <catalog id> <source label> [gym place name]
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { readGameSpecies } from './essentials/pbs.mjs'
import { readGameAreas } from './essentials/routes.mjs'
import { loadPokeApiSlugs } from './essentials/slugs.mjs'

const [gameFolder, gameId, source, repeatedPlaceName] = process.argv.slice(2)
if (!gameFolder || !gameId || !source) {
  throw new Error('Usage: convert-essentials.mjs <game folder> <catalog id> <source label> [gym place name]')
}

/** One entry per line keeps the diffs of a new game version readable. */
function toJsonLines(head, listName, list) {
  const lines = list.map((entry) => JSON.stringify(entry)).join(',\n')
  return `${JSON.stringify(head).slice(0, -1)},"${listName}":[\n${lines}\n]}\n`
}

const game = readGameSpecies(gameFolder, await loadPokeApiSlugs())
const areas = readGameAreas(gameFolder, game, { repeatedPlaceName })

const output = fileURLToPath(new URL(`../src/data/games/${gameId}/`, import.meta.url))
mkdirSync(output, { recursive: true })
writeFileSync(`${output}routes.json`, toJsonLines({ source }, 'areas', areas))
writeFileSync(`${output}species.json`, toJsonLines({ source, moves: game.moves }, 'species', game.species))

console.log(
  JSON.stringify({
    level: 'info',
    msg: 'game pack written',
    gameId,
    areas: areas.length,
    trainers: areas.reduce((count, area) => count + area.trainers.length, 0),
    species: game.species.length,
    customSpecies: game.species.filter((species) => species.name).map((species) => species.slug),
    customMoves: game.moves.filter((move) => move.name).map((move) => move.name),
  }),
)
