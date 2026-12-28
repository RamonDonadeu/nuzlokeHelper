import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readMarshal } from './rubyMarshal.mjs'
import { compactName } from './slugs.mjs'

/** Encounter types in the order Essentials numbers them, with the chance of each slot. */
const COMMON_CHANCES = [20, 20, 10, 10, 10, 10, 5, 5, 4, 4, 1, 1]
const HEADBUTT_CHANCES = [30, 25, 20, 10, 5, 5, 4, 1]
const ENCOUNTER_TYPES = [
  ['land', COMMON_CHANCES],
  ['cave', COMMON_CHANCES],
  ['surf', [60, 30, 5, 4, 1]],
  ['rock-smash', [60, 30, 5, 4, 1]],
  ['old-rod', [70, 30]],
  ['good-rod', [60, 20, 20]],
  ['super-rod', [40, 40, 15, 4, 1]],
  ['headbutt', HEADBUTT_CHANCES],
  ['headbutt', HEADBUTT_CHANCES],
  ['land-morning', COMMON_CHANCES],
  ['land-day', COMMON_CHANCES],
  ['land-night', COMMON_CHANCES],
  ['contest', COMMON_CHANCES],
]

const NATURES = [
  'Hardy', 'Lonely', 'Brave', 'Adamant', 'Naughty',
  'Bold', 'Docile', 'Relaxed', 'Impish', 'Lax',
  'Timid', 'Hasty', 'Serious', 'Jolly', 'Naive',
  'Modest', 'Mild', 'Quiet', 'Bashful', 'Rash',
  'Calm', 'Gentle', 'Sassy', 'Careful', 'Quirky',
]

const SCRIPT_CALL = 355
const SCRIPT_CALL_MORE = 655
const CONDITIONAL = 111
const CONDITION_IS_SCRIPT = 12
const LEVEL_JUMP_OUT_OF_ORDER = 15

/** Gym leaders, rivals and story characters have a type of their own, numbered per fight. */
const BOSS_TYPE = /(\d+R?|FINAL)$/

function readData(gameFolder, file) {
  return readMarshal(readFileSync(join(gameFolder, 'Data', file)))
}

function pageScript(page) {
  return page['@list']
    .map((command) => {
      const parameters = command['@parameters'] ?? []
      if (command['@code'] === SCRIPT_CALL) return `\n${parameters[0]}`
      if (command['@code'] === SCRIPT_CALL_MORE) return `\n${parameters[0]}`
      const isScriptCondition =
        command['@code'] === CONDITIONAL && parameters[0] === CONDITION_IS_SCRIPT
      return isScriptCondition ? `\n${parameters[1]}` : ''
    })
    .join('')
}

function readMapScripts(gameFolder, mapId) {
  const file = `Map${String(mapId).padStart(3, '0')}.rxdata`
  if (!existsSync(join(gameFolder, 'Data', file))) return []
  const events = [...readData(gameFolder, file)['@events'].values()]
  return events.flatMap((event) => event['@pages'].map(pageScript))
}

function mergeEncounterSlots(method, slots, chances, speciesByNumber) {
  const merged = new Map()
  const total = chances.slice(0, slots.length).reduce((sum, chance) => sum + chance, 0)
  slots.forEach(([number, minLevel, maxLevel], index) => {
    const species = speciesByNumber.get(number)
    if (!species) return
    const previous = merged.get(species.slug)
    merged.set(species.slug, {
      species: species.slug,
      method,
      minLevel: Math.min(minLevel, previous?.minLevel ?? minLevel),
      maxLevel: Math.max(maxLevel, previous?.maxLevel ?? maxLevel),
      rate: (previous?.rate ?? 0) + (chances[index] * 100) / total,
    })
  })
  return [...merged.values()]
    .map((encounter) => ({ ...encounter, rate: Math.round(encounter.rate) }))
    .sort((a, b) => b.rate - a.rate)
}

function readWildEncounters(mapEncounters, speciesByNumber) {
  const slotsByType = mapEncounters?.[1] ?? []
  return slotsByType.flatMap((slots, type) => {
    if (!slots) return []
    const [method, chances] = ENCOUNTER_TYPES[type]
    return mergeEncounterSlots(method, slots, chances, speciesByNumber)
  })
}

function readScriptedEncounters(scripts, speciesByInternalName) {
  const patterns = [
    ['static', /pbWildBattle\(\s*(?:PBSpecies::|:)(\w+)\s*,\s*(\d+)/g],
    ['gift', /pbAdd(?:Pokemon|ToParty)(?:Silent)?\(\s*(?:PBSpecies::|:)(\w+)\s*,\s*(\d+)/g],
  ]
  const found = new Map()
  for (const script of scripts) {
    for (const [method, pattern] of patterns) {
      for (const [, internalName, levelText] of script.matchAll(pattern)) {
        const species = speciesByInternalName.get(internalName)
        const level = Number(levelText)
        if (!species || level < 1 || level > 100) continue
        found.set(`${method}:${species.slug}:${level}`, {
          species: species.slug,
          method,
          minLevel: level,
          maxLevel: level,
        })
      }
    }
  }
  return [...found.values()]
}

/** Copies the player's own team, so the stored one is never used. */
const MIRROR_TYPE = 'Doppelganger'

/** Partners who fight beside the player are registered with the same arguments as rivals. */
function readTrainerReferences(scripts) {
  const references = []
  for (const script of scripts) {
    for (const match of script.matchAll(/PBTrainers::(\w+)\s*,\s*"([^"]+)"/g)) {
      if (match[1] === MIRROR_TYPE) continue
      if (/RegisterPartner\w*\(\s*$/.test(script.slice(0, match.index))) continue
      const rest = script.slice(match.index + match[0].length)
      const party = rest.match(/^\s*,\s*(\d+)/) ?? rest.split('PBTrainers::')[0].match(/(?:true|false)\s*,\s*(\d+)/)
      references.push({ type: match[1], name: match[2], party: Number(party?.[1] ?? 0) })
    }
  }
  return references
}

function defaultMoves(species, level) {
  const known = species.levelMoves.filter(([learnLevel]) => learnLevel <= level).map(([, move]) => move)
  return [...new Set(known)].slice(-4)
}

function readTeamMember(member, game) {
  const [number, level, item, move1, move2, move3, move4, abilityFlag, , , , nature, iv] = member
  const species = game.speciesByNumber.get(number)
  if (!species) return null
  const listedMoves = [move1, move2, move3, move4].map((id) => game.moveById.get(id)).filter(Boolean)
  const moves = listedMoves.length > 0
    ? listedMoves
    : defaultMoves(species, level).map((index) => game.moves[index])
  const allAbilities = [species.abilities[0], species.abilities[1], species.hiddenAbilities[0]]
  const setAbility = abilityFlag === null ? undefined : (allAbilities[abilityFlag] ?? species.abilities[0])
  return {
    species: species.slug,
    level,
    abilities: setAbility ? [setAbility] : species.abilities,
    ...(item ? { item: game.itemById.get(item) } : {}),
    moves: moves.map((move) => move.slug),
    ...(nature === null ? {} : { nature: NATURES[nature] }),
    iv: iv & 31,
    ev: Math.min(85, Math.floor((level * 3) / 2)),
  }
}

function buildTrainers(references, parties, types, game) {
  const trainers = new Map()
  for (const { type, name, party } of references) {
    const trainerType = types.get(type)
    const data = trainerType && parties.get(`${trainerType.id}|${name}|${party}`)
    if (!data) continue
    const id = `${compactName(type)}-${name.toLowerCase().replace(/\s+/g, '-')}-${party}`
    trainers.set(id, {
      id,
      trainerClass: trainerType.name,
      name,
      ...(BOSS_TYPE.test(type) ? { boss: true } : {}),
      team: data[3].map((member) => readTeamMember(member, game)).filter(Boolean),
    })
  }
  return [...trainers.values()]
}

function areaLevel(area) {
  const encounters = area.encounters.filter((encounter) => encounter.rate !== undefined)
  const levels = encounters.length > 0
    ? encounters.map((encounter) => encounter.minLevel)
    : [
        ...area.trainers.map((trainer) => Math.max(...trainer.team.map((member) => member.level))),
        ...area.encounters.map((encounter) => encounter.minLevel),
      ]
  return Math.min(...levels)
}

function median(values) {
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)]
}

function levelAround(areas, index) {
  return median(areas.slice(index, index + 5).map(areaLevel))
}

/** The editor's map tree follows the story, except for areas that are only reached much later. */
function sortByStory(areas) {
  const later = areas.filter(
    (area, index) =>
      index < areas.length - 1 &&
      areaLevel(area) > levelAround(areas, index + 1) + LEVEL_JUMP_OUT_OF_ORDER,
  )
  const sorted = areas.filter((area) => !later.includes(area))
  for (const area of later) {
    const index = sorted.findIndex((_, position) => levelAround(sorted, position) >= areaLevel(area))
    sorted.splice(index === -1 ? sorted.length : index, 0, area)
  }
  return sorted
}

/** Each map has its own odds, so maps that share a name keep a table each. */
function mergeAreas(target, source) {
  const isSame = (a, b) =>
    a.method === b.method && a.species === b.species && a.rate === b.rate && a.minLevel === b.minLevel
  const tablesOf = (area, method) =>
    Object.values(
      Object.groupBy(
        area.encounters.filter((encounter) => encounter.method === method),
        (encounter) => encounter.map,
      ),
    )
  for (const method of new Set(source.encounters.map((encounter) => encounter.method))) {
    const [table] = tablesOf(source, method)
    const isKnown = tablesOf(target, method).some(
      (known) =>
        known.length === table.length &&
        table.every((encounter) => known.some((other) => isSame(encounter, other))),
    )
    if (!isKnown) target.encounters.push(...table)
  }
  const known = new Set(target.trainers.map((trainer) => trainer.id))
  target.trainers.push(...source.trainers.filter((trainer) => !known.has(trainer.id)))
}

function numberEncounterTables(encounters) {
  return encounters.map(({ map, ...encounter }) => {
    const maps = [
      ...new Set(
        encounters
          .filter((other) => other.method === encounter.method && other.rate !== undefined)
          .map((other) => other.map),
      ),
    ]
    const hasSeveral = encounter.rate !== undefined && maps.length > 1
    return hasSeveral ? { ...encounter, part: maps.indexOf(map) + 1 } : encounter
  })
}

function removeRepeatedScripted(encounters) {
  const seen = new Set()
  return encounters.filter((encounter) => {
    if (encounter.rate !== undefined) return true
    const key = `${encounter.method}:${encounter.species}:${encounter.minLevel}`
    return !seen.has(key) && seen.add(key)
  })
}

/**
 * The game keeps several teams for one fight, usually to match the player's starter. Equal teams are
 * listed once, and the rest say which Pokémon tells them apart.
 */
function describeVariants(trainers) {
  const groups = Object.values(
    Object.groupBy(trainers, (trainer) => trainer.id.replace(/-\d+$/, '')),
  )
  return groups.flatMap((group) => {
    const byTeam = new Map(group.toReversed().map((trainer) => [JSON.stringify(trainer.team), trainer]))
    const distinct = [...byTeam.values()].reverse()
    if (distinct.length === 1) return distinct
    return distinct.map((trainer, index) => {
      const others = distinct.filter((other) => other !== trainer)
      const own = trainer.team.find(({ species }) =>
        others.every((other) => other.team.every((member) => member.species !== species)),
      )
      return {
        ...trainer,
        variant: { number: index + 1, total: distinct.length, ...(own ? { species: own.species } : {}) },
      }
    })
  })
}

/** Gifts and fixed encounters inside houses belong to the town around them. */
function moveIndoorsToTown(map) {
  const isIndoors = map.trainers.length === 0 && map.encounters.every(({ rate }) => rate === undefined)
  return isIndoors && map.town ? { ...map, name: map.town } : map
}

/** Nuzlocke rules count one catch per area name, so maps that share it are one area. */
function joinMapsByName(maps, repeatedPlaceName) {
  const areas = []
  for (const map of maps) {
    const previous = areas.at(-1)
    const same = map.name === repeatedPlaceName
      ? previous?.name === map.name && previous.town === map.town && previous
      : areas.find((area) => area.name === map.name)
    if (same) mergeAreas(same, map)
    else areas.push(map)
  }
  return areas
}

function placeRepeatedTrainersOnce(areas) {
  const seen = new Set()
  for (const area of areas) {
    area.trainers = area.trainers.filter((trainer) => !seen.has(trainer.id) && seen.add(trainer.id))
  }
}

/** Maps are nested under the town or route they belong to. */
function findParentPlace(infos, mapId) {
  const own = infos.get(mapId)
  let parent = infos.get(own['@parent_id'])
  while (parent && parent['@name'] === own['@name']) parent = infos.get(parent['@parent_id'])
  return parent?.['@name'] ?? ''
}

export function readGameAreas(gameFolder, game, { repeatedPlaceName } = {}) {
  const infos = readData(gameFolder, 'MapInfos.rxdata')
  const encounters = readData(gameFolder, 'encounters.dat')
  const parties = new Map(
    readData(gameFolder, 'trainers.dat').map((trainer) => [`${trainer[0]}|${trainer[1]}|${trainer[4]}`, trainer]),
  )
  const types = new Map(
    readData(gameFolder, 'trainertypes.dat')
      .filter(Boolean)
      .map(([id, internalName, name]) => [internalName, { id, name }]),
  )

  const maps = [...infos]
    .sort(([, a], [, b]) => a['@order'] - b['@order'])
    .map(([mapId, info]) => {
      const scripts = readMapScripts(gameFolder, mapId)
      return {
        id: `map-${mapId}`,
        name: info['@name'],
        town: findParentPlace(infos, mapId),
        encounters: [
          ...readWildEncounters(encounters.get(mapId), game.speciesByNumber),
          ...readScriptedEncounters(scripts, game.speciesByInternalName),
        ].map((encounter) => ({ ...encounter, map: mapId })),
        trainers: buildTrainers(readTrainerReferences(scripts), parties, types, game),
      }
    })
    .filter((map) => map.encounters.length + map.trainers.length > 0)
    .map(moveIndoorsToTown)

  const areas = joinMapsByName(maps, repeatedPlaceName)
  placeRepeatedTrainersOnce(areas)
  return sortByStory(areas.filter((area) => area.encounters.length + area.trainers.length > 0)).map(
    ({ id, town, name, encounters: areaEncounters, trainers }) => ({
      id,
      encounters: numberEncounterTables(removeRepeatedScripted(areaEncounters)),
      trainers: describeVariants(trainers),
      name: name === repeatedPlaceName && town ? `${name} (${town})` : name,
    }),
  )
}
