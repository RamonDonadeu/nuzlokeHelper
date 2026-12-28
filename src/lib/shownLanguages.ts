const SHOWN_LANGUAGES = new Set(['en', 'es'])

/** PokeAPI sends every text in about ten languages; keeping them all fills the browser storage. */
export function keepShownLanguages<T extends { language: string }>(entries: T[]): T[] {
  return entries.filter((entry) => SHOWN_LANGUAGES.has(entry.language))
}
