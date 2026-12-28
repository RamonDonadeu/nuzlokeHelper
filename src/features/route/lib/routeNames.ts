import type { Locale } from '@/i18n'
import { findGameMove } from '@/lib/gameSpecies'
import {
  displayAbilityName,
  displayItemName,
  displayMoveName,
  getLocalizedPokemonNameBySlug,
} from '@/lib/localizedNames'
import { formatPokemonName } from '@/types/pokemon'

/** Names stay as slugs until the name indexes load, and things a game made up are never in them. */
function readable(slug: string, localized: string): string {
  return localized === slug && slug === slug.toLowerCase() ? formatPokemonName(slug) : localized
}

export function routePokemonName(slug: string, locale: Locale): string {
  return getLocalizedPokemonNameBySlug(slug, locale)
}

export function routeMoveName(slug: string, locale: Locale): string {
  return findGameMove(slug)?.name ?? readable(slug, displayMoveName(slug, locale))
}

export function routeAbilityName(slug: string, locale: Locale): string {
  return readable(slug, displayAbilityName(slug, locale))
}

export function routeItemName(slug: string, locale: Locale): string {
  return readable(slug, displayItemName(slug, locale))
}

export function formatLevels(minLevel: number, maxLevel: number): string {
  return minLevel === maxLevel ? String(minLevel) : `${minLevel}-${maxLevel}`
}
