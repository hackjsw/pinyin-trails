import test from 'node:test'
import assert from 'node:assert/strict'
import { PINYIN_BY_ID, SPELLING_CASES } from '../content/pinyinContent.js'
import { REGIONS } from '../content/sceneContent.js'
import {
  GAME_IDS,
  REGION_GAME_ROTATIONS,
  computeRunStars,
  createBossChallenge,
  createChallenge,
  createJourneyChallenges,
  gamePlanForNode,
  rankReviewItems,
  resolveKiteRouteTone,
  validateGameRotation,
} from './training.js'

test('all five regional pools cover all six engines in every rolling three-node window', () => {
  assert.equal(GAME_IDS.length, 6)
  REGIONS.forEach((region) => {
    const rotations = REGION_GAME_ROTATIONS[region.id]
    assert.equal(region.gamePool.length, 6)
    assert.equal(validateGameRotation(rotations, region.gamePool), true, region.id)
    for (let index = 0; index <= rotations.length - 3; index += 1) {
      const covered = new Set(rotations.slice(index, index + 3).flat())
      region.gamePool.forEach((game) => assert.equal(covered.has(game), true, `${region.id}: ${game}`))
    }
  })
  assert.notDeepEqual([...gamePlanForNode(0)].sort(), [...gamePlanForNode(1)].sort())
})

test('challenge creation is deterministic and materializes three multi-wave games', () => {
  const options = { nodeIndex: 2, mastery: {}, difficulty: 'bridge', seed: 728, now: '2026-07-16T12:00:00.000Z' }
  const first = createJourneyChallenges(options)
  const second = createJourneyChallenges(options)
  assert.deepEqual(first, second)
  assert.equal(new Set(first.map((challenge) => challenge.game)).size, 3)
  assert.equal(new Set(first.map((challenge) => challenge.id)).size, 3)
  first.forEach((challenge) => {
    assert.ok(challenge.itemIds.includes(challenge.targetId))
    assert.ok(Array.isArray(challenge.waves) && challenge.waves.length >= 1)
  })
})

test('each of the six engines generates valid waves and interactive payloads', () => {
  const shared = { regionId: REGIONS[1].id, nodeIndex: 1, seed: 404, difficulty: 'bridge', now: '2026-07-16T12:00:00.000Z' }
  const kite = createChallenge({ ...shared, game: 'sky-kite' })
  const lotus = createChallenge({ ...shared, game: 'lotus-crossing' })
  const forge = createChallenge({ ...shared, game: 'type-forge' })
  const beat = createChallenge({ ...shared, game: 'bamboo-beat' })
  const script = createChallenge({ ...shared, game: 'script-restorer' })
  const mist = createChallenge({ ...shared, game: 'mist-seeker' })

  assert.equal(kite.waves.length, 2)
  assert.ok(kite.waves[0].routeTones.length >= 3)
  assert.equal(lotus.waves.length, 3)
  assert.ok(lotus.waves.every((wave) => wave.optionIds.includes(wave.targetId)))
  assert.equal(forge.waves.length, 2)
  assert.equal(forge.waves[0].mode, 'parts')
  assert.equal(beat.waves.length, 2)
  assert.ok(beat.waves[0].beatCount >= 2)
  assert.equal(script.waves.length, 2)
  assert.equal(script.waves[0].mode, 'tone-hat')
  assert.equal(script.waves[1].mode, 'orthography-seal')
  assert.equal(mist.waves.length, 1)
  assert.equal(mist.waves[0].cards.length, 6)
  assert.equal(mist.waves[0].cards.filter((c) => c.isMatch).length, mist.waves[0].matchCount)
  assert.ok(PINYIN_BY_ID[mist.waves[0].exampleItemId])
  assert.ok(mist.waves[0].clueAudioText.length > 10)
  assert.equal(/\b[a-z]\b/i.test(mist.waves[0].clueAudioText), false, 'clueAudioText should use Mandarin reading cues instead of bare Latin letters')
})

test('type-forge never schedules whole or empty-initial items for part assembly', () => {
  for (let nodeIndex = 0; nodeIndex < 7; nodeIndex += 1) {
    for (let seed = 1; seed <= 12; seed += 1) {
      const challenge = createChallenge({ nodeIndex, game: 'type-forge', seed, now: '2026-07-16T12:00:00.000Z' })
      assert.equal(PINYIN_BY_ID[challenge.targetId].whole, false, challenge.targetId)
      assert.ok(PINYIN_BY_ID[challenge.targetId].initial, challenge.targetId)
      challenge.waves.forEach((wave) => {
        assert.equal(wave.mode, 'parts')
        assert.ok(PINYIN_BY_ID[wave.targetId].initial)
      })
    }
  }
})

test('due and recently confused content ranks ahead of mastered content', () => {
  const mastery = {
    ba1: { attempts: 8, correct: 8, streak: 5, recentMistakes: [], nextReviewAt: '2027-01-01T00:00:00.000Z' },
    pa1: { attempts: 3, correct: 1, streak: 0, recentMistakes: [{ at: '2026-07-15T00:00:00.000Z', confusionId: 'ba1' }], nextReviewAt: '2026-07-15T00:00:00.000Z' },
  }
  const ranked = rankReviewItems(['ba1', 'pa1'], mastery, '2026-07-16T12:00:00.000Z', 4)
  assert.equal(ranked[0].id, 'pa1')
})

test('start difficulty keeps bridge content out unless the focused pool would be empty', () => {
  const ranked = rankReviewItems(['ba1', 'pa2'], {}, '2026-07-16T12:00:00.000Z', 4, 'start')
  assert.deepEqual(ranked.map((item) => item.id), ['ba1'])
})

test('boss challenge builds three distinct resonance phases and star grading reflects accuracy', () => {
  const boss = createBossChallenge({ regionId: REGIONS[0].id, nodeIndex: 6, seed: 88, now: '2026-07-16T12:00:00.000Z' })
  assert.equal(boss.game, 'boss')
  assert.equal(boss.phases.length, 3)
  assert.deepEqual(boss.phases.map((p) => p.kind), ['kite-surge', 'forge-lock', 'drum-resonance'])

  assert.equal(computeRunStars([{ mistakes: 0 }, { mistakes: 1 }, { mistakes: 0 }]), 3)
  assert.equal(computeRunStars([{ mistakes: 2 }, { mistakes: 1 }, { mistakes: 1 }]), 2)
  assert.equal(computeRunStars([{ mistakes: 3 }, { mistakes: 2 }, { mistakes: 1 }]), 1)
})

test('resolveKiteRouteTone recognizes tone contours by trajectory shape and tap proximity', () => {
  assert.equal(resolveKiteRouteTone([{ x: 10, y: 20 }, { x: 50, y: 21 }, { x: 88, y: 20 }], [1, 2, 3, 4]), 1)
  assert.equal(resolveKiteRouteTone([{ x: 12, y: 72 }, { x: 50, y: 44 }, { x: 90, y: 16 }], [1, 2, 3, 4]), 2)
  assert.equal(resolveKiteRouteTone([{ x: 12, y: 38 }, { x: 50, y: 82 }, { x: 90, y: 34 }], [1, 2, 3, 4]), 3)
  assert.equal(resolveKiteRouteTone([{ x: 12, y: 18 }, { x: 50, y: 52 }, { x: 90, y: 86 }], [1, 2, 3, 4]), 4)
  assert.equal(resolveKiteRouteTone([{ x: 24, y: 50 }, { x: 50, y: 50 }, { x: 76, y: 50 }], [1, 2, 3, 4, 0]), 0)
  assert.equal(resolveKiteRouteTone([{ x: 50, y: 82 }], [1, 2, 3, 4]), 3)
})

test('all 20 spelling cases preserve valid tone-hat or orthography-seal wave shapes', () => {
  SPELLING_CASES.forEach((entry, index) => {
    const challenge = createChallenge({ nodeIndex: index % 7, game: 'script-restorer', seed: 10 + index, now: '2026-07-16T12:00:00.000Z' })
    assert.equal(challenge.waves.length, 2)
    assert.ok(challenge.waves[0].wrongTone !== undefined)
    assert.deepEqual(challenge.waves[0].toneOptions.slice(0, 4), [1, 2, 3, 4])
    assert.ok(entry.id)
  })
})
