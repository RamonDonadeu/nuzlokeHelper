import { expect, it } from 'vitest'
import { resolveEffectiveLearnVersionGroup } from '@/lib/learnset'

const detail = (versionGroup: string) => ({ method: 'machine' as const, level: 0, versionGroup })

it("does not fall back to Let's Go learnsets", () => {
  const learnset = [
    {
      moveName: 'fly',
      details: [detail('ultra-sun-ultra-moon'), detail('lets-go-pikachu-lets-go-eevee')],
    },
  ]
  expect(resolveEffectiveLearnVersionGroup(learnset, 'sword-shield').apiGroup).toBe(
    'ultra-sun-ultra-moon',
  )
  expect(
    resolveEffectiveLearnVersionGroup(learnset, 'lets-go-pikachu-lets-go-eevee').apiGroup,
  ).toBe('lets-go-pikachu-lets-go-eevee')
})
