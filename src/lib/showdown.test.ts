import { describe, expect, it } from 'vitest'
import { parseShowdownPaste } from '@/lib/showdown'

const header = (line: string) => {
  const [{ name, nickname, item }] = parseShowdownPaste(`${line}\nAbility: Levitate\n- Tackle`)
  return { name, nickname, item }
}

describe('set headers', () => {
  it.each([
    ['Garchomp', 'garchomp', undefined, undefined],
    ['Garchomp (M)', 'garchomp', undefined, undefined],
    ['Weezing (F) @ Leftovers', 'weezing', undefined, 'Leftovers'],
    ['Lola (Weezing) (F) @ Leftovers', 'weezing', 'Lola', 'Leftovers'],
    ['Lola (Weezing) @ Leftovers', 'weezing', 'Lola', 'Leftovers'],
    ['M@x (Pikachu)', 'pikachu', 'M@x', undefined],
    ['M@x (Pikachu) @ Light Ball', 'pikachu', 'M@x', 'Light Ball'],
    ['Mr. Mime @', 'mr.-mime', undefined, undefined],
    ['Tapu Koko @ Life Orb', 'tapu-koko', undefined, 'Life Orb'],
  ])('reads %s', (line, name, nickname, item) => {
    expect(header(line)).toEqual({ name, nickname, item })
  })

  it('splits sets without a blank line between them', () => {
    const sets = parseShowdownPaste('Garchomp (M) @ Life Orb\n- Tackle\nWeezing (F)\n- Smog')
    expect(sets.map((set) => set.name)).toEqual(['garchomp', 'weezing'])
  })
})
