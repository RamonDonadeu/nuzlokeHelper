import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { compactName } from './slugs.mjs'

const FIRST_CUSTOM_SPECIES_ID = 100000

function readLines(gameFolder, file) {
  return readFileSync(join(gameFolder, 'PBS', file), 'utf8')
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
}

function readSections(gameFolder, file) {
  const sections = new Map()
  let current = null
  for (const line of readLines(gameFolder, file)) {
    const header = line.match(/^\[(.+)\]$/)
    if (header) {
      current = {}
      sections.set(header[1], current)
      continue
    }
    const separator = line.indexOf('=')
    if (current && separator > 0) current[line.slice(0, separator)] = line.slice(separator + 1)
  }
  return sections
}

function readList(value) {
  return value ? value.split(',').filter(Boolean) : []
}

/** `id,INTERNAL,Name,...` files: abilities, items and moves. Descriptions come last and are ignored. */
function readNumberedRows(gameFolder, file) {
  return readLines(gameFolder, file).map((line) => {
    const [id, internalName, name, ...rest] = line.split(',')
    return { id: Number(id), internalName, name, rest }
  })
}

function readNames(gameFolder, file, toSlug) {
  const rows = readNumberedRows(gameFolder, file)
  const slugOf = (row) => toSlug(row.internalName, row.name) ?? row.name
  return {
    byId: new Map(rows.map((row) => [row.id, slugOf(row)])),
    byInternalName: new Map(rows.map((row) => [row.internalName, slugOf(row)])),
  }
}

function readMoves(gameFolder, slugs) {
  return readNumberedRows(gameFolder, 'moves.txt').map(({ id, internalName, name, rest }) => {
    const [, power, type, category, accuracy, pp] = rest
    const slug = slugs.move(internalName, name)
    return {
      id,
      internalName,
      data: {
        slug: slug ?? compactName(internalName),
        ...(slug ? {} : { name }),
        type: type.toLowerCase(),
        damageClass: category.toLowerCase(),
        // Essentials writes 1 for variable or fixed damage.
        power: Number(power) > 1 ? Number(power) : null,
        accuracy: Number(accuracy) || null,
        pp: Number(pp),
      },
    }
  })
}

function readMachines(gameFolder, moveIndex) {
  const machines = new Map()
  let move = null
  for (const line of readLines(gameFolder, 'tm.txt')) {
    const header = line.match(/^\[(.+)\]$/)
    if (header) {
      move = moveIndex.get(header[1])
      continue
    }
    for (const species of readList(line)) {
      if (move === undefined) continue
      if (!machines.has(species)) machines.set(species, [])
      machines.get(species).push(move)
    }
  }
  return machines
}

function readLevelMoves(value, moveIndex) {
  const parts = readList(value)
  const moves = []
  for (let index = 0; index + 1 < parts.length; index += 2) {
    const move = moveIndex.get(parts[index + 1])
    if (move !== undefined) moves.push([Number(parts[index]), move])
  }
  return moves
}

/** Methods whose number is also a level, besides the ones called Level. */
const LEVEL_METHODS = new Set([
  'AtkDefEqual',
  'AttackGreater',
  'Cascoon',
  'DefenseGreater',
  'Ninjask',
  'Silcoon',
])

function readEvolutions(value, slugOf, itemOf) {
  const parts = value ? value.split(',') : []
  const evolutions = []
  for (let index = 0; index + 1 < parts.length; index += 3) {
    const to = slugOf(parts[index])
    if (!to) continue
    const isLevel = parts[index + 1].startsWith('Level') || LEVEL_METHODS.has(parts[index + 1])
    const level = isLevel ? Number(parts[index + 2]) : Number.NaN
    const item = parts[index + 1].includes('Item') ? itemOf(parts[index + 2]) : undefined
    evolutions.push({
      to,
      method: parts[index + 1],
      ...(level > 0 ? { level } : {}),
      ...(item ? { item } : {}),
    })
  }
  return evolutions
}

export function readGameSpecies(gameFolder, slugs) {
  const abilities = readNames(gameFolder, 'abilities.txt', slugs.ability)
  const items = readNames(gameFolder, 'items.txt', slugs.item)
  const allMoves = readMoves(gameFolder, slugs)
  // A game may define the same move twice; Essentials keeps the last one.
  const moves = [...new Map(allMoves.map((move) => [move.data.slug, move])).values()]
  const moveIndex = new Map(moves.map((move, index) => [move.internalName, index]))
  const machines = readMachines(gameFolder, moveIndex)
  const sections = [...readSections(gameFolder, 'pokemon.txt')]

  const identities = new Map(
    sections.map(([id, section]) => [
      section.InternalName,
      slugs.species(section.InternalName) ?? {
        slug: compactName(section.InternalName),
        id: FIRST_CUSTOM_SPECIES_ID + Number(id),
        name: section.Name,
      },
    ]),
  )
  const abilitySlugs = (value) => readList(value).map((name) => abilities.byInternalName.get(name) ?? name)

  const species = sections.map(([, section]) => {
    const [hp, attack, defense, speed, specialAttack, specialDefense] = readList(
      section.BaseStats,
    ).map(Number)
    return {
      ...identities.get(section.InternalName),
      types: [...new Set([section.Type1, section.Type2 || section.Type1])].map((type) => type.toLowerCase()),
      stats: { hp, attack, defense, specialAttack, specialDefense, speed },
      abilities: abilitySlugs(section.Abilities),
      hiddenAbilities: abilitySlugs(section.HiddenAbility),
      evolutions: readEvolutions(section.Evolutions, (name) => identities.get(name)?.slug, (name) => items.byInternalName.get(name)),
      levelMoves: readLevelMoves(section.Moves, moveIndex),
      machineMoves: machines.get(section.InternalName) ?? [],
    }
  })

  return {
    species,
    speciesByNumber: new Map(sections.map(([id], index) => [Number(id), species[index]])),
    speciesByInternalName: new Map(sections.map(([, section], index) => [section.InternalName, species[index]])),
    moves: moves.map((move) => move.data),
    moveById: new Map(allMoves.map((move) => [move.id, move.data])),
    itemById: items.byId,
  }
}
