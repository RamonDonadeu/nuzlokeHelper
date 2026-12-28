import type { Locale } from '@/i18n'
import { findGameMove } from '@/lib/gameSpecies'
import { displayMoveName } from '@/lib/localizedNames'
import { formatPokemonName } from '@/types/pokemon'

/** Readable name for a move slug, also while the name index loads and for moves a game made up. */
export function moveLabel(slug: string, locale: Locale): string {
  const gameName = findGameMove(slug)?.name
  if (gameName) return gameName
  const name = displayMoveName(slug, locale)
  return name === slug && slug === slug.toLowerCase() ? formatPokemonName(slug) : name
}
