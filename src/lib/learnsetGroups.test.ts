import { describe, expect, it } from 'vitest'
import type { LearnMethod } from '@/lib/learnset'
import { groupLearnset } from '@/lib/learnsetGroups'

const detail = (method: LearnMethod, level = 0, versionGroup = 'emerald') => ({
  method,
  level,
  versionGroup,
})

const LEARNSET = [
  { moveName: 'razor-leaf', details: [detail('level-up', 20), detail('level-up', 33, 'x-y')] },
  { moveName: 'tackle', details: [detail('level-up', 1)] },
  { moveName: 'leech-seed', details: [detail('level-up', 7), detail('machine')] },
  { moveName: 'mimic', details: [detail('tutor')] },
  { moveName: 'petal-dance', details: [detail('egg')] },
]

describe('groupLearnset', () => {
  it('lists level moves in order and taught moves apart', () => {
    expect(groupLearnset(LEARNSET, 'emerald')).toEqual({
      levelMoves: [
        { moveName: 'tackle', level: 1 },
        { moveName: 'leech-seed', level: 7 },
        { moveName: 'razor-leaf', level: 20 },
      ],
      taughtMoves: [{ moveName: 'leech-seed' }, { moveName: 'mimic' }],
    })
  })

  it('tells apart known, relearnable and later moves', () => {
    const { levelMoves, taughtMoves } = groupLearnset(LEARNSET, 'emerald', {
      level: 12,
      moves: ['Leech Seed'],
    })
    expect(levelMoves.map((move) => move.status)).toEqual(['relearnable', 'known', 'later'])
    expect(taughtMoves.map((move) => move.status)).toEqual(['known', undefined])
  })

  it('says when it uses an older game', () => {
    expect(groupLearnset(LEARNSET, 'platinum').fallbackVersionGroup).toBe('emerald')
  })
})
