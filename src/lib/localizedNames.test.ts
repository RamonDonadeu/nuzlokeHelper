import { beforeAll, describe, expect, it, vi } from 'vitest'
import {
  canonicalItemName,
  canonicalMoveName,
  displayItemName,
  displayMoveName,
  ensureEditorIndexes,
  searchItems,
  searchMoves,
} from '@/lib/localizedNames'

beforeAll(async () => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined })
  await ensureEditorIndexes()
})

describe('move and item names', () => {
  it('shows stored English names in the language of the player', () => {
    expect(displayMoveName('Thunderbolt', 'es')).toBe('Rayo')
    expect(displayMoveName('Thunderbolt', 'en')).toBe('Thunderbolt')
    expect(displayItemName('Leftovers', 'es')).toBe('Restos')
  })

  it('stores English whatever was typed', () => {
    expect(canonicalMoveName('Rayo')).toBe('Thunderbolt')
    expect(canonicalMoveName('double edge')).toBe('Double Edge')
    expect(canonicalMoveName('Double-Edge')).toBe('Double Edge')
    expect(canonicalItemName('Restos')).toBe('Leftovers')
    expect(canonicalItemName('Coraza inventada')).toBe('Coraza inventada')
  })

  it('finds moves and items by their Spanish name', async () => {
    expect((await searchMoves('rayo', 'es'))[0].canonicalName).toBe('Thunderbolt')
    expect((await searchItems('restos', 'es'))[0].canonicalName).toBe('Leftovers')
  })

  it('never reads an English name as another move with that Spanish name', async () => {
    const names = (await import('@/data/moveNames.json')).default
    for (const [slug] of names) {
      const english = canonicalMoveName(slug)
      expect(canonicalMoveName(displayMoveName(english, 'en'))).toBe(english)
    }
  })
})
