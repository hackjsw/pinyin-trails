import test from 'node:test'
import assert from 'node:assert/strict'
import { PINYIN_BY_ID } from '../content/pinyinContent.js'
import { REGIONS } from '../content/sceneContent.js'
import { GAME_IDS, REGION_GAME_ROTATIONS, createChallenge, createJourneyChallenges, gamePlanForNode, rankReviewItems, validateGameRotation } from './training.js'

test('all five regional pools cover seven families in every rolling three-node window', () => {
  assert.equal(GAME_IDS.length, 12)
  REGIONS.forEach((region) => {
    const rotations = REGION_GAME_ROTATIONS[region.id]
    assert.equal(region.gamePool.length, 7)
    assert.equal(validateGameRotation(rotations, region.gamePool), true, region.id)
    for (let index = 0; index <= rotations.length - 3; index += 1) {
      const covered = new Set(rotations.slice(index, index + 3).flat())
      region.gamePool.forEach((game) => assert.equal(covered.has(game), true, `${region.id}: ${game}`))
    }
  })
  assert.notDeepEqual([...gamePlanForNode(0)].sort(), [...gamePlanForNode(1)].sort())
})

test('challenge creation is deterministic and materializes three distinct games', () => {
  const options = { nodeIndex: 2, mastery: {}, difficulty: 'bridge', seed: 728, now: '2026-07-16T12:00:00.000Z' }
  const first = createJourneyChallenges(options)
  const second = createJourneyChallenges(options)
  assert.deepEqual(first, second)
  assert.equal(new Set(first.map((challenge) => challenge.game)).size, 3)
  assert.equal(new Set(first.map((challenge) => challenge.id)).size, 3)
  first.forEach((challenge) => assert.ok(challenge.itemIds.includes(challenge.targetId)))
})

test('four new game families materialize their required authored payloads', () => {
  const shared = { regionId: REGIONS[1].id, nodeIndex: 1, seed: 404, now: '2026-07-16T12:00:00.000Z' }
  const mouth = createChallenge({ ...shared, game: 'mouth-shape-match' })
  const sorting = createChallenge({ ...shared, game: 'sound-sort' })
  const beats = createChallenge({ ...shared, game: 'syllable-beats' })
  const sentence = createChallenge({ ...shared, game: 'sentence-echo' })
  assert.ok(mouth.mouthShapeId)
  assert.ok(sorting.sortCaseId)
  assert.ok(beats.wordId)
  assert.ok(sentence.sentenceId)
  ;[mouth, sorting, beats, sentence].forEach((challenge) => {
    assert.equal(challenge.regionId, REGIONS[1].id)
    assert.ok(challenge.itemIds.includes(challenge.targetId))
  })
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

test('syllable assembly never schedules whole or zero-initial items as parts', () => {
  for (let nodeIndex = 0; nodeIndex < 7; nodeIndex += 1) {
    for (let seed = 1; seed <= 12; seed += 1) {
      const challenge = createChallenge({ nodeIndex, game: 'syllable-build', seed, now: '2026-07-16T12:00:00.000Z' })
      assert.equal(PINYIN_BY_ID[challenge.targetId].whole, false, challenge.targetId)
      assert.ok(PINYIN_BY_ID[challenge.targetId].initial, challenge.targetId)
      challenge.optionIds.forEach((id) => {
        assert.equal(PINYIN_BY_ID[id].whole, false, id)
        assert.ok(PINYIN_BY_ID[id].initial, id)
      })
    }
  }
})

test('initial search only schedules items with a taught consonant initial', () => {
  for (let nodeIndex = 0; nodeIndex < 7; nodeIndex += 1) {
    for (let seed = 1; seed <= 12; seed += 1) {
      const challenge = createChallenge({ nodeIndex, game: 'initial-search', seed, now: '2026-07-16T12:00:00.000Z' })
      assert.ok(PINYIN_BY_ID[challenge.targetId].initial, challenge.targetId)
      challenge.optionIds.forEach((id) => assert.ok(PINYIN_BY_ID[id].initial, id))
    }
  }
})
